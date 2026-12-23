#!/bin/bash
# Runs on CI next to a booted Wear emulator: opens "pair new device" on the watch like a person would, reads the code
# from its screen, and lets the app's own installer (link/Adb.kt) pair with it and install the watch app.
export PATH=$ANDROID_HOME/platform-tools:$PATH ANDROID_SERIAL=emulator-5554; mkdir -p out
emit(){ python3 -c "
import sys,base64
b=base64.b64encode(open(sys.argv[1],'rb').read()).decode()
print('@@FILE '+sys.argv[2]); [print('@@ '+b[i:i+3000]) for i in range(0,len(b),3000)]; print('@@END')" "$1" "$2"; }
snap(){ timeout 20 adb exec-out screencap -p > out/$1.png; [ -s out/$1.png ] || return; ffmpeg -loglevel error -y -i out/$1.png -vf scale=300:-1 out/$1.webp; emit out/$1.webp $1.webp; }
ui(){ for i in 1 2 3 4 5; do timeout 25 adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 && adb shell cat /sdcard/ui.xml > ui.xml && [ -s ui.xml ] && return; sleep 1; done; }
texts(){ python3 -c "
import re
print('   screen:', ' | '.join(t for t in re.findall(r'(?:text|content-desc)=\"([^\"]+)\"',open('ui.xml').read())))"; }
spot(){ python3 -c "
import re,sys
for n in re.findall(r'<node [^>]*>',open('ui.xml').read()):
    t=re.search(r' text=\"([^\"]*)\"',n)[1] or re.search(r'content-desc=\"([^\"]*)\"',n)[1]
    if re.search(sys.argv[1],t,re.I):
        a,b,c,d=map(int,re.search(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n).groups())
        if 40<(b+d)//2<415: print((a+c)//2,(b+d)//2); break" "$1"; }
# find a line on the screen (scrolling down for it) and press it
press(){ for i in $(seq 1 ${2:-14}); do ui; P=$(spot "$1"); [ -n "$P" ] && { echo "press $1 at $P"; adb shell input tap $P; sleep 2.5; return 0; }; adb shell input swipe 227 330 227 170 350; sleep 1; done; echo "not found: $1"; texts; snap "lost-$(echo "$1" | tr -dc a-z)"; return 1; }
top(){ adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|ResumedActivity" | tr -d '\r'; }
# the watch keeps coming back to its face for a while after booting: open the page until it stays
open(){ for i in 1 2 3 4 5 6 7 8; do adb shell input keyevent KEYCODE_WAKEUP; adb shell am start -W "$@" | grep -E "Error|Activity:"; sleep 3; T=$(top); echo "   top: $T"; [[ "$T" == *settings* ]] && { sleep 2; [[ "$(top)" == *settings* ]] && return 0; }; done; return 1; }
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true; adb shell settings put global development_settings_enabled 1; adb shell settings put global ambient_enabled 0
adb shell svc wifi enable; adb shell cmd wifi connect-network AndroidWifi open; sleep 6; adb shell cmd wifi status | grep -iE "is enabled|connected" | cut -c1-200; adb shell ip -4 addr show | grep inet
echo "== pages of the settings"; adb shell dumpsys package com.google.android.apps.wearable.settings | grep -oiE "com\.[a-z.]*settings/[A-Za-z0-9_.]*(debug|adb|develop)[A-Za-z0-9_.]*|android\.settings\.[A-Z_]*(DEBUG|ADB|DEVEL)[A-Z_]*" | sort -u | head -30
open -a android.settings.APPLICATION_DEVELOPMENT_SETTINGS; ui; texts; snap dev
press '^wireless debugging|^debug over wi' 25; ui; texts; snap wireless
# the switch, not the title with the same words
flip(){ python3 -c "
import re
for n in re.findall(r'<node [^>]*>',open('ui.xml').read()):
    if 'ToggleButton' in n and ' clickable=\"true\"' in n and 'checked=\"false\"' in n:
        a,b,c,d=map(int,re.search(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n).groups()); print((a+c)//2,(b+d)//2); break"; }
P=$(flip); [ -n "$P" ] && { echo "switch at $P"; adb shell input tap $P; sleep 4; }
# From here the watch restarts its debugging service and the lab's own cable goes dead: see tools/lab/eyes.py
python3 tools/lab/eyes.py | tee eyes.txt; for f in out/eyes/*.webp; do emit $f $(basename $f); done
eval "$(grep -E '^(PAIR|PORT|CODE)=[0-9]*$' eyes.txt)"; echo "pairing port $PAIR, code ${#CODE} digits, port $PORT, cable: $(timeout 5 adb get-state 2>&1)"
for i in $(seq 1 10); do [ "$(timeout 5 adb get-state 2>&1)" = device ] && break; adb reconnect offline; sleep 2; done # approving brings the cable back
# reading a picture mistakes a digit now and then: the watch's own log has the exact ones
adb logcat -d > log.txt; exact(){ X=$(grep -oE "$1" log.txt | tail -1 | grep -oE '[0-9]+$'); echo "${X:-$2}"; }
echo "read: $CODE $PAIR $PORT"; CODE=$(exact 'updateUIPairCode: [0-9]{6}' $CODE); PAIR=$(exact 'Pairing server started on port [0-9]+' $PAIR); PORT=$(adb shell getprop service.adb.tls.port | tr -d '\r' | grep -E '^[1-9][0-9]+$' || echo $PORT); echo "exact: $CODE $PAIR $PORT"
[ -n "$PAIR" ] && [ -n "$PORT" ] && [ ${#CODE} = 6 ] || exit 1
adb forward tcp:$PAIR tcp:$PAIR && adb forward tcp:$PORT tcp:$PORT; adb forward --list; adb shell "cat /proc/net/tcp /proc/net/tcp6 | grep ' 0A '" | awk '{print $2}' | sort -u | tr '\n' ' '; echo; printf 'wanted in hex: %X %X\n' $PAIR $PORT
LINK_PAIR=$PAIR,$PORT,$CODE,$(realpath wear/build/outputs/apk/debug/wear-debug.apk) ./gradlew --no-daemon :app:testDebugUnitTest --tests '*LinkTest*' > test.log 2>&1; R=$?
python3 - <<'P'
import glob,re,html
for f in glob.glob('app/build/test-results/testDebugUnitTest/*LinkTest.xml'):
    s=html.unescape(open(f).read()); print('\n'.join(l for l in s.split('\n') if 'LINK' in l or '<testsuite' in l or 'failure' in l or 'aused by' in l)[:5000])
P
[ $R = 0 ] || { tail -12 test.log; adb logcat -d -t 400 | grep -iE 'adbd|adbdebug|pairing' | tail -25 | cut -c1-220; }
python3 -c "
import sys; sys.path.insert(0,'tools/lab'); import eyes; eyes.n=50; eyes.look('after')"; emit out/eyes/51-after.webp after.webp
[ $R = 0 ] || exit $R

echo "== the same from the app's own screen"
P=com.ohav.pixelforge; H="adb -s emulator-5556"; adb shell cmd package uninstall $P
for i in $(seq 1 60); do [ "$(timeout 5 $H shell getprop sys.boot_completed 2>&1 | tr -d '\r')" = 1 ] && break; sleep 3; done; echo "phone booted after $i"
timeout 120 $H install -r -g app/build/outputs/apk/debug/app-debug.apk || { tail -20 phone-emu.log; exit 1; }
adb logcat -c; open -a android.settings.APPLICATION_DEVELOPMENT_SETTINGS; press '^wireless debugging|^debug over wi' 25; press '^pair new' 10; sleep 2; ui; texts; snap code2
adb logcat -d > log.txt; CODE=$(exact 'updateUIPairCode: [0-9]{6}'); PAIR=$(exact 'Pairing server started on port [0-9]+'); PORT=$(adb shell getprop service.adb.tls.port | tr -d '\r'); echo "exact: $CODE $PAIR $PORT"
[ ${#CODE} = 6 ] && [ -n "$PAIR" ] || exit 1
adb forward tcp:$PAIR tcp:$PAIR; adb forward tcp:$PORT tcp:$PORT
$H logcat -c; $H shell am start -W -n $P/.MainActivity | grep -E "Status|TotalTime"; sleep 4
timeout 240 node tools/lab/hub.cjs $PAIR $PORT $CODE; R=$?
for f in out/hub-*.png; do n=$(basename $f .png); ffmpeg -loglevel error -y -i $f -vf scale=400:-1 -q:v 70 out/$n.webp && emit out/$n.webp $n.webp; done
[ $R = 0 ] || { $H logcat -d | grep -E "AndroidRuntime|conscrypt|chromium.*(ERR|Error)|$P" | tail -30 | cut -c1-240; adb logcat -d | grep -iE 'adbd|pairing' | tail -20 | cut -c1-200; }
adb shell dumpsys package $P | grep -E "versionName|WATCH_FACE.*granted"; adb shell pidof $P > /dev/null && echo "Rega is open on the watch"; snap after2; exit $R
