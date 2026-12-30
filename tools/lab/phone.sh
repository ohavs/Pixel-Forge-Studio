#!/bin/bash
# Runs on CI next to a booted phone emulator: installs the debug app and drives it (tools/lab/phone.cjs).
set -x; mkdir -p shots; P=com.ohav.pixelforge
date; emit(){ python3 -c "
import sys,base64
b=base64.b64encode(open(sys.argv[1],'rb').read()).decode()
print('@@FILE '+sys.argv[2]); [print('@@ '+b[i:i+3000]) for i in range(0,len(b),3000)]; print('@@END')" "$1" "$2"; }
adb shell settings put global window_animation_scale 1; adb shell settings put secure doze_always_on 0; adb shell svc power stayon true; adb shell input keyevent 82
adb root; sleep 3; adb wait-for-device; adb install -r -g apks/app-debug.apk || exit 1 # built like the release, so its files take root to read
# a cold emulator stalls the very first opening in about one tour of three, long enough for the system to close the app. Nothing can be asked of it then:
# say where its main thread stood, and open it again before anything is measured
awake(){ local n; for n in 1 2; do adb logcat -d -v time | grep -q "ANR in $P" || return 0
  echo "== closed as not responding, opening $n"; T=$(adb shell ls -t /data/anr | head -1 | tr -d '\r'); adb shell cat /data/anr/$T | tr -d '\r' > anr.txt; grep -m1 -E "^Subject" anr.txt | cut -c1-240; grep -m1 -A45 '^"main"' anr.txt | grep -E '^"main"|^  at |^  native|state=|utm=' | cut -c1-170 | head -44; grep -m1 -A40 '^"RenderThread"' anr.txt | grep -E '^"Render|^  native|state=' | cut -c1-170 | head -24; grep -m1 -A12 "CPU usage from" anr.txt | cut -c1-140
  adb shell am force-stop $P; adb logcat -c; if [ -n "$LC" ]; then kill $LC; timeout 2600 adb logcat -v time > logcat.txt & LC=$!; fi
  adb shell am start -W -n $P/.MainActivity | grep -E "Time|Status"; sleep 14; done; }
# the recorder a touch on the lock screen speaks to
bash tools/lab/voice.sh voice.apk > /dev/null 2> voice.log && adb install -r voice.apk || { echo 'no recorder'; tail -5 voice.log; }
# three pictures in the gallery
adb shell mkdir -p /sdcard/DCIM/Camera; for n in 1 2 3; do ffmpeg -loglevel error -y -i app/src/main/assets/studio/photos/s$n.webp p$n.jpg; adb push -q p$n.jpg /sdcard/DCIM/Camera/p$n.jpg; done; adb shell content call --uri content://media --method scan_volume --arg external_primary > /dev/null
if [ -n "$SCRIPT" ]; then [[ "$SCRIPT" =~ ^[a-z]+\.cjs$ ]] || exit 1; adb shell settings put global hide_error_dialogs 1; adb shell input keyevent KEYCODE_HOME; sleep 12; adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep Status; sleep 14; awake; timeout 1000 node tools/lab/$SCRIPT; R=$?; for f in shots/s-*.png; do [ -f "$f" ] || continue; n=$(basename $f .png); ffmpeg -loglevel error -y -i $f -vf scale=540:-1 -q:v 75 shots/$n.webp && emit shots/$n.webp $n.webp; done; exit $R; fi
adb shell pm revoke $P android.permission.ACCESS_COARSE_LOCATION
# a place for the weather
adb shell cmd location set-location-enabled true; adb shell appops set shell android:mock_location allow; adb shell cmd location providers add-test-provider network; adb shell cmd location providers set-test-provider-enabled network true; adb shell cmd location providers set-test-provider-location network --location 52.5,13.4
# and an evening in the calendar
adb shell "content insert --uri 'content://com.android.calendar/calendars?caller_is_syncadapter=true&account_name=lab&account_type=LOCAL' --bind account_name:s:lab --bind account_type:s:LOCAL --bind name:s:lab --bind calendar_displayName:s:Lab --bind calendar_access_level:i:700 --bind ownerAccount:s:lab --bind visible:i:1 --bind sync_events:i:1"
CAL=$(adb shell content query --uri content://com.android.calendar/calendars --projection _id | grep -o '_id=[0-9]*' | tail -1 | cut -d= -f2); NOW=$(adb shell date +%s | tr -d '\r')
adb shell "content insert --uri content://com.android.calendar/events --bind calendar_id:i:${CAL:-1} --bind title:s:'ארוחת ערב אצל ההורים' --bind eventLocation:s:חיפה --bind dtstart:l:$((NOW + 8100))000 --bind dtend:l:$((NOW + 15300))000 --bind eventTimezone:s:UTC"
adb shell settings put global hide_error_dialogs 1; adb shell input keyevent KEYCODE_HOME; sleep 15; adb logcat -c; timeout 2600 adb logcat -v time > logcat.txt & LC=$!
timeout 20 adb shell screenrecord --time-limit 7 /sdcard/open.mp4 & SR=$!; sleep 1; timeout 30 adb shell am start -W -n $P/.MainActivity | grep -E "Time|Status"; wait $SR
adb pull -q /sdcard/open.mp4 shots/ > /dev/null; ffmpeg -loglevel error -y -i shots/open.mp4 -vf "fps=5,scale=180:-1,tile=10x3" -frames:v 1 -q:v 70 shots/open.webp && emit shots/open.webp open.webp
sleep 10; awake
timeout 1080 node tools/lab/phone.cjs; R=$?; date
# closed in the middle of the tour: once more from the start
if [ $R != 0 ] && [ $R != 9 ] && grep -q "ANR in $P" logcat.txt; then echo "== closed as not responding, opening again"; adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep -E "Time|Status"; sleep 4; timeout 1080 node tools/lab/phone.cjs; R=$?; echo "== second opening: $R"; fi
if [ $R = 9 ]; then # the page did not answer at all: the system's view of it, and whether a second opening does the same
  adb exec-out screencap -p > shots/s-stuck.png; adb shell top -b -n1 -m 14 | cut -c1-150
  for p in $(adb shell ps -A | grep -E "sandboxed_process|$P" | awk '{print $2}'); do echo "== $p $(adb shell cat /proc/$p/cmdline | tr '\0' ' ' | cut -c1-90)"; adb shell cat /proc/$p/oom_score_adj; timeout 20 adb shell debuggerd -b $p | grep -A14 -E "CrRendererMain|CrGpuMain|RenderThread|\"$P|name: .*pixelforge" | cut -c1-160 | head -70; done
  adb shell am force-stop $P; sleep 2; adb shell am start -W -n $P/.MainActivity | grep Status; sleep 6; timeout 560 node tools/lab/phone.cjs; R=$?; echo "== second opening: $R"
fi
[ $R = 9 ] || timeout 150 node tools/lab/news.cjs tour || R=1
# the release itself, as a phone gets it: shrunk, arm code only
adb uninstall $P > /dev/null; adb install -g --abi arm64-v8a apks/app-release.apk || R=1; adb logcat -c
adb shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER $P | tail -1; adb shell am start -W -n $P/.Rega | grep -E "Status|TotalTime" || R=1; sleep 9; # the way the home screen opens it
adb shell input keyevent KEYCODE_HOME; sleep 2; adb shell input swipe 540 1700 540 500 200; sleep 3; adb exec-out screencap -p > shots/s-apps.png; adb shell am start -n $P/.Rega; sleep 3; adb exec-out screencap -p > shots/s-release.png
adb shell pidof $P > /dev/null && echo "release: running" || { echo "release: DIED"; R=1; }; adb logcat -d | grep -E "FATAL|AndroidRuntime|UnsatisfiedLink" | head
for f in shots/s-*.png; do n=$(basename $f .png); ffmpeg -loglevel error -y -i $f -vf scale=540:-1 -q:v 75 shots/$n.webp && emit shots/$n.webp $n.webp; done
ls -la shots/face-*
adb devices; free -m | head -2; tail -25 emu.log; sudo dmesg | tail -5; pgrep -a qemu | cut -c1-80; kill $LC
echo "== who closed what"; grep -E "ActivityManager.*(Killing|has died|Force stopping|ANR in)|ANR in|Fatal signal|installPackage|PackageManager.*webview|am_kill|am_proc_died" logcat.txt | grep -E "$P|webview|ANR|Fatal" | tail -30 | cut -c1-260; echo "== the app and the system"; grep -E "AndroidRuntime|FATAL|chromium|crash_dump|DEBUG  |lowmemorykiller|$P.*(Exception|Error)|SwiftShader|SurfaceFlinger.*(E/|died)" logcat.txt | tail -60 | cut -c1-260; echo "== last lines"; tail -12 logcat.txt | cut -c1-220
exit $R
