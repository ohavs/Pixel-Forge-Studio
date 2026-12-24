# Runs on the watch, over the connection that has just installed the app: how often does this watch draw a face?
# It wakes the watch, taps it, reads the times the screen itself kept, then asks once whether a face with an engine of its own may run.
P=com.ohav.pixelforge; D=com.google.android.wearable.app.DEBUG_SURFACE
op(){ am broadcast -a $D --es operation "$@" 2>&1 | grep -v '^Broadcasting' | tr '\n' ' '; }
flinger(){ dumpsys SurfaceFlinger --timestats "$@" 2>/dev/null; }
# name of the moment, then every layer that was drawn: pictures shown, and how many milliseconds passed between one and the next
told(){ flinger -dump | awk -v n="$1" '
 function out(){ if(l!=""&&t>3) print "RATE " n " | " l " | " t " pictures | " h; l="";t=0;h="" }
 /^layerName/{ out(); l=$3 } /^totalFrames/{ if(l!="") t=$3 }
 /^presentToPresent histogram/{ if((getline x)>0){ k=split(x,a," "); for(i=1;i<=k;i++){ split(a[i],b,"="); if(b[2]+0>0) h=h b[1] "x" b[2] " " } } }
 END{ out() }'; }
moment(){ input keyevent KEYCODE_WAKEUP; sleep 1; input keyevent KEYCODE_HOME; sleep 1.5; input keyevent KEYCODE_SLEEP; sleep 2.5
 flinger -clear -enable > /dev/null; input keyevent KEYCODE_WAKEUP; sleep 2.2; told "$1 wake"
 flinger -clear > /dev/null; input tap $X $Y; sleep 2.2; told "$1 tap"; flinger -disable > /dev/null; }
S=$(wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); X=$((${S%x*}/2)); Y=$((${S#*x}*2/5))
echo "WATCH $(getprop ro.product.model) | $(getprop ro.build.display.id) | $S | Android $(getprop ro.build.version.release)"
echo "SCREEN $(dumpsys display 2>/dev/null | grep -oE '(refreshRate|vsyncRate|renderFrameRate|fps)[= ][0-9.]+' | sort | uniq -c | sort -rn | head -5 | tr -s ' \n' ' ')"
for p in $(pm list packages | sed 's/package://' | grep -iE 'watchface.*runtime|runtime.*watchface'); do echo "ENGINE $p $(dumpsys package $p | grep -m1 -oE 'versionName=.*')"; done
echo "OWN $(cmd package query-services --brief -a android.service.wallpaper.WallpaperService 2>/dev/null | grep / | tr -d ' ' | tr '\n' ' ' | cut -c1-900)"
NOW=$(op current-watchface); echo "NOW $NOW"
moment face
am start -n $P/.wear.MainActivity --ez engine true > /dev/null 2>&1; sleep 2; logcat -c 2>/dev/null
echo "SET $(op set-watchface --ecn component $P/.wear.NativeFace)"; sleep 3
echo "THEN $(op current-watchface)"
logcat -d 2>/dev/null | grep -iE 'WFInfoResolver|Blocked watch face|RegaLab' | tail -4 | cut -c1-220
logcat -d 2>/dev/null | grep -qi 'Blocked watch face' || moment engine
logcat -d -s RegaLab 2>/dev/null | grep native | tail -4 | cut -c20-160
F=$(pm list packages | sed 's/package://' | grep -m1 "^$P.watchfacepush"); [ -n "$F" ] && echo "BACK $(op set-watchface --es watchFaceId $F)"
am start -n $P/.wear.MainActivity --ez engine false > /dev/null 2>&1; sleep 1; input keyevent KEYCODE_HOME; echo END
