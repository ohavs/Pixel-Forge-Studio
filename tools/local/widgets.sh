#!/bin/bash
# Every widget of the families, in every shape and stretched, drawn by the studio and by the phone's own code, and compared:
#   tools/local/widgets.sh <folder> [time, 22:10] [weather, 0-3]     ONLY=regex and SHAPES="wide strip" narrow it down
# want/ is the studio, got/ the phone, compare.png the pairs that differ most. Needs what README.md says about WidgetPictureTest.
cd "$(dirname "$0")/../.."; export NODE_PATH=$(npm root -g) AT=${2:-13:47} WX=${3:-1}; O=$(realpath -m "${1:?folder}"); rm -rf "$O/all" "$O/want" "$O/got"; mkdir -p "$O/all" "$O/want" "$O/got"
ids(){ node -e "const s=['fam','post','dot','fold','page','pics','keys','world','music','view','glass','sets','pair','stock','shade','quick','prism'].map(f=>require('fs').readFileSync('app/src/main/assets/studio/'+f+'.js','utf8')).join('\n');for(const m of s.matchAll(/^[a-z]+\('(\w+)','[^']+',\[([^\]]*)\]/gm))if(m[2].includes(\"'$1'\"))console.log('w-'+m[1]);const P=[...s.matchAll(/STOCK\(\{p:'(\w+)'/g)].map(m=>m[1]);for(const m of s.matchAll(/^cast\(p\+'(\w+)',names\[\d+\],\[([^\]]*)\]/gm))if(m[2].includes(\"'$1'\"))for(const p of P)console.log('w-'+p+m[1])" | grep -E "${ONLY:-.}"; }
one(){ local sh=${1%@*} t=$O/t-${1/@/_} l; l=$(ids $sh); [ -z "$l" ] && return; timeout 170 node tools/studio/widgets.cjs "$t" $1 $l > "$t.log" 2>&1 || { echo "== $1"; head -c 600 "$t.log"; }; grep -h ERR "$t.log"
 for d in "$t/$sh"/*; do mv "$d" "$O/all/${sh}_$(basename "$d")"; done; for d in "$t/$sh-want"/*; do mv "$d" "$O/want/${sh}_$(basename "$d")"; done; cp "$t/sky.json" "$O/"; rm -r "$t" "$t.log"; }
n=0; for s in ${SHAPES:-wide square strip mini tall big wide@900x600 square@600x450 strip@900x280 mini@210x280 tall@600x920 big@1200x900}; do one $s & n=$((n+1)); [ $((n%4)) = 0 ] && wait; done; wait; ls "$O/all" | wc -l
widgetIn=$O/all widgetOut=$O/got widgetAt=2026-10-10T$AT ANDROID_HOME=${ANDROID_HOME:-/opt/android-sdk} timeout 580 gradle --offline -q -I tools/local/offline.gradle :app:testDebugUnitTest --rerun --tests '*WidgetPictureTest*' -x :wear:assembleDebug -x :app:prepareCustom_template 2>&1 | grep -vE '^$|warning|_OPTIONS' | cut -c1-300 | tail -30
python3 tools/local/compare.py "$O" "$O/compare.png"
