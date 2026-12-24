# Logs and pictures of every job of an App lab run: tools/local/lab.sh <run> <folder>
R=repos/ohavs/pixel-forge-studio/actions; mkdir -p $2; gh api $R/runs/$1/jobs --jq '.jobs[]|[(.id|tostring),(.name|gsub("[^a-z_]+";"-")),.status,(.conclusion//"-")]|@tsv' | while read id n st c; do echo "$n $st $c"; [ $st = completed ] || continue; mkdir -p $2/$n; gh api $R/jobs/$id/logs > $2/$n/log.txt 2>/dev/null; python3 - $2/$n <<'P'
import sys,base64
o=sys.argv[1];n=None;b=''
for l in open(o+'/log.txt',encoding='utf8',errors='replace'):
    l=l.rstrip('\n').split('Z ',1)[-1]
    if l.startswith('@@FILE '):n=l[7:];b=''
    elif l.startswith('@@END') and n:open(f'{o}/{n}','wb').write(base64.b64decode(b));print(' ',n,end='');n=None
    elif l.startswith('@@ ') and n:b+=l[3:]
print()
P
done
