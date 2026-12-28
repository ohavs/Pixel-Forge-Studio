"""Builds a watch as a real object and photographs it: metal, lacquer, ceramic and lume under studio lights.
Lengths are in screen units (the round screen has a radius of 225), y points to 12 o'clock, z towards the eye.
Every watch is taken apart: the dial with its bezel in several tilts of the wrist, each hand in 24 directions of the light,
and all of it once more in the dark, where only the lume glows."""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Matrix, Vector
from shapely.geometry.polygon import orient
from shapely.geometry import Polygon, Point, LineString, MultiPolygon, box
from shapely.ops import unary_union
from shapely import affinity as AF
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from PIL import Image, ImageFilter

U = .01
FONTS = os.environ.get('LUX_FONTS', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts'))
RAD = math.pi / 180
pt = lambda r, a: (r * math.sin(a * RAD), r * math.cos(a * RAD))

# ---------------------------------------------------------------- flat shapes
def rrect(w, h, r=0, x=0, y=0):
    r = min(r, w / 2 - 1e-3, h / 2 - 1e-3)
    g = box(-w / 2 + r, -h / 2 + r, w / 2 - r, h / 2 - r)
    g = g.buffer(r, 12) if r > 0 else g
    return AF.translate(g, x, y)
disc = lambda r, x=0, y=0: Point(x, y).buffer(r, 48)
ring = lambda a, b, x=0, y=0: Point(x, y).buffer(b, 90).difference(Point(x, y).buffer(a, 90))
poly = lambda *p: Polygon(p)
at = lambda g, r, a: AF.rotate(AF.translate(g, 0, r), -a, origin=(0, 0))     # moved out to r, turned to a degrees
join = lambda l: unary_union([g for g in l if g is not None and not g.is_empty])
def spread(g, n, ok=lambda i: True, a0=0): return join([AF.rotate(g, -(a0 + i * 360 / n), origin=(0, 0)) for i in range(n) if ok(i)])
def ticks(n, r1, r2, w, ok=lambda i: True): return spread(box(-w / 2, r1, w / 2, r2), n, ok)

_F = {}
class Font:
    def __init__(s, name, **ax):
        f = TTFont(os.path.join(FONTS, name + '.ttf'))
        if 'fvar' in f: f = instantiateVariableFont(f, {**{a.axisTag: a.defaultValue for a in f['fvar'].axes}, **ax})
        s.f, s.gs, s.cm, s.g = f, f.getGlyphSet(), f.getBestCmap(), {}
        b = s.glyph('H')[0].bounds; s.cap, s.base = b[3] - b[1], b[1]
    def glyph(s, ch):
        if ch in s.g: return s.g[ch]
        n = s.cm[ord(ch)]; p = DecomposingRecordingPen(s.gs); s.gs[n].draw(p); cs, c, q = [], [], None
        for op, a in p.value:
            if op == 'moveTo': c = [a[0]]
            elif op == 'lineTo': c.append(a[0])
            elif op == 'qCurveTo':
                P = list(a); on = c[-1]
                for i in range(len(P) - 1):
                    e = P[i + 1] if i == len(P) - 2 else ((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2)
                    c += [((1 - t) ** 2 * on[0] + 2 * t * (1 - t) * P[i][0] + t * t * e[0], (1 - t) ** 2 * on[1] + 2 * t * (1 - t) * P[i][1] + t * t * e[1]) for t in np.linspace(0, 1, 8)[1:]]; on = e
            elif op == 'curveTo':
                o, (b1, b2, e) = c[-1], a
                c += [tuple((1 - t) ** 3 * o[k] + 3 * t * (1 - t) ** 2 * b1[k] + 3 * t * t * (1 - t) * b2[k] + t ** 3 * e[k] for k in (0, 1)) for t in np.linspace(0, 1, 10)[1:]]
            elif op in ('closePath', 'endPath'):
                if len(c) > 2: cs.append(c)
        area = lambda c: sum(c[i - 1][0] * c[i][1] - c[i][0] * c[i - 1][1] for i in range(len(c)))
        g = Polygon()
        if cs:
            big = max(cs, key=lambda c: abs(area(c))); sg = area(big) > 0
            g = unary_union([Polygon(c).buffer(0) for c in cs if (area(c) > 0) == sg]); h = [Polygon(c).buffer(0) for c in cs if (area(c) > 0) != sg]
            if h: g = g.difference(unary_union(h))
        s.g[ch] = (g, s.gs[n].width); return s.g[ch]
def font(name, **ax):
    k = (name, tuple(ax.items()))
    if k not in _F: _F[k] = Font(name, **ax)
    return _F[k]
def text(s, h, f, x=0, y=0, ls=0, sx=1, w=0):
    """A line of text with capital height h, centred on x, y. sx widens the letters, w fits the line to a width."""
    k = h / f.cap; X = 0; o = []
    for ch in s:
        g, adv = f.glyph(ch)
        if not g.is_empty: o.append(AF.translate(g, X, 0))
        X += adv + ls * f.cap
    X -= ls * f.cap; g = AF.translate(join(o), -X / 2, -f.base - f.cap / 2)
    if w: sx = w / (X * k)
    return AF.translate(AF.scale(g, k * sx, k, origin=(0, 0)), x, y)
def arc(s, h, f, r, a, ls=0, sx=1, inward=False):
    """Text on a circle around angle a. inward: read from the outside, feet towards the rim."""
    k = h / f.cap; adv = [f.glyph(c)[1] * k * sx + ls * h for c in s]; tot = sum(adv) - ls * h; X = -tot / 2; o = []
    for ch, w in zip(s, adv):
        g, _ = f.glyph(ch); m = X + (w - ls * h) / 2; X += w
        if g.is_empty: continue
        b = f.glyph(ch)[1] / 2
        g = AF.scale(AF.translate(g, -b, -f.base - f.cap / 2), k * sx, k, origin=(0, 0)); t = m / r / RAD
        o.append(at(AF.rotate(g, 180, origin=(0, 0)), r, a - t) if inward else at(g, r, a + t))
    return join(o)

# ---------------------------------------------------------------- scene
class Watch:
    def __init__(s, size=960):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.size = size
        sc = s.sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = 72; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
        c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 8; c.glossy_bounces = 5; c.transmission_bounces = 6; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
        sc.render.resolution_x = sc.render.resolution_y = size; sc.render.use_persistent_data = True; sc.render.film_transparent = True; sc.cycles.film_transparent_glass = False
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filter_size = 1.2
        sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = 0
        cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 450 * U; cam.clip_end = 50; o = s.cam = bpy.data.objects.new('c', cam); o.location = (0, 0, 10); sc.collection.objects.link(o); sc.camera = o
        s.mats = {}; s.meta = dict(hands=[]); s.group = None; s.groups = {}; s.lumes = []; s.world(); s.on('dial')
    # objects are filed under the part they belong to: 'dial' or the name of a hand
    def on(s, name, turn=None, x=0, y=0, dirs=24, low=0):
        """turn: what moves the piece. H M S hands, D 24 hours, d a 24 hour disc, K the sun with noon on top, Q a counter of 30 minutes, N the month, T the date, G the date on an arc,
        g<degrees a second> a wheel of the movement, o<degrees> the balance. low: lies under the group 'over'."""
        s.group = name; s.groups.setdefault(name, [])
        if name not in ('dial', 'over'): s.meta['hands'].append(dict(id=name, turn=turn or name, x=x, y=y, dirs=dirs, low=low))
        return s
    def add(s, o, mat):
        o.data.materials.append(mat); s.sc.collection.objects.link(o); s.groups[s.group].append(o); return o

    # ------------------------------------------------------------ light
    def world(s):
        s.skies = [s.sky('sky', 0), s.sky('sky2', 1)]; w = bpy.data.worlds.new('w'); s.sc.world = w; w.use_nodes = True; n = w.node_tree; n.nodes.clear(); N = n.nodes.new
        tc, mp, tx, bgn, out = N('ShaderNodeTexCoord'), N('ShaderNodeMapping'), N('ShaderNodeTexEnvironment'), N('ShaderNodeBackground'), N('ShaderNodeOutputWorld'); tx.image = s.skies[0]; s.tx = tx
        n.links.new(tc.outputs['Generated'], mp.inputs['Vector']); n.links.new(mp.outputs[0], tx.inputs[0]); n.links.new(tx.outputs[0], bgn.inputs[0]); n.links.new(bgn.outputs[0], out.inputs[0]); s.map, s.bgn = mp, bgn
    def sky(s, name, card):
        """The studio around the watch. card: a pale sheet overhead, for the flat polished faces of the hands."""
        H, W = 512, 1024; v = (np.arange(H) + .5) / H; u = (np.arange(W) + .5) / W; th = (1 - v) * math.pi; ph = -(u - .5) * 2 * math.pi
        z = np.cos(th)[:, None] * np.ones(W); x = np.sin(th)[:, None] * np.cos(ph); y = np.sin(th)[:, None] * np.sin(ph)
        L = np.zeros((H, W, 3)); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
        L += (.10 + .22 * sm((y + 1) / 2) + .10 * sm(-z))[..., None] * np.array([1, 1.02, 1.06])
        def soft(d, w, h, pw, col=(1, 1, 1), roll=0, edge=.12):
            d = np.array(d, float); d /= np.linalg.norm(d); t = np.cross([0, 0, 1.], d); t = t / np.linalg.norm(t) if np.linalg.norm(t) > 1e-6 else np.array([1., 0, 0]); b = np.cross(d, t); c, q = math.cos(roll), math.sin(roll); t, b = c * t + q * b, -q * t + c * b
            f = x * d[0] + y * d[1] + z * d[2]; a = (x * t[0] + y * t[1] + z * t[2]) / np.maximum(f, 1e-3); e = (x * b[0] + y * b[1] + z * b[2]) / np.maximum(f, 1e-3)
            m = sm((w - np.abs(a)) / edge) * sm((h - np.abs(e)) / edge) * (f > 0); L[:] = L * (1 - m[..., None] * .8) + m[..., None] * pw * np.array(col)
        soft((-.42, .62, .78), .60, .42, 7.0, (1, .985, .96), edge=.2)          # the key: a large softbox, upper left
        soft((.95, .25, .42), .16, .8, 5.5, (.95, .98, 1))             # a tall strip on the right
        soft((-.98, -.35, .30), .12, .6, 3.2, (.96, .98, 1))           # a thin edge on the left
        soft((.15, -.95, .42), .75, .13, 2.6, (1, .97, .93))           # a low card below
        soft((.45, .9, .22), .3, .12, 4.5)                             # a glint above
        if card: k = sm((z - .55) / .4)[..., None]; L = L * (1 - k) + k * (.62 + .5 * (y - .6 * x))[..., None] * np.array([1, 1, 1.01])
        img = bpy.data.images.new(name, W, H, float_buffer=True, is_data=False); img.colorspace_settings.name = 'Linear Rec.709'
        img.pixels.foreach_set(np.concatenate([L, np.ones((H, W, 1))], 2).astype(np.float32).ravel()); img.pack()
        return img
    def light(s, tilt=0, turn=0, power=1, card=0):
        """tilt: the wrist turned around the 12-6 line. turn: the direction a hand points to."""
        s.tx.image = s.skies[card]; m = Matrix.Rotation(tilt * RAD, 4, 'Y') @ Matrix.Rotation(-turn * RAD, 4, 'Z'); s.map.inputs['Rotation'].default_value = m.to_euler('XYZ'); s.bgn.inputs[1].default_value = power

    # ------------------------------------------------------------ materials
    def mat(s, key, make):
        if key not in s.mats:
            m = bpy.data.materials.new(str(key)); m.use_nodes = True; p = m.node_tree.nodes.get('Principled BSDF'); make(p, m.node_tree); s.mats[key] = m
        return s.mats[key]
    @staticmethod
    def lin(h):
        if not isinstance(h, str): return (*h, 1)
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], 1)
    METALS = dict(steel=(.66, .665, .68), white=(.74, .735, .72), gold=(.98, .66, .26), rose=(.95, .56, .38), platinum=(.78, .78, .77), dark=(.05, .05, .055), blue=(.035, .09, .34))
    def metal(s, kind='steel', rough=.1, brush=None, dome=0):
        """brush: 'round' for lines around the centre, 'ray' for lines from the centre, 'up' for straight lines."""
        def make(p, t):
            p.inputs['Base Color'].default_value = (*s.METALS[kind], 1) if kind in s.METALS else s.lin(kind); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = rough
            if brush: s.brushed(p, t, brush, .03)
            if dome: s.domed(p, t, dome)
        return s.mat(('metal', kind, rough, brush) + ((dome,) if dome else ()), make)
    def domed(s, p, t, k):
        """The camera looks straight down everywhere, so a flat face would mirror one single spot of the room. Leaning its normal outwards brings back the slow run from light to dark that a flat face has in life."""
        N, L = t.nodes.new, t.links.new; geo, sc, ad, nm = N('ShaderNodeNewGeometry'), N('ShaderNodeVectorMath'), N('ShaderNodeVectorMath'), N('ShaderNodeVectorMath'); sc.operation = 'MULTIPLY'; sc.inputs[1].default_value = (k, k, 0); ad.operation = 'ADD'; nm.operation = 'NORMALIZE'
        L(geo.outputs['Position'], sc.inputs[0]); L(geo.outputs['Normal'], ad.inputs[0]); L(sc.outputs[0], ad.inputs[1]); L(ad.outputs[0], nm.inputs[0]); L(nm.outputs[0], p.inputs['Normal'])
    def brushed(s, p, t, brush, amp, scale=900):
        N, L = t.nodes.new, t.links.new; p.inputs['Anisotropic'].default_value = .85; g = N('ShaderNodeTangent'); g.direction_type = 'RADIAL'; g.axis = 'Z' if brush != 'up' else 'X'; L(g.outputs[0], p.inputs['Tangent']); p.inputs['Anisotropic Rotation'].default_value = .25 if brush == 'ray' else 0
        geo, sep, nz, mr = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeTexNoise'), N('ShaderNodeMapRange'); L(geo.outputs['Position'], sep.inputs[0]); nz.noise_dimensions = '1D'; nz.inputs['Detail'].default_value = 3; nz.inputs['Scale'].default_value = 1
        m = N('ShaderNodeMath')
        if brush == 'ray': m.operation = 'ARCTAN2'; L(sep.outputs[1], m.inputs[0]); L(sep.outputs[0], m.inputs[1]); k = scale / 6.3
        elif brush == 'round':
            m.operation = 'POWER'; q = N('ShaderNodeVectorMath'); q.operation = 'LENGTH'; c = N('ShaderNodeCombineXYZ'); L(sep.outputs[0], c.inputs[0]); L(sep.outputs[1], c.inputs[1]); L(c.outputs[0], q.inputs[0]); L(q.outputs['Value'], m.inputs[0]); m.inputs[1].default_value = 1; k = 160
        else: m.operation = 'ADD'; L(sep.outputs[0], m.inputs[0]); m.inputs[1].default_value = 0; k = 160
        mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = k; L(m.outputs[0], mu.inputs[0]); L(mu.outputs[0], nz.inputs['W']); L(nz.outputs[0], mr.inputs[0])
        mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - amp * 3; mr.inputs['To Max'].default_value = 1 + amp * 3
        mx = N('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs[0].default_value = p.inputs['Base Color'].default_value[:3]; L(mr.outputs[0], mx.inputs['Scale']); L(mx.outputs[0], p.inputs['Base Color'])
    def lacquer(s, col, rough=.35, coat=1.0, spec=.5):
        def make(p, t): p.inputs['Base Color'].default_value = s.lin(col); p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .03; p.inputs['Specular IOR Level'].default_value = spec
        return s.mat(('lac', col, rough, coat, spec), make)
    def sunray(s, col, rough=.34, edge=None, amp=.035, coat=.6):
        """A dial brushed from the centre and lacquered. edge: the colour it darkens to at the rim."""
        def make(p, t):
            p.inputs['Base Color'].default_value = s.lin(col); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .04; s.brushed(p, t, 'ray', amp)
            if edge:
                N, L = t.nodes.new, t.links.new; geo, ln, mr, mix = N('ShaderNodeNewGeometry'), N('ShaderNodeVectorMath'), N('ShaderNodeMapRange'), N('ShaderNodeMix'); ln.operation = 'LENGTH'; L(geo.outputs['Position'], ln.inputs[0]); L(ln.outputs['Value'], mr.inputs[0]); mr.inputs['From Min'].default_value = .55; mr.inputs['From Max'].default_value = 1.85; mr.interpolation_type = 'SMOOTHSTEP'
                mix.data_type = 'RGBA'; old = p.inputs['Base Color'].links[0].from_socket; L(mr.outputs[0], mix.inputs[0]); L(old, mix.inputs[6]); mix.inputs[7].default_value = s.lin(edge); L(mix.outputs[2], p.inputs['Base Color'])
        return s.mat(('sun', col, rough, edge, amp, coat), make)
    def shade(s, top, low, y0, y1):
        """Lacquer that darkens from the top down."""
        def make(p, t):
            p.inputs['Roughness'].default_value = .3; p.inputs['Coat Weight'].default_value = 1; N, L = t.nodes.new, t.links.new; geo, sep, mr, mix = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMapRange'), N('ShaderNodeMix'); L(geo.outputs['Position'], sep.inputs[0]); L(sep.outputs[1], mr.inputs[0]); mr.inputs['From Min'].default_value = y1 * U; mr.inputs['From Max'].default_value = y0 * U; mr.interpolation_type = 'SMOOTHSTEP'
            mix.data_type = 'RGBA'; L(mr.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = s.lin(low); mix.inputs[7].default_value = s.lin(top); L(mix.outputs[2], p.inputs['Base Color'])
        return s.mat(('shade', top, low), make)
    def printed(s, col, glow=0):
        def make(p, t): p.inputs['Base Color'].default_value = s.lin(col); p.inputs['Roughness'].default_value = .45
        return s.mat(('ink', col), make)
    def ceramic(s, col, col2=None, split=None):
        """Glossy ceramic. col2 covers the lower half (split='y')."""
        def make(p, t):
            p.inputs['Base Color'].default_value = s.lin(col); p.inputs['Roughness'].default_value = .06; p.inputs['IOR'].default_value = 1.62; p.inputs['Specular IOR Level'].default_value = .5
            if col2:
                N, L = t.nodes.new, t.links.new; geo, sep, mr, mix = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMapRange'), N('ShaderNodeMix'); L(geo.outputs['Position'], sep.inputs[0]); L(sep.outputs[1], mr.inputs[0]); mr.inputs['From Min'].default_value = -.006; mr.inputs['From Max'].default_value = .006; mix.data_type = 'RGBA'; L(mr.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = s.lin(col2); mix.inputs[7].default_value = s.lin(col); L(mix.outputs[2], p.inputs['Base Color'])
        return s.mat(('cer', col, col2), make)
    def lume(s, day='#f3f5ee', night=(.16, .55, 1)):
        def make(p, t): p.inputs['Base Color'].default_value = s.lin(day); p.inputs['Roughness'].default_value = .5; p.inputs['Subsurface Weight'].default_value = 0; p.inputs['Emission Color'].default_value = (*night, 1); p.inputs['Emission Strength'].default_value = 0; s.lumes.append(p)
        return s.mat(('lume', day, night), make)
    def gleam(s, m, night, k=.22):
        """For watches without lume: the same steel or paint by day, and by night it keeps a little moonlight, so the always-on face can be read."""
        q = (m.name, 'gleam')
        if q not in s.mats:
            c = s.mats[q] = m.copy(); c.name = m.name + 'g' + night; p = next(n for n in c.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value = s.lin(night) if len(s.lin(night)) == 4 else (*s.lin(night), 1); p.inputs['Emission Strength'].default_value = 0; s.lumes.append(p); s.faint = {**getattr(s, 'faint', {}), len(s.lumes) - 1: k}
        return s.mats[q]
    def glass(s, tint=(1, 1, 1), ior=1.5):
        def make(p, t): p.inputs['Base Color'].default_value = (*tint, 1); p.inputs['Roughness'].default_value = 0; p.inputs['IOR'].default_value = ior; p.inputs['Transmission Weight'].default_value = 1
        return s.mat(('glass', tint, ior), make)

    # ------------------------------------------------------------ solids
    def solid(s, g, z, h, mat, bevel=0, res=2):
        """A flat shape with a height, its upper edge rounded."""
        if g is None or g.is_empty: return
        cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; b = min([bevel, h * .49] + [.42 * p.exterior.distance(r) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' for r in p.interiors])   # both edges of a thin wall must fit
        for p in (g.geoms if hasattr(g, 'geoms') else [g]):
            if p.geom_type != 'Polygon': continue
            p = orient(p, 1.0)
            for r in [p.exterior, *p.interiors]:
                c = np.array(r.coords)[:-1]; sp = cu.splines.new('POLY'); sp.points.add(len(c) - 1); a = np.zeros((len(c), 4)); a[:, :2] = c * U; a[:, 3] = 1; sp.points.foreach_set('co', a.ravel()); sp.use_cyclic_u = True
        cu.extrude = max(1e-5, (h / 2 - b) * U); cu.bevel_depth = b * U; cu.bevel_resolution = res; cu.offset = -b * U
        o = bpy.data.objects.new('s', cu); o.location.z = (z + h / 2) * U; return s.add(o, mat)
    def mesh(s, v, f, mat, smooth=False):
        m = bpy.data.meshes.new('m'); m.from_pydata((np.asarray(v, float) * U).tolist(), [], [list(map(int, q)) for q in f]); m.update()
        if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
        return s.add(bpy.data.objects.new('m', m), mat)
    def turned(s, prof, mat, n=720, smooth=False, x=0, y=0):
        """A profile [(r, z)...] spun around the centre."""
        a = np.arange(n) * 2 * math.pi / n; k = len(prof); v = [(r * math.sin(t), r * math.cos(t), z) for t in a for r, z in prof]; f = []
        for i in range(n):
            j = (i + 1) % n
            for q in range(k - 1): f.append((i * k + q, i * k + q + 1, j * k + q + 1, j * k + q))
        o = s.mesh(v, f, mat, True); o.location.x, o.location.y = x * U, y * U
        if not smooth:   # keep the edges between the steps of the profile, stay round along the circle
            md = o.data; hard = set(); 
            for e in md.edges:
                p, q = e.vertices
                if p % k == q % k and 0 < p % k < k - 1: hard.add(e.index)
            at_ = md.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE'); arr = [e.index in hard for e in md.edges]; at_.data.foreach_set('value', arr)
        return o
    def flutes(s, r0, r1, z0, z1, n, mat, deep, turn=0):
        """A fluted bezel: n sharp ridges falling from r0 (height z0) to r1 (z1), valleys deep at r1. Every facet is flat: its two edges aim at one point."""
        v, f = [], []
        for i in range(2 * n):
            a = turn + i * 180 / n; d = deep if i % 2 else 0
            for r, z in ((r0, z0 - d * r0 / r1), (r1, z1 - d), (r1, z1 - 30)): v.append((*pt(r, a), z))
        for i in range(2 * n):
            j = (i + 1) % (2 * n)
            for q in range(2): f.append((i * 3 + q, i * 3 + q + 1, j * 3 + q + 1, j * 3 + q))
        return s.mesh(v, f, mat)
    def ridge(s, w, l, h, mat, r, a, z=0, tip=0, base=0):
        """A faceted bar, highest along its middle, standing at radius r and angle a. tip/base: how far the ends slope."""
        p = [(-w / 2, -l / 2, 0), (w / 2, -l / 2, 0), (w / 2, l / 2, 0), (-w / 2, l / 2, 0), (0, -l / 2 + base, h), (0, l / 2 - tip, h)]
        c, q = math.cos(-a * RAD), math.sin(-a * RAD); v = [((x * c - (y + r) * q), (x * q + (y + r) * c), zz + z) for x, y, zz in p]
        return s.mesh(v, [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], mat)
    def framed(s, g, z, h, metal, lume, wall=2, bevel=1, fill=.7):
        """A marker or a hand: a polished frame around a bed of lume."""
        inner = g.buffer(-wall, join_style=2); s.solid(g.difference(inner), z, h, metal, bevel); s.solid(inner.buffer(.3), z, h * fill, lume, min(1, h * .3))
    def on_cone(s, g, r0, z0, r1, z1, mat, lift=.35):
        """Lays a flat shape on the slope between two circles."""
        import shapely; tri = []
        o = s.solid(g, 0, .02, mat); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); s.groups[s.group].remove(o); bpy.data.objects.remove(o)
        co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); r = np.hypot(co[:, 0], co[:, 1]) / U; co[:, 2] = (z0 + (r - r0) / (r1 - r0) * (z1 - z0) + lift) * U; me.vertices.foreach_set('co', co.ravel()); me.update(); me.materials.clear()
        return s.add(bpy.data.objects.new('p', me), mat)

    # ------------------------------------------------------------ photographs
    def show(s, name):
        for k, l in s.groups.items():
            for o in l: o.hide_render = k != name
    def shot(s, path, region=None, samples=None):
        r = s.sc.render; s.sc.cycles.samples = samples or 72
        if region: x0, y0, x1, y1 = region; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [(v + 225) / 450 for v in (x0, x1, y0, y1)]
        else: r.use_border = r.use_crop_to_border = False
        r.filepath = path; so = os.dup(1); nul = os.open(os.devnull, os.O_WRONLY); os.dup2(nul, 1)
        try: bpy.ops.render.render(write_still=True)
        finally: os.dup2(so, 1); os.close(nul); os.close(so)
        return Image.open(path).convert('RGBA')
    def glow(s, v):
        for i, p in enumerate(s.lumes): p.inputs['Emission Strength'].default_value = v * getattr(s, 'faint', {}).get(i, 1)
    def bounds(s, name):
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); lo, hi = np.full(2, 1e9), np.full(2, -1e9)
        for o in s.groups[name]:
            for c in o.evaluated_get(dg).bound_box: w = o.matrix_world @ Vector(c); p = np.array(w[:2]) / U; lo, hi = np.minimum(lo, p), np.maximum(hi, p)
        return lo, hi
