#!/bin/bash
# Runs on CI next to a booted Wear emulator: the watch app installs the faces the phone app built (App lab, second job).
export PATH=$ANDROID_HOME/platform-tools:$PATH; P=com.ohav.pixelforge; mkdir -p out; find . -name 'face-*' -not -path './.git/*' -o -name wear-debug.apk | head
emit(){ python3 -c "
import sys,base64
b=base64.b64encode(open(sys.argv[1],'rb').read()).decode()
print('@@FILE '+sys.argv[2]); [print('@@ '+b[i:i+3000]) for i in range(0,len(b),3000)]; print('@@END')" "$1" "$2"; }
snap(){ timeout 20 adb exec-out screencap -p > out/$1.png; ffmpeg -loglevel error -y -i out/$1.png -vf scale=450:-1 out/$1.webp; emit out/$1.webp $1.webp; }
sleep 20; adb shell settings put system screen_off_timeout 600000; adb shell input keyevent KEYCODE_WAKEUP
timeout 90 adb install -r $(find . -name wear-debug.apk | head -1) || exit 1
timeout 30 adb shell am start -W -n $P/.wear.MainActivity | grep -E "Status|Time"; sleep 5; snap wear-ask
for x in com.google.wear.permission.PUSH_WATCH_FACES com.google.wear.permission.SET_PUSHED_WATCH_FACE_AS_ACTIVE; do adb shell pm grant $P $x; done
adb shell am force-stop $P; timeout 30 adb shell am start -W -n $P/.wear.MainActivity | grep Status; sleep 5; snap wear-ready
bad=0; if [ -z "$GAUGE" ]; then
for f in $(find . -name 'face-*.apk'); do n=$(basename $f .apk); n=${n#face-}; ls -la $f; adb logcat -c
 adb push $f /data/local/tmp/face.apk > /dev/null; adb push ${f%.apk}.token /data/local/tmp/face.token > /dev/null; adb shell chmod 644 /data/local/tmp/face.apk /data/local/tmp/face.token
 timeout 30 adb shell am start -W -n $P/.wear.LabActivity | grep Status; for i in $(seq 1 20); do R=$(timeout 10 adb logcat -d -s RegaLab | grep push:); [ -n "$R" ] && break; sleep 1.5; done; echo "== $n: $R"; [[ "$R" == *הותקן\ והופעל* ]] || { bad=1; timeout 10 adb logcat -d | grep -iE "watchface|dwf|$P" | tail -25; }
 sleep 7; for i in 1 2; do adb shell input keyevent KEYCODE_HOME; sleep 3; timeout 25 adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1; adb shell cat /sdcard/ui.xml | grep -q 'text="Apps"' || break; done # home, pressed on a face, opens the apps
 adb shell rm -f /sdcard/ui.xml; snap pushed-$n
 # its stopwatch, as a finger would: start, seven seconds, stop, and it stays where it stopped
 [[ $n == r-dayt ]] && { W=$(adb shell wm size | grep -oE '[0-9]+x' | tail -1 | tr -d x); go="$((W*818/1000)) $((W*316/1000))"; adb shell input tap $go; sleep 7; adb shell input tap $go; sleep 2; snap chrono-stopped; sleep 4; snap chrono-later; adb shell run-as $P cat shared_prefs/chrono.xml | grep counted; }
 done
# the way a phone really does it: a face over the watch's Wi-Fi, the same one again, then another one
adb shell svc wifi enable; adb shell cmd wifi connect-network AndroidWifi open > /dev/null; sleep 5; k=0
for f in $(find . -name 'face-*.apk' | sort | head -2 | awk '{print; if (NR==1) print}'); do k=$((k+1)); adb logcat -c; timeout 100 python3 tools/lab/courier.py $f ${f%.apk}.token | tee trip.txt; grep -q 'TRIP הותקן והופעל' trip.txt || { bad=1; adb logcat -d | grep -E "RegaLab|Rega |AndroidRuntime" | tail; }
 [ $k = 2 ] && { grep -q 'asks for 0 of' trip.txt && ! grep -q 'putting on' trip.txt || { echo 'the same face travelled twice'; bad=1; }; }; sleep 4
 T=$(adb logcat -d -s RegaLab | grep 'tell:'); echo "$T"; [[ "$T" == *'"trip":1,"text":"הותקן'*'by name'*'"text":"הותקן'*'unknown'*'"none":true'* ]] || { echo 'the watch does not tell how it went when asked'; bad=1; }; snap trip-$k; done
# a new version of the watch app travels the same way and puts itself in place, and the face stays
adb shell appops set $P REQUEST_INSTALL_PACKAGES allow; when(){ adb shell dumpsys package $P | grep -m1 lastUpdateTime | tr -d '\r'; }; B=$(when); adb logcat -c
faces(){ adb shell pm list packages | grep watchfacepush | tr -d '\r' | tr '\n' ' '; }; echo "faces before: $(faces)"; timeout 60 python3 tools/lab/courier.py $(find . -name wear-debug.apk | head -1) app
for i in $(seq 1 30); do [ "$(when)" != "$B" ] && break; sleep 1; done; sleep 9; echo "RENEW $B -> $(when) after $i s, faces: $(faces)"; adb logcat -d | grep -E "Rega *:|RegaLab" | tail -8 | cut -c1-240
[ "$(when)" != "$B" ] && adb logcat -d | grep -q "after the update" || { echo 'the watch app did not renew itself'; bad=1; adb logcat -d | grep -iE "PackageInstaller|INSTALL_" | tail -12 | cut -c1-240; }; snap renewed
else for f in $(find . -name 'face-*.apk' | head -1); do n=1; adb push $f /data/local/tmp/face.apk > /dev/null; adb push ${f%.apk}.token /data/local/tmp/face.token > /dev/null; adb shell chmod 644 /data/local/tmp/face.apk /data/local/tmp/face.token; timeout 30 adb shell am start -W -n $P/.wear.LabActivity | grep Status; sleep 12; adb logcat -d -s RegaLab | grep push:; done; fi
[ -n "$GAUGE" ] && { echo "== how often does it draw"; timeout 150 adb shell "$(cat tools/lab/gauge.sh)" | tee gauge.txt; grep -q END gauge.txt || bad=1; snap gauged; }
[ -n "$GAUGE" ] && { adb shell "command -v awk; dumpsys SurfaceFlinger --timestats -clear -enable; input keyevent KEYCODE_SLEEP; sleep 2; input keyevent KEYCODE_WAKEUP; sleep 2; dumpsys SurfaceFlinger --timestats -dump | cut -c1-200 | head -60; echo LIST; dumpsys SurfaceFlinger --list | grep -iE 'face|wallpaper' | head"; adb shell dumpsys package $P | grep -A3 -iE "enabledComponents" | head; adb logcat -d | grep -iE "watchfaceid|WFInfoResolver|Blocked" | tail -15 | cut -c1-240; }
[ -n "$n$GAUGE" ] || { echo 'no faces to install'; bad=1; }; exit $bad
