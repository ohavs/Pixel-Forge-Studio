# Runs on the watch, over the connection that has just installed the app: how often does this watch draw a face?
# It wakes the watch, taps it, and reads the times the screen itself kept: for the face that is on, for the maker's own,
# and for a face with an engine of our own, if the watch lets one run. Then it puts the first face back.
P=com.ohav.pixelforge; D=com.google.android.wearable.app.DEBUG_SURFACE; T=/data/local/tmp/rega-gauge
op(){ am broadcast -a $D --es operation "$@" 2>&1 | grep -v '^Broadcasting' | sed 's/^Broadcast completed: //' | tr '\n' ' '; }
flinger(){ dumpsys SurfaceFlinger --timestats "$@" 2>/dev/null; }
# name of the moment, then every layer that was drawn: pictures shown, and how many milliseconds passed between one and the next
told(){ flinger -dump > $T; awk -v n="$1" '
 function out(){ if(l!="" && t>3){ c++; print "RATE " n " | " l " | " t " pictures, " f " a second | " h } l="";t=0;h="";f="?" }
 /^layerName/{ out(); l=$3 } /^totalFrames/{ if(l!="") t=$3 } /^averageFPS/{ f=$3 }
 /^present(To|2)[Pp]resent histogram/{ g=1; next }
 g{ g=0; k=split($0,a," "); for(i=1;i<=k;i++){ split(a[i],b,"="); if(b[2]+0>0 && l!="") h=h b[1] "x" b[2] " " } }
 END{ out(); if(!c) print "RATE " n " | nothing" }' $T 2>&1 | cut -c1-420 | head -6; }
# the home button opens the list of apps when the face is already there, so the face is asked for by name; only our own face is tapped, others may have a button there
face(){ am start -a android.intent.action.MAIN -c android.intent.category.HOME > /dev/null 2>&1; }
state(){ dumpsys power | grep -m1 -oE 'mWakefulness=[A-Za-z]+'; }
# nothing was drawn: was the watch asleep at all, and what stood on its screen?
why(){ echo "WHY slept $Z | now $(state) | $(dumpsys power | grep -oE 'mStayOn=[a-z]+|mIsPowered=[a-z]+|mPlugType=[0-9]' | tr '\n' ' ')| $(dumpsys activity activities 2>/dev/null | grep -m1 -oE 'ResumedActivity.*' | cut -c1-120) | $(dumpsys window 2>/dev/null | grep -m1 -oE 'mCurrentFocus=.*' | cut -c1-120)"
 dumpsys SurfaceFlinger --list 2>/dev/null | grep -iE 'watchface|wallpaper' | head -3 | cut -c1-140; }
moment(){ input keyevent KEYCODE_WAKEUP; sleep 1; face; sleep 1.5; input keyevent KEYCODE_SLEEP; sleep 2.5; Z=$(state)
 flinger -clear -enable > /dev/null; input keyevent KEYCODE_WAKEUP; sleep 2.2; M=$(told "$1 wake"); echo "$M"; case "$M" in *nothing) why;; esac
 flinger -clear > /dev/null; if [ -n "$2" ]; then input tap $X $Y; sleep 2.2; told "$1 tap"; else sleep 2.2; told "$1 still"; fi; flinger -disable > /dev/null; }
engine(){ am start --activity-clear-task -n $P/.wear.MainActivity --ez engine $1 > /dev/null 2>&1; sleep 2; }
S=$(wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); X=$((${S%x*}/2)); Y=$((${S#*x}*2/5)); B=$(date '+%m-%d %H:%M:%S.000')
echo "WATCH $(getprop ro.product.model) | $(getprop ro.build.display.id) | $S | Android $(getprop ro.build.version.release)"
echo "SCREEN $(dumpsys display 2>/dev/null | grep -oE '(refreshRate|vsyncRate|renderFrameRate|fps)[= ][0-9.]+' | sort | uniq -c | sort -rn | head -5 | tr -s ' \n' ' ')"
for p in $(pm list packages | sed 's/package://' | grep -iE 'watchface.*runtime|runtime.*watchface'); do echo "ENGINE $p $(dumpsys package $p | grep -m1 -oE 'versionName=.*')"; done
OWN=$(cmd package query-services --brief -a android.service.wallpaper.WallpaperService 2>/dev/null | grep / | tr -d ' ' | grep -v 'watchface.runtime')
echo "OWN $(echo "$OWN" | tr '\n' ' ' | cut -c1-1500)"
WAS=$(op current-watchface); ID=$(op current-watchfaceid); echo "NOW $WAS | $ID"
case "$ID" in *$P*) moment face tap;; *) moment face;; esac
# the maker's faces are not made of the open format: how smooth are they?
for c in $(echo "$OWN" | grep -i samsung | grep -iE 'analog|ultra|modular|flow|animal|gradient|digital' | head -2); do R=$(op set-watchface --ecn component $c); echo "SET $c $R"; case "$R" in *result=1*) sleep 3; moment "${c##*.}";; esac; done
engine true; R=$(op set-watchface --ecn component $P/.wear.NativeFace); echo "OURS $R"; sleep 3
logcat -d -T "$B" 2>/dev/null | grep -iE 'WFInfoResolver|Blocked watch face' | tail -3 | cut -c1-220
case "$R" in *result=1*) moment engine tap;; esac; logcat -d -T "$B" -s RegaLab 2>/dev/null | grep native | tail -4 | cut -c20-160
# back to what was there
C=$(echo "$WAS" | grep -oE '[A-Za-z0-9_.]+/[A-Za-z0-9_.$]+' | head -1); F=$(pm list packages | sed 's/package://' | grep -m1 "^$P.watchfacepush"); I=$(echo "$ID" | grep -oE '[a-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+' | head -1)
if [ -n "$C" ]; then echo "BACK $C $(op set-watchface --ecn component $C)"; else for i in $I $F; do R=$(op set-watchface --es watchFaceId $i); echo "BACK $i $R"; case "$R" in *result=1*) break;; esac; done; fi
engine false; face; rm -f $T; echo END
