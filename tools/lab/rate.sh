#!/bin/bash
# At what rate does the watch draw each kind of movement? Called by film.sh for faces whose name begins with "rate".
# usage: rate.sh <name> <wake|tap>
n=$1; SF="adb shell dumpsys SurfaceFlinger"
one(){ if [ $1 = wake ]; then adb shell input keyevent KEYCODE_SLEEP; sleep 4; else adb shell input keyevent KEYCODE_WAKEUP; sleep 2; fi
 $SF --timestats -disable -clear -enable > /dev/null; [ $1 = wake ] && adb shell input keyevent KEYCODE_WAKEUP || adb shell input tap 225 225; sleep 2.4; $SF --timestats -dump > shots/ts.txt
 L=$($SF --list | grep -iE "watchface|WatchFace" | grep -v Background | tail -1); [ -z "$TOLD" ] && { TOLD=1; $SF --list | grep -iE "face|wear" | head -8; }
 python3 - "$n $1" shots/ts.txt <<'P'
import re, sys
t = open(sys.argv[2], errors='replace').read(); best = None
for b in re.split(r'\n(?=layerName)', t):
    m = re.search(r'layerName = (.*)', b); f = re.search(r'totalFrames = (\d+)', b); p = re.search(r'presentToPresent histogram is as below:\s*\n(.*)', b)
    if m and f and re.search('face', m[1], re.I): best = max(best or (0,), (int(f[1]), m[1][:70], ' '.join(x for x in (p[1] if p else '').split() if not x.endswith('=0'))))
print('RATE', sys.argv[1], best or t[:300])
P
}
one $2; one $2
adb shell screenrecord --time-limit 4 --bit-rate 4000000 /sdcard/r.mp4 & sleep 1.2; if [ $2 = wake ]; then adb shell input keyevent KEYCODE_SLEEP; sleep .9; adb shell input keyevent KEYCODE_WAKEUP; else adb shell input tap 225 225; fi; wait $!; adb pull -q /sdcard/r.mp4 shots/r.mp4 > /dev/null
ffprobe -v error -select_streams v -show_entries frame=pts_time -of csv=p=0 shots/r.mp4 | tr -d ',' | awk -v n="$n" 'NR>1{d=int(($1-p)*1000+.5);s=s" "d}{p=$1}END{print "VIDEO",n,NR,s}' | cut -c1-600
