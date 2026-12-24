"""Does a finished APK hold every picture its watches ask for? usage: packed.py <rega.apk>  (the names come from the index inside the APK)"""
import json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1]); names = set(z.namelist()); base = 'assets/studio/lux/'
if base + 'index.js' not in names: print('no photographed watches inside'); sys.exit(0)
t = z.read(base + 'index.js').decode(); data = json.loads(t[t.index('=[') + 1:].rstrip().rstrip(';')); need = {}
for d in data:
    for p in d['p']:
        want = [f"{p['dir']}/{x}.webp" for x in ('d0', 'd1', 'd2', 'd3', 'd4', 'n', 'p', 's', 't')] + [f"h/{h['src']}{e}.webp" for h in p['hands'] for e in (('', '-s') if h['dirs'] > 1 else ('',))]
        want += [f"{p['dir']}/{x}.webp" for x in ('date', 'day') if p.get(x)] + [f"{p['dir']}/{q['key']}.webp" for q in p.get('spr') or []]
        for w in want: need.setdefault(w, d.get('n', '?'))
gone = sorted(w for w in need if base + w not in names or z.getinfo(base + w).file_size == 0)
print(sum(len(d['p']) for d in data), 'watches,', len(need), 'pictures, missing', len(gone), gone[:8]); sys.exit(1 if gone else 0)
