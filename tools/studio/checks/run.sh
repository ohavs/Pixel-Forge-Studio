#!/bin/bash
# Runs the checks of the studio in a browser, three at a time: tools/studio/checks/run.sh <folder for pictures> [names]
# A check is good when it ends well and prints none of BAD, FAIL, ERR.
cd "$(dirname "$0")"; O=$(realpath -m "${1:?folder}"); shift; export NODE_PATH=$(npm root -g) O; mkdir -p "$O"
one(){ n=$1; a=$O/$n; case $n in ways-*) f=ways; a=${n#ways-};; zones|lux) f=$n; a=$O/$n.png;; hall-small) f=hall; export W=360 H=720; mkdir -p "$a";; *) f=$n; mkdir -p "$a";; esac
 timeout 110 node $f.cjs "$a" > "$O/$n.txt" 2>&1; r=$?; grep -qE 'BAD|FAIL|ERR' "$O/$n.txt" && r=1; [ $r = 0 ] && echo "ok   $n" || { echo "BAD  $n"; grep -E 'BAD|FAIL|ERR' "$O/$n.txt" | head -5 | cut -c1-300; }; return $r; }
export -f one
L=${@:-look touch snap oops edtest cutui bare sheet sheetbusy deckbusy land book full ways-shelf ways-floors ways-wheel names mine hways hall hall-small nav zones lux weight news kb link clock town fresh glide room work digits late folder void put swipe page pics keys world music areas wall pieces own suit air fams place send}
printf '%s\n' $L | grep -vx send | xargs -r -P3 -I{} bash -c 'one {}'
# this one measures time, so it gets the computer to itself
case " $L " in *" send "*) one send;; esac
