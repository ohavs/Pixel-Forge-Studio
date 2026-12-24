"""Four Nixie tubes on a shelf, built and photographed: once with everything off, and once for every digit with nothing but its own neon light.
The app adds the light of four digits to the dark picture, exactly as light adds up in a room.
usage: nixie.py quick|full <out> [colour ...]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lux'))
from parts import *

W, H = 900, 440
XS = [-330, -140, 140, 330]; R = 80; FLOOR = -128; TOP = 186; MID = 26          # tubes, shelf, the middle of a digit
REACH = 200                                                                    # how far the light of one tube is kept, to each side
COLOURS = [dict(n='Walnut', wall='#2a211c', ring='gold', base='wood'), dict(n='Piano', wall='#1c1e22', ring='steel', base='#08080a'), dict(n='Brass', wall='#14251f', ring='dark', base='brass')]

def bez(*p, n=24): p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]; return ((1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]).tolist()
def ell(cx, cy, rx, ry, a0, a1, n=60): return [(cx + rx * math.cos(t * RAD), cy + ry * math.sin(t * RAD)) for t in np.linspace(a0, a1, n)]
def wire():
    """The cathodes, bent from wire: digits 92 wide and 186 tall."""
    six = [bez((22, 93), (-18, 62), (-46, 18), (-46, -42)), ell(0, -42, 46, 51, 180, 540)]
    d = {0: [ell(0, 47, 46, 46, 0, 180) + ell(0, -47, 46, 46, 180, 360) + [(46, 47)]], 1: [[(0, 93), (0, -93)]], 2: [ell(0, 47, 46, 46, 170, 0) + bez((46, 47), (46, -6), (-46, -38), (-46, -93)) + [(46, -93)]],
         3: [ell(0, 48, 43, 45, 165, -90), ell(0, -45, 47, 48, 90, -165)], 4: [[(20, -93), (20, 93), (-50, -42), (50, -42)]], 5: [[(40, 93), (-34, 93), (-40, 8)] + ell(0, -36, 47, 57, 148, -150)],
         6: six, 7: [[(-46, 93), (46, 93)] + bez((46, 93), (14, 30), (-10, -20), (-14, -93))], 8: [ell(0, 49, 39, 44, 0, 360), ell(0, -44, 46, 49, 0, 360)]}
    o = {k: join([LineString(l).buffer(2.5, 6) for l in v]) for k, v in d.items()}; o[9] = AF.scale(o[6], -1, -1, origin=(0, 0)); return o

def standing(w, prof, mat, x, sharp=False, n=200):
    """A profile [(r, height)...] spun around an upright axis."""
    k = len(prof); a = np.arange(n) * 2 * math.pi / n; v = [(x + r * math.cos(t), y, r * math.sin(t)) for t in a for r, y in prof]
    f = [(i * k + q, i * k + q + 1, (i + 1) % n * k + q + 1, (i + 1) % n * k + q) for i in range(n) for q in range(k - 1)]; o = w.mesh(v, f, mat, True)
    if sharp: o.data.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE').data.foreach_set('value', [e.vertices[0] % k == e.vertices[1] % k for e in o.data.edges])
    return o

def thin_glass(w, k=.55):
    def make(p, t):
        N, L = t.nodes.new, t.links.new; lw, tr, gl, mx, mu = N('ShaderNodeLayerWeight'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeBsdfGlossy'), N('ShaderNodeMixShader'), N('ShaderNodeMath'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
        lw.inputs[0].default_value = .22; gl.inputs['Roughness'].default_value = .01; tr.inputs[0].default_value = (.965, .965, .965, 1); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = k
        L(lw.outputs['Fresnel'], mu.inputs[0]); L(mu.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(gl.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])
    return w.mat('thin', make)
def wood(w):
    def make(p, t):
        N, L = t.nodes.new, t.links.new; geo, mp, no, wv, mix, ramp = N('ShaderNodeNewGeometry'), N('ShaderNodeMapping'), N('ShaderNodeTexNoise'), N('ShaderNodeTexNoise'), N('ShaderNodeMath'), N('ShaderNodeValToRGB')
        mp.inputs['Scale'].default_value = (.22, 3.4, 3.4); L(geo.outputs['Position'], mp.inputs[0]); L(mp.outputs[0], no.inputs[0]); no.inputs['Scale'].default_value = 2.4; no.inputs['Detail'].default_value = 7; no.inputs['Distortion'].default_value = 1.1
        L(mp.outputs[0], wv.inputs[0]); wv.inputs['Scale'].default_value = 22; wv.inputs['Detail'].default_value = 3; mix.operation = 'MULTIPLY_ADD'; L(wv.outputs[0], mix.inputs[0]); mix.inputs[1].default_value = .35; L(no.outputs[0], mix.inputs[2]); L(mix.outputs[0], ramp.inputs[0])
        e = ramp.color_ramp.elements; e[0].position = .48; e[0].color = w.lin('#24130b'); e[1].position = .86; e[1].color = w.lin('#8a5a38'); q = e.new(.66); q.color = w.lin('#5a3520'); L(ramp.outputs[0], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = .38; p.inputs['Coat Weight'].default_value = .7; p.inputs['Coat Roughness'].default_value = .12
    return w.mat('wood', make)

def blur(a, s):
    n = int(s * 3) + 1; k = np.exp(-(np.arange(-n, n + 1) / s) ** 2 / 2); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), k, 'valid'), ax, a)
    return a
def bloom(im, floor=0):
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); o = a.copy(); q = im.width / W
    for s, k in ((3, .55), (9, .34), (26, .26)):
        b = blur(a, s * q); o += b * k * np.array([1, .72, .6])
    o = np.clip(o - floor, 0, 1); return np.where(o <= .0031308, o * 12.92, 1.055 * o ** (1 / 2.4) - .055)

def main():
    mode, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True); tmp = out + '/_n.png'; D = wire(); quick = mode == 'quick'; q = 1 if quick else 1.25; ext = 'png' if quick else 'webp'
    def save(a, name, qual=86): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.{ext}', **({} if quick else dict(quality=qual, method=6)))
    for i, c in enumerate(COLOURS):
        if only and str(i) not in only: continue
        w = Watch(960); w.sc.cycles.use_adaptive_sampling = True; w.sc.cycles.transparent_max_bounces = 24; w.cam.data.ortho_scale = W * U; r = w.sc.render; r.resolution_x, r.resolution_y = int(W * q), int(H * q); tl = 9 * RAD
        w.cam.location = (0, 10 * math.sin(tl), 10 * math.cos(tl)); w.cam.rotation_euler = (-tl, 0, 0)
        base = wood(w) if c['base'] == 'wood' else w.metal('gold', .3, 'up') if c['base'] == 'brass' else w.lacquer(c['base'], .08, 1); ring = w.metal(c['ring'], .16); black = w.lacquer('#0b0a0a', .35, .4); wall = w.lacquer(c['wall'], .75, 0, .2)
        nickel = w.metal('steel', .3); dim = w.lacquer('#2a2725', .45, 0, .4); mica = w.lacquer('#b9b3a8', .5, .3)
        w.solid(rrect(W + 500, H + 500), -260, 10, wall); w.solid(rrect(W + 300, 150, 0, 0, FLOOR - 75), -120, 210, base, 7, 5)
        glass = thin_glass(w)
        # the fine net in front of the digits
        s = 7.2; net = []
        for a in range(-8, 9):
            for b in range(-14, 15):
                x = a * s * 1.5; y = (b + (a % 2) * .5) * s * math.sqrt(3)
                if abs(x) < 58 and abs(y) < 112: net += [LineString([(x + s * math.cos(t * RAD), y + s * math.sin(t * RAD)) for t in range(0, 361, 60)])]
        net = join([l.buffer(.42, 1) for l in net]).intersection(rrect(118, 224, 16)); frame = rrect(122, 228, 18).difference(rrect(117, 223, 16))
        tubes = {}
        for x in XS:
            n1 = len(w.groups['dial']); y = MID; at_ = lambda g: AF.translate(g, x, y)
            w.solid(at_(net), 30, .6, dim); w.solid(at_(frame), 28, 4, nickel, .8)
            for k in (2, 5, 8, 0): w.solid(at_(D[k]), -8 - 6 * (k % 5), 1.2, dim)
            for z in (118, -118): standing(w, [(0, y + z - 2), (58, y + z - 2), (58, y + z + 2), (0, y + z + 2)], mica, x, True)
            for u in (-62, 62): standing(w, [(1.8, y - 150), (1.8, y + 122)], nickel, x + u * .92, n=16)
            standing(w, [(R + 9, FLOOR), (R + 9, FLOOR + 10), (R + 6, FLOOR + 14), (R + 1, FLOOR + 14), (R + 1, FLOOR + 2)], ring, x, True); standing(w, [(0, FLOOR + 22), (R - 5, FLOOR + 22), (R - 2, FLOOR + 16), (R - 2, FLOOR)], black, x, True)
            dome = [(R, FLOOR + 3), (R, TOP - 58)] + [(R * math.cos(t * RAD), TOP - 58 + 46 * math.sin(t * RAD)) for t in range(4, 84, 4)] + [(6, TOP - 11), (4.6, TOP - 4), (2.4, TOP + 1), (0, TOP + 3)]; standing(w, dome, glass, x); tubes[x] = w.groups['dial'][n1:]
        # the colon: two small neon lamps
        n1 = len(w.groups['dial'])
        for u in (62, -18):
            standing(w, [(0, u - 21), (12, u - 20), (13, u - 12), (13, u + 12)] + [(13 * math.cos(t * RAD), u + 12 + 11 * math.sin(t * RAD)) for t in range(10, 91, 10)], glass, 0, n=80)
            standing(w, [(0, u - 22), (15, u - 22), (15, u - 16), (13, u - 14), (0, u - 14)], ring, 0, True, 80)
        standing(w, [(3.4, FLOOR), (3.4, 40)], ring, 0, n=24); standing(w, [(0, FLOOR + 5), (17, FLOOR + 5), (20, FLOOR + 2), (20, FLOOR)], ring, 0, True, 80); tubes['c'] = w.groups['dial'][n1:]
        def neon(p, t):     # bright for the room, and orange rather than burnt out for the camera
            N, L = t.nodes.new, t.links.new; lp, mr = N('ShaderNodeLightPath'), N('ShaderNodeMapRange'); p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Specular IOR Level'].default_value = 0; p.inputs['Emission Color'].default_value = (1, .115, .009, 1)
            L(lp.outputs['Is Camera Ray'], mr.inputs[0]); mr.inputs['To Min'].default_value = 15; mr.inputs['To Max'].default_value = 2.6; L(mr.outputs[0], p.inputs['Emission Strength'])
        lit = w.mat('neon', neon)
        w.show('dial'); w.light(power=.85); a = np.asarray(w.shot(tmp, samples=20 if quick else 110).convert('RGB'), dtype=np.float32) / 255; save(a, f'nixie{i}', 88)
        w.light(power=0); w.sc.view_settings.view_transform = 'Standard'; X = XS[1]; q0 = [int(round((X - REACH + W / 2) * q)), int(round((X + REACH + W / 2) * q))]
        fade = np.clip(np.minimum(np.arange(q0[1] - q0[0]), np.arange(q0[1] - q0[0])[::-1]) / (46 * q), 0, 1); fade = (fade * fade * (3 - 2 * fade))[None, :, None]
        for k in ([2, 8, 'c'] if quick else [*range(10), 'c']):
            n0 = len(w.groups['dial'])
            for j, l in tubes.items():      # a digit lights its own tube; the two lamps of the colon have a tube on each side
                for o in l: o.hide_render = k != 'c' and j != X
            if k == 'c':
                for u in (62, -18): standing(w, [(0, u - 9), (4.6, u - 9), (4.6, u + 8), (0, u + 8)], lit, 0, n=40)
            else: w.solid(AF.translate(D[k], X, MID), -2, 2.4, lit, .9)
            b = bloom(w.shot(tmp, samples=16 if quick else 64), .0006); e = [int(round((-REACH + W / 2) * q)), int(round((REACH + W / 2) * q))] if k == 'c' else q0; save(b[:, e[0]:e[0] + q0[1] - q0[0]] * fade, f'nixie{i}{"" if k == "c" else "-"}{k}')
            for o in w.groups['dial'][n0:]: bpy.data.objects.remove(o)
            del w.groups['dial'][n0:]; print(c['n'], k, flush=True)
        if quick:
            L = {k: np.asarray(Image.open(f'{out}/nixie{i}-{k}.png').convert('RGB'), dtype=np.float32) / 255 for k in (2, 8)}; v = a.copy()
            L['c'] = np.asarray(Image.open(f'{out}/nixie{i}c.png').convert('RGB'), dtype=np.float32) / 255
            for x, k in zip([*XS, 0], (2, 8, 2, 8, 'c')):
                x0 = int((x - REACH + W / 2) * q); p = L[k]; s0 = max(0, -x0); s1 = min(p.shape[1], v.shape[1] - x0); v[:, x0 + s0:x0 + s1] += p[:, s0:s1]
            Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).save(f'{out}/view{i}.png')
    if os.path.exists(tmp): os.remove(tmp)
main()
