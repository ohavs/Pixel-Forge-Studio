#!/bin/bash
# Does a face that moves by its own clock move at every wake, however short the sleep was? Called by film.sh for faces whose name begins with "glide".
n=$1; adb logcat -c
for z in 0.7 2 7 1.2 3 20; do
 adb shell input keyevent KEYCODE_SLEEP; sleep $z; adb shell screenrecord --time-limit 3 --bit-rate 6000000 /sdcard/g.mp4 & sleep 1; adb shell input keyevent KEYCODE_WAKEUP; wait $!; adb pull -q /sdcard/g.mp4 shots/g.mp4 > /dev/null
 ffmpeg -y -v error -i shots/g.mp4 -fps_mode passthrough -vf scale=225:225 -pix_fmt rgb24 -f rawvideo shots/g.raw
 ffprobe -v error -select_streams v -show_entries frame=pts_time -of csv=p=0 shots/g.mp4 | tr -d ',' > shots/g.txt
 python3 - "$n after $z" <<'P'
import sys
b=open('shots/g.raw','rb').read(); t=[float(x) for x in open('shots/g.txt') if x.strip()]; W=225; N=W*W*3; o=[]
for f in range(len(b)//N):
    p=b[f*N:f*N+N]; s=c=0
    for y in range(W):
        for x in range(104,121):
            q=(y*W+x)*3
            if p[q]>200 and p[q+1]>130 and p[q+2]<120: s+=y; c+=1
    o.append(f'{round((t[f]-t[0])*1000)}:{round(s/c*2) if c else "-"}')
print('GLIDE',sys.argv[1],'|',' '.join(o)[:900])
P
done
adb logcat -d -t 3000 | grep -iE "REFERENCE|WFF|expression|watchface.*(error|exception)" | tail -6 | cut -c1-240
