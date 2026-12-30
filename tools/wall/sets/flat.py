"""The cut-paper sets, and rings of light: drawn point by point, with no light but what is written here. usage: flat.py NAME_COLOUR OUT [PART]"""
import sys
import numpy as np, cv2

W, H = 1600, 3120
lin = lambda h: np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)], 'float32')
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 1e-6, None) ** (1 / 2.4) - .055)
soft = lambda a, s: cv2.GaussianBlur(a, (0, 0), s) if s < 24 else cv2.resize(cv2.GaussianBlur(cv2.resize(a, None, fx=1 / (s // 8), fy=1 / (s // 8), interpolation=cv2.INTER_AREA), (0, 0), s / (s // 8)), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_CUBIC)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t[..., None]

class Sheet:
    """What was laid down so far, and apart from it what lies over the clock. All in light, not in numbers of the screen."""
    def __init__(s, part, ground):
        s.k = part; s.w, s.h = round(W * part), round(H * part); s.y, s.x = np.mgrid[0:s.h, 0:s.w].astype('float32'); s.x = (s.x + .5) / part; s.y = (s.y + .5) / part; s.I = np.broadcast_to(ground if isinstance(ground, np.ndarray) and ground.ndim == 1 else lin(ground), (s.h, s.w, 3)).astype('float32').copy(); s.A = np.zeros((s.h, s.w), 'float32')
    def run(s, stops, t):
        o = np.zeros((*t.shape, 3), 'float32'); q = [(a, lin(c) if isinstance(c, str) else c) for a, c in stops]; o[:] = q[0][1]
        for (a, c), (b, d) in zip(q, q[1:]): o = mix(o, d, step(a, b, t)) if a != q[0][0] else mix(np.broadcast_to(c, o.shape), d, step(a, b, t))
        return o
    def edge(s, d): return np.clip(.5 - d * s.k, 0, 1)
    def shade(s, d, dx, dy, blur, a, tint=(0, 0, 0)):
        """The shadow a sheet of this outline throws on what is under it."""
        m = np.float32([[1, 0, dx * s.k], [0, 1, dy * s.k]]); q = soft(cv2.warpAffine(s.edge(d), m, (s.w, s.h), borderMode=cv2.BORDER_REPLICATE), max(.6, blur * s.k)) * a; s.I = mix(s.I, np.array(tint, 'float32'), q)
    def lay(s, d, colour, front=False):
        a = s.edge(d); s.I = mix(s.I, colour, a); s.A = np.maximum(s.A, a) if front else s.A * (1 - a)
    def lip(s, d, wide, light, a):
        """The cut edge of the sheet, which catches the light."""
        q = s.edge(d) * np.exp(-np.clip(-d, 0, None) / wide) * a; s.I = s.I + q[..., None] * light

def noise(s, scale, seed, oct=1):
    """Smooth hills between -1 and 1."""
    r = np.random.default_rng(seed); o = 0; amp = 1; tot = 0
    for i in range(oct):
        n = r.standard_normal((round(H / scale * 2 ** i) + 6, round(W / scale * 2 ** i) + 6)).astype('float32'); g = cv2.GaussianBlur(n, (0, 0), 1.1); g /= g.std(); m = np.float32([[scale / 2 ** i, 0, -2 * scale / 2 ** i], [0, scale / 2 ** i, -2 * scale / 2 ** i]]); m[:, :2] *= s.k; m[:, 2] *= s.k
        o = o + amp * cv2.warpAffine(g, m, (s.w, s.h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); tot += amp ** 2; amp *= .5
    return o / tot ** .5

def dist(f, s):
    """How far each point is from where f is nothing; under it, less than nothing."""
    gy, gx = np.gradient(f, 1 / s.k); return f / np.maximum(np.hypot(gx, gy), 1e-5)

def fibre(s, a=.012):
    r = np.random.default_rng(5); n = cv2.GaussianBlur(r.standard_normal((s.h, s.w)).astype('float32'), (0, 0), .7); m = soft(r.standard_normal((s.h, s.w)).astype('float32'), 7 * s.k) * 14 * s.k; s.I = np.clip(s.I, 0, None) * (1 + a * (n * 1.4 + m * .5))[..., None]

def ridges(c, part):
    """Hills cut from paper, one sheet before the other, with the light from the upper left."""
    sky, sheets, sun, ink = {
      'rFire': ([(0, '#f2a03c'), (.32, '#f8be62'), (.6, '#fde0a0')], [('#f08a4a', '#f9b87a'), ('#dd5a3a', '#a83a2c'), ('#8a9a6a', '#55703f'), ('#2f6b62', '#17443f'), ('#143038', '#07161c')], '#fff0c0', (.10, .03, .01)),
      'rRose': ([(0, '#5b2a86'), (.32, '#b5468f'), (.6, '#ff8f8a')], [('#ff7d86', '#ffb08e'), ('#ffe6dc', '#c9a5b4'), ('#d98fc0', '#8f55a0'), ('#7b52b8', '#3f2a86'), ('#2b2162', '#0f0a30')], '#ffe3c4', (.05, .01, .08)),
      'rNight': ([(0, '#071433'), (.35, '#14387a'), (.6, '#3f7fc4')], [('#4d92d6', '#8fc4ee'), ('#e6f0fa', '#8fa9c9'), ('#7fb0cf', '#3f7299'), ('#2f6a94', '#123c62'), ('#0e2a4c', '#040d1f')], '#dff0ff', (.0, .01, .05)),
      'rSand': ([(0, '#7cc4cf'), (.32, '#b9e0d8'), (.6, '#f5ead0')], [('#f2c79a', '#ffe2b8'), ('#fff4e2', '#d8bfa0'), ('#e8a878', '#b86c4a'), ('#c26a4a', '#7c3429'), ('#6a2a2a', '#2c0e14')], '#fff6dc', (.12, .05, .03))}[c]
    s = Sheet(part, '#000000'); s.I = s.run(sky, s.y / H * 1.05 + (s.x / W - .5) * .10); g = np.exp(-(((s.x - 1150) / 900) ** 2 + ((s.y - 1250) / 760) ** 2)); s.I = mix(s.I, lin(sun), g * .42)
    X = s.x / W; hump = lambda at, wide, up: up * np.exp(-((X - at) / wide) ** 2)
    d = np.hypot(s.x - 1090, s.y - 1290) - 330; s.shade(d, -14, -16, 46, .22, ink); s.lay(d, s.run([(0, sun), (1, mix(lin(sun), lin(sheets[0][0]), np.float32(.34)))], np.clip((s.y - 960) / 660, 0, 1))); s.lip(d, 5, lin(sun), .3)
    lines = [1500 - hump(.16, .15, 330) - hump(.86, .22, 170) - 24 * np.sin(X * 9 + .6), 1740 - hump(.02, .26, 420) - hump(.60, .13, 120) + 30 * np.sin(X * 7 + 1.), 1930 - hump(.98, .24, 400) + hump(.38, .16, 70) - 30 * np.sin(X * 6.4 + 3.1), 2270 - hump(.22, .24, 260) - 34 * np.sin(X * 7.2 + .5), 2610 - hump(.80, .30, 290) + hump(.10, .2, 60) - 26 * np.sin(X * 8)]
    for i, (e, (hi, lo)) in enumerate(zip(lines, sheets)):
        slope = np.gradient(e, 1 / part, axis=1); d = (e - s.y) / np.sqrt(1 + slope ** 2); deep = np.clip(-d, 0, None); s.shade(d, -26, -30, 70, .34, ink); s.shade(d, -8, -9, 16, .30, ink)
        t = np.clip(deep / (900 - i * 60), 0, 1); body = mix(np.broadcast_to(lin(hi), s.I.shape), lin(lo), t ** .75); lit = np.clip(.5 - slope * .55, 0, 1); body = body * (.80 + .34 * lit)[..., None]; body = mix(body, lin(sun), .22 * max(0, 1 - i * .27) * np.exp(-deep / 190) * step(.3, 1, X)); s.lay(d, body, i >= 1); s.lip(d, 5, lin(sun), .30)
    fibre(s); return s

def contour(c, part):
    """Heights cut out of sheets, sinking one under the other."""
    ground, fam = {'tEarth': ('#15161d', [('#c65a2a', '#8f3a18', '#5c2410', '#3c170b'), ('#4a6696', '#2c4a7c', '#193260', '#0c1c3e'), ('#c49a70', '#9a7350', '#6d5038', '#483426')]), 'tMoss': ('#0f1a17', [('#7fa06a', '#557a4a', '#365834', '#1f3a24'), ('#d9b36a', '#b0873f', '#7f5c26', '#523a17'), ('#4f8f8c', '#2f6a6a', '#1b4a4c', '#0e2e32')]), 'tBerry': ('#1a0f1f', [('#e06a8c', '#b23f68', '#7d2349', '#4e1230'), ('#8a6ae0', '#5f42b4', '#3f2884', '#261657'), ('#ffb08a', '#dd7d5e', '#a9523f', '#743229')]), 'tIce': ('#e9edf2', [('#9fc2e6', '#6f9ccf', '#3f6fae', '#214a86'), ('#ffd0b4', '#f7a583', '#e07a5c', '#b6523e'), ('#c8d8cf', '#9dbaae', '#6f9689', '#476e62')])}[c]
    s = Sheet(part, ground); dark = c != 'tIce'; ink = (.0, .0, .005) if dark else (.10, .12, .2); wob = noise(s, 420, 11) * 92; wobx = noise(s, 460, 23) * 92; x, y = s.x + wobx, s.y + wob
    def blob(l, r=0): # a few round things that flow into one another
        k = 150.; return -k * np.log(sum(np.exp(-(np.hypot((x - a) * q, y - b) - (z - r)) / k) for a, b, z, q in l) + 1e-9)
    groups = [(1, [(800, -60, 380, 1), (1330, 60, 330, 1), (1640, 380, 260, 1)], 3, False, 112), (2, [(-60, 760, 330, 1), (130, 1180, 230, 1)], 2, False, 112), (0, [(1600, 1560, 400, 1), (1380, 1900, 250, 1), (1690, 2200, 330, 1)], 4, True, 104), (1, [(170, 1960, 330, 1), (-40, 2360, 380, 1), (430, 2260, 200, 1)], 4, True, 104), (2, [(760, 2980, 520, 1), (1240, 2820, 260, 1), (320, 3120, 330, 1)], 4, True, 104), (0, [(930, 2180, 120, 1), (820, 2380, 110, 1)], 1, True, 100), (2, [(1010, 1560, 96, 1)], 1, True, 100)]
    for f, l, n, front, gap in groups:
        for i in range(n):
            d = dist(blob(l, i * gap), s); t = lin(fam[f][min(i, 3)]) if f != 0 or front else lin(fam[f][min(i + 2, 3)]); s.shade(d, 12, 20, 30, .42 if dark else .22, ink); body = np.broadcast_to(t, s.I.shape) * (1.10 - .22 * (s.y / H) + .10 * (1 - s.x / W))[..., None]; s.lay(d, body, front); s.lip(d, 4, t + .02, .55)
    fibre(s, .016); return s

def scraps(c, part):
    """Large plain shapes, cut with scissors and laid down."""
    ground, l, ink = {'uPool': ('#f6d9c4', ('#1f7a8c', '#ffb703', '#e4572e', '#2a4494', '#8ecae6', '#c44569'), (.0, .06, .09)), 'uFig': ('#f3e4d0', ('#c23b22', '#f2a65a', '#20396b', '#8fb0a0', '#e9c0b2', '#6d2c3e'), (.16, .08, .04)), 'uLime': ('#c9dc5a', ('#ff6f4f', '#ffd0dc', '#1c4f3f', '#ffffff', '#7a4fd0', '#2e7f6a'), (.05, .10, .0)), 'uInk': ('#191c2b', ('#ff5a4a', '#ffb3a6', '#3f6bff', '#ffd24a', '#8b5cf0', '#2b3350'), (.0, .0, .01))}[c]
    s = Sheet(part, ground); s.I = s.I * (1.06 - .14 * s.y / H)[..., None]; w1, w2 = noise(s, 760, 3) * 74, noise(s, 760, 9) * 74; x, y = s.x + w1, s.y + w2
    def egg(cx, cy, a, b, turn, p=2.2, pinch=0.): u, v = (x - cx) * np.cos(turn) + (y - cy) * np.sin(turn), -(x - cx) * np.sin(turn) + (y - cy) * np.cos(turn); a = a * (1 + pinch * v / b); return dist((np.abs(u / a) ** p + np.abs(v / b) ** p) ** (1 / p) - 1, s)
    P = [(egg(1480, 420, 420, 560, .5, 2.3, .16), l[4], False), (egg(180, 160, 520, 300, -.35, 2.2), l[1], False), (egg(1560, 180, 210, 190, .3), l[5], False), (egg(60, 1700, 330, 520, .22, 2.4, -.14), l[5], True), (egg(1120, 1890, 560, 250, -.42, 2.5, .10), l[2], True), (egg(1560, 2560, 420, 620, .30, 2.3, .16), l[3], True), (egg(420, 2820, 760, 520, .26, 2.35, -.12), l[0], True), (egg(560, 2180, 150, 160, 0), l[1], True), (egg(1150, 2960, 190, 330, .7, 2.2), l[4], True)]
    for d, h, front in P: s.shade(d, 10, 16, 22, .26, ink); s.shade(d, 3, 4, 5, .16, ink); s.lay(d, np.broadcast_to(lin(h), s.I.shape) * (1.05 - .10 * s.y / H)[..., None], front); s.lip(d, 2.5, lin(h) * .5 + .04, .30)
    fibre(s, .02); return s

def wells(c, part):
    """Sheets with holes, each smaller than the one above it, and light at the bottom."""
    cols, glow, ink = {'oSun': (('#ffb45a', '#ff8a3c', '#f2602c', '#d63c2e', '#a82440', '#701a48', '#3a1040'), '#fff0b8', (.10, .0, .03)), 'oSea': (('#d9fff0', '#9beedd', '#53cfcf', '#2a9fbe', '#1b6fa6', '#174884', '#0f2757'), '#ffffff', (.0, .02, .08)), 'oPlum': (('#ffd6e8', '#ffa0cc', '#ee6ab4', '#c244a6', '#8a3098', '#582280', '#2c1458'), '#fff2dc', (.06, .0, .08)), 'oMoss': (('#f6f3c4', '#d8e08a', '#a9c662', '#74a350', '#467c48', '#285a42', '#123833'), '#ffffe0', (.0, .05, .02))}[c]
    s = Sheet(part, '#000000'); r0 = np.hypot((s.x - 830), (s.y - 980) * .92); s.I = mix(np.broadcast_to(lin(cols[0]), s.I.shape), lin(glow), np.exp(-(r0 / 430) ** 2) * .9); th = np.arctan2(s.y - 980, s.x - 830)
    for i, h in enumerate(cols[1:]):
        R = 500 + i * 172 + i * i * 16; a = i * .9; e = R * (1 + .085 * np.sin(3 * th + a) + .055 * np.sin(5 * th - a * 1.7 + 1) + .03 * np.sin(8 * th + a * 2.3)) ; cy = 980 + i * 62; cx = 830 - i * 14 * (-1) ** i; d = dist(e - np.hypot(s.x - cx, (s.y - cy) * (.92 - i * .035)), s); s.shade(d, 16, 34, 62, .46, ink); s.shade(d, 5, 9, 14, .30, ink)
        body = np.broadcast_to(lin(h), s.I.shape) * (1.08 - .20 * s.y / H)[..., None]; s.lay(d, body, False); s.A = np.where(s.y > cy, np.maximum(s.A, s.edge(d)), s.A) if i >= 1 else s.A; s.lip(d, 5, lin(cols[max(0, i - 1)]), .34)
    fibre(s, .014); return s

def halo(c, part):
    """Discs of glass with light running around their rims, each bending what is behind it."""
    sky, discs, rim = {'hPink': ([(0, '#ffe9dc'), (.35, '#ffd3dc'), (.7, '#ddd0ff'), (1, '#d4ecff')], [('#2a3cff', '#3f8cff', '#7ff0e6'), ('#ffb03c', '#ff5a5f', '#c026ff')], ('#ffffff', '#ffe66a', '#ff5ac0', '#7a5cff')), 'hDeep': ([(0, '#050a1e'), (.4, '#0a1a40'), (.75, '#0b2f5c'), (1, '#071022')], [('#0f3fae', '#1f7be0', '#8fe0ff'), ('#10143c', '#2a2fae', '#a05cff')], ('#ffffff', '#8ffff0', '#4aa0ff', '#c07aff')), 'hMint': ([(0, '#fff6e0'), (.4, '#ffe6d2'), (.75, '#dff5ea'), (1, '#f2fff6')], [('#ffb14a', '#ff7a5a', '#ff4f8a'), ('#0b8f86', '#25c79a', '#d8ff8a')], ('#ffffff', '#fff29a', '#ff9ac0', '#4ad8c8'))}[c]
    s = Sheet(part, '#000000'); bg = lambda x, y: s.run(sky, np.clip(y / H + .14 * np.sin(x / W * 3.4 + 1.2), 0, 1)); s.I = bg(s.x, s.y)
    def disc(cx, cy, a, b, turn, cols, front, clear=0., th=1.):
        u, v = (s.x - cx) * np.cos(turn) + (s.y - cy) * np.sin(turn), -(s.x - cx) * np.sin(turn) + (s.y - cy) * np.cos(turn); r = np.hypot(u / a, v / b); d = dist(r - 1, s); q = np.clip(-d, 0, None); wide = min(a, b); s.shade(d, 0, 60, 90, .12, (.05, .0, .15))
        bend = np.exp(-q / (wide * .085)) * wide * .42; nx, ny = np.gradient(d, 1 / part, axis=1), np.gradient(d, 1 / part, axis=0); mx, my = ((s.x - nx * bend) * part - .5).astype('float32'), ((s.y - ny * bend) * part - .5).astype('float32'); behind = cv2.remap(s.I, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        t = np.clip((v / b + 1) / 2, 0, 1); body = s.run([(0, cols[0]), (.45, cols[1]), (1, cols[2])], t + .10 * np.sin(u / a * 2)); inner = step(wide * .05, wide * .20, q); body = mix(behind, body, inner * (1 - clear)); ang = np.arctan2(ny, nx)
        light = .5 + .5 * np.cos(ang * 2 + 1.1 * th); turnc = (ang / (2 * np.pi) * 3 + q / wide * 6) % 1; hue = s.run([(0, rim[0]), (.3, rim[1]), (.55, rim[2]), (.8, rim[3]), (1, rim[0])], turnc)
        body = body + hue * (np.exp(-((q - wide * .045) / (wide * .016)) ** 2) * (.25 + .75 * light) * .9 + np.exp(-((q - wide * .115) / (wide * .05)) ** 2) * .32 * light)[..., None] + np.exp(-q / 5.)[..., None] * (.35 + .65 * light)[..., None] * .8; dark = np.exp(-((q - wide * .075) / (wide * .02)) ** 2) * (1 - light) * .28; body = body * (1 - dark)[..., None]; s.lay(d, np.clip(body, 0, 1.4), front)
    disc(1420, 130, 760, 760, 0, discs[0], False); disc(300, 1010, 560, 560, 0, discs[0][::-1], False, .86, -1); disc(360, 2360, 930, 930, 0, discs[1], True); disc(1370, 1860, 450, 450, 0, discs[1][::-1], True, .62, 2); disc(1330, 2790, 250, 250, 0, discs[0], True, .15, 1)
    return s

if __name__ == '__main__':
    name, out = sys.argv[1:3]; k, _, v = name.partition('_'); part = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; big = 1.5 if part >= 1 else part * 2; s = globals()[k](v, big); w, h = round(W * part), round(H * part)
    I = cv2.resize(srgb(np.clip(s.I, 0, 1)), (w, h), interpolation=cv2.INTER_AREA); I = I + np.random.default_rng(3).normal(0, .0022, I.shape); cv2.imwrite(out + '-all.png', (np.clip(I, 0, 1)[..., ::-1] * 65535 + .5).astype('uint16')); a = cv2.resize(s.A, (w, h), interpolation=cv2.INTER_AREA); cv2.imwrite(out + '-front.png', np.dstack([np.full((h, w, 3), 255, 'uint8'), (np.clip(a, 0, 1) * 255 + .5).astype('uint8')])); print('done', name)
