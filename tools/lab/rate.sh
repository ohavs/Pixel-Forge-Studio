#!/bin/bash
# At what rate does the watch draw each kind of movement? Called by film.sh for faces whose name begins with "rate".
# usage: rate.sh <name> <wake|tap>
n=$1
if [ -z "$TOLD" ]; then adb shell getprop | grep -iE "fps|refresh|frame" | head; adb shell dumpsys display | grep -oE "refreshRate=[0-9.]+|fps=[0-9.]+" | sort | uniq -c | head -4; adb shell device_config list 2>/dev/null | grep -iE "fps|watch_*face|frame_*rate" | head -20; fi
adb shell dumpsys gfxinfo com.google.wear.watchface.runtime reset > /dev/null
adb shell screenrecord --time-limit 4 --bit-rate 4000000 /sdcard/r.mp4 & sleep 1.2; if [ $2 = wake ]; then adb shell input keyevent KEYCODE_SLEEP; sleep .9; adb shell input keyevent KEYCODE_WAKEUP; else adb shell input tap 225 225; fi; wait $!; adb pull -q /sdcard/r.mp4 shots/r.mp4 > /dev/null
ffprobe -v error -select_streams v -show_entries frame=pts_time -of csv=p=0 shots/r.mp4 | tr -d ',' | awk -v n="$n" 'NR>1{d=int(($1-p)*1000+.5);s=s" "d}{p=$1}END{print "VIDEO",n,NR,s}' | cut -c1-600
