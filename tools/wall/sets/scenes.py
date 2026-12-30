"""The photographed sets: glass and spheres, architecture and light, cloth and metal. usage: scenes.py NAME[_COLOUR] OUT [PART SAMPLES]"""
import math, sys
import numpy as np
from stage import *

pi = math.pi

def domes(c):
    """Two great lacquered lenses that nearly touch, each inside a polished rim."""
    base, deep, rim, sky, glint = {'fGreen': ('#0f5138', '#010504', '#bfe8d3', '#d9f7e8', '#2fbf83'), 'fBlue': ('#0d4fa6', '#01040b', '#b9dbff', '#e2f0ff', '#1f7dff'), 'fWine': ('#7a1226', '#070102', '#ffcdbd', '#ffe6dc', '#ff4a30')}[c]
    begin(); studio([((-.55, -.62, .75), 6, sky, 3.6), ((.9, -.35, -.25), 18, sky, 5.), ((-.95, -.2, -.35), 26, glint, 6.5), ((.2, -.55, -.95), 8, glint, 1.3), ((.3, .3, 1), 12, sky, 3.2), ((-.98, .2, .3), 14, sky, 4)], tuple(v * .9 for v in lin(deep)))
    satin_ = mat('l', base, .40, .9, coat=.55, coat_rough=.16); metal = mat('m', rim, .10, 1.); black = mat('k', deep, .10, .3, coat=1, coat_rough=.03)
    def lens(at, r, tip, front):
        R = (pi / 2 + tip[0], 0, tip[2]); ball(at, r, satin_, front, (1, .36, 1), tip); ring(at, r * 1.008, r * .014, metal, front, (1, 1, 3), R); ring(at, r * 1.050, r * .042, black, front, (1, 1, 3.4), R); ring(at, r * 1.099, r * .009, metal, front, (1, 1, 5), R); ring(at, r * 1.128, r * .026, black, front, (1, 1, 4.4), R)
    lens((2.75, 1.4, 2.35), 3.9, (.14, 0, .2), False); lens((-1.35, -1.1, -4.05), 2.95, (-.16, 0, -.22), True)
    box((-20, 7, -20), (20, 7.2, 20), mat('w', mixh(deep, base, .22), .7))
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.35)

def crystal(c):
    """One ball of glass on still water, with the evening upside down in it."""
    sky, tone, sea_ = {'qDusk': ([(0, '#ffc27a'), (.30, '#ff8f63'), (.46, '#e0628e'), (.66, '#6c43b4'), (1, '#120d42')], '#ffe2c4', '#1a1030'), 'qDawn': ([(0, '#fff0cc'), (.30, '#ffc9ac'), (.46, '#f29cbc'), (.68, '#86a6ea'), (1, '#3f74cc')], '#ffffff', '#33435e'), 'qNight': ([(0, '#7dffe2'), (.30, '#1cb5ae'), (.48, '#12609a'), (.7, '#0a2358'), (1, '#02051a')], '#d2fff6', '#020a16')}[c]
    begin(); studio([((-.8, -.5, .55), 30, tone, 5), ((.9, -.3, .1), 60, tone, 5)], (.03, .03, .05)); s = screen(sky, 14, (70, 24), 1.); s.location.z = 1.2
    m = s.data.materials[0].node_tree.nodes; next(q for q in m if q.type == 'MAP_RANGE').inputs[1].default_value = -2.6; next(q for q in m if q.type == 'MAP_RANGE').inputs[2].default_value = 6.6
    sea = mat('sea', sea_, .06, 0., spec=.9, ior=1.9); box((-40, -14, -2.6), (40, 13.95, -2.5), sea); clear = mat('g', '#ffffff', 0., glass=1, ior=1.46, film=380, film_ior=1.4); ball((0, 0, -1.06), 1.44, clear, True)
    camera((0, -17, -.35), (0, 0, .3), lens=61); return dict(look='None', view='Khronos PBR Neutral', exposure=.0, bounces=12)

def bubbles(c):
    """Lenses of clear glass before a wall of light."""
    sky, tone, tint = {'bPink': ([(0, '#2b0bff'), (.30, '#7a2bff'), (.50, '#ff2f9e'), (.72, '#ff8a70'), (1, '#ffcf9a')], '#ffffff', '#ffffff'), 'bSea': ([(0, '#02123f'), (.30, '#0a4fd0'), (.55, '#0fb4dc'), (.78, '#8df0d6'), (1, '#f0ffe0')], '#ffffff', '#ffffff'), 'bFire': ([(0, '#22030f'), (.28, '#a50d2b'), (.52, '#ff4a14'), (.76, '#ffa62a'), (1, '#ffe9a6')], '#fff3df', '#ffffff')}[c]
    begin(); studio([((-.7, -.6, .6), 22, tone, 5), ((.95, -.3, -.1), 60, tone, 6), ((0, -.5, -1), 10, tone, .8)], (.12, .12, .16)); screen(sky, 9, (40, 22), 1., .5); clear = mat('g', tint, .0, glass=1, ior=1.5, film=560, film_ior=1.4)
    for at, r, f, fr in [((1.95, 1.2, 1.55), 2.35, .5, False), ((-1.75, -1.2, -1.75), 1.95, .55, True), ((1.55, -2.4, -4.1), 2.05, .52, True)]: ball(at, r, clear, fr, (1, f, 1))
    ball((-.05, -3.6, -.12), .40, clear, True)
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.05, bounces=14)

def ember(c):
    """Dark walls, a stair, and the one light behind them."""
    hot, wall = {'eAmber': (('#ff4d00', '#ff8a12', '#ffb43c'), '#5a4c42'), 'eBlue': (('#0538ff', '#1488ff', '#6fd4ff'), '#434a5c'), 'eRose': (('#ff1450', '#ff4f6e', '#ff9f8c'), '#5c4149')}[c]
    begin((.02, .02, .024), 1.); w = grain(mat('w', wall, .8), 34, .010); g = grain(mat('g', mixh('#ffffff', hot[1], .42), .8), 26, .008)
    box((-9, 3.4, -9), (9, 3.7, 9), g); ball((.95, 3.3, -.35), 1.28, mat('d', mixh('#ffffff', hot[2], .5), .8, glow=hot[2], power=1.0), False, (1, .06, 1))
    prism([(-6, 9), (6, 9), (6, 3.35), (-.35, 4.25), (-.35, 1.7), (-6, 2.5)], -1.5, 1.2, w, False, .02) # what hangs from above
    for i, (x, z) in enumerate(((-6, -3.55), (-1.25, -2.62), (.2, -1.69), (1.55, -.76))): prism([(x, z), (8, z), (8, -9), (x, -9)], -2.2 + i * .85, 2.2, w, True, .02) # and what climbs from below
    prism([(-6, .55), (-1.62, -.1), (-1.62, -9), (-6, -9)], -3.1, -1.5, w, True, .02)
    lamp((-3.4, 1.6, 1.2), (-1.4, 3.4, 1.0), 70, 2.0, hot[1], 1.6); lamp((3.4, 2.2, 1.4), (1.6, 3.4, 1.4), 80, 1.6, hot[0], 1.8); lamp((.4, 1.2, 3.), (.4, 3.4, 1.), 60, 1.6, hot[1], 1.); lamp((.6, 2.4, .6), (.6, 0, -2.), 46, 1.4, hot[1], 1.4)
    lamp((-7, -8, 8), (0, 0, 0), 420, 4, '#fff2e6'); lamp((7, -4, 5), (.5, 0, -3), 420, 3, hot[1]); lamp((-2.4, -1.4, -9), (-1.5, -1, -4), 130, 2, hot[0])
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.25)

def casa(c):
    """White blocks at the end of the day: one side still has the sun, small deep windows, and a door with the light on."""
    sky, sunny, shade, lit, sunc, amb = {'cDusk': ([(.30, '#ffb38a'), (.46, '#f07f7c'), (.62, '#8f5596'), (.8, '#2f2a68')], '#f6cdb4', '#8a7f9c', '#ffb52e', '#ffd0a6', (.52, .47, .66)), 'cNoon': ([(.30, '#d3f1ff'), (.5, '#74c6fa'), (.8, '#1b72dc')], '#fbf6ec', '#c4d2e6', '#1c57c8', '#fff3dc', (.62, .76, .98)), 'cMint': ([(.30, '#ffeccb'), (.5, '#fbc0a2'), (.8, '#d07f98')], '#bfe6d0', '#3f8782', '#ff6a35', '#fff0d2', (.8, .74, .7))}[c]
    begin(amb, .42); screen(sky, 30, (80, 44), 1.); a = grain(mat('a', sunny, .85), 40, .010); b = grain(mat('b', mixh(sunny, shade, .75), .85), 40, .010); glow = mat('v', lit, glow=lit, power=1.0)
    far = prism([(-.55, 1.55), (7, 1.55), (7, -9), (-.55, -9)], 3.0, 6., a, False, .02); side = prism([(-.55, 1.55), (-.56, -9), (-1.75, -9), (-1.75, 1.18)], 3.2, 6.2, b, False, .01)
    for x, z in ((.55, .55), (1.45, -.25), (2.3, -1.05)): cutout_(far, prism([(x, z), (x + .42, z), (x + .42, z - .42), (x, z - .42)], 2.5, 3.75, None))
    low = prism([(-7, -.55), (.35, -.55), (.35, -9), (-7, -9)], 0., 2.4, a, True, .02); turn = prism([(.35, -.55), (1.55, -.95), (1.55, -9), (.35, -9)], .05, 2.4, b, True, .01); n = 40; door = [(-1.62, -9)] + [(-1.05 + .57 * math.cos(t), -2.25 + .57 * math.sin(t)) for t in np.linspace(pi, 0, n)] + [(-.48, -9)]
    cutout_(low, prism(door, -.5, .8, None)); box((-3, .72, -9), (.2, .75, -1), glow, True)
    for i in range(9): prism([(.05 + i * .36, -4.55 + i * .30), (8, -4.55 + i * .30), (8, -9), (.05 + i * .36, -9)], -1.7 + i * .02, -.02, a if i % 1 == 0 else b, True, .008) # the stair outside
    prism([(-7, -4.05), (-2.3, -4.05), (-1.1, -4.9), (8, -4.9), (8, -9), (-7, -9)], -2.7, -1.7, b, True, .01)
    sun((-.70, .62, -.52), 3.2, sunc, 1.); lamp((-1., .3, -2.4), (-1., -2, -4.6), 14, .8, lit, 1.4)
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.1)

def cutout_(o, tool):
    """Takes the shape of the tool out of a thing."""
    k = o.modifiers.new('c', 'BOOLEAN'); k.operation = 'DIFFERENCE'; k.object = tool; k.solver = 'EXACT'; tool.hide_render = True; tool['front'] = False

def arches(c):
    """Arches one behind the other, and stairs that climb through them."""
    wall, sky, warm, amb = {'aClay': ('#d9714a', [(.2, '#d8f1ff'), (.6, '#7cc4f0'), (1, '#2f86d6')], '#ffe9cf', (.45, .6, .85)), 'aSand': ('#e9c9a0', [(.2, '#ffe3c8'), (.6, '#f5b48e'), (1, '#d9808a')], '#ffdcae', (.8, .6, .6)), 'aNight': ('#4a63b0', [(.2, '#6f86e0'), (.6, '#26357f'), (1, '#0a1038')], '#ffd9a0', (.12, .18, .45))}[c]
    begin(amb, .55); screen(sky, 40, (120, 60), 1.); w = grain(mat('w', wall, .88), 30, .014)
    def arch(y, half, top, deep, front, cx=0.):
        n = 72; q = [(cx + half * math.cos(t), top + half * math.sin(t)) for t in np.linspace(0, pi, n)]; pts = [(-12, -12), (-12, 14), (12, 14), (12, -12), (cx + half, -12)] + q + [(cx - half, -12)]; return prism(pts, y, y + deep, w, front)
    arch(0, 2.12, 1.75, 1.2, True)
    def gate(y, half, top, deep, high, cx, side=0.):
        n = 72; q = [(cx + half * math.cos(t), top + half * math.sin(t)) for t in np.linspace(0, pi, n)]; prism([(-12, -12), (-12, high - side), (cx - .2, high - side), (cx - .2, high), (12, high), (12, -12), (cx + half, -12)] + q + [(cx - half, -12)], y, y + deep, w, True)
    gate(5.2, 1.18, -.55, 1.1, 1.35, .35); gate(10.4, .92, .55, 1., 2.05, .62)
    for i in range(24): box((-12, 1.2 + i * .56, -9), (12, 1.2 + (i + 1) * .56 + .01, -4.0 + i * .17), w, True)
    box((-12, -9, -9), (12, 1.25, -4.02), w, True)
    for y, z, p in ((3.3, -.6, 30), (8.4, .4, 34)): lamp((-1.6, y, z), (1.4, y + .8, z - 2.6), p * (1. if c != 'aNight' else 1.6), 1.1, warm)
    if c == 'aNight': sun((.20, .78, -.36), 1.3, '#a9c0ff', 1.6); pass
    else: sun((.20, .78, -.36), 3.6, warm, .7)
    camera((0, -17, -1.0), (0, 0, -.55), lens=58); return dict(look='None', view='Khronos PBR Neutral', exposure=-.1 if c != 'aNight' else .5)

def wedge(c):
    """A sheet folded like a screen, with the light coming up behind it."""
    a, b, e, far = {'wNoon': ('#1d5cf0', '#ff7d3a', '#050a24', '#7cc0ff'), 'wLime': ('#0aa874', '#d8ff3e', '#021a18', '#58ffd8'), 'wPlum': ('#7a30ff', '#ff5f9a', '#0c0424', '#c49cff')}[c]
    begin(lin(e), .4); q = lambda n, h: grain(mat(n, h, .5, .0, spec=.5, coat=.2, coat_rough=.35), 60, .004); box((-14, 7, -14), (14, 7.2, 14), mat('w', '#dfe4f0', .95))
    top = [(-3.4, 2.2, -.75), (-1.55, -.9, .55), (-.35, 2.0, -.95), (1.15, -1.2, 1.25), (2.05, 1.7, -.35), (3.6, -1., 2.1)]; tone = [mixh(b, e, .18), mixh(a, e, .52), mixh(b, far, .12), mixh(a, e, .40), mixh(b, a, .22)]
    for i, (p, r) in enumerate(zip(top, top[1:])): f = lambda v, k: (v[0] + (.95 if k else 0) * (.35 + .1 * i) - .35 * k, v[1] - .4 * k, -9.); solid(mesh(f't{i}', [p, r, f(r, 1), f(p, 1)], [(0, 1, 2, 3)], q(f'm{i}', tone[i]), False, True), .02)
    lamp((-1.7, 5.0, -1.6), (-1.6, 7, -.6), 260, 1.6, b, 3); lamp((1.4, 5.2, .6), (1.5, 7, 1.5), 170, 2.6, far, .8); lamp((3, 4, 7), (.5, 7, 5), 420, 4, a); lamp((-3, 4.6, 5), (-2, 7, 4), 120, 3, mixh(a, b, .4))
    lamp((-7, -5, 1.), (0, 0, -3), 620, 2.2, b, 6); lamp((7, -6, 4), (0, 0, -2), 760, 2.6, far, 4); lamp((0, -9, -9), (0, 0, -5), 90, 5, a)
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.1)

def mixh(p, q, t): v = [round(int(p[i:i + 2], 16) * (1 - t) + int(q[i:i + 2], 16) * t) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(v)

def sweep(line, wide, turn, n=900, m=1000, pleats=0, deep=0., cup=0., fan=None):
    """A band that follows a line. wide and turn change along it; pleats run its whole length; fan: how far each pleat runs ahead at the end."""
    S = curve(line, n); u = np.linspace(0, 1, n); T = np.gradient(S, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = np.array([0, -1., 0]); N = np.cross(T, up); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; B = np.cross(N, T); w = np.interp(u, np.linspace(0, 1, len(wide)), wide); a = np.interp(u, np.linspace(0, 1, len(turn)), turn)
    k = np.ones(31) / 31; w = np.convolve(np.pad(w, 15, 'edge'), k, 'valid'); a = np.convolve(np.pad(a, 15, 'edge'), k, 'valid'); A = np.cos(a)[:, None] * N + np.sin(a)[:, None] * B; O = -np.sin(a)[:, None] * N + np.cos(a)[:, None] * B
    v = np.linspace(-1, 1, m); z = cup * (1 - v ** 2)[None, :] * w[:, None]
    if pleats: x = (v + 1) / 2 * pleats; saw = 1 - np.abs(x % 1 * 2 - 1); z = z + (saw - .5)[None, :] * deep * w[:, None] / w.max()
    P = S[:, None, :] + A[:, None, :] * (v[None, :] * w[:, None])[..., None] + O[:, None, :] * z[..., None]
    if fan is not None: P = P + T[:, None, :] * (np.asarray([fan(q) for q in v])[None, :] * (u ** 3)[:, None])[..., None]
    return P

def pleats(c):
    """A pleated ribbon falls and opens; another of a second metal behind it."""
    one, two, wall, warm = {'pInk': ('#5468b4', '#e8ab4a', ('#26305c', '#080b1a'), '#e6ecff'), 'pSilver': ('#dfe3ec', '#5f86c8', ('#cfd6e4', '#7b869c'), '#ffffff'), 'pRose': ('#f0b8b4', '#8c3f55', ('#f4dcd6', '#b98a8c'), '#fff1ea')}[c]
    begin((.5, .5, .55), .35); back = mat('b', wall[0], .9); ramp(back, [(0, wall[1]), (1, wall[0])], axis='Z', lo=-6, hi=5, space='World'); box((-20, 6, -20), (20, 6.2, 20), back)
    silver = mat('s', one, .3, .92, aniso=.35); bronze = mat('z', two, .34, .92, aniso=.35)
    grid('two', sweep([(3.2, 2.4, 7), (1.9, 2.0, 3.6), (1.35, 1.6, .6), (1.7, 1.8, -2.2), (3.6, 2.2, -5.2)], [.9, 1.0, 1.25, 1.5, 2.2], [.5, .9, .5, .2, -.1], pleats=62, deep=.05, cup=.35), bronze)
    grid('one', sweep([(3.0, .6, 6.4), (1.75, .2, 4.2), (.35, -.2, 2.0), (-.65, -.4, -.2), (-.85, -.8, -2.6), (-.1, -1.2, -5.0), (1.2, -1.4, -7.8)], [.35, .55, 1.15, 1.45, 1.2, 1.75, 2.6], [1.5, 1.1, .45, -.1, -.45, -.75, -1.0], pleats=84, deep=.062, cup=-.42), silver, True)
    studio([((-.75, -.5, .55), 6, warm, 3.2), ((.9, -.35, .1), 18, '#ffffff', 4.2), ((-.3, -.3, -1), 9, '#c9d4ff', 1.8), ((.35, -.9, .3), 20, warm, 1.1)], (.05, .05, .06)); lamp((2, 3, 6), (0, 6, 1), 420, 5)
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.1)

def flux(c):
    """Poured glass: a thick band that turns over itself."""
    body, wall, dark, tone, glow = {'xIce': ('#e8f1ff', ('#eceef3', '#aab2c2'), '#0c1a38', '#ffe0b8', '#6f9dff'), 'xSmoke': ('#c9b8ff', ('#2a2540', '#0b0916'), '#05030c', '#ff9ad0', '#6a4dff'), 'xHoney': ('#ffdca0', ('#fff0d8', '#e2a865'), '#4a1c06', '#fff4d8', '#ff8a4a')}[c]
    begin(); back = mat('b', wall[0], .95); ramp(back, [(0, wall[1]), (1, wall[0])], axis='Z', lo=-6, hi=5, space='World', emit=.55); box((-20, 7, -20), (20, 7.2, 20), back)
    clear = mat('g', body, .0, glass=.55, metal=.3, ior=1.6, film=460, film_ior=1.36, coat=.6)
    t = np.linspace(0, 1, 26); a = t * 2 * pi * 1.52 + 1.; r = 1.34 + .16 * np.sin(t * 7); C = curve(np.stack([.1 + r * np.cos(a), .2 + r * .8 * np.sin(a), 7.6 - 15.2 * t], -1), 1500)
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; S = np.cross(T, (0., 1., 0.)); S /= np.linalg.norm(S, axis=1)[:, None]; U = np.cross(S, T); q = np.linspace(0, 1, 1500); w = (.58 + .08 * np.sin(q * 11))[:, None, None]; e = (.5 + .5 * np.sin(q * 4.4 + .6))[:, None]; g = np.linspace(0, 2 * pi, 121)[:-1][None]
    u, v = np.sign(np.cos(g)) * np.abs(np.cos(g)) ** .9, .46 * np.sin(g) * (1 - .32 * np.cos(g) ** 2); x, y = u * np.cos(e) - v * np.sin(e), u * np.sin(e) + v * np.cos(e); grid('band', C[:, None] + w * (x[..., None] * S[:, None] + y[..., None] * U[:, None]), clear, True, True)
    studio([((-.8, -.45, .5), 10, '#ffffff', 2.6), ((.95, -.25, .35), 45, tone, 4), ((.35, -.6, -.9), 12, body, 1.1), ((-.2, -.9, -.2), 60, '#ffffff', .9), ((-.9, .3, -.6), 30, body, 1.6), ((.55, -.75, .15), 9, glow, 1.5), ((-.6, -.7, -.5), 9, glow, 1.2)], lin(dark)); lamp((2, 3, 7), (0, 7, 1), 320, 6, wall[0])
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.05, bounces=14)

def satin(c):
    """Heavy silk, very near."""
    a, b, tone = {'sRed': ('#c4122e', '#2a0208', '#ffd9c8'), 'sNavy': ('#1c49c8', '#040a26', '#d8e6ff'), 'sIvory': ('#efe3d0', '#8a6f55', '#fff4e4')}[c]
    begin((.3, .3, .34), .25); n, m = 1100, 620; z, x = np.meshgrid(np.linspace(6.2, -6.2, n), np.linspace(-3.6, 3.6, m), indexing='ij')
    def f(x, z):
        q = x * .82 + z * .57 + .55 * np.sin(z * .55 + .4) + .25 * np.sin(x * .9 - z * .35); r = -x * .57 + z * .82; h = .0
        for k, (w, d, p, s) in enumerate(((1.15, .62, .3, .35), (2.3, .24, 1.9, .6), (4.1, .09, .7, .9))): v = np.sin(q * w + p + s * np.sin(r * (.42 + .2 * k) + k * 1.7)); h = h + d * (1 - np.sqrt(v * v + .035)) * (1 + .35 * np.sin(r * .6 + k))
        return h
    y = -f(x, z) * 1.25; k = 1 / (1 + np.exp((z + 1.05 + .5 * x + .22 * np.sin(x * 1.7)) * 9)); low = -f(x * 1.0 + 2.2, z * .92 - 1.7) * 1.35 - 1.5
    cloth = mat('c', a, .36, .0, sheen=.5, spec=.7, coat=.25, coat_rough=.3, aniso=.5); ramp(cloth, [(0, a), (.55, a), (1, b)], axis='Y', lo=-1.4, hi=.3, space='World')
    grid('far', np.stack([x, y + .2, z], -1), cloth); e = -1.0 - .5 * x + .22 * np.sin(x * 1.7); t = np.linspace(0, 1, n)[:, None]; Z = e[:1] * (1 - t) - 6.4 * t; X = np.broadcast_to(np.linspace(-3.6, 3.6, m)[None], (n, m)); Z = np.broadcast_to(-1. - .5 * X + .22 * np.sin(X * 1.7), (n, m)) * (1 - t) - 7.8 * t
    roll = .32 * np.exp(-((t - .0) / .035) ** 2); solid(grid('near', np.stack([X, -f(X + 2.2, Z * .92 - 1.7) * 1.35 - 1.35 + roll, Z], -1), cloth, True), .05)
    studio([((-.8, -.4, .55), 8, tone, 4.6), ((.8, -.35, -.5), 16, tone, 2.6), ((.1, -.8, .7), 24, '#ffffff', .9)], (.03, .03, .035))
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.65)

def leaves(c):
    """Sheets of lacquer with gilded edges, one lying over the next like water that stopped."""
    dark, edge, tone = {'lOnyx': (('#727a99', '#14161f'), '#ffb84f', '#ffe6c4'), 'lPine': (('#1d9a77', '#04211a'), '#ffc879', '#e6ffee'), 'lPlum': (('#8b46c9', '#1d0a33'), '#ffa98a', '#ffe0f0')}[c]
    begin(); studio([((-.6, -.55, .7), 6, tone, 3.4), ((.95, -.3, .2), 22, tone, 5.5), ((-.2, -.5, -1), 20, edge, .9), ((-.25, -1, .42), 14, tone, .85), ((-.5, -1, .1), 50, tone, .7)], (.05, .05, .06)); gold = mat('g', edge, .2, 1.); n, m = 900, 90; x = np.linspace(-3.4, 3.4, n); N = 9
    for i in range(N):
        k = i / (N - 1); e = 3.5 - 7.4 * k + (1.05 - .35 * k) * np.sin(x * (.72 + .10 * k) + 1.1 * i * .62 + .3) + .32 * np.sin(x * 1.45 - i * .9); v = np.linspace(0, 1, m)[:, None]; down = 5.4
        Y = 3.2 - 7. * k - .95 * np.exp(-((v * down) / .55) ** 1.3) + .75 * v + .14 * np.sin(x * 1.3 + v * 3 + i); P = np.stack([np.broadcast_to(x, (m, n)), Y, e[None] - v * down], -1); front = i >= 4
        q = ramp(mat(f'd{i}', dark[0], .42, .25, coat=.6, coat_rough=.12), [(0, dark[1]), (1, mixh(dark[0], tone, .06))], axis='Z', lo=float(e.min()) - 1.5, hi=float(e.max()) - .2, space='World'); solid(grid(f's{i}', P, q, front), .05)
        T = np.gradient(P[0], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; B = np.array([0, -1., 0]); O = np.cross(T, B); a = np.linspace(0, 2 * pi, 17)[:-1]; grid(f'e{i}', P[0][:, None] + (B * np.cos(a)[None, :, None] + O[:, None] * np.sin(a)[None, :, None]) * .032, gold, front, True)
    box((-20, 9, -20), (20, 9.2, 20), mat('w', mixh(dark[0], '#000000', .6), .9)); lamp((-3, 2, 9), (0, 9, 4), 700, 5, tone)
    camera((0, -20, 0), wide=5.); return dict(look='None', view='Khronos PBR Neutral', exposure=.7)

if __name__ == '__main__':
    name, out = sys.argv[1:3]; k, _, v = name.partition('_'); part, n = (float(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1., 160)
    shoot(out, part, n, **globals()[k](v)); print('done', name, flush=True)
