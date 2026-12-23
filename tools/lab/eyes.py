"""Link lab's eyes and finger once wireless debugging is on: the watch drops the lab's cable, so the screen is
photographed and touched through the emulator's own console, and read like a person reads it.
usage: eyes.py  -> goes from the wireless debugging page to the pairing code; prints PAIR= PORT= CODE="""
import csv, glob, io, os, re, subprocess, sys, time

OUT = 'out/eyes'
n = 0

def run(*a, **k): return subprocess.run(a, capture_output=True, text=True, timeout=40, **k)
def console(*a): return run('adb', 'emu', *a).stdout

def read(png):
    """Lines of text with their middle: [(text, x, y)]. Read twice, for light words on dark and dark words on light."""
    res = []
    for k, (look_, psm) in enumerate(((',negate', '11'), (",lutyuv=y='if(gt(val,150),255,0)'", '6'))):
        big = f'{png}.{k}.big.png'
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', png, '-vf', 'scale=1816:-1:flags=lanczos,format=gray' + look_, big)
        lines = {}
        for r in csv.DictReader(io.StringIO(run('tesseract', big, '-', '--psm', psm, '-l', 'eng', 'tsv').stdout), delimiter='\t', quoting=csv.QUOTE_NONE):
            if (r.get('text') or '').strip() and float(r['conf']) > 25:
                lines.setdefault((r['block_num'], r['par_num'], r['line_num']), []).append(r)
        for ws in lines.values():
            l = min(int(w['left']) for w in ws); t = min(int(w['top']) for w in ws)
            rr = max(int(w['left']) + int(w['width']) for w in ws); b = max(int(w['top']) + int(w['height']) for w in ws)
            x, y = (l + rr) // 8, (t + b) // 8
            if not any(abs(y - q[2]) < 12 and abs(x - q[1]) < 40 for q in res): res.append((' '.join(w['text'] for w in ws), x, y))
    return sorted(res, key=lambda q: q[2])

def look(name):
    global n
    n += 1
    os.makedirs(OUT, exist_ok=True)
    for f in glob.glob(OUT + '/*.png'): os.remove(f)
    console('screenrecord', 'screenshot', os.path.abspath(OUT)); time.sleep(.6)
    f = max(glob.glob(OUT + '/*.png'), key=os.path.getmtime)
    small = f'{OUT}/{n:02d}-{name}.webp'
    run('ffmpeg', '-loglevel', 'error', '-y', '-i', f, '-vf', 'scale=300:-1', small)
    t = read(f)
    print(f'{n:02d} {name}:', ' | '.join(x[0] for x in t), flush=True)
    return t

def tap(x, y):
    print(f'   tap {x},{y}')
    console('event', 'mouse', str(x), str(y), '0', '1'); time.sleep(.08); console('event', 'mouse', str(x), str(y), '0', '0'); time.sleep(2.5)

def scroll():
    for i in range(9): console('event', 'mouse', '227', str(340 - i * 20), '0', '1')
    time.sleep(.3); console('event', 'mouse', '227', '180', '0', '0'); time.sleep(1.2)

def find(rx, name, tries=5):
    """Scrolls until a line matches and is well inside the round screen."""
    last = None
    for _ in range(tries):
        t = look(name)
        for text, x, y in t:
            if re.search(rx, text, re.I) and 50 < y < 405: return text, x, y
        if [a[0] for a in t] == last: break
        last = [a[0] for a in t]
        scroll()
    return None

def main():
    t = look('switched')
    if any(re.search('allow debugging|this network', x[0], re.I) for x in t):
        box = [x for x in t if re.search('always allow', x[0], re.I)]
        if box: tap(box[0][1], box[0][2])
        b = find(r'^\W*\w?\W*(allow|ok|yes)\W*$', 'allow')
        if b: tap(b[1], b[2])
        else: tap(300, 380)  # a round tick on the right, without words
    port = pair = code = None
    for _ in range(7):
        t = look('page')
        a = [m for x in t for m in re.findall(r'\d+\.\d+\.\d+\.\d+\s*:\s*(\d{4,5})', x[0])]
        if a: port = a[0]
        p = [x for x in t if re.search(r'pair new|pair device', x[0], re.I) and 50 < x[2] < 405]
        if p: tap(p[0][1], p[0][2]); break
        scroll()
    else: return print('no way to the code')
    for _ in range(4):
        t = look('code')
        whole = ' '.join(x[0] for x in t)
        a = re.findall(r'\d+\.\d+\.\d+\.\d+\s*:\s*(\d{4,5})', whole)
        c = re.findall(r'(?<![\d.:])(\d{3}\s?\d{3})(?![\d.:])', re.sub(r'\d+\.\d+\.\d+\.\d+\s*:\s*\d+', ' ', whole))
        if a: pair = a[-1]
        if c: code = c[0].replace(' ', '')
        if pair and (code or re.search('pairing code', whole, re.I)): break  # the exact code comes from the watch's log
        scroll()
    print(f'PAIR={pair or ""}\nPORT={port or ""}\nCODE={code or ""}')

if __name__ == '__main__':
    if len(sys.argv) > 1: print(read(sys.argv[1]))
    else: main()
