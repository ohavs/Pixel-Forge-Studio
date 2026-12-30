"""Makes the wallpapers: each is a picture for a phone in two layers, so that the clock can stand between them.

usage: make.py photo NAME...            cuts photos (table C)
       make.py drawn FOLDER W H         takes in what noon drew (FOLDER/<scene>-<sky>.all and .over, see README of noon, examples/scene.rs)
       make.py sets FOLDER [NAME...]    takes in what sets/scenes.py and sets/flat.py made (FOLDER/<scene>_<colour>-all.png and -front.png)
       make.py index                    finds the colours of all of them again, and makes the covers of the groups
needs: pip install pymatting opencv-python-headless pillow numpy
folders: SRC holds clones of pop-os/wallpapers (pop), BuddiesOfBudgie/budgie-backgrounds (budgie), elementary/wallpapers (elementary), and the packs of
noon (packs/<name>.pack, branch "backgrounds" there), which already know roughly what stands in front.

A picture is a window of 1600:3120, of which a phone shows the middle 1440; the rest is room for it to move. Nothing is made bigger than it was.
assets/wall/<name>-b.webp   what is behind the clock. Where the front stood it goes on softly, so nothing opens at the edges when the layers move apart
assets/wall/<name>-f.webp   the front, cut to what is there of it
assets/studio/walls/        the same, small, for the gallery, and index.js: where each front stands, and the colours of the picture
"""
import fcntl, glob, io, json, os, struct, sys
import cv2, numpy as np
from PIL import Image

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../'); OUT = R + 'app/src/main/assets/wall/'; APP = R + 'app/src/main/assets/studio/walls/'; SRC = os.environ.get('SRC', R + '../walls-src') + '/'
Image.MAX_IMAGE_PIXELS = None; cv2.setNumThreads(1); HIGH = 3120; SMALL = 330
el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
# name: photo, middle (of its width), top, height (of its height)
C = {
 'valley': ('elementary/Photo of Valley.jpg', .33, 0, 1), 'lake': ('budgie/lake-sherburne.jpg', .36, 0, 1), 'peaks': ('packs/peaks.pack', .30, 0, 1), 'teal': ('packs/teal.pack', .45, 0, 1),
 'tarn': ('pop/sean-afnan-244576.jpg', .60, 0, 1), 'dome': ('elementary/Snow-Capped Mountain.jpg', .53, 0, 1), 'mesa': ('pop/jasper-van-der-meij-97274-edit.jpg', .23, 0, 1),
 'dune': ('budgie/extreme-desert-hike.jpg', .38, 0, 1), 'nightdune': ('pop/jared-evans-119758.jpg', .60, 0, 1), 'canyon': ('pop/jad-limcaco-183877.jpg', .5, 0, 1),
 'steps': ('elementary/A Trail of Footprints In The Sand.jpg', .55, 0, 1), 'earth': ('pop/nasa-53884.jpg', .40, 0, 1), 'moonrise': ('pop/nasa-45068.jpg', .62, 0, 1),
 'fullmoon': ('pop/tim-mccartney-39907.jpg', .505, .1, .8), 'nebula': ('pop/nasa-89127.jpg', .22, 0, 1), 'jelly': ('pop/ng-32703.jpg', .49, 0, 1), 'dahlia': ('elementary/Tj Holowaychuk.jpg', .40, 0, 1),
 'petals': ('elementary/Martin Adams.jpg', .27, 0, 1), 'tulips': ('packs/tulips.pack', .5, 0, 1), 'tea': ('budgie/tea-gardens.jpg', .30, 0, 1), 'wave': ('budgie/ocean-waves.jpg', .8, 0, 1),
 'wren': ('budgie/canyon-wren.jpg', .42, 0, 1), 'otter': ('packs/otter.pack', .37, 0, 1), 'tower': ('elementary/Viktor Forgacs.jpg', .66, 0, 1), 'skyline': ('budgie/singaporean-cityscape.jpg', .70, 0, 1),
 'frames': ('pop/tony-webster-97532.jpg', .5, 0, 1), 'oval': ('budgie/piazza-gae-aulenti.jpg', .42, 0, 1), 'pier': ('elementary/Sunset by the Pier.jpg', .5, 0, 1)}
# where noon cropped the same photo (tools/backgrounds/crop.py there): middle, middle, part of the width
NOON = {'dune': (.5, .46, 1), 'wave': (.5, .5, 1), 'skyline': (.5, .5, 1), 'earth': (.5, .40, 1), 'moonrise': (.5, .42, 1), 'fullmoon': (.49, .50, .62), 'mesa': (.5, .36, 1), 'lake': (.5, .5, 1),
 'jelly': (.5, .5, 1), 'nightdune': (.5, .5, 1), 'nebula': (.5, .5, 1), 'frames': (.5, .6, 1), 'tarn': (.5, .45, 1), 'tea': (.5, .35, 1), 'wren': (.5, .5, 1), 'tower': (.5, .45, 1), 'dahlia': (.5, .5, 1),
 'petals': (.5, .55, 1), 'valley': (.5, .42, 1), 'pier': (.5, .42, 1), 'oval': (.5, .45, 1)}
FOLDERS = {'pop': 'pop/original/', 'budgie': 'budgie/backgrounds/', 'elementary': 'elementary/backgrounds/', 'packs': 'packs/'}
# photos noon does not have: above the first height only sky, below the second only what stands before it
SPLIT = {'dome': (.27, .52), 'canyon': (.2, .36), 'steps': None}
# how far around the first guess the edge is looked for
LOOSE = {'fullmoon': 45, 'pier': 31}

def pack(p):
    b = open(p, 'rb').read(); n = struct.unpack('<3I', b[6:18]); at = 18; o = []
    for k in n: o.append(Image.open(io.BytesIO(b[at:at + k]))); at += k
    return o

def photo(name):
    """The window of the photo, and the first guess of its front, or None."""
    p, cx, top, part = C[name]; d, f = p.split('/', 1); f = SRC + FOLDERS[d] + f; own = f.endswith('.pack'); im = pack(f)[0] if own else Image.open(f)
    W, H = im.size; h = H * part; w = min(W, h * 1600 / 3120); h = w * 3120 / 1600; x = min(max(cx * W - w / 2, 0), W - w); y = min(top * H, H - h); box = [round(v) for v in (x, y, x + w, y + h)]
    if name in SPLIT: return im.convert('RGB').crop(box), None
    m = pack(SRC + 'packs/' + name + '.pack')[2].convert('L')
    if own: return im.convert('RGB').crop(box), m.resize((W, H), Image.LANCZOS).crop(box)
    qx, qy, k = NOON[name]; w = min(W, H * 16 / 9) * k; h = w * 9 / 16; x = int(min(max(qx * W - w / 2, 0), W - w)); y = int(min(max(qy * H - h / 2, 0), H - h))
    a = np.asarray(m.resize((round(w), round(h)), Image.LANCZOS)); h, w = min(a.shape[0], H - y), min(a.shape[1], W - x); full = np.zeros((H, W), 'uint8'); full[y:y + h, x:x + w] = a[:h, :w]
    full[y + h:] = full[y + h - 1]; full[:, :x] = full[:, x:x + 1]; full[:, x + w:] = full[:, x + w - 1:x + w] # beyond the crop the same goes on
    return im.convert('RGB').crop(box), Image.fromarray(full).crop(box)

def sky(I):
    """What is smooth and reaches the top is sky."""
    g = cv2.medianBlur(cv2.cvtColor(I, cv2.COLOR_RGB2GRAY), 21).astype('float32'); r = cv2.GaussianBlur(np.abs(g - cv2.GaussianBlur(g, (0, 0), 4)), (0, 0), 5); _, p = cv2.connectedComponents((r < 1.5).astype('uint8'))
    s = np.isin(p, [i for i in np.unique(p[:4]) if i]).astype('uint8'); f = 1 - cv2.dilate(cv2.morphologyEx(s, cv2.MORPH_CLOSE, el(25)), el(13)); return biggest(f).astype('float32')

def biggest(f): _, p, st, _ = cv2.connectedComponentsWithStats(f); return (p == 1 + st[1:, 4].argmax()).astype('uint8')

def split(I, hi, lo):
    q = cv2.medianBlur(cv2.resize(I, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), 3)[..., ::-1].copy(); H = q.shape[0]; k = np.full(q.shape[:2], cv2.GC_PR_BGD, 'uint8')
    k[int(H * (hi + lo) / 2):] = cv2.GC_PR_FGD; k[:int(H * hi)] = cv2.GC_BGD; k[int(H * lo):] = cv2.GC_FGD
    snow = cv2.morphologyEx((cv2.cvtColor(q, cv2.COLOR_BGR2GRAY) > 150).astype('uint8'), cv2.MORPH_OPEN, el(9)); snow[:int(H * hi)] = 0; k[(snow > 0) & (k != cv2.GC_BGD) & (hi > .25)] = cv2.GC_FGD
    cv2.grabCut(q, k, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    f = 1 - biggest(1 - biggest(((k == 1) | (k == 3)).astype('uint8'))); return cv2.resize(cv2.GaussianBlur(f.astype('float32'), (0, 0), 1), (I.shape[1], I.shape[0]), interpolation=cv2.INTER_CUBIC).clip(0, 1)

def fill(I, a):
    """What is behind goes on under the front, softer the deeper."""
    w = cv2.erode((a < .02).astype('float32'), el(9)); c = I * w[..., None]; got = w[..., None].copy(); out = c.copy(); h, W = w.shape
    for s in (6, 20, 60, 180, 500):
        k = max(1, s // 6); sm = lambda x: cv2.resize(cv2.GaussianBlur(cv2.resize(x, (W // k, h // k), interpolation=cv2.INTER_AREA), (0, 0), s / k), (W, h), interpolation=cv2.INTER_LINEAR)
        d = sm(w)[..., None]; t = np.clip(d * 14, 0, 1) * (1 - got); out += sm(c) / (d + 1e-5) * t; got += t
    return np.clip(out + (1 - got) * (c.sum((0, 1)) / max(1, w.sum())), 0, 1)

# small things in the sky that read as dirt between the digits: middle and half the size, in parts of the width and the height
WIPE = {'teal': (.642, .471, .026)}
def wipe(name, B):
    """The sky beside it is laid over it, as light as the sky is there."""
    if name not in WIPE: return B
    h, w = B.shape[:2]; x, y, r = WIPE[name]; x, y, r = round(x * w), round(y * h), round(r * w); n = r * 2; box = lambda q: B[y - n:y + n, q - n:q + n].astype('float32'); a, b = box(x - n * 2 - 4), box(x + n * 2 + 4)
    d = np.hypot(*np.mgrid[-n:n, -n:n]); k = np.clip((r * 1.35 - d) / (r * .35), 0, 1)[..., None]; t = np.linspace(0, 1, n * 2)[None, :, None]; low = lambda v: cv2.GaussianBlur(v, (0, 0), r / 2); B = B.copy()
    B[y - n:y + n, x - n:x + n] = box(x) * (1 - k) + (low(a) * (1 - t) + low(b) * t + a - low(a)) * k; return B

def cut(name):
    from pymatting import estimate_alpha_cf, estimate_foreground_ml
    im, m = photo(name); H = min(HIGH, im.height); W = round(H * 1600 / 3120); im = im.resize((W, H), Image.LANCZOS); I = np.asarray(im); J = I / 255.
    m = (split(I, *SPLIT[name]) if SPLIT[name] else sky(I)) if m is None else np.asarray(m.resize((W, H), Image.LANCZOS)) / 255.
    r = LOOSE.get(name, 15); fg = cv2.erode((m > .75).astype('uint8'), el(r)); bg = cv2.erode((m < .25).astype('uint8'), el(r)); un = (fg == 0) & (bg == 0); ys = np.where(un)[0]; a = m.astype('float64').copy(); a[fg == 1] = 1; a[bg == 1] = 0; first = max(0, ys.min() - 20)
    for y in range(first, min(H, ys.max() + 20), 650): # in strips, each lying a little over the one before
        e = min(H, y + 730); u = un[y:e]
        if not u.any(): continue
        tri = np.where(fg[y:e] == 1, 1., np.where(bg[y:e] == 1, 0., .5))
        if (tri == 1).any() and (tri == 0).any():
            z = estimate_alpha_cf(J[y:e], tri, laplacian_kwargs={'epsilon': 1e-6}); k = np.ones((e - y, 1))
            if y > first: k[:80, 0] = np.linspace(0, 1, 80)
            a[y:e] = np.where(u, a[y:e] * (1 - k) + z * k, a[y:e])
    a = np.clip((a - .06) / .88, 0, 1)
    if name == 'dune': # sand in the wind: the photo has squares there
        k = np.clip((cv2.GaussianBlur(((a > .02) & (a < .98)).astype('float32'), (0, 0), 16) - .35) * 4, 0, 1); a = a * (1 - k) + cv2.GaussianBlur(a.astype('float32'), (0, 0), 11) * k; J = J * (1 - k[..., None]) + cv2.GaussianBlur(J.astype('float32'), (0, 0), 8) * k[..., None]
    keep(name, estimate_foreground_ml(J, a).astype('float32'), a.astype('float32'), wipe(name, fill(J.astype('float32'), a.astype('float32'))))

def rgba(C, A): return Image.fromarray((np.dstack([C, A]) * 255 + .5).clip(0, 255).astype('uint8'), 'RGBA')

def keep(name, C, A, B):
    """Writes both layers, large and small. A back that is as good at half its size is kept so."""
    os.makedirs(OUT, exist_ok=True); os.makedirs(APP, exist_ok=True); H, W = A.shape; A = np.where(A < .012, 0, A); C = np.where(A[..., None] > 0, C, 0)
    ys, xs = np.where(A > 0); x0, y0, x1, y1 = (xs.min() // 2 * 2, ys.min() // 2 * 2, xs.max() + 1, ys.max() + 1) if len(ys) else (0, 0, 2, 2)
    f = rgba(C, A); f.crop((x0, y0, x1, y1)).save(OUT + name + '-f.webp', 'WEBP', quality=85, alpha_quality=94, method=6)
    half = cv2.resize(B, (W // 2, H // 2), interpolation=cv2.INTER_AREA); off = np.abs(cv2.resize(half, (W, H), interpolation=cv2.INTER_LINEAR) - B).max(2) * (A < .5); soft = np.percentile(off, 99.9) < .02
    Image.fromarray(((half if soft else B) * 255 + .5).clip(0, 255).astype('uint8')).save(OUT + name + '-b.webp', 'WEBP', quality=90 if soft else 86, method=6)
    s = (SMALL, round(SMALL * 3120 / 1600)); q = cv2.resize(np.dstack([C * A[..., None], A]), s, interpolation=cv2.INTER_AREA); q[..., :3] /= np.maximum(q[..., 3:], 1e-4)
    rgba(q[..., :3], q[..., 3]).save(APP + name + '-f.webp', 'WEBP', quality=74, alpha_quality=80, method=6); Image.fromarray((cv2.resize(B, s, interpolation=cv2.INTER_AREA) * 255 + .5).clip(0, 255).astype('uint8')).save(APP + name + '-b.webp', 'WEBP', quality=72, method=6)
    note(name, [round(float(v), 5) for v in (x0 / W, y0 / H, x1 / W, y1 / H)])
    print(name, f'{W}×{H}', 'front', os.path.getsize(OUT + name + '-f.webp') // 1024, 'KB, back', os.path.getsize(OUT + name + '-b.webp') // 1024, 'KB', '(half)' if soft else '', flush=True)

# a drawing that is too crowded for a phone is drawn wider, and this is where its window begins
SHIFT = {'balls': 0}
def drawn(folder, W, H):
    for p in sorted(glob.glob(folder + '/*.all')):
        name = os.path.basename(p)[:-4]; I = np.fromfile(p, 'uint8').reshape(H, W, 4)[..., 2::-1].astype('float32') / 255; v = np.fromfile(p[:-4] + '.over', 'uint8').reshape(H, W, 4).astype('float32') / 255
        x = SHIFT.get(name.split('-')[0], (W - 1600) // 2); I = I[:, x:x + 1600]; v = v[:, x:x + 1600]; A = v[..., 3]; C = v[..., 2::-1] / np.maximum(A[..., None], 1e-3)
        keep(name.replace('-', '_'), C.clip(0, 1), A, fill(I, A))

def sets(folder, *names):
    """Pictures made here, whole and with how much of the front there is at every point. The front is what is left of the whole when the back is taken out of it."""
    for n in names or sorted(os.path.basename(p)[:-8] for p in glob.glob(folder + '/*-all.png')):
        I = cv2.imread(f'{folder}/{n}-all.png', -1)[..., 2::-1].astype('float32') / 65535; q = f'{folder}/{n}-front.png'; A = cv2.imread(q, -1)[..., 3].astype('float32') / 255 if os.path.exists(q) else np.zeros(I.shape[:2], 'float32')
        B = fill(I, A) if A.any() else I; keep(n, np.where(A[..., None] > .02, (I - (1 - A[..., None]) * B) / np.maximum(A[..., None], .02), I).clip(0, 1), A, B)

HEAD = '// The wallpapers: where the front stands (parts of the picture), how light the sky is, from where it covers the whole width, and which colours suit the digits. Made by tools/wall/make.py\nconst WALLF='
def note(*new):
    """Writes one wallpaper into index.js, or with nothing named, all of them again. Several may be at work at once."""
    f = APP + 'index.js'
    with open(APP + '../../../../../../.wall-lock', 'w') as l:
        fcntl.flock(l, fcntl.LOCK_EX); o = json.loads(open(f).read().split('WALLF=')[1].rstrip(';\n')) if os.path.exists(f) else {}
        for n, at in ([new] if new else [(n, e['at']) for n, e in o.items()]): o[n] = {'at': at, **colours(n)}
        open(f, 'w').write(HEAD + json.dumps(dict(sorted(o.items())), separators=(',', ':')).replace('},', '},\n') + ';\n')

def colours(n):
    """Colours for the digits, taken from the picture itself, each light or dark enough to be read on what is behind them. y: how light that is; g: where the front covers all of the screen from side to side, when it stands on the ground: digits can come up from behind it."""
    b = np.asarray(Image.open(APP + n + '-b.webp').convert('RGB')); f = np.asarray(Image.open(APP + n + '-f.webp').convert('RGBA')); H, W = b.shape[:2]; y = float((b[int(H * .1):int(H * .34)] @ [.299, .587, .114]).mean())
    g = ground(n, f[:, :, 3]); full = np.asarray(Image.alpha_composite(Image.fromarray(b).convert('RGBA'), Image.fromarray(f)).convert('RGB').resize((60, 117), Image.BOX)).reshape(-1, 3)
    hsv = cv2.cvtColor(full[None], cv2.COLOR_RGB2HSV)[0].astype('float32'); w = (hsv[:, 1] / 255) ** 1.2 * (hsv[:, 2] / 255) ** .7; hue = hsv[:, 0] * 2; got = []
    for _ in range(4):
        d = np.array([(w * np.exp(-(((hue - h + 180) % 360 - 180) / 14) ** 2)).sum() for h in range(0, 360, 6)]); h = int(d.argmax()) * 6
        if d.max() < len(w) * .004: break
        near = np.abs((hue - h + 180) % 360 - 180); k = w * (near < 16); s = float((hsv[:, 1] * k).sum() / k.sum()) / 255; got.append((h, s)); w = w * (near > 34)
    dark = y > 168; o = []
    for h, s in got: # the same hue, as light or as dark as it has to be
        s = min(1, max(.35, s)); l, c = (.24, .62 * s) if dark else (.80, .92 * s); o.append(hls(h, l, c))
    two = {} if '_' not in n else {'d': ['#%02x%02x%02x' % tuple(int(v) for v in np.median(full.reshape(117, 60, 3)[a:b].reshape(-1, 3), 0)) for a, b in ((12, 40), (78, 112))]} # a drawn one is told from its other colours by its sky and its ground
    return {**two, 'y': round(y), **({'g': g} if g else {}), 'c': o}

def ground(n, a):
    m = a[:, int(a.shape[1] * .05):int(a.shape[1] * .95)] > 150; first = np.where(m.any(0), m.argmax(0), m.shape[0]); y = float(np.quantile(first, .995)) / m.shape[0]
    under = np.arange(m.shape[0])[:, None] >= first[None]; whole = m[under].mean() if under.any() else 0
    if n == 'cliff': y = 1 - 1505 / 3120 * (1 - y)
    return round(y, 3) if whole > .985 and y < .82 else 0

COVERS = {'glass': ('bubbles_bPink', .3), 'build': ('casa_cNoon', .42), 'cloth': ('pleats_pInk', .4), 'cutp': ('ridges_rFire', .38), 'mount': ('valley', .1), 'sand': ('dune', .38), 'space': ('fullmoon', .32), 'alive': ('tulips', .42), 'town': ('skyline', .12), 'drawn': ('hills_hPlum', .1)}
def covers():
    for g, (n, top) in COVERS.items():
        b = Image.open(APP + n + '-b.webp').convert('RGBA'); b.alpha_composite(Image.open(APP + n + '-f.webp').convert('RGBA')); y = int(b.height * top); b.convert('RGB').crop((0, y, b.width, y + b.width)).resize((240, 240), Image.LANCZOS).save(APP + 'g-' + g + '.webp', 'WEBP', quality=80, method=6)

def hls(h, l, s): r = cv2.cvtColor(np.array([[[h, l, s]]], 'float32'), cv2.COLOR_HLS2RGB)[0, 0]; return '#%02x%02x%02x' % tuple(int(round(float(v) * 255)) for v in r.clip(0, 1))

if __name__ == '__main__':
    if sys.argv[1] == 'photo': [cut(n) for n in sys.argv[2:]]
    elif sys.argv[1] == 'drawn': drawn(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
    elif sys.argv[1] == 'sets': sets(*sys.argv[2:])
    else: note(); covers()
