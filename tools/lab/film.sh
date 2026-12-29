#!/bin/bash
# Runs on CI next to a booted Wear emulator. Films every face of tools/lab/faces.txt.
export PATH=$ANDROID_HOME/platform-tools:$PATH; L=tools/lab; mkdir -p shots
emit(){ python3 -c "
import sys,base64
b=base64.b64encode(open(sys.argv[1],'rb').read()).decode()
print('@@FILE '+sys.argv[2]); [print('@@ '+b[i:i+3000]) for i in range(0,len(b),3000)]; print('@@END')" "$1" "$2"; }
# n frames of a clip side by side
sheet(){ ffmpeg -loglevel error -y -i $1 -vf "fps=$3,scale=${5:-225}:-1,tile=${4:-8x3}" -frames:v 1 -q:v 70 $2; }
adb shell getprop ro.build.version.release; adb shell dumpsys package com.google.wear.watchface.runtime | grep -m1 versionName
adb shell settings put global stay_on_while_plugged_in 0; adb shell settings put system screen_off_timeout 60000
adb shell settings put secure doze_always_on 1; adb shell settings put global ambient_enabled 1
adb shell wm size 480x480 # as on the watch this is made for
sleep 25; adb shell input keyevent KEYCODE_WAKEUP; adb exec-out screencap -p > shots/boot.png; ffmpeg -loglevel error -y -i shots/boot.png -vf scale=300:-1 shots/boot.webp; emit shots/boot.webp boot.webp
row(){ i=(); for k in $(seq 0 $(($2-1))); do i+=(-i shots/k$k.png); done; ffmpeg -loglevel error -y "${i[@]}" -filter_complex "$(for k in $(seq 0 $(($2-1))); do echo -n "[$k]scale=320:-1[s$k];"; done)$(for k in $(seq 0 $(($2-1))); do echo -n "[s$k]"; done)hstack=$2" shots/$1.webp; emit shots/$1.webp $1.webp; }
film(){ n=$1; pkg=$2
 for i in 1 2 3 4 5; do R=$(adb shell am broadcast -a com.google.android.wearable.app.DEBUG_SURFACE --es operation set-watchface --es watchFaceId $pkg | tail -1); echo "$R"; [[ "$R" == *result=1* ]] && break; sleep 4; done; sleep 7
 [ -z "$HOMED" ] && adb shell input keyevent KEYCODE_HOME; HOMED=1; sleep 2; adb exec-out screencap -p > shots/a.png
 # sharp: the screen as it is, to lay beside the phone's own picture
 [[ $n == sharp* ]] && { sleep 4; adb exec-out screencap -p > shots/$n.png; emit shots/$n.png $n.png; return; }
 # aod: what a sleeping face shows as the minutes go by
 [[ $n == aod* ]] && { adb shell input keyevent KEYCODE_SLEEP; for k in 0 1 2 3 4; do sleep $((k ? 58 : 8)); adb exec-out screencap -p > shots/k$k.png; done; adb shell input keyevent KEYCODE_WAKEUP; sleep 3; adb exec-out screencap -p > shots/k5.png; row $n 6; adb logcat -d -t 3000 | grep -iE "REFERENCE|WFF|expression" | tail -8 | cut -c1-240; return; }
 # chrono: start, look twice, stop, look twice, back to zero. The watch app counts, so it has to be there
 [[ $n == chrono && $3 == sleep ]] && { P=com.ohav.pixelforge; adb shell settings put system screen_off_timeout 15000; w(){ echo "WAKE $1 $(adb shell dumpsys power | grep -m1 mWakefulness=) $(adb shell dumpsys power | grep -i 'rega:stopwatch' | head -1 | cut -c1-160) $(adb shell dumpsys activity processes $P | grep -m1 -oE 'curProcState=[0-9]+|setProcState=[0-9]+')"; }; look(){ adb exec-out screencap -p > shots/k$1.png; }
  adb shell input keyevent KEYCODE_WAKEUP; sleep 1; adb shell input tap 392 151; T0=$(date +%s); t(){ d=$(($1-$(date +%s)+T0)); [ $d -gt 0 ] && sleep $d; }; t 2; w 2; t 14; w 14; t 24; w 24; t 40; w 40; look 0; t 56; w 56; t 70; w 70; t 84; w 84; look 1; t 150; w 150; look 2; adb logcat -d -s Chrono:W ActivityManager:W | grep -iE 'chrono|ForegroundService' | tail -5 | cut -c1-240
  adb shell input keyevent KEYCODE_WAKEUP; sleep 3; look 3; adb shell input tap 392 151; sleep 2; adb shell input keyevent KEYCODE_SLEEP; sleep 9; look 4; adb shell input keyevent KEYCODE_WAKEUP; sleep 2; adb shell input tap 392 329; sleep 2; adb shell input keyevent KEYCODE_SLEEP; sleep 9; look 5; row $n 6; adb shell input keyevent KEYCODE_WAKEUP; adb shell settings put system screen_off_timeout 60000; return; }
 [[ $n == chrono* ]] && { adb logcat -d | grep -iE "complication|provider|pixelforge" | grep -viE "chatty|Finsky" | tail -40 | cut -c1-300; adb logcat -c; look(){ adb exec-out screencap -p > shots/k$1.png; }; look 0; adb shell input tap 392 151; sleep 1.5; look 1; sleep 8; look 2; adb shell input tap 392 151; sleep 2; look 3; sleep 3; look 4; adb shell input tap 392 329; sleep 2; look 5; row $n 6
  adb logcat -d | grep -iE "chrono|complication|pixelforge" | grep -viE "chatty|Finsky" | tail -40 | cut -c1-260; adb shell run-as com.ohav.pixelforge cat shared_prefs/chrono.xml 2>&1 | tail -5; return; }
 [[ $n == rate* ]] && { bash $L/rate.sh $n $3; return; }
 # rests: does everything that moved come back to its place, however long the sleep was? One row for every sleep: 1, 3, 5, 8 and 12 seconds after the wake
 [[ $n == rests* ]] && { for z in 5 70; do adb shell input keyevent KEYCODE_SLEEP; sleep $z; adb shell input keyevent KEYCODE_WAKEUP; T0=$(date +%s%3N); k=0; w=""; for t in 1000 3000 5000 8000 12000; do d=$((t-$(date +%s%3N)+T0)); [ $d -gt 0 ] && sleep $(awk "BEGIN{print $d/1000}"); w="$w $(($(date +%s%3N)-T0))"; adb exec-out screencap -p > shots/k$k.png; k=$((k+1)); done; echo "RESTS $n slept $z, looked at$w"; row $n-$z 5; done; return; }
 [[ $n == glide* ]] && { bash $L/glide.sh $n; return; }
 adb shell input keyevent KEYCODE_SLEEP; sleep 6; adb exec-out screencap -p > shots/b.png; adb shell dumpsys power | grep -m1 mWakefulness=
 adb shell screenrecord --time-limit 5 /sdcard/w.mp4 & sleep 1.2; adb shell input keyevent KEYCODE_WAKEUP; wait $!; adb pull -q /sdcard/w.mp4 shots/w.mp4 >/dev/null
 T=(${3//;/ }); N=${#T[@]}; adb shell screenrecord --time-limit $((N*3+2)) /sdcard/t.mp4 & sleep 1.2; for p in "${T[@]}"; do adb shell input tap ${p/,/ }; sleep 2.7; done; wait $!; adb pull -q /sdcard/t.mp4 shots/t.mp4 >/dev/null
 ffmpeg -loglevel error -y -i shots/a.png -i shots/b.png -filter_complex "[0]scale=450:-1[a];[1]scale=450:-1[b];[a][b]hstack" shots/$n.webp; emit shots/$n.webp $n.webp
 # the same face with the wrist turned five ways
 [[ $n == x* ]] && { adb shell settings put global ambient_tilt_to_wake 0; adb shell settings put global ambient_tilt_to_bright 0; k=0; for q in "-4.14:0:8.88" "-2.04:0:9.58" "0:0:9.81" "2.04:0:9.58" "4.14:0:8.88"; do adb emu sensor set acceleration $q > /dev/null; sleep 1; adb shell input keyevent KEYCODE_WAKEUP; sleep 3; adb exec-out screencap -p > shots/k$k.png; k=$((k+1)); done; adb emu sensor set acceleration 0:0:9.81 > /dev/null
  ffmpeg -loglevel error -y -i shots/k0.png -i shots/k1.png -i shots/k2.png -i shots/k3.png -i shots/k4.png -filter_complex "[0]scale=300:-1[a];[1]scale=300:-1[b];[2]scale=300:-1[c];[3]scale=300:-1[d];[4]scale=300:-1[e];[a][b][c][d][e]hstack=5" shots/$n-k.webp; emit shots/$n-k.webp $n-k.webp; }
 [[ $n == x* ]] && { sheet shots/w.mp4 shots/$n-w2.webp 20 10x10 180 && emit shots/$n-w2.webp $n-w2.webp; sheet shots/t.mp4 shots/$n-t2.webp 15 10x6 180 && emit shots/$n-t2.webp $n-t2.webp; }
 sheet shots/w.mp4 shots/$n-w.webp 6 && emit shots/$n-w.webp $n-w.webp; sheet shots/t.mp4 shots/$n-t.webp 4 10x$(((N*3+2)*4/10+1)) 180 && emit shots/$n-t.webp $n-t.webp
 adb logcat -d -t 4000 | grep -iE "watchface.*(error|exception|memory|fail)|WFF.*(error|warn)" | tail -8; adb logcat -d -b all | grep -E "ActivityTaskManager: START|ActivityNotFound|No Activity found|LaunchAction" | tail -6 | cut -c1-300; adb logcat -c; }
# a chronograph is kept by the watch app, which is on every watch before a face comes to it
A=$(find . -name wear-debug.apk | head -1); [ -n "$A" ] && { adb install -r -g $A | tail -1; sleep 3; }
# what a tap on the date can open here
for c in CALENDAR MUSIC MESSAGING; do echo "app $c: $(adb shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.APP_$c | tail -1)"; done
while read -r n gen taps; do [ -z "$n" ] && continue; mkdir -p out/$n; case $gen in py:*) g=${gen#py:}; python3 $L/${g%%:*}.py out/$n $([[ $g == *:* ]] && echo ${g#*:}) || continue;; esac; bash $L/mkface.sh out/$n com.ohav.lab.$n out/$n.apk && adb install -r -g out/$n.apk && film $n com.ohav.lab.$n "${taps:-225,225}" < /dev/null; done < $L/faces.txt
