"""The pieces of the workshop.
shop.py list                              what there is
shop.py proof <folder> [ids or category:]  quick small pictures in their first materials
shop.py full <folder> [ids or category:]   everything the app needs; what is ready stays
shop.py index <folder>                    the list for the app"""
import sys, os, json, glob; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, 'marks')]
from bench import *; from PIL import ImageDraw; import importlib, cv2
importlib.import_module(os.environ.get('SHOP_LIST', 'elements')); mode = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else '.'; T0 = time.time()
MET = Watch.METALS; CATS = 'plate bezel track hours window sub h m s g sh logo'.split()
def lin(h): return np.array(Watch.lin(h)[:3])
def tone(c):
    """The film curve of the photographs (Khronos PBR neutral), then sRGB."""
    x = c.min(-1, keepdims=True); o = np.where(x < .08, x - 6.25 * x * x, .04); c = c - o; p = c.max(-1, keepdims=True); st = .76; d = .24; n = 1 - d * d / (p + d - st); g = 1 - 1 / (.15 * (p - n) + 1); r = np.clip(np.where(p < st, c, c * n / np.maximum(p, 1e-6) * (1 - g) + n * g), 0, 1)
    return np.where(r <= .0031308, r * 12.92, 1.055 * r ** (1 / 2.4) - .055)
FLAT = dict(l=.03, i=.035)
def colour(p): return np.array(MET.get(p[1]) or lin(p[1])) if p[0] == 'm' else lin(p[1])
def paint(r, i=0):
    """The piece in the materials it was built with."""
    m = r['M'][..., :3]; W = np.concatenate([m, np.clip(1 - m.sum(-1, keepdims=True), 0, 1)], -1); P = r['parts']; C = sum(W[..., j:j + 1] * colour(p) for j, p in enumerate(P)) + 0.; F = sum(W[..., j:j + 1] * FLAT.get(p[0], 0) for j, p in enumerate(P))
    L = r['A'][i] * C + F + (r['S'][i] if r['S'] else 0); return Image.fromarray(np.dstack([(tone(L) * 255 + .5).astype(np.uint8), (np.clip(r['M'][..., 3], 0, 1) * 255 + .5).astype(np.uint8)]), 'RGBA')
def bleed(v, al):
    """Colour runs on a little past the edge, so that squeezing the picture does not darken it."""
    k = (al > .9).astype(np.float32)[..., None]; o = v * k
    for b in (2, 6, 20):
        f = lambda a: cv2.GaussianBlur(a.astype(np.float32), (0, 0), b).reshape(a.shape); n, d = f(v * k), f(k); q = d[..., :1] > 1e-3; add = np.where(q, n / np.maximum(d[..., :1], 1e-3), 0); full = (o.max(2, keepdims=True) > 0) | (k > 0); o = np.where(full, o, add)
    return o
def strip(L, al, path, q):
    c = [bleed(enc(a), al) for a in L]; Image.fromarray((np.concatenate(c, 1) * 255 + .5).astype(np.uint8), 'RGB').save(path, 'WEBP', quality=q, method=6)
def make(e, N, quick):
    w = Bench(N); e['f'](w)
    if 'piece' not in w.groups: w.keep(lambda q: True, e.get('group', 'dial'))
    box = e.get('box') or w.frame(); hand = 'group' in e
    if e.get('around'): w.around(e['r'])
    poses = ([dict(turn=i * 15, card=1) for i in range(24)] if hand else [dict(tilt=TILTS[i]) for i in (2, 0, 1, 3, 4)])[:1 if quick or e.get('still') else None]
    r = w.piece(f'{out}/_{e["id"]}.exr', box, poses=poses, first=24 if quick or hand else 48, rest=16); r['box'] = box; return r
def full(e):
    d = f'{out}/{e["id"]}'; os.makedirs(d, exist_ok=True); hand = 'group' in e; k = e.get('q', 1); r = make(e, round(960 * k), 0); al = r['M'][..., 3]; A, S = r['A'], r['S']; q = e.get('w', 88)
    if hand: strip(A, al, f'{d}/a.webp', 90)
    else:
        strip(A[:1], al, f'{d}/a0.webp', q)
        if len(A) > 1: strip(A[1:], al, f'{d}/a1.webp', q - 6)
    bright = bool(S) and max(s.max() for s in S) > .02
    if bright:
        if hand: strip(S, al, f'{d}/s.webp', 86)
        else:
            strip(S[:1], al, f'{d}/s0.webp', q)
            if len(S) > 1: strip(S[1:], al, f'{d}/s1.webp', q - 6)
    Image.fromarray((np.clip(r['M'], 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{d}/m.webp', 'WEBP', lossless=True, method=6, exact=True)
    if r['E'] is not None: Image.fromarray((np.clip(r['E'], 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8), 'L').convert('RGB').save(f'{d}/e.webp', 'WEBP', quality=84, method=6)
    p = paint(r); s = 168 / max(p.size); p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS).save(f'{d}/t.webp', 'WEBP', quality=86, method=6)
    json.dump(dict(id=e['id'], c=e['c'], n=e['n'], r=e['r'], box=r['box'], p=[list(x) for x in r['parts']], k=len(A), **dict(s=1) if bright else {}, **dict(e=1) if r['E'] is not None else {}, **e.get('o', {})), open(f'{d}/info.json', 'w'), ensure_ascii=False)
def marks(e):
    """Where the mark of every hour really is, [left, bottom, right, top]: a window or a small dial that covers it takes it away."""
    al = np.asarray(Image.open(f'{out}/{e["id"]}/m.webp'))[..., 3] > 90; h, w = al.shape; x0, y0, x1, y1 = e['box']; x = x0 + (np.arange(w) + .5) * (x1 - x0) / w; y = y1 - (np.arange(h) + .5) * (y1 - y0) / h; X, Y = np.meshgrid(x, y); H = np.round(np.degrees(np.arctan2(X, Y)) / 30).astype(int) % 12; o = []
    for i in range(12):
        k = al & (H == i); o.append([round(float(v), 1) for v in (X[k].min(), Y[k].min(), X[k].max(), Y[k].max())] if k.any() else 0)
    return o
def index():
    L = [json.load(open(f'{out}/{i}/info.json')) for i in CAT if os.path.exists(f'{out}/{i}/info.json')]
    for e in L:
        if e['c'] == 'hours': e['hb'] = marks(e)
    open(f'{out}/index.js', 'w').write('globalThis.SHOP_DATA=' + json.dumps(L, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(len(L), 'pieces', round(sum(os.path.getsize(f) for f in glob.glob(f'{out}/*/*.webp')) / 1e6, 1), 'MB')
if __name__ == '__main__':
    want = [i for a in sys.argv[3:] for i in ([k for k, e in CAT.items() if e['c'] == a[:-1]] if a.endswith(':') else [a])] or list(CAT)
    if mode == 'list': print(len(CAT)); [print(c, ' '.join(k for k, e in CAT.items() if e['c'] == c)) for c in CATS]
    elif mode == 'index': index()
    else:
        os.makedirs(out, exist_ok=True)
        for i in want:
            if mode == 'full' and os.path.exists(f'{out}/{i}/info.json'): continue
            t = time.time()
            try:
                if mode == 'full': full(CAT[i])
                else: r = make(CAT[i], 480, 1); paint(r).save(f'{out}/{i}.png'); print(i, r['box'], r['parts'], end=' ')
                print(i, round(time.time() - t), flush=True)
            except Exception as x: import traceback; print('FAIL', i, repr(x)[:200], traceback.format_exc()[-400:], flush=True)
