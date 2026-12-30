"""The studio in which the wallpapers of tools/wall/sets are photographed (Blender's Cycles, pip install bpy).
A scene builds its things and calls shoot(): one picture of everything, and one that only knows what stands in front of the clock."""
import math, os, sys
import bpy, addon_utils, numpy as np

W, H = 1600, 3120

def begin(world=(.05, .05, .06), strength=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*world, 1); b.inputs[1].default_value = strength; return s

def lin(h):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)

def mat(name, colour='#808080', rough=.5, metal=0., glass=0., ior=1.45, coat=0., coat_rough=.03, sheen=0., glow=None, power=1., film=0., film_ior=1.33, aniso=0., spec=.5, absorb=None, density=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = (*lin(colour), 1); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Transmission Weight'].default_value = glass; i['IOR'].default_value = ior
    i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = coat_rough; i['Sheen Weight'].default_value = sheen; i['Specular IOR Level'].default_value = spec; i['Anisotropic'].default_value = aniso
    if film: i['Thin Film Thickness'].default_value = film; i['Thin Film IOR'].default_value = film_ior
    if glow: i['Emission Color'].default_value = (*lin(glow), 1); i['Emission Strength'].default_value = power
    if absorb: v = n.new('ShaderNodeVolumeAbsorption'); v.inputs[0].default_value = (*lin(absorb), 1); v.inputs[1].default_value = density; m.node_tree.links.new(v.outputs[0], n['Material Output'].inputs['Volume'])
    return m

def ramp(m, stops, socket='Base Color', axis='Z', lo=-4., hi=4., space='Object', emit=0.):
    """A colour that runs along one axis of the thing, or of the world (space Position)."""
    t = m.node_tree; n = t.nodes; g = n.new('ShaderNodeTexCoord' if space == 'Object' else 'ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeMapRange'); c = n.new('ShaderNodeValToRGB')
    t.links.new(g.outputs['Object' if space == 'Object' else 'Position'], s.inputs[0]); t.links.new(s.outputs[axis], r.inputs[0]); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; t.links.new(r.outputs[0], c.inputs[0])
    e = c.color_ramp.elements; c.color_ramp.interpolation = 'B_SPLINE'
    while len(e) < len(stops): e.new(.5)
    for q, (at, h) in zip(e, stops): q.position = at; q.color = (*lin(h), 1)
    b = n['Principled BSDF']; t.links.new(c.outputs[0], b.inputs[socket])
    if emit: t.links.new(c.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m

def grain(m, scale=60., deep=.02, detail=6., dist=.02):
    """Plaster: a surface that is not quite flat."""
    t = m.node_tree; n = t.nodes; g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeTexNoise'); b = n.new('ShaderNodeBump'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail
    t.links.new(g.outputs['Position'], x.inputs['Vector']); t.links.new(x.outputs[0], b.inputs['Height']); b.inputs['Strength'].default_value = deep * 10; b.inputs['Distance'].default_value = dist; t.links.new(b.outputs[0], n['Principled BSDF'].inputs['Normal']); return m

def put(o, m=None, smooth=True, front=False):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    o['front'] = front; return o

def mesh(name, v, f, m=None, smooth=True, front=False):
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(p) for p in v], [], [tuple(int(i) for i in q) for q in f]); d.validate(); d.update(); o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); return put(o, m, smooth, front)

def grid(name, P, m=None, front=False, wrap=False):
    """A surface from an array of points, rows by columns."""
    a, b = P.shape[:2]; i = np.arange(a * b).reshape(a, b); j = np.roll(i, -1, 1) if wrap else None
    q = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4) if wrap else np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    d = bpy.data.meshes.new(name); d.vertices.add(a * b); d.vertices.foreach_set('co', P.astype('float32').ravel()); d.loops.add(q.size); d.loops.foreach_set('vertex_index', q.astype('int32').ravel()); d.polygons.add(len(q)); d.polygons.foreach_set('loop_start', np.arange(len(q), dtype='int32') * 4); d.update(calc_edges=True)
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); return put(o, m, True, front)

def solid(o, thick, offset=0.):
    k = o.modifiers.new('t', 'SOLIDIFY'); k.thickness = thick; k.offset = offset; return o

def ball(at, r, m, front=False, flat=(1, 1, 1), rot=(0, 0, 0), seg=256):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=at, rotation=rot); o = bpy.context.object; o.scale = flat; return put(o, m, True, front)

def ring(at, r, thin, m, front=False, flat=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thin, major_segments=512, minor_segments=64, location=at, rotation=rot); o = bpy.context.object; o.scale = flat; return put(o, m, True, front)

def box(lo, hi, m, front=False, round_=.0, rot=None):
    c = [(a + b) / 2 for a, b in zip(lo, hi)]; bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = [b - a for a, b in zip(lo, hi)]; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot: o.rotation_euler = rot
    if round_: k = o.modifiers.new('b', 'BEVEL'); k.width = round_; k.segments = 4
    return put(o, m, False, front)

def prism(pts, y0, y1, m, front=False, round_=0.):
    """A shape on the plane of the picture (x, z), as deep as from y0 to y1."""
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]; f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i][::-1] for i in range(n)]
    d = bpy.data.meshes.new('p'); d.from_pydata(v, [], f); d.update(); o = bpy.data.objects.new('p', d); bpy.context.scene.collection.objects.link(o)
    import bmesh
    b = bmesh.new(); b.from_mesh(d); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(d); b.free()
    if round_: k = o.modifiers.new('b', 'BEVEL'); k.width = round_; k.segments = 5; k.limit_method = 'ANGLE'
    return put(o, m, False, front)

def aim(o, at):
    from mathutils import Vector
    o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()

def lamp(at, to, power, size=2., colour='#ffffff', tall=None, spread=180, seen=False):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.color = lin(colour); d.size = size; d.spread = math.radians(spread)
    if tall: d.shape = 'RECTANGLE'; d.size_y = tall
    o = bpy.data.objects.new('l', d); bpy.context.scene.collection.objects.link(o); o.location = at; aim(o, to); o.visible_camera = seen; return o

def sun(way, power, colour='#ffffff', soft=.5):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = power; d.color = lin(colour); d.angle = math.radians(soft); o = bpy.data.objects.new('s', d); bpy.context.scene.collection.objects.link(o); o.location = [-v * 20 for v in way]; aim(o, (0, 0, 0)); return o

def spot(at, to, power, colour='#ffffff', cone=60, blend=.6, r=.1):
    d = bpy.data.lights.new('p', 'SPOT'); d.energy = power; d.color = lin(colour); d.spot_size = math.radians(cone); d.spot_blend = blend; d.shadow_soft_size = r; o = bpy.data.objects.new('p', d); bpy.context.scene.collection.objects.link(o); o.location = at; aim(o, to); return o

def screen(stops, y=6., size=(16, 24), power=1., angle=0.):
    """A wall of light behind everything, one colour running into the next."""
    m = bpy.data.materials.new('screen'); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); g = n.new('ShaderNodeNewGeometry'); d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = (math.sin(angle), 0, math.cos(angle)); r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = -size[1] / 4; r.inputs[2].default_value = size[1] / 4
    c = n.new('ShaderNodeValToRGB'); e = n.new('ShaderNodeEmission'); e.inputs[1].default_value = power; o = n.new('ShaderNodeOutputMaterial'); t.links.new(g.outputs['Position'], d.inputs[0]); t.links.new(d.outputs['Value'], r.inputs[0]); t.links.new(r.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0])
    q = c.color_ramp.elements; c.color_ramp.interpolation = 'B_SPLINE'
    while len(q) < len(stops): q.new(.5)
    for k, (at, h) in zip(q, stops): k.position = at; k.color = (*lin(h), 1)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y, 0), rotation=(math.pi / 2, 0, 0)); p = bpy.context.object; p.scale = (*size, 1); p.data.materials.append(m); p['front'] = False; return p

def studio(lights, base=(.02, .02, .025), power=1.):
    """Light without edges: soft suns all around, which polished things show as long gradients. Each is (where it comes from, how narrow, colour, how strong)."""
    w = bpy.context.scene.world; t = w.node_tree; n = t.nodes; n.clear(); g = n.new('ShaderNodeTexCoord'); last = None
    def op(kind, a, b): q = n.new('ShaderNodeMath'); q.operation = kind; t.links.new(a, q.inputs[0]); q.inputs[1].default_value = b; return q.outputs[0]
    for way, k, c, p in lights:
        v = np.array(way, 'float64'); v /= np.linalg.norm(v); d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = tuple(v); t.links.new(g.outputs['Generated'], d.inputs[0])
        e = n.new('ShaderNodeMath'); e.operation = 'EXPONENT'; t.links.new(op('MULTIPLY', op('SUBTRACT', d.outputs['Value'], 1.), k), e.inputs[0]); x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = lin(c); t.links.new(op('MULTIPLY', e.outputs[0], p), x.inputs['Scale'])
        if last: a = n.new('ShaderNodeVectorMath'); a.operation = 'ADD'; t.links.new(last, a.inputs[0]); t.links.new(x.outputs[0], a.inputs[1]); last = a.outputs[0]
        else: last = x.outputs[0]
    a = n.new('ShaderNodeVectorMath'); a.operation = 'ADD'; t.links.new(last, a.inputs[0]); a.inputs[1].default_value = base; b = n.new('ShaderNodeBackground'); b.inputs[1].default_value = power; o = n.new('ShaderNodeOutputWorld'); t.links.new(a.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], o.inputs[0])

def camera(at=(0, -20, 0), to=(0, 0, 0), wide=5., lens=None, roll=0., blur=0., focus=None):
    """wide: how much of the world the picture is across, when nothing gets smaller with distance."""
    d = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', d); bpy.context.scene.collection.objects.link(o); o.location = at; aim(o, to); d.sensor_fit = 'VERTICAL'
    if lens: d.lens = lens
    else: d.type = 'ORTHO'; d.ortho_scale = wide * H / W
    if roll: o.rotation_euler.rotate_axis('Z', roll)
    if blur: d.dof.use_dof = True; d.dof.focus_distance = focus; d.dof.aperture_fstop = blur
    bpy.context.scene.camera = o; return o

def shoot(out, part=1., samples=64, look='None', view='AgX', exposure=0., gamma=1., bounces=8, caustics=True):
    s = bpy.context.scene; r = s.render; c = s.cycles; r.resolution_x = round(W * part); r.resolution_y = round(H * part); r.resolution_percentage = 100; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('CORES', 4))
    c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .012 if samples > 60 else .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = bounces; c.transmission_bounces = bounces + 4; c.transparent_max_bounces = 12; c.glossy_bounces = bounces; c.caustics_reflective = c.caustics_refractive = caustics; c.sample_clamp_indirect = 6; c.blur_glossy = .3; c.seed = 7
    s.view_settings.view_transform = view; s.view_settings.look = look; s.view_settings.exposure = exposure; s.view_settings.gamma = gamma; s.display_settings.display_device = 'sRGB'
    f = r.image_settings; f.file_format = 'PNG'; f.color_mode = 'RGB'; f.color_depth = '16'; r.film_transparent = False; r.dither_intensity = 1.; r.filepath = out + '-all.png'; bpy.ops.render.render(write_still=True)
    # what stands in front: white, and whatever hides it a hole
    fronts = [o for o in s.objects if o.type == 'MESH' and o.get('front')]
    if not fronts: return
    e = bpy.data.materials.new('w'); e.use_nodes = True; t = e.node_tree; t.nodes.clear(); a = t.nodes.new('ShaderNodeEmission'); b = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs[0], b.inputs[0])
    for o in list(s.objects):
        if o.type == 'LIGHT': o.hide_render = True
        elif o.type == 'MESH':
            if o.get('front'): [o.data.materials.__setitem__(i, e) for i in range(len(o.data.materials))]
            else: o.is_holdout = True
    r.film_transparent = True; f.color_mode = 'RGBA'; f.color_depth = '8'; c.samples = 24; c.use_adaptive_sampling = False; c.use_denoising = False; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.view_settings.gamma = 1; r.filepath = out + '-front.png'; bpy.ops.render.render(write_still=True)

def curve(points, n):
    """A smooth line through points (Catmull-Rom), n steps."""
    p = np.asarray(points, 'float64'); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); k = len(p) - 3; t = np.linspace(0, k - 1e-9, n); i = t.astype(int); t = (t - i)[:, None]; a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
