#!/bin/bash
# Waits for the newest Face lab run of this branch and saves its pictures. usage: fetch.sh <outdir> [run id]
R=repos/ohavs/Pixel-Forge-Studio/actions; O=$1; mkdir -p $O; B=$(git rev-parse --abbrev-ref HEAD)
ID=${2:-$(gh api "$R/runs?branch=$B&per_page=10" --jq '[.workflow_runs[]|select(.name=="Face lab")][0].id')}
J=$(gh api $R/runs/$ID/jobs --jq '.jobs[0].id'); gh api $R/runs/$ID/jobs --jq '.jobs[0]|.status+" "+(.conclusion//"")+" "+([.steps[]|select(.status=="in_progress")|.name]|join(","))'
gh api $R/jobs/$J/logs > $O/log.txt 2>/dev/null || exit 1
python3 - $O <<'P'
import sys,base64,re
o=sys.argv[1];n=None;b=''
for l in open(o+'/log.txt',encoding='utf8',errors='replace'):
    l=l.rstrip('\n').split('Z ',1)[-1]
    if l.startswith('@@FILE '):n=l[7:];b=''
    elif l.startswith('@@END') and n:open(f'{o}/{n}','wb').write(base64.b64decode(b));print(n);n=None
    elif l.startswith('@@ ') and n:b+=l[3:]
P
