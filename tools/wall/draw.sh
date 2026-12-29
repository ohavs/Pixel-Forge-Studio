#!/bin/bash
# Draws the painted wallpapers with noon and takes them in. usage: draw.sh NOON WORK [PYTHON]
# NOON: a copy of noon, built with: sed -i 's/^\(pub \)\?const WIDE: f32 = [^;]*;/\1const WIDE: f32 = 1600.0 \/ 3120.0;/' src/scene.rs; cargo build --release --example scene
set -e; N=$1; K=$2; PY=${3:-python3}; T=$(dirname "$(readlink -f "$0")")
$PY - "$N" "$K" <<'P'
import sys, os
from PIL import Image
m = Image.open(sys.argv[1] + '/assets/scenes/moon.jpg').convert('L'); os.makedirs(sys.argv[2], exist_ok=True); open(sys.argv[2] + '/moon', 'wb').write(b'%d %d 1\n' % m.size + m.tobytes())
P
draw() { # folder, width, scene:sky,sky…
  local d=$K/$1 w=$2; mkdir -p "$d"; cp "$K/moon" "$d/moon"; shift 2
  for s in "$@"; do for k in $(echo "${s#*:}" | tr , ' '); do "$N/target/release/examples/scene" "${s%%:*}" $w 3120 "$d/${s%%:*}-$k" "$d" "$k" > /dev/null; done; done
  $PY "$T/make.py" drawn "$d" $w 3120; rm -r "$d"
}
draw a 1600 hills:hDawn,hSage,hRust,hNight,hPlum sea:wMoon,wSun,wPearl,wJade &
draw b 1600 clouds:cGold,cRose,cDay,cNight silk:kDeep,kPeach,kPlum,kSand,kMint aurora:aGreen &
draw c 1600 aurora:aViolet,aRed town:tBlue,tDusk,tDawn,tTeal meadow:mPoppy,mLilac,mFresh &
draw d 1600 meadow:mBlue paper:lOcean,lCoral,lForest,lNight neon:gPink,gBlue,gSun &
wait; draw e 2800 balls:bCandy,bIce,bInk,bEarth
