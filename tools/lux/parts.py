"""Parts that many watches share. Everything is measured in screen units."""
from forge import *

def bed(w, r, mat, holes=None):
    """The dial plate. holes: windows cut through it."""
    g = disc(r + 2)
    if holes is not None: g = g.difference(holes)
    w.solid(g, -3, 3, mat, 0)
def flange(w, r0, r1, h, mat, lip=None, top=None):
    """The sloping inner wall between the dial and the crystal, and the polished ring that holds the crystal."""
    w.turned([(r0, -3), (r0, .6), (r1, h)], mat)
    if top: w.turned([(r1, h), (r1 + 1.2, h + 1.6), (r1 + (top - r1) * .35, h + 2.6), (r1 + (top - r1) * .36, h + 1.4), (top - 1.5, h - .6), (top, h - 3)], lip or mat)
def minute_track(w, r, l5, l1, w5, w1, ink, z=.0, skip=lambda i: False):
    w.solid(join([ticks(60, r - l5, r, w5, lambda i: i % 5 == 0 and not skip(i)), ticks(60, r - l1, r, w1, lambda i: i % 5 and not skip(i))]), z, .25, ink)
def date_window(w, x, y, ww, hh, frame=None, paper='#f6f6f3', r=2, ink='#111111', size=.68):
    """A white date wheel behind a window. The number itself is added by the app."""
    w.solid(rrect(ww + 8, hh + 8, 0, x, y), -3.4, 1, w.printed(paper))
    w.meta['date'] = dict(x=x, y=y, w=ww, h=hh, ink=ink, size=hh * size)
    if frame: w.solid(rrect(ww + 3.4, hh + 3.4, r + 1, x, y).difference(rrect(ww, hh, r, x, y)), 0, 1.4, frame, .6)
def cyclops(w, x, y, ww, hh, r, z=30):
    """The magnifier over the date: a lens with rounded shoulders."""
    g = rrect(ww, hh, r, x, y); w.solid(g, z, 7, w.glass(), 4.6, 6).visible_shadow = False
def bars(w, items, metal, lume, z=0, h=4.2, wall=2.1, bevel=.9):
    """Hour markers with lume: (shape pointing up around its own centre, radius, angle)."""
    for g, r, a in items: w.framed(at(g, r, a), z, h, metal, lume, wall, bevel)
def facet_bars(w, r, l, wd, metal, hrs, h=5, z=0, double=()):
    for i in hrs:
        for dx in ((-wd * .62, wd * .62) if i in double else (0,)):
            c = r; a = i * 30
            w.ridge(wd, l, h, metal, c, a, z, l * .06, l * .06) if not dx else shifted(w, wd, l, h, metal, c, a, z, dx)
def shifted(w, wd, l, h, metal, r, a, z, dx):
    c, q = math.cos(-a * RAD), math.sin(-a * RAD); p = [(-wd / 2, -l / 2, 0), (wd / 2, -l / 2, 0), (wd / 2, l / 2, 0), (-wd / 2, l / 2, 0), (0, -l / 2 + l * .06, h), (0, l / 2 - l * .06, h)]
    w.mesh([((x + dx) * c - (y + r) * q, (x + dx) * q + (y + r) * c, zz + z) for x, y, zz in p], [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], metal)
def arc_line(r, a0, a1, wd): return LineString([pt(r, a0 + (a1 - a0) * i / 40) for i in range(41)]).buffer(wd / 2, 4, cap_style=2)
def pin(w, metal, z, r=9, h=3, hole=True):
    """The boss of a hand and the axle in it."""
    w.solid(disc(r), z, h, metal, 1.2, 3)
    if hole: w.solid(ring(r * .3, r * .5), z + h, .6, metal, .25)

# ---------------------------------------------------------------- bezels
def knurl(w, r0, r1, n, mat, z=20, deep=5):
    """A bezel edge cut with round notches for the fingers."""
    cut = join([Point(*pt(r1 + deep * .55, i * 360 / n)).buffer(deep, 20) for i in range(n)])
    w.solid(disc(r1).buffer(0).difference(cut).difference(disc(r0)), z - 30, 30, mat, 3, 4)
def insert(w, r0, z0, r1, z1, mat, marks=None, ink=None, edge=None):
    """A sloping ceramic ring with sunken marks filled with metal."""
    if edge: w.turned([(r0 - 1.6, z0 + .8), (r0, z0 + 1)], edge); w.turned([(r1, z1 + 1), (r1 + 1.6, z1 + .6), (r1 + 3, z1 - 3)], edge)
    w.turned([(r0, z0), (r1, z1)], mat)
    if marks is not None: w.on_cone(marks, r0, z0, r1, z1, ink)
def smooth_bezel(w, r0, r1, z, mat, drop=16):
    n = 14; w.turned([(r0, z - 4), (r0 + 1, z)] + [(r0 + 1 + (r1 - r0 - 1) * math.sin(i / n * math.pi / 2), z - drop * (1 - math.cos(i / n * math.pi / 2))) for i in range(1, n + 1)], mat, smooth=True)

# ---------------------------------------------------------------- hands
def baton(l, w0, w1, tail=0, tw=None, tip=0):
    tw = tw or w0; p = [(-w0 / 2, 0), (-w1 / 2, l - tip)]
    p += [(0, l), (w1 / 2, l - tip)] if tip else [(w1 / 2, l)]
    p += [(w0 / 2, 0)]; g = Polygon(p)
    return join([g, box(-tw / 2, -tail, tw / 2, .5)]) if tail else g
def slot_hand(w, l, wd, lume_from, lume_to, lw, metal, lume, tail, z, boss=10, h=3.2, tip=0, tw=None, taper=0):
    """A straight hand with a slot of lume."""
    g = join([baton(l, wd + taper, wd, tail, tw, tip), disc(boss)]); s = AF.translate(rrect(lw, lume_to - lume_from, min(1, lw / 3)), 0, (lume_from + lume_to) / 2)
    w.solid(g.difference(s), z, h, metal, 1.1, 3); w.solid(s.buffer(.4), z, h * .72, lume)
def lollipop(w, l, tail, r, at_, metal, lume, z, wd=1.7, tail_disc=0, boss=6.5, tw=None):
    """A seconds hand with a dot of lume."""
    g = join([Polygon([(-wd * .62, 0), (-wd * .36, l), (wd * .36, l), (wd * .62, 0)]), box(-(tw or wd * 1.3) / 2, -tail, (tw or wd * 1.3) / 2, 0), disc(boss), disc(tail_disc, 0, -tail) if tail_disc else None])
    if r: g = join([g, disc(r, 0, at_)]).difference(disc(r - 1.7, 0, at_)); w.solid(disc(r - 1.4, 0, at_), z, 1.6, lume, .5)
    w.solid(g, z, 2, metal, .7, 2)
