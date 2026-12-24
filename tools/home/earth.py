"""The Earth of the widgets. Makes the two maps (day with clouds, night with city lights) and the studio's sample pictures.
The phone draws the same globe for the real moment: widget/Globe.kt follows globe() below line by line.
usage: earth.py <folder with NASA's earth-blue-marble.jpg, earth-night.jpg, clouds.png (from the three-globe examples)> <out>"""
import numpy as np, sys, os, math, datetime
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

def maps(src, W=2048):
    op = lambda n, m='RGB': np.asarray(Image.open(f'{src}/{n}').convert(m).resize((W, W // 2), Image.LANCZOS), dtype=np.float32) / 255
    d, n, c = op('earth-blue-marble.jpg'), op('earth-night.jpg'), op('clouds.png', 'RGBA')[..., 3]
    r, g, b = d[..., 0], d[..., 1], d[..., 2]
    sea = np.clip((b - np.maximum(r, g) * 1.02) * 14 - .1, 0, 1) * np.clip((.62 - g) * 6, 0, 1)
    d = d ** .92 * 1.08
    d = d * (1 - sea * .55)[..., None] + np.array([.018, .115, .27]) * (sea * .55)[..., None]
    cl = np.clip(c * 1.15 - .04, 0, 1)[..., None]
    day = d * (1 - cl * .94) + np.array([.97, .98, 1.]) * cl * .94
    # the lamps: what is warmer than the blue wash of the map
    lamp = np.clip(n[..., 0] - n[..., 2] * .52 - .02, 0, 1)
    night = n * np.array([.38, .44, .58]) * .62 + np.clip(lamp * 3, 0, 1)[..., None] ** .8 * np.array([1., .77, .46])
    night = night * (1 - cl * .55) + np.array([.012, .018, .03]) * cl
    return np.clip(day, 0, 1), np.clip(night, 0, 1), np.clip(sea * (1 - cl[..., 0] * 1.4), 0, 1)

def sun(t):  # t in UTC -> where on Earth the sun stands overhead (degrees)
    n = (t - datetime.datetime(2000, 1, 1, 12)).total_seconds() / 86400
    g = math.radians((357.528 + .9856003 * n) % 360); q = (280.460 + .9856474 * n) % 360
    l = math.radians(q + 1.915 * math.sin(g) + .020 * math.sin(2 * g)); e = math.radians(23.439)
    dec = math.asin(math.sin(e) * math.sin(l)); ra = math.degrees(math.atan2(math.cos(e) * math.sin(l), math.cos(l)))
    eot = (q - ra + 180) % 360 - 180  # degrees
    return math.degrees(dec), (180 - (t.hour * 15 + t.minute * .25) - eot + 180) % 360 - 180

def globe(day, night, sea, w, h, cx, cy, R, lat0, lon0, slat, slon):
    ss = 1; y, x = np.mgrid[0:h, 0:w].astype(np.float32); u = (x + .5 - cx) / R; v = (cy - y - .5) / R
    rr = np.sqrt(u * u + v * v); z = np.sqrt(np.clip(1 - rr * rr, 0, 1)); la = math.radians(lat0)
    # the point on the ball, turned to the globe's own axes (x to longitude lon0, z to the pole)
    X = z * math.cos(la) - v * math.sin(la); Z = z * math.sin(la) + v * math.cos(la); Y = u
    lat = np.arcsin(np.clip(Z, -1, 1)); lon = np.arctan2(Y, X) + math.radians(lon0)
    a, o = math.radians(slat), math.radians(slon - lon0); S = (math.cos(a) * math.cos(o), math.cos(a) * math.sin(o), math.sin(a))
    up = X * S[0] + Y * S[1] + Z * S[2]                       # height of the sun over that place
    H, W = day.shape[:2]; fx = (lon / (2 * np.pi) + .5) * W - .5; fy = (.5 - lat / np.pi) * H - .5
    def tex(m):
        x0 = np.floor(fx).astype(int); y0 = np.floor(fy).astype(int); tx = fx - x0; ty = fy - y0
        if m.ndim == 3: tx, ty = tx[..., None], ty[..., None]
        g = lambda i, j: m[np.clip(j, 0, H - 1), i % W]
        return (g(x0, y0) * (1 - tx) + g(x0 + 1, y0) * tx) * (1 - ty) + (g(x0, y0 + 1) * (1 - tx) + g(x0 + 1, y0 + 1) * tx) * ty
    D, N, W_ = tex(day), tex(night), tex(sea)
    k = np.clip((up + .10) / .22, 0, 1); k = k * k * (3 - 2 * k)
    light = k * (.30 + .85 * np.sqrt(np.clip(up, 0, 1)))
    warm = np.clip(1 - np.abs(up - .04) / .13, 0, 1)
    c = D * light[..., None] * (1 + warm[..., None] * np.array([.35, -.02, -.30])) + N * (1 - k)[..., None]
    # the sun on the water: half way between the eye and the sun
    la0 = (math.cos(la), 0., math.sin(la)); hx, hy, hz = S[0] + la0[0], S[1], S[2] + la0[2]; hl = math.sqrt(hx * hx + hy * hy + hz * hz) or 1
    sp = np.clip((X * hx + Y * hy + Z * hz) / hl, 0, 1); sp = (sp ** 90 * .55 + sp ** 14 * .10) * W_ * k
    c = c + sp[..., None] * np.array([1., .93, .78])
    # air: thicker towards the edge, blue by day, a last orange line at dusk
    air = np.clip((up + .22) / .5, 0, 1); edge = (1 - z) ** 3; c = c * (1 - edge * .45 * air)[..., None] + (edge * .95 * air)[..., None] * np.array([.36, .62, 1.])
    ball = np.clip((1 - rr) * R + .5, 0, 1)[..., None]
    # outside: the same light at the nearest point of the edge
    q = np.maximum(rr, 1e-6); ex, ey = u / q, v / q; eu = -ey * math.sin(la) * S[0] + ex * S[1] + ey * math.cos(la) * S[2]
    out = np.exp(-np.clip(rr - 1, 0, None) * 26) * np.clip((eu + .30) / .6, 0, 1) * .62
    halo = out[..., None] * np.array([.36, .64, 1.]) 
    return np.clip(c, 0, 1) * ball + halo * (1 - ball), ball[..., 0]

if __name__ == '__main__':
    src, out = sys.argv[1:]; os.makedirs(out, exist_ok=True); day, night, sea = maps(src)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    # the sea travels in the night map's place for alpha: lossy pictures keep it well enough
    im(day).save(f'{out}/earth.webp', 'WEBP', quality=80, method=6); im(np.dstack([night, 1 - sea * .5])).save(f'{out}/lights.webp', 'WEBP', quality=78, alpha_quality=60, method=6, exact=True)
    s = sun(datetime.datetime(2026, 10, 10, 7, 8))
    # as home.js lays them out; the last number is how far south of the viewer the globe's middle is
    for name, (w, h, cx, cy, R, la) in {'r': (450, 450, 225, 225, 223, 9), 's': (450, 450, 225, 500, 330, 45), 'so': (450, 450, 225, 225, 192, 9), 'w': (900, 440, 450, 640, 480, 45), 'wo': (900, 440, 450, 520, 460, 40)}.items():
        g, _ = globe(day, night, sea, w * 2, h * 2, cx * 2, cy * 2, R * 2, 32 - la, 34, *s)
        im(g).resize((int(w * 1.6), int(h * 1.6)), Image.LANCZOS).save(f'{out}/earth-{name}.webp', 'WEBP', quality=84, method=6)
    os.system(f'ls -la {out}/earth* {out}/lights*')
