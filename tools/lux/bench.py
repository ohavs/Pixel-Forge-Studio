"""The workbench: single pieces of a watch, photographed without a colour of their own, so that the app can give them any.
Every material is taken twice, once white and once black. What the white one has more is what the colour is multiplied with (A), what the black one
shows is what lies on top of any colour (S): colour * A + S is the piece in that colour, exactly as light does it. Metals have no S, paint has both.
A third picture says which part of the piece every point belongs to, a fourth how its lume shines at night.
Values are kept beyond white (up to TOP), so a dark metal still has its bright edges; the app ends with the same film curve as the other photographs."""
from forge import *
import json, time
TOP, GAM = 6.0, 2.6; TILTS = (-18, -9, 0, 9, 18)
enc = lambda L: np.clip(np.clip(L, 0, None) / TOP, 0, 1) ** (1 / GAM)
CAT = {}
def el(id, cat, name, r=0, **o):
    """Files a maker of one piece. r: the radius of the dial it was made for, around: draw what its inner wall mirrors, group: a hand, q: pictures finer than the screen."""
    def d(f): CAT[id] = dict(id=id, c=cat, n=name, r=r, f=f, **o); return f
    return d
class Bench(Watch):
    def __init__(s, size=960):
        s.parts, s.sw, s.seq = [], [], []; super().__init__(size); s.sc.render.image_settings.file_format = 'OPEN_EXR'; s.sc.render.image_settings.color_depth = '32'; s.sc.view_settings.view_transform = 'Raw'
    def part(s, kind, *c):
        """The parts of a piece are told apart by the material they were first built with."""
        k = (kind, *c)
        if k not in s.parts: s.parts.append(k)
        return s.parts.index(k)
    def own(s, key, i, make):
        new = key not in s.mats; m = s.mat(key, make)
        if new: s.sw.append((i, next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), m.node_tree, m.name))
        return m
    # the same names as in forge, only without colours
    def metal(s, kind='steel', rough=.1, brush=None, dome=0):
        i = s.part('m', kind)
        def make(p, t):
            p.inputs['Base Color'].default_value = (1, 1, 1, 1); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = rough
            if brush: s.brushed(p, t, brush, .03)
            if dome: s.domed(p, t, dome)
        return s.own(('metal', i, rough, brush, dome), i, make)
    def paint(s, key, i, rough, coat=1.0, spec=.5, cr=.03, ior=None):
        def make(p, t):
            p.inputs['Base Color'].default_value = (1, 1, 1, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = cr; p.inputs['Specular IOR Level'].default_value = spec; p['two'] = 1
            if ior: p.inputs['IOR'].default_value = ior
            if key == 'ink': del p['two']
        return s.own((key, i, rough, coat, spec), i, make)
    def lacquer(s, col, rough=.35, coat=1.0, spec=.5): return s.paint('lac', s.part('p', col), rough, coat, spec)
    def printed(s, col, glow=0): return s.paint('ink', s.part('i', col), .45, 0)
    def ceramic(s, col, col2=None, split=None):
        i = s.part('p', col); m = s.paint('cer', i, .06, 0, .5, ior=1.62)
        if col2: s.half = (i, s.part('p', col2))
        return m
    def shade(s, top, low, y0, y1): return s.paint('lac', s.part('p', top), .3, 1.0)
    def sunray(s, col, rough=.34, edge=None, amp=.035, coat=.6):
        i = s.part('s', col, edge)
        def make(p, t): p.inputs['Base Color'].default_value = (1, 1, 1, 1); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .04; s.brushed(p, t, 'ray', amp); p['two'] = 1
        return s.own(('sun', i, rough, amp, coat), i, make)
    def lume(s, day='#f3f5ee', night=(.16, .55, 1)):
        i = s.part('l', day)
        def make(p, t): p.inputs['Base Color'].default_value = (1, 1, 1, 1); p.inputs['Roughness'].default_value = .5; p.inputs['Emission Color'].default_value = (1, 1, 1, 1); p.inputs['Emission Strength'].default_value = 0; s.lumes.append(p)
        return s.own(('lume', i), i, make)
    def gleam(s, m, night, k=.22): return m
    def around(s, r):
        """What a polished inner wall sees: a dark dial with bright markers. It is there for the mirrors only."""
        m = bpy.data.materials.new('room'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .03, .032, 1); q = bpy.data.materials.new('roomlight'); q.use_nodes = True; q.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1)
        s.groups.setdefault('piece', []); s.group = 'piece'
        for o in (s.solid(disc(r + 1), -3, 2.9, m), s.solid(spread(rrect(10, 34, 0, 0, r - 26), 12), 0, 4, q)): o.visible_camera = False
    # ---------------------------------------------------------------- picking a watch apart
    geo = None
    def solid(s, g, *a, **k): s.geo = g; o = super().solid(g, *a, **k); s.geo = None; return o
    def mesh(s, v, *a, **k): s.geo = [p[:2] for p in v]; o = super().mesh(v, *a, **k); s.geo = None; return o
    def on_cone(s, g, *a, **k): o = super().on_cone(g, *a, **k); s.seq[-1]['g'] = g; return o
    def turned(s, prof, mat, n=720, smooth=False, x=0, y=0): o = super().turned(prof, mat, n, smooth, x, y); s.seq[-1]['at'] = (x, y); return o
    def add(s, o, mat): o = super().add(o, mat); s.seq.append(dict(o=o, g=s.geo, grp=s.group, at=(0, 0))); return o
    @staticmethod
    def pts(q):
        g = q['g']
        if g is None: return np.zeros((0, 2))
        c = np.array(g) if isinstance(g, list) else np.concatenate([np.array(p.exterior.coords) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon'])
        return c + np.array(q['at'])
    @staticmethod
    def reach(q):
        """The nearest and the farthest point from the middle."""
        c = Bench.pts(q); g = q['g']; r = np.hypot(*c.T) if len(c) else np.zeros(1); lo = r.min()
        if g is not None and not isinstance(g, list):
            if g.contains(Point(0, 0)): lo = 0
            elif len(c): lo = min(lo, min((np.hypot(*np.array(i.coords).T).min() for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' for i in p.interiors), default=1e9))
        return lo, r.max()
    def keep(s, ok, group='dial'):
        """Only these stay: numbers in the order they were built, or a rule."""
        L = [q for i, q in enumerate(s.seq) if q['grp'] == group and (ok(q) if callable(ok) else i in ok)]; s.groups['piece'] = []
        for q in L:
            try: q['o'].name; s.groups['piece'].append(q['o'])
            except ReferenceError: pass
        s.picked = L; return s
    def outer(s, r, also=(), but=()):
        """The case: everything that lies outside the dial."""
        n = {id(q): i for i, q in enumerate(s.seq)}; return s.keep(lambda q: n[id(q)] in also or n[id(q)] not in but and q['g'] is not None and s.reach(q)[0] >= r - 2)
    def frame(s, m=3):
        """The box around the piece, in screen units."""
        c = np.concatenate([s.pts(q) for q in s.picked]); f = lambda v, up: (math.ceil if up else math.floor)((v + (m if up else -m)) / 1.875) * 1.875
        lo, hi = c.min(0), c.max(0); return [max(-225, f(lo[0], 0)), max(-225, f(lo[1], 0)), min(225, f(hi[0], 1)), min(225, f(hi[1], 1))]
    # ---------------------------------------------------------------- the pictures
    def turn_(s, white):
        for i, p, t, _ in s.sw:
            if not p.get('two'): continue
            v = (1, 1, 1) if white else (0, 0, 0); l = p.inputs['Base Color'].links
            if l: l[0].from_node.inputs[0].default_value = v
            else: p.inputs['Base Color'].default_value = (*v, 1)
    def raw(s, path, region, samples):
        im = None; r = s.sc.render; s.sc.cycles.samples = samples; x0, y0, x1, y1 = region; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [(v + 225) / 450 for v in (x0, x1, y0, y1)]
        r.filepath = path; so = os.dup(1); nul = os.open(os.devnull, os.O_WRONLY); os.dup2(nul, 1)
        try: bpy.ops.render.render(write_still=True)
        finally: os.dup2(so, 1); os.close(nul); os.close(so)
        im = bpy.data.images.load(path); W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(path); a = a.reshape(H, W, 4)[::-1]
        al = a[..., 3:]; return np.concatenate([np.where(al > 1e-4, a[..., :3] / np.maximum(al, 1e-4), 0), al], 2)
    def map_(s, path, region):
        """Which part each point belongs to: the first three in red, green and blue, the fourth is what is left. The alpha of the piece is kept here too."""
        old = []; ON = [(1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, 0)]; no = lambda i: min(3, s.use.index(i)); half = getattr(s, 'half', None)
        for i, p, t, _ in s.sw:
            out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*ON[no(i)], 1); L = t.links.new
            if half and half[0] == i:
                geo, sep, mr, mix = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeMapRange'), t.nodes.new('ShaderNodeMix'); L(geo.outputs['Position'], sep.inputs[0]); L(sep.outputs[1], mr.inputs[0]); mr.inputs['From Min'].default_value = -.006; mr.inputs['From Max'].default_value = .006; mix.data_type = 'RGBA'; L(mr.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = (*ON[no(half[1])], 1); mix.inputs[7].default_value = (*ON[no(i)], 1); L(mix.outputs[2], e.inputs[0])
            L(e.outputs[0], out.inputs[0]); old.append((t, p, out, e))
        c = s.sc.cycles; dn = c.use_denoising; c.use_denoising = False; s.bgn.inputs[1].default_value = 0; a = s.raw(path, region, 48); c.use_denoising = dn
        for t, p, out, e in old: t.links.new(p.outputs[0], out.inputs[0]); t.nodes.remove(e)
        return a
    def piece(s, tmp, region, group='piece', poses=None, first=48, rest=20):
        """All pictures of one group. poses: what to call light() with for every pose; the first one is taken with more care."""
        s.show(group); used = {o.data.materials[0].name for o in s.groups[group]}; sw, s.sw = s.sw, [q for q in s.sw if q[3] in used]
        s.use = sorted({q[0] for q in s.sw} | ({s.half[1]} if hasattr(s, 'half') and any(q[0] == s.half[0] for q in s.sw) else set())); two = any(p.get('two') for _, p, *_ in s.sw); A, S, M = [], [], s.map_(tmp, region); W = np.dstack([M[..., :3], np.clip(1 - M[..., :3].sum(2), 0, 1)]); metal = sum([W[..., i:i + 1] for i in range(min(4, len(s.use))) if s.parts[s.use[i]][0] in 'mil'], np.zeros((*W.shape[:2], 1)))
        for k, q in enumerate(poses):
            n = first if k == 0 else rest; s.turn_(1); s.light(**q); a = s.raw(tmp, region, n)[..., :3]
            if two: s.turn_(0); b = s.raw(tmp, region, n)[..., :3]; s.turn_(1); A.append(np.clip(a - b, 0, None) + b * metal); S.append(b * (1 - metal))
            else: A.append(a)
        E = None
        if any(s.parts[i][0] == 'l' for i in s.use): s.glow(1); s.light(power=0); E = s.raw(tmp, region, 32)[..., :3].max(2); s.glow(0); E = E if E.max() > .02 else None
        s.sw = sw; return dict(A=A, S=S, E=E, M=M, parts=[s.parts[i] for i in s.use[:4]])
