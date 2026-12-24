"""A needle meter for the battery, like the ones on an old amplifier: a lit dial behind glass, a real needle, a moulded frame.
Three layers: the dial, the needle (upright, around its pivot) and the frame that hides the pivot.
usage: meter.py quick|full <out> [colour ...]"""
import sys, os, json
os.environ['LUX_FONTS'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/src/main/assets/studio/ttf')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lux'))
from parts import *

#            dial colours in the lamp's light (centre, edge)       print        low zone      needle          frame
COLOURS = [dict(n='Studio', lamp=('#ffe9b0', '#d99a45'), ink='#1c130a', low='#c22a14', needle='#17120d', body='#1a1b1d'),
           dict(n='Blue', lamp=('#37aef5', '#052a63'), ink='#eaf8ff', low='#ff5a4a', needle='#ff7a2e', body='#101114'),
           dict(n='Emerald', lamp=('#3fd295', '#06382b'), ink='#effff6', low='#ffb03a', needle='#fff3dc', body='#17181a')]
# size, pivot from the top left corner, radius of the scale, half of the swing in degrees, size of the numbers
FACES = dict(w=dict(size=(900, 440), pivot=(450, 560), r=392, a=44, z=46, t=(30, 17)), s=dict(size=(450, 450), pivot=(225, 376), r=204, a=40, z=31, t=(21, 12)))

def main():
    mode, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True); tmp = out + '/_m.png'; info = {}
    for i, c in enumerate(COLOURS):
        if only and str(i) not in only: continue
        for key, B in FACES.items():
            W, H = B['size']; px, py = B['pivot'][0] - W / 2, H / 2 - B['pivot'][1]; R, SW = B['r'], B['a']; w = Watch(960); w.cam.data.ortho_scale = max(W, H) * U
            q = 1.6 if mode == 'full' else 1; r = w.sc.render; r.resolution_x, r.resolution_y = int(W * q), int(H * q); rad = 54; m = 22
            win = rrect(W - 2 * m, H - 2 * m, rad); ang = lambda v: (v / 100 * 2 - 1) * SW; on = lambda g, rr, v: AF.translate(at(g, rr, ang(v)), px, py)
            # the dial: a sheet of paper lit from behind by two lamps, its print standing in front of the light
            w.solid(win.buffer(6), -30, 1, w.printed('#808080'))
            ink, low = w.printed(c['ink']), w.printed(c['low'])
            band = lambda r0, a0, a1, wd: AF.translate(arc_line(r0, ang(a0), ang(a1), wd), px, py)
            L5, L1 = B['t']; n = font('outfit4')
            w.solid(join([band(R, 20, 100, 5)] + [on(box(-3.2, 0, 3.2, L5), R, v) for v in range(20, 101, 20)] + [on(box(-1.6, 0, 1.6, L1), R, v) for v in range(25, 100, 5) if v % 20] + [on(text(str(v), B['z'], n, 0, 0, .01), R + L5 + B['z'] * .85, v) for v in range(20, 101, 20)]), -29, .3, ink)
            w.solid(join([band(R + 7, 0, 19.2, 19), on(text('0', B['z'], n, 0, 0), R + L5 + B['z'] * .85, 0)]), -29, .3, low)
            w.show('dial'); w.light(); D = np.asarray(w.shot(tmp, samples=16 if mode == 'quick' else 48).convert('RGB'), dtype=np.float32) / 255
            # print or paper? the paper is the only plain grey; the lamps do the rest
            h_, w_ = D.shape[:2]; y, x = np.mgrid[0:h_, 0:w_] / q; g = lambda cx, cy, s: np.exp(-(((x - cx) / s) ** 2 + ((y - cy) / (s * .8)) ** 2))
            lamp = (g(W * .24, H * .92, W * .42) + g(W * .76, H * .92, W * .42) + .55 * g(W * .5, H * .35, W * .5))[..., None]; lamp = (lamp / lamp.max()) ** 1.5
            C1, C0 = (np.array([int(k[j:j + 2], 16) / 255 for j in (1, 3, 5)]) for k in c['lamp']); paper = C0 + (C1 - C0) * lamp
            cool = lambda k: np.array([int(k[j:j + 2], 16) / 255 for j in (1, 3, 5)]); grey = D[int(h_ * .7), int(w_ * .5)]; isink = np.clip(np.abs(D - grey).max(-1, keepdims=True) * 4.5, 0, 1)
            pr = D * (.82 + .3 * lamp); im = paper * (1 - isink) + pr * isink; grain = np.random.default_rng(3).normal(0, .006, (h_, w_, 1)); im = im + grain
            # the frame throws its shadow on the paper
            d = np.minimum(np.minimum(x - m, W - m - x), np.minimum(y - m, H - m - y)); im = im * (1 - .55 * np.exp(-np.clip(np.minimum(y - m, (x - m) * 1.6), 0, None) / 11) - .25 * np.exp(-np.clip(d, 0, None) / 7))[..., None]
            Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/meter{i}{key}.' + ('png' if mode == 'quick' else 'webp'), **({} if mode == 'quick' else dict(quality=88, method=6)))
            # the needle, upright; its pivot stands in the middle of the picture
            tip = R + L5 * .55; w.on('N', 'x'); k = 2.9 if key == 'w' else 2.4; off = tip / 2
            w.solid(poly((-k, -off + 14), (k, -off + 14), (k * .62, -off + tip), (-k * .62, -off + tip)), 6, 2.4, w.lacquer(c['needle'], .3, .8), .7)
            w.show('N'); w.cam.data.ortho_scale = (tip + 20) * U; r.resolution_x = r.resolution_y = int((tip + 20) * q); N = w.shot(tmp, samples=24).convert('RGBA'); s = N.width / (tip + 20); hw = 10; N = N.crop((int(N.width / 2 - hw * s), 0, int(N.width / 2 + hw * s), N.height))
            box_ = [-hw, off - (tip + 20) / 2, hw, off + (tip + 20) / 2]; g_ = 14; sh = Image.new('RGBA', (N.width + int(2 * g_ * s), N.height + int(2 * g_ * s))); sh.paste(N, (int(g_ * s), int(g_ * s))); a = sh.split()[3].filter(ImageFilter.GaussianBlur(5 * s)).point(lambda v: v * .55); sh = Image.new('RGBA', sh.size, (0, 0, 0, 0)); sh.putalpha(a)
            two = Image.new('RGBA', (N.width * 2, N.height)); two.paste(N, (0, 0)); two.save(f'{out}/meter{i}{key}n.webp', 'WEBP', quality=92, alpha_quality=95, method=6); sh.resize((sh.width // 2, sh.height // 2), Image.LANCZOS).save(f'{out}/meter{i}{key}n-s.webp', 'WEBP', quality=80, method=6)
            info[key] = dict(x=B['pivot'][0], y=B['pivot'][1], a=SW, box=[round(v, 1) for v in box_], sbox=[round(v, 1) for v in (box_[0] - g_, box_[1] - g_, box_[2] + g_, box_[3] + g_)])
            # the frame: moulded, soft inside edge, and a low cover over the pivot
            w.on('F', 'x'); w.cam.data.ortho_scale = max(W, H) * U; r.resolution_x, r.resolution_y = int(W * q), int(H * q); body = w.lacquer(c['body'], .34, .5)
            cov = AF.translate(disc(W * .74 if key == 'w' else 150), 0, -H / 2 - (W * .74 - 62 if key == 'w' else 74)).intersection(win.buffer(2)); full = rrect(W + 60, H + 60, 90)
            w.solid(full.difference(win), -4, 20, body, 8, 6); w.solid(cov.buffer(-1), 0, 9, body, 5, 5)
            if key == 's': w.turned([(0, 13), (9, 13), (11.5, 11.8), (12.4, 9)], w.metal('steel', .2), x=px, y=py + 8); w.solid(AF.rotate(rrect(18, 2.2, .3, px, py + 8), 28, origin='centroid'), 12.9, .3, w.metal('dark', .5))
            w.show('F'); F = w.shot(tmp, samples=24 if mode == 'quick' else 72).convert('RGBA'); sh = Image.new('RGBA', F.size, (0, 0, 0, 0)); a = F.split()[3].filter(ImageFilter.GaussianBlur(6 * q)).point(lambda v: v * .5); sh.putalpha(a); o = Image.new('RGBA', F.size, (0, 0, 0, 0)); o.alpha_composite(sh); o.alpha_composite(F)
            o.save(f'{out}/meter{i}{key}f.' + ('png' if mode == 'quick' else 'webp'), **({} if mode == 'quick' else dict(quality=88, alpha_quality=90, method=6))); print(c['n'], key, flush=True)
            if mode == 'quick':
                P = Image.open(f'{out}/meter{i}{key}.png').convert('RGBA'); Nn = Image.open(f'{out}/meter{i}{key}n.webp').convert('RGBA'); Nn = Nn.crop((0, 0, Nn.width // 2, Nn.height)); big = Image.new('RGBA', (2000, 2000)); big.paste(Nn, (round(1000 - hw), round(1000 - box_[3]))); big = big.rotate(-ang(72), Image.BICUBIC, center=(1000, 1000))
                a = big.split()[3].filter(ImageFilter.GaussianBlur(4)).point(lambda v: v * .5); sd = Image.new('RGBA', big.size, (0, 0, 0, 0)); sd.putalpha(a); X, Y = 1000 - B['pivot'][0], 1000 - B['pivot'][1]; P.alpha_composite(sd.crop((X - 5, Y - 9, X - 5 + W, Y - 9 + H))); P.alpha_composite(big.crop((X, Y, X + W, Y + H))); P.alpha_composite(o); P.convert('RGB').save(f'{out}/view{i}{key}.png')
    if os.path.exists(tmp): os.remove(tmp)
    print(json.dumps(info, separators=(',', ':')))
main()
