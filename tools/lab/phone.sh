#!/bin/bash
# Runs on CI next to a booted phone emulator: installs the debug app and drives it (tools/lab/phone.cjs).
set -x; mkdir -p shots; P=com.ohav.pixelforge
date; emit(){ python3 -c "
import sys,base64
b=base64.b64encode(open(sys.argv[1],'rb').read()).decode()
print('@@FILE '+sys.argv[2]); [print('@@ '+b[i:i+3000]) for i in range(0,len(b),3000)]; print('@@END')" "$1" "$2"; }
adb shell settings put global window_animation_scale 1; adb shell settings put secure doze_always_on 0; adb shell svc power stayon true; adb shell input keyevent 82
adb install -r -g app/build/outputs/apk/debug/app-debug.apk || exit 1
adb shell pm revoke $P android.permission.ACCESS_COARSE_LOCATION
adb logcat -c
timeout 20 adb shell screenrecord --time-limit 7 /sdcard/open.mp4 & sleep 1; timeout 30 adb shell am start -W -n $P/.MainActivity | grep -E "Time|Status"; wait $!
adb pull -q /sdcard/open.mp4 shots/ > /dev/null; ffmpeg -loglevel error -y -i shots/open.mp4 -vf "fps=5,scale=180:-1,tile=10x3" -frames:v 1 -q:v 70 shots/open.webp && emit shots/open.webp open.webp
timeout 330 node tools/lab/phone.cjs; R=$?; date
for f in shots/s-*.png; do n=$(basename $f .png); ffmpeg -loglevel error -y -i $f -vf scale=540:-1 -q:v 75 shots/$n.webp && emit shots/$n.webp $n.webp; done
[ -f shots/face.apk ] && emit shots/face.apk face.apk
adb devices; free -m | head -2; tail -3 emu.log; timeout 20 adb logcat -d | grep -E "AndroidRuntime|FATAL|chromium.*(ERROR|Uncaught)|$P.*(Exception|Error)" | tail -40
exit $R
