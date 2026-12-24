"""An aneroid barometer, built and photographed like the watches: a turned brass case, an enamel dial with an open heart,
a blued needle for the pressure now and a brass one for the pressure three hours ago.
usage: barometer.py quick|full <out> [colour ...]"""
import sys, os, json
os.environ['LUX_FONTS'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/src/main/assets/studio/ttf')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lux'))
from parts import *

STEP = 2.7                                    # degrees for one hPa; 1010 stands at the top
A = lambda p: (p - 1010) * STEP
WORDS = dict(en=[('STORMY', 971), ('RAIN', 990), ('CHANGE', 1010), ('FAIR', 1030), ('VERY DRY', 1049)], he=[('סערה', 971), ('גשם', 990), ('משתנה', 1010), ('בהיר', 1030), ('יבש', 1049)])
#            case     dial       ink        rim of the scale
COLOURS = [dict(n='Brass', case='#ecd09a', dial='#f3ecda', ink='#1d1a16', word='#8c2f1f', needle='#22427f', hand='#e8c98c', c=dict(bg='#f3ecda', ink='#1d1a16', a='#d9a441', b='#8c2f1f')),
           dict(n='Marine', case='steel', dial='#0c1a2b', ink='#eef1f2', word='#f0b04a', needle='#f4f4f0', hand='#f2c069', c=dict(bg='#0c1a2b', ink='#eef1f2', a='#c9ccd0', b='#f0b04a')),
           dict(n='Racing', case='#e8b496', dial='#0f3527', ink='#f3ead2', word='#e7a06f', needle='#f3ead2', hand='#eab79a', c=dict(bg='#0f3527', ink='#f3ead2', a='#d98a5c', b='#e7a06f'))]

def build(w, c, lang):
    case, ink, word = w.metal(c['case'], .1), w.printed(c['ink']), w.printed(c['word']); satin = w.metal(c['case'], .3, 'round')
    # the case: a deep turned ring with two steps, then the wall down to the dial
    w.turned([(196, 16), (197.5, 18.5), (200, 19.5), (203, 19), (204, 17.5), (204.5, 17.2)], case)
    w.turned([(204.5, 17.2), (208, 17.6), (214, 16.6), (219, 13.6), (222.5, 8.6), (224.4, 1), (224.8, -10)], case, smooth=True)
    w.turned([(184, -3), (184, .6), (196, 16)], satin)
    lac = w.lacquer(c['dial'], .32, .9); w.solid(disc(187).difference(disc(58)), -3, 3, lac)
    # the scale
    ok = lambda p: 960 <= p <= 1060; T = lambda ps, r0, r1, wd: join([at(box(-wd / 2, r0, wd / 2, r1), 0, A(p)) for p in ps])
    w.solid(join([T(range(960, 1061), 168, 176, .9), T(range(960, 1061, 5), 166, 178, 1.5), T(range(960, 1061, 10), 162, 178, 2.6), arc_line(178, A(960), A(1060), 1.1), arc_line(166, A(960), A(1060), .7)]), 0, .22, ink)
    nf = font('frank5'); w.solid(join([at(text(str(p), 15.5, nf, 0, 0, .01), 148, A(p)) for p in range(960, 1061, 10)]), 0, .22, ink)
    hf = font('frank9') if lang == 'he' else font('marcellus')
    for s, p in WORDS[lang]: w.solid(arc(s[::-1] if lang == 'he' else s, 17 if lang == 'he' else 13.5, hf, 110 if lang == 'he' else 112, A(p), .06 if lang == 'he' else .10), 0, .22, word)
    w.solid(text('hPa', 9.5, nf, 0, -140, .04), 0, .22, ink)
    # the open heart: the bright rippled capsule that breathes with the air, its bridge and screws
    w.turned([(57.6, -12), (57.6, 1.4), (59.4, 2.4), (62.4, 2.4), (64, .4)], case); w.solid(disc(60), -16, 1, w.metal('dark', .4, 'round'))
    rip = [(3, -5)] + [(r, -7.2 + 1.9 * math.cos((r - 5) * 2 * math.pi / 8.4)) for r in np.linspace(5, 47, 100)] + [(49.5, -8.5), (50.5, -14)]
    w.turned(rip, w.metal(c['case'] if c['case'] != 'steel' else 'white', .16), smooth=True)
    br = join([rrect(118, 13, 2), disc(12)]).intersection(disc(57.4)); w.solid(AF.rotate(br, -38, origin=(0, 0)), -4.4, 2.6, w.metal('white' if c['case'] != 'steel' else 'steel', .24, 'up'), .8)
    for s in (-1, 1):
        x, y = pt(46 * s, 52); w.turned([(0, .2), (3.4, .2), (4.4, -.5), (4.5, -2)], w.metal('blue', .12), x=x, y=y); w.solid(AF.rotate(rrect(7, 1, 0, x, y), 30 * s, origin='centroid'), .05, .22, w.metal('dark', .5))
    # the hands
    def tone(k): return w.lacquer(k, .25, 1) if k in ('#f4f4f0', '#f3ead2') else w.metal(k, .12, dome=.16)
    w.on('P', 'press', dirs=24); n = tone(c['needle']); tail = join([poly((-2.2, 0), (2.2, 0), (2.9, -40), (-2.9, -40)), ring(6.5, 10.5, 0, -52)]); w.solid(join([poly((-3.8, 0), (-1.1, 156), (0, 164), (1.1, 156), (3.8, 0)), tail, disc(10.5)]).buffer(1.5).buffer(-1.5), 6, 2.4, n, 1.05, 3)
    w.on('B', 'pressb', dirs=24); h = w.metal(c['hand'], .1, dome=.16); w.solid(join([poly((-2.1, 0), (-1, 120), (1, 120), (2.1, 0)), AF.translate(AF.rotate(rrect(11, 11, .8), 45, origin=(0, 0)), 0, 127), poly((-1.6, 130), (0, 146), (1.6, 130)), box(-1.7, -26, 1.7, 0), disc(6.5, 0, -30), disc(8)]).buffer(1.2).buffer(-1.2), 10, 2.2, h, .95, 3)
    w.turned([(0, 18.6), (3, 18.4), (5.4, 17), (6.2, 14.5), (6.2, 10)], h, smooth=True)

K = 960 / 450
def main():
    mode, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True); L = []; tmp = out + '/_b.png'
    for i, c in enumerate(COLOURS):
        if only and str(i) not in only: continue
        hands = None
        for lang in ('he', 'en'):
            w = Watch(960); build(w, c, lang); w.show('dial'); w.light(); D = w.shot(tmp, samples=24 if mode == 'quick' else 72)
            if hands is None:
                hands = []
                for h in w.meta['hands']:
                    lo, hi = (-10.5, -62.5), (10.5, 164); hi = hi if h['id'] == 'P' else (8, 146); lo = lo if h['id'] == 'P' else (-8, -36.5); q = lambda v, up: (math.ceil if up else math.floor)((v + (5 if up else -5)) / 1.875) * 1.875; b = [q(lo[0], 0), q(lo[1], 0), q(hi[0], 1), q(hi[1], 1)]; w.show(h['id']); n = h['dirs']; C = []
                    for j in range(0, n, 24 if mode == 'quick' else 1): w.light(turn=j * 360 / n, card=1); C.append(w.shot(tmp, b, 20))
                    C = C * (n if mode == 'quick' else 1); W, H = C[0].size; S = Image.new('RGBA', (W * (n + 1), H))   # the last cell is the night one, which a phone never shows
                    for j, k in enumerate(C): S.paste(k, (j * W, 0))
                    g = 32; s = Image.new('RGBA', (W + 2 * g, H + 2 * g)); s.paste(C[0], (g, g)); a = s.split()[3].filter(ImageFilter.GaussianBlur(6)).point(lambda v: v * .5); s = Image.new('RGBA', s.size, (0, 0, 0, 0)); s.putalpha(a); k = g / K
                    src = f"home/baro{i}{h['id'].lower()}"; S.save(f"{out}/baro{i}{h['id'].lower()}.webp", 'WEBP', quality=90, method=6, alpha_quality=95); s.resize((s.width // 2, s.height // 2), Image.LANCZOS).save(f"{out}/baro{i}{h['id'].lower()}-s.webp", 'WEBP', quality=80, method=6)
                    hands.append(dict(src=src, turn=h['turn'], dirs=n, box=b, sbox=[b[0] - k, b[1] - k, b[2] + k, b[3] + k], cell=C))
            if mode == 'quick':
                im = D.copy()
                for h, a in zip(hands[::-1], (A(1013), A(1024))):
                    q = Image.new('RGBA', D.size); q.paste(h['cell'][0], (round(480 + h['box'][0] * K), round(480 - h['box'][3] * K))); q = q.rotate(-a, Image.BICUBIC); al = q.split()[3].filter(ImageFilter.GaussianBlur(6)).point(lambda v: v * .5); s = Image.new('RGBA', D.size, (0, 0, 0, 0)); s.putalpha(al); im.alpha_composite(s, (3, 7)); im.alpha_composite(q)
                bg = Image.new('RGBA', D.size, '#8a8f98'); bg.alpha_composite(im); bg.convert('RGB').save(f'{out}/{i}-{lang}.png')
            else: D.resize((800, 800), Image.LANCZOS).save(f'{out}/baro{i}-{lang}.webp', 'WEBP', quality=88, method=6, alpha_quality=95)
            print(c['n'], lang, 'done', flush=True)
        L.append(dict(n=c['n'], c=c['c'], i=i, h=[{k: h[k] for k in ('src', 'turn', 'dirs', 'box', 'sbox')} for h in hands]))
    if os.path.exists(tmp): os.remove(tmp)
    for q in L:     # the long needle is stretched a little, to touch the scale
        for h in q['h']:
            if h['turn'] == 'press': h['box'], h['sbox'] = ([round(v * 1.075, 2) for v in h[k]] for k in ('box', 'sbox'))
    print(json.dumps(L, separators=(',', ':')))
main()
