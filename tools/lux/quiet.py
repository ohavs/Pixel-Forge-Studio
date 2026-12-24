"""quiet.py <assets/studio> [version]...   the small print of a dial steps aside for the digital time.
Takes the lines under the hands off every photographed dial and saves the bare piece of dial that belongs there: <version>/quiet.webp,
five tilts of the wrist one under the other. Where the pieces lie is written in quiet.json. The app gets it as quiet.js, together with what the time needs to look like a part of that
very watch: its metal, the glow of its lume, the wheel behind its date and what is printed on it. `quiet.py <assets/studio> list` writes only quiet.js."""
import sys, os, json, glob
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); BOXES = json.load(open(f'{HERE}/quiet.json'))
K = 960 / 450; load = lambda f: cv2.imread(f, cv2.IMREAD_COLOR)
def frame(b): return [int(round((v + 225) * K / 2)) * 2 for v in b] # whole pixels of the watch too
def strokes(I, grow):
    """Where the letters are: what stands out of its surroundings in any of the tilts."""
    m = np.zeros(I[0].shape[:2], np.uint8)
    for a in I:
        f = a.astype(np.float32); bg = cv2.medianBlur(a, 31).astype(np.float32); d = np.abs(f - bg).max(2); m |= (d > max(7, .16 * np.percentile(d, 99.5))).astype(np.uint8)
    return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2))
def rows(a, b, pad=10):
    """A dial of straight lines: every row carries on from its left end to its right end."""
    x0, y0, x1, y1 = b; f = a.astype(np.float32); L = f[y0:y1, x0 - pad:x0].mean(1); R = f[y0:y1, x1:x1 + pad].mean(1); t = np.linspace(0, 1, x1 - x0)[None, :, None]; o = a.copy()
    o[y0:y1, x0:x1] = np.clip(L[:, None] * (1 - t) + R[:, None] * t + np.random.default_rng(3).normal(0, .6, (y1 - y0, x1 - x0, 1)), 0, 255); return o
def ring(b, p=9):
    x0, y0, x1, y1 = b; r = np.zeros((960, 960), bool); r[y0 - p:y1 + p, x0 - p:x1 + p] = 1; r[y0:y1, x0:x1] = 0; return np.nonzero(r)
def fine(a): g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32); return g - cv2.GaussianBlur(g, (0, 0), 14)
def lay(I, S, b, light=True):
    """Puts the same piece of S into I, with the light of the place it comes to."""
    x0, y0, x1, y1 = b; w = np.zeros((960, 960), np.float32); w[y0:y1, x0:x1] = 1; w = np.clip((cv2.GaussianBlur(w, (0, 0), 2.2)[..., None] - .5) * 2, 0, 1); m = np.ones((960, 960), np.float32); m[y0 - 2:y1 + 2, x0 - 2:x1 + 2] = 0; out = []
    low = lambda q: cv2.GaussianBlur(q * m[..., None], (0, 0), 26) / np.maximum(cv2.GaussianBlur(m, (0, 0), 26), 1e-4)[..., None]
    Y, X = ring(b)
    for a, s in zip(I, S):
        g = np.clip(fine(a)[Y, X].std() / max(.5, fine(s)[Y, X].std()), .3, 1.4) if light else 1; f = a.astype(np.float32); s = s.astype(np.float32)
        out.append(np.clip(f * (1 - w) + ((s - low(s)) * g + low(f) if light else s) * w, 0, 255).astype(np.uint8))
    return out
def shift(I, b, reach=125):
    """A dial with a pattern: the piece comes from where the pattern looks the same around it."""
    x0, y0, x1, y1 = b; h = fine(I[2]); Y, X = ring(b); best = None
    for dy in range(-reach, 40):
        for dx in range(-reach, reach + 1):
            if x0 + dx < x1 and x1 + dx > x0 and y0 + dy < y1 and y1 + dy > y0 or not clear(x0 + dx, y0 + dy, x1 + dx, y1 + dy): continue
            e = np.abs(h[Y, X] - h[Y + dy, X + dx]).mean()
            if best is None or e < best[0]: best = (e, dx, dy)
    e, dx, dy = best; print('   shift', dx, dy, 'error', round(float(e), 2)); return lay(I, [np.roll(a, (-dy, -dx), (0, 1)) for a in I], b)
def steps(I, b, step, top):
    """A pattern that repeats downwards: every point is the middle one of the same point in the repeats above, letters among them or not."""
    x0, y0, x1, y1 = b; S = []; m = np.ones((960, 960), np.float32); m[y0 - 2:y1 + 2, x0 - 2:x1 + 2] = 0; low = lambda q: cv2.GaussianBlur(q * m[..., None], (0, 0), 26) / np.maximum(cv2.GaussianBlur(m, (0, 0), 26), 1e-4)[..., None]
    for a in I:
        f = a.astype(np.float32); f[:top] = f[top]; r = f / np.maximum(low(f), 1); o = f.copy(); Y = np.arange(y0 - 4, y1 + 4)[:, None] - np.round(np.arange(1, 9)[None] * step).astype(int)
        v = r[np.clip(Y, 0, 959)][:, :, x0 - 4:x1 + 4]; v[(Y < top + 8) | (Y > y0 - 6)] = np.nan; o[y0 - 4:y1 + 4, x0 - 4:x1 + 4] = np.nanmedian(v, 1) * low(f)[y0 - 4:y1 + 4, x0 - 4:x1 + 4]; S.append(np.clip(o, 0, 255).astype(np.uint8))
    return lay(I, S, b, False)
def turned(I, b, span):
    """A dial engraved around its middle: the piece comes from another hour of the same ring."""
    h = fine(I[2]); Y, X = ring(b); best = None; at = lambda a, t: cv2.warpAffine(a, cv2.getRotationMatrix2D((479.5, 479.5), t, 1), (960, 960), flags=cv2.INTER_CUBIC)
    for t in [q for z in span for q in np.arange(z[0], z[1], .1)]:
        e = np.abs(h[Y, X] - at(h, t)[Y, X]).mean()
        if best is None or e < best[0]: best = (e, t)
    print('   turn', round(float(best[1]), 1), 'error', round(float(best[0]), 2)); return lay(I, [at(a, best[1]) for a in I], b)
def glow(g): # the colour most of the lume has: its brightest points are nearly white and thin digits in that colour look grey
    u, n = np.unique(g // 10, axis=0, return_counts=True); m = u[n.argmax()] * 10 + 5; return g[np.abs(g - m).max(1) <= 10].mean(0)
def tones(root):
    from PIL import Image; import colorsys; hx = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in c); V = {}; px = lambda f, m='RGB': np.asarray(Image.open(f).convert(m)).astype(float)
    for at in ('lux', 'house'):
        for q in (p for m in json.loads(open(f'{root}/{at}/index.js').read().split('=', 2)[2].rstrip().rstrip(';')) for p in m['p']):
            d = f"{root}/{at}/{q['dir']}"; main = [h for h in q['hands'] if h['turn'] == 'H'][-1]; a = px(f"{root}/{at}/h/{main['src']}.webp", 'RGBA'); n = main['dirs'] + 1; a = a[:, :a.shape[1] // n * (n - 1)]; m = a[a[..., 3] > 240][:, :3]; l = m.mean(1)
            c = np.median(m[(l >= np.percentile(l, 45)) & (l <= np.percentile(l, 55))], 0); h, sat, _ = colorsys.rgb_to_hsv(*(c / 255)); tone = ('k' if c.mean() < 100 else 's') if sat < .12 or c.max() < 50 else 'b' if .4 < h < .8 else 'g' if h > .09 else 'r' # steel, black, blued, gold, rose gold
            g = px(f'{d}/n.webp').reshape(-1, 3); w = g.mean(1); g = g[w > max(90, np.percentile(w, 97))]; g = glow(g if len(g) else np.zeros((1, 3))); o = [tone, hx(g) if g.mean() > 120 else '#c9d2d8']; D = q.get('date')
            if D: # the wheel: its ink from the strip of dates, its ground from the dial, between the frame and the digits
                s = px(f'{d}/date.webp', 'RGBA'); s = s[s[..., 3] > 200][:, :3]; w = px(f'{d}/d2.webp'); x, y = (225 + D['x']) * K, (225 - D['y']) * K; r = min(D['w'], D['h']) * K * .22; o += [hx(np.median(w[int(y - r):int(y + r), int(x - r):int(x + r)].reshape(-1, 3), 0)), hx(np.median(s, 0))]
            V[q['dir']] = o
    B = {k: [v * 450 / 960 - 225 for v in frame(q['box'])] for k, q in BOXES.items()}
    open(f'{root}/quiet.js', 'w').write('// Written by tools/lux/quiet.py: where the small print of a dial steps aside, and the metal, lume and date wheel of every version\nconst QUIET=' + json.dumps(dict(box=B, tone=V), separators=(',', ':')) + ';\n'); print(len(V), 'versions')
FREE = []
def clear(x0, y0, x1, y1): return any(x0 >= a and y0 >= b and x1 <= c and y1 <= d for a, b, c, d in FREE)
if __name__ == '__main__':
    root = sys.argv[1]; only = sys.argv[2:]; tones(root)
    if only == ['list']: sys.exit()
    for v in sorted(glob.glob(f'{root}/lux/*/d2.webp') + glob.glob(f'{root}/house/*/d2.webp')):
        d = os.path.dirname(v); n = os.path.basename(d); q = BOXES.get(n[:-1])
        if not q or only and n not in only: continue
        b = frame(q['box']); I = [load(f'{d}/d{i}.webp') for i in range(5)]; how = q.get('dial', 'plain'); print(n, how, flush=True)
        if how == 'rows': O = [rows(a, b) for a in I]
        elif how == 'pattern':
            FREE[:] = [frame(r) for r in q['free']]; O = shift(I, b)
        elif how == 'steps': O = steps(I, b, q['step'], frame([0, q['top'], 0, 0])[1])
        elif how == 'turn': c = (b[0] + b[2]) // 2; O = turned(turned(I, [b[0], b[1], c + 2, b[3]], [q['span']]), [c - 2, b[1], b[2], b[3]], [[-q['span'][1], -q['span'][0]]])
        else:
            x0, y0, x1, y1 = b; z = 24; c = [a[y0 - z:y1 + z, x0 - z:x1 + z] for a in I]; m = strokes(c, q.get('grow', 3)); e = np.zeros_like(m); e[z:-z, z:-z] = 1; m &= e; O = []
            if 'disc' in q: X, Y, r = q['disc']; g = np.mgrid[y0 - z:y1 + z, x0 - z:x1 + z]; m &= (np.hypot(g[1] - (X + 225) * K, g[0] - (Y + 225) * K) < r * K).astype(np.uint8)
            for a, s in zip(I, c): o = a.copy(); o[y0 - z:y1 + z, x0 - z:x1 + z] = cv2.inpaint(s, m, 4, cv2.INPAINT_TELEA); O.append(o)
        x0, y0, x1, y1 = b; cv2.imwrite(f'{d}/quiet.webp', np.vstack([o[y0:y1, x0:x1] for o in O]), [cv2.IMWRITE_WEBP_QUALITY, 93])
