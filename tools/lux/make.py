"""make.py quick <folder> <design[:version]>...   (or barequick) small proofs with the hands at ten past ten
make.py full <folder> <design[:version]>...    everything the app needs
make.py bare <folder> <design[:version]>...    the dial once more without what the case pushes into it (BARE of the maker), next to the full pictures as x*.webp"""
import sys, os, json, glob; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'marks')]
from forge import *; from PIL import ImageDraw, ImageChops; import importlib
MK = importlib.import_module(os.environ.get('LUX_MAKER', 'house')); mode, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); T0 = time.time()
ANG = dict(H=304, M=54, S=192, D=152, d=-152, Q=108, N=0, T=28 * 360 / 31, W=3 * 360 / 7, B=33.6, P=70, G=72, K=332); NOW = dict(dom=28, dow=3, mon=12, moon=11, leap=2, night=0); TILTS = (-18, -9, 0, 9, 18); NUMF = lambda: font('Archivo', wght=440, wdth=106)
log = lambda *a: print(*a, round(time.time() - T0), flush=True)
def ink(shape, size, box_, col):
    """Draws a flat shape into a picture; box_ is its frame in screen units."""
    x0, y0, x1, y1 = box_; q = 4; k = size[0] / (x1 - x0) * q; m = Image.new('L', (size[0] * q, size[1] * q), 0); d = ImageDraw.Draw(m)
    for p in (shape.geoms if hasattr(shape, 'geoms') else [shape]):
        d.polygon([((x - x0) * k, (y1 - y) * k) for x, y in p.exterior.coords], fill=255)
        for i in p.interiors: d.polygon([((x - x0) * k, (y1 - y) * k) for x, y in i.coords], fill=0)
    m = m.resize(size, Image.LANCZOS); o = Image.new('RGBA', size, col); o.putalpha(m); return o
def numeral(n, D): return text(str(n), D['size'], NUMF(), D['x'], D['y'], .02)
def dayname(n, D): return arc(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][n], D['size'], font('Archivo', wght=520, wdth=100), D['r'], 0, .06)
def soften(im, blur, k): a = im.split()[3].filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * k); s = Image.new('RGBA', im.size, (0, 0, 0, 0)); s.putalpha(a); return s
def sprites(w):
    """Windows whose content changes: [(key, first value, frame in screen units, [pictures])]. A kind is either flat shapes for every value or a wheel that turns behind an opening."""
    o = []
    for e in w.meta.get('spr', []):
        x0, y0, x1, y1 = b = e['box']; z = (round((x1 - x0) * K), round((y1 - y0) * K)); L = []
        if 'wheel' in e:
            w.show(e['wheel']); w.light(card=1); im = w.shot(f'{out}/_wheel{os.getpid()}.png', samples=48); k = im.width / 450; cx, cy = (e['x'] + 225) * k, (225 - e['y']) * k; os.remove(f'{out}/_wheel{os.getpid()}.png')
            m = ink(e['mask'], z, b, '#ffffff'); a = m.split()[3]; dark = a.filter(ImageFilter.GaussianBlur(5)).point(lambda v: 70 + v * 185 // 255) if e.get('deep', 1) else None
            for i in range(e['n']):
                q = im.rotate(-e['turn'](i), Image.BICUBIC, center=(cx, cy)).crop([round(v) for v in ((x0 + 225) * k, (225 - y1) * k, (x1 + 225) * k, (225 - y0) * k)]).resize(z, Image.LANCZOS)
                if dark: r, g, bl, al = q.split(); q = Image.merge('RGBA', [ImageChops.multiply(c, dark) for c in (r, g, bl)] + [al])
                q.putalpha(ImageChops.multiply(q.split()[3], a)); L.append(q)
        else:
            for i in range(e['n']):
                q = Image.new('RGBA', z)
                for g, col in e['draw'](i): q.alpha_composite(ink(g, z, b, col))
                L.append(q)
        o.append((e['key'], e.get('base', 0), b, L))
    return o
def paste_sprites(im, S):
    k = im.width / 450
    for key, base, b, L in S:
        q = L[NOW[key] - base]; q = q.resize((round((b[2] - b[0]) * k), round((b[3] - b[1]) * k)), Image.LANCZOS); t = Image.new('RGBA', im.size); t.paste(q, (round((b[0] + 225) * k), round((225 - b[3]) * k))); im.alpha_composite(t)
def sunring(im, q, rise=6.7, set_=16.6):
    """The ring of day and night, laid over its white photograph: as the app does it."""
    N = im.width * 2; k = N / 450; L = Image.new('RGB', (N, N), '#ffffff'); d = ImageDraw.Draw(L); r = q['r1']; b = [N / 2 - r * k, N / 2 - r * k, N / 2 + r * k, N / 2 + r * k]; A = lambda h: h * 15 + 90; d.ellipse(b, fill=q['night'])
    for g, c in ((.8, q['dusk'][0]), (.4, q['dusk'][1]), (0, q['day'])): d.pieslice(b, A(rise - g), A(set_ + g), fill=c)
    r = q['r0']; d.ellipse([N / 2 - r * k, N / 2 - r * k, N / 2 + r * k, N / 2 + r * k], fill='#ffffff'); r, g, b, a = im.split(); im.paste(Image.merge('RGBA', [*ImageChops.multiply(Image.merge('RGB', (r, g, b)), L.resize(im.size, Image.LANCZOS)).split(), a]))
def ang(t): return ANG[t] if t in ANG else 20
def over(w, tmp, samples):
    """What lies on top of the moving wheels."""
    w.show('over'); return w.shot(tmp, samples=samples)
def shadow(g):
    """What it throws on them."""
    k = g.width / 960; o = Image.new('RGBA', g.size); o.paste(soften(g, 5 * k, .6), (round(4 * k), round(8 * k))); return o
def proof(w, name, N=600):
    tmp = f'{out}/_{name}.png'; w.sc.render.resolution_x = w.sc.render.resolution_y = N; w.light(); w.show('dial'); im = Image.new('RGBA', (N, N), (0, 0, 0, 255)); im.alpha_composite(w.shot(tmp, samples=24)); F = (-225, -225, 225, 225); M = w.meta
    if 'date' in M: im.alpha_composite(ink(numeral(28, M['date']), (N, N), F, M['date']['ink']))
    if 'day' in M: im.alpha_composite(ink(dayname(3, M['day']), (N, N), F, M['day']['ink']))
    paste_sprites(im, sprites(w)); lay = 'over' in w.groups
    if 'sun' in M: sunring(im, M['sun'])
    for h in sorted(M['hands'], key=lambda h: -h['low']):
        if lay and not h['low']: w.light(); g = over(w, tmp, 24); im.alpha_composite(shadow(g)); im.alpha_composite(g); lay = False
        a = ang(h['turn']); w.show(h['id']); w.light(turn=a, card=1); g = w.shot(tmp, samples=12).rotate(-a, Image.BICUBIC); k = N / 450; q = Image.new('RGBA', g.size, (0, 0, 0, 0)); q.paste(g, (round(h['x'] * k), round(-h['y'] * k)))
        if h['dirs'] > 1: im.alpha_composite(soften(q, 3, .5), (3, 6))
        im.alpha_composite(q)
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse((0, 0, *im.size), fill=255); o = Image.new('RGB', im.size); o.paste(im.convert('RGB'), mask=m); o.save(f'{out}/{name}.png'); os.remove(tmp)
K = 960 / 450
def webp(im, path, q=90, **o): os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, 'WEBP', quality=q, method=6, **o)
def round_(im):
    """On black, cut to the round glass."""
    o = Image.new('RGBA', im.size, (0, 0, 0, 255)); o.alpha_composite(im); m = Image.new('L', (im.width * 2, im.height * 2), 0); ImageDraw.Draw(m).ellipse((0, 0, m.width - 1, m.height - 1), fill=255); b = Image.new('RGB', im.size); b.paste(o.convert('RGB'), mask=m.resize(im.size, Image.LANCZOS)); return b
def signature(w, name):
    """Hands that are built alike are photographed once."""
    import hashlib; h = hashlib.md5()
    for o in w.groups[name]:
        d = o.data; h.update(repr((d.materials[0].name, tuple(round(v, 4) for v in o.location))).encode())
        if hasattr(d, 'splines'):
            h.update(repr((round(d.extrude, 5), round(d.bevel_depth, 5), d.bevel_resolution)).encode())
            for sp in d.splines: a = np.empty(len(sp.points) * 4); sp.points.foreach_get('co', a); h.update(np.round(a, 4).tobytes())
        else: a = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', a); h.update(np.round(a, 4).tobytes())
    return h.hexdigest()[:8]
def night(w, on, card=0): w.glow(3.2 if on else 0); w.light(power=.02 if on else 1, card=card)
def full(w, key, name, pal):
    """Every picture the app needs for one version."""
    d = f'{out}/{key}'; os.makedirs(d, exist_ok=True); tmp = f'{out}/_{key}.png'; M = w.meta; F = (-225, -225, 225, 225); hands = []; cells = {}
    for h in M['hands']:
        sig = signature(w, h['id']); jf = f'{out}/h/{sig}.json'
        if not os.path.exists(jf):
            lo, hi = w.bounds(h['id']); q = lambda v, up: (math.ceil if up else math.floor)((v + (5 if up else -5)) / 1.875) * 1.875   # whole pixels: 1.875 units are 4 pixels
            b = [q(lo[0], 0), q(lo[1], 0), q(hi[0], 1), q(hi[1], 1)]; w.show(h['id']); w.glow(0); n = h['dirs']; C = []
            for i in range(n): w.light(turn=i * 360 / n, card=1); C.append(w.shot(tmp, b, 20))
            w.glow(3.2); w.light(power=.05, card=1); C.append(w.shot(tmp, b, 32)); w.glow(0); W, H = C[0].size; S = Image.new('RGBA', (W * (n + 1), H))
            for i, c in enumerate(C): S.paste(c, (i * W, 0))
            webp(S, f'{out}/h/{sig}.webp', 92, alpha_quality=100); g = 10; s = Image.new('RGBA', (W + 16 * g // 5 * 2, H + 16 * g // 5 * 2)); p = (s.width - W) // 2; s.paste(C[0], (p, p)); s = soften(s, 6, .5); s = s.resize((s.width // 2, s.height // 2), Image.LANCZOS); webp(s, f'{out}/h/{sig}-s.webp', 80); k = p / K
            json.dump(dict(box=b, sbox=[b[0] - k, b[1] - k, b[2] + k, b[3] + k]), open(jf, 'w'))
        hands.append(dict(src=sig, turn=h['turn'], x=h['x'], y=h['y'], dirs=h['dirs'], **dict(low=1) if h['low'] else {}, **json.load(open(jf))))
    log(key, 'hands'); w.show('dial'); T = {}
    for i in (2, 0, 1, 3, 4):
        if os.path.exists(f'{d}/d{i}.webp'): T[i] = Image.open(f'{d}/d{i}.webp').convert('RGB'); continue   # taken before a stop
        night(w, 0); w.light(tilt=TILTS[i]); T[i] = round_(w.shot(tmp, samples=64 if i == 2 else 24)); webp(T[i], f'{d}/d{i}.webp', 90 if i == 2 else 84)
    night(w, 1); N = round_(w.shot(tmp, samples=32)); night(w, 0); webp(N, f'{d}/n.webp', 88); log(key, 'dial'); OV = {}
    if 'over' in w.groups:
        for i in (2, 0, 1, 3, 4):
            if os.path.exists(f'{d}/o{i}.webp'): OV[i] = Image.open(f'{d}/o{i}.webp').convert('RGBA'); continue
            night(w, 0); w.light(tilt=TILTS[i]); OV[i] = over(w, tmp, 64 if i == 2 else 24); webp(OV[i], f'{d}/o{i}.webp', 90 if i == 2 else 84, alpha_quality=96)
        webp(shadow(OV[2]).resize((480, 480), Image.LANCZOS), f'{d}/ow.webp', 86); night(w, 1); ON = over(w, tmp, 32); night(w, 0); webp(ON, f'{d}/on.webp', 88); N = N.convert('RGBA'); N.alpha_composite(ON); N = N.convert('RGB'); webp(OV[2].resize((300, 300), Image.LANCZOS), f'{d}/os.webp', 84); webp(ON.resize((300, 300), Image.LANCZOS), f'{d}/ot.webp', 84); log(key, 'over')
    D, Y = M.get('date'), M.get('day'); info = dict(n=name, dir=key, c=pal, hands=hands)
    if OV: info['over'] = 1
    if 'sun' in M: info['sun'] = M['sun']
    if D:
        b = (D['x'] - D['w'] / 2, D['y'] - D['h'] / 2, D['x'] + D['w'] / 2, D['y'] + D['h'] / 2); z = (round(D['w'] * K), round(D['h'] * K)); S = Image.new('RGBA', (z[0] * 31, z[1]))
        for i in range(31): S.paste(ink(numeral(i + 1, D), z, b, D['ink']), (i * z[0], 0))
        webp(S, f'{d}/date.webp', 90); info['date'] = {k: D[k] for k in 'xywh'}
    if Y:
        b = (-60, 114, 60, 150); z = (round(120 * K), round(36 * K)); S = Image.new('RGBA', (z[0] * 7, z[1]))
        for i in range(7): S.paste(ink(dayname(i, Y), z, b, Y['ink']), (i * z[0], 0))
        webp(S, f'{d}/day.webp', 90); info['day'] = dict(box=b)
    X = sprites(w)
    for key_, base, b, L in X:
        S = Image.new('RGBA', (L[0].width * len(L), L[0].height))
        for i, q in enumerate(L): S.paste(q, (i * q.width, 0))
        webp(S, f'{d}/{key_}.webp', 92); info.setdefault('spr', []).append(dict(key=key_, base=base, n=len(L), box=list(b)))
    # the still for the catalogue: ten past ten
    im = T[2].convert('RGBA'); paste_sprites(im, X); fr = lambda g, col: im.alpha_composite(ink(g, im.size, F, col))
    if D: fr(numeral(28, D), D['ink'])
    if Y: fr(dayname(3, Y), Y['ink'])
    if 'sun' in M: sunring(im, M['sun'])
    lay = bool(OV)
    for h in sorted(hands, key=lambda h: -h.get('low', 0)):
        if lay and not h.get('low'): im.alpha_composite(shadow(OV[2])); im.alpha_composite(OV[2]); lay = False
        a = ang(h['turn']); S = Image.open(f"{out}/h/{h['src']}.webp").convert('RGBA'); W = S.width // (h['dirs'] + 1); i = round((a % 360) / (360 / h['dirs'])) % h['dirs']; c = S.crop((i * W, 0, i * W + W, S.height)); q = Image.new('RGBA', (1920, 1920)); q.paste(c, (round(960 + h['box'][0] * K), round(960 - h['box'][3] * K))); q = q.rotate(-a, Image.BICUBIC)
        q = q.crop((480 - round(h['x'] * K), 480 + round(h['y'] * K), 1440 - round(h['x'] * K), 1440 + round(h['y'] * K)))
        if h['dirs'] > 1: s = Image.new('RGBA', im.size); s.paste(soften(q, 6, .5), (3, 7)); im.alpha_composite(s)
        im.alpha_composite(q)
    webp(im.convert('RGB').resize((480, 480), Image.LANCZOS), f'{d}/p.webp', 88); webp(T[2].resize((300, 300), Image.LANCZOS), f'{d}/s.webp', 84); webp(N.resize((300, 300), Image.LANCZOS), f'{d}/t.webp', 84)
    json.dump(info, open(f'{d}/info.json', 'w')); os.remove(tmp); log(key, 'done')
def bare(w, key):
    """Only the dial changes: the hands, the date and the still for the catalogue are the full watch's."""
    d = f'{out}/{key}'; tmp = f'{out}/_{key}x.png'; w.show('dial')
    for i in (2, 0, 1, 3, 4):
        if os.path.exists(f'{d}/xd{i}.webp'): continue
        night(w, 0); w.light(tilt=TILTS[i]); im = round_(w.shot(tmp, samples=64 if i == 2 else 24)); webp(im, f'{d}/xd{i}.webp', 90 if i == 2 else 84); log(key, 'tilt', i)
        if i == 2: webp(im.resize((300, 300), Image.LANCZOS), f'{d}/xs.webp', 84)
    night(w, 1); N = round_(w.shot(tmp, samples=32)); webp(N, f'{d}/xn.webp', 88); webp(N.resize((300, 300), Image.LANCZOS), f'{d}/xt.webp', 84); os.remove(tmp); log(key, 'done')
def index():
    """Everything that is ready, as one list for the app."""
    L = []
    for d in MK.MODELS:
        p = [json.load(open(f'{out}/{d}{i}/info.json')) for i in range(len(MK.MODELS[d])) if os.path.exists(f'{out}/{d}{i}/info.json')]
        if p: L.append(dict(id=f'{MK.CODE}-{d}', mk=MK.MAKER, n=MK.NAMES[d], p=p))
    json.dump(L, open(f'{out}/maker-{MK.CODE}.json', 'w')); M = sorted((os.path.basename(f)[6:-5] for f in glob.glob(f'{out}/maker-*.json')), key=lambda c: 'ropavlcijbktz'.find(c)); A = [x for c in M for x in json.load(open(f'{out}/maker-{c}.json'))]
    open(f'{out}/index.js', 'w').write(f'(globalThis.LUX_DATA??={{}}).{os.path.basename(os.path.abspath(out))}=' + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(sum(len(x['p']) for x in L), 'watches', flush=True)
if __name__ == '__main__':
    for a in sys.argv[3:]:
        d, _, v = a.partition(':'); L = (MK.BARE if mode in ('bare', 'barequick') else MK.MODELS)[d]
        for i in ([int(v)] if v else range(len(L))):
            if mode == 'bare' and os.path.exists(f'{out}/{d}{i}/xt.webp') or mode == 'full' and os.path.exists(f'{out}/{d}{i}/info.json'): continue
            w = Watch(960); L[i][1](w); log(d, i, 'built')
            if mode == 'bare': bare(w, f'{d}{i}')
            elif 'quick' in mode: proof(w, f'{d}{i}'); log(d, i, 'done')
            else: full(w, f'{d}{i}', L[i][0], MK.COLOURS[d][i]); index()
    if mode == 'full': index()
