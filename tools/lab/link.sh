#!/bin/bash
# Runs on CI next to a booted Wear emulator: opens "pair new device" on the watch like a person would, reads the code
# from its screen, and lets the app's own installer (link/Adb.kt) pair with it and install the watch app.
export PATH=$ANDROID_HOME/platform-tools:$PATH; mkdir -p out
emit(){ python3 -c "
import sys,base64
b=base64.b64encode(open(sys.argv[1],'rb').read()).decode()
print('@@FILE '+sys.argv[2]); [print('@@ '+b[i:i+3000]) for i in range(0,len(b),3000)]; print('@@END')" "$1" "$2"; }
snap(){ timeout 20 adb exec-out screencap -p > out/$1.png; ffmpeg -loglevel error -y -i out/$1.png -vf scale=300:-1 out/$1.webp; emit out/$1.webp $1.webp; }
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
adb shell input keyevent KEYCODE_WAKEUP; adb shell settings put system screen_off_timeout 600000; adb shell settings put global development_settings_enabled 1
adb shell cmd wifi status | head -5
adb shell am start -W -a android.settings.APPLICATION_DEVELOPMENT_SETTINGS | grep -E "Status|Activity|Error"; sleep 3; ui; texts; snap dev
press '^wireless debugging|^debug over wi' 25; ui; texts; snap wireless
grep -qi 'pair new\|pair device' ui.xml || { press '^wireless debugging|^debug over wi|^use wireless|^off$' 3; ui; texts; snap wireless-on; }
press '^(always allow|allow|ok)' 2 && { ui; texts; snap allowed; }
PORT=$(adb shell getprop service.adb.tls.port | tr -d '\r'); echo "port $PORT"
press '^pair (new )?device|^pair new' 6; sleep 2; ui; texts; snap code
CODE=$(grep -oE 'text="[0-9 ]{6,7}"' ui.xml | tr -dc '0-9' | head -c 6); PAIR=$(grep -oE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+:[0-9]+' ui.xml | tail -1 | cut -d: -f2)
[ -n "$PORT" ] && [ "$PORT" != 0 ] || PORT=$(adb shell getprop service.adb.tls.port | tr -d '\r')
echo "pairing port $PAIR, code ${#CODE} digits, port $PORT"; [ -n "$PAIR" ] && [ ${#CODE} = 6 ] || { cat ui.xml | head -c 6000; exit 1; }
adb forward tcp:$PAIR tcp:$PAIR; adb forward tcp:$PORT tcp:$PORT
LINK_PAIR=$PAIR,$PORT,$CODE,$(realpath wear/build/outputs/apk/debug/wear-debug.apk) ./gradlew --no-daemon :app:testDebugUnitTest --tests '*LinkTest*' > test.log 2>&1; R=$?
python3 - <<'P'
import glob,re,html
for f in glob.glob('app/build/test-results/testDebugUnitTest/*LinkTest.xml'):
    s=html.unescape(open(f).read()); print('\n'.join(l for l in s.split('\n') if 'LINK' in l or '<testsuite' in l or 'failure' in l or 'aused by' in l)[:5000])
P
[ $R = 0 ] || tail -30 test.log
sleep 6; snap after; adb shell dumpsys package com.ohav.pixelforge | grep -E "versionName|WATCH_FACE" | head; exit $R
