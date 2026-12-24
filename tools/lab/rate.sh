#!/bin/bash
# At what rate does the watch draw each kind of movement? Called by film.sh for faces whose name begins with "rate".
# usage: rate.sh <name> <wake|tap>
n=$1
if [ -z "$TOLD" ]; then adb shell getprop | grep -iE "fps|refresh|frame" | head; adb shell dumpsys display | grep -oE "refreshRate=[0-9.]+|fps=[0-9.]+" | sort | uniq -c | head -4; adb shell device_config list 2>/dev/null | grep -iE "fps|watch_*face|frame_*rate" | head -20; fi
adb shell dumpsys gfxinfo com.google.wear.watchface.runtime reset > /dev/null
adb shell screenrecord --time-limit 4 --bit-rate 4000000 /sdcard/r.mp4 & sleep 1.2; if [ $2 = wake ]; then adb shell input keyevent KEYCODE_SLEEP; sleep .9; adb shell input keyevent KEYCODE_WAKEUP; else adb shell input tap 225 225; fi; wait $!; adb pull -q /sdcard/r.mp4 shots/r.mp4 > /dev/null
ffprobe -v error -select_streams v -show_entries frame=pts_time -of csv=p=0 shots/r.mp4 | tr -d ',' | awk -v n="$n" 'NR>1{d=int(($1-p)*1000+.5);s=s" "d}{p=$1}END{print "VIDEO",n,NR,s}' | cut -c1-600
# where is the ball in every frame? Tells a film that really moves from a system effect drawn over it.
ffmpeg -y -v error -i shots/r.mp4 -fps_mode passthrough -vf scale=225:225 -pix_fmt rgb24 -f rawvideo shots/r.raw; python3 - "$n" <<'P'
import sys
b=open('shots/r.raw','rb').read(); W=225; N=W*W*3; o=[]
for f in range(len(b)//N):
    p=b[f*N:f*N+N]; s=c=0
    for y in range(0,W):
        r=y*W*3
        for x in range(97,128):
            q=r+x*3
            if p[q]>200 and p[q+1]>130 and p[q+2]<120: s+=y; c+=1
    o.append(str(round(s/c*2)) if c else '-')
print('BALL',sys.argv[1],' '.join(o)[:600])
P
