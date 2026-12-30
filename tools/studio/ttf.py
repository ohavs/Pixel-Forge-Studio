"""Turns the studio's text fonts into small static TTFs the watch can use for live texts.
Line metrics are rewritten so the middle of the line is the middle of the digits, which makes placement exact."""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
R = os.path.join(os.path.dirname(__file__), '../../app/src/main/assets/studio/'); O = R + 'ttf/'; os.makedirs(O, exist_ok=True)
F = R + 'fonts/'
# name: file, axes, slant
W = {'saira7': ('sairasemicondensed-l-8c6e2', {}, 0), 'saira6': ('sairasemicondensed-l-0ea28', {}, 0), 'dseg': ('dseg7', {}, 0), 'doto': ('doto-l-99a06', {}, 0), 'geistmono': ('geistmono-l-b2948', {}, 0),
     'flex8': ('googlesansflex-l-b0b14', {'wght': 800}, 0), 'flex7': ('googlesansflex-l-b0b14', {'wght': 700}, 0), 'anybody115': ('anybody-l-35486', {'wdth': 115}, 0), 'anybody100': ('anybody-l-35486', {'wdth': 100}, 0),
     'geist6': ('geist-l-e09ad', {'wght': 600}, 0), 'geist5': ('geist-l-e09ad', {'wght': 500}, 0), 'marcellus': ('marcellus-l-9d486', {}, 0), 'jost5': ('jost-l-35841', {'wght': 500}, 0),
     'redhat6': ('redhatdisplay-l-1a053', {'wght': 600}, 0), 'redhat7': ('redhatdisplay-l-1a053', {'wght': 700}, 0), 'sairai8': ('saira-l-d7e95', {'wght': 800, 'wdth': 112}, .25), 'sairai7': ('saira-l-d7e95', {'wght': 700, 'wdth': 100}, .25)}
# Fonts that also write Hebrew: letters and Latin come in two files and leave in one.
H = {'frank9': ('frankruhllibre', 900), 'frank5': ('frankruhllibre', 500), 'heebo3': ('heebo', 300), 'heebo5': ('heebo', 500), 'heebo7': ('heebo', 700), 'karantina7': ('karantina', 700), 'rubik5': ('rubik', 500), 'rubik6': ('rubik', 600), 'rubik7': ('rubik', 700), 'heebo9': ('heebo', 900), 'rubik9': ('rubik', 900), 'fredoka5': ('fredoka', 500), 'fredoka6': ('fredoka', 600)}
W |= {'outfit2': ('outfit-l-35708', {'wght': 200}, 0), 'outfit3': ('outfit-l-35708', {'wght': 300}, 0), 'outfit4': ('outfit-l-35708', {'wght': 400}, 0), 'outfit8': ('outfit-l-35708', {'wght': 800}, 0), 'abril': ('abrilfatface-l-91510', {}, 0), 'bagel': ('bagelfatone-l-f146e', {}, 0), 'dela': ('delagothicone-l-41f77', {}, 0), 'anton': ('anton-l-a6f39', {}, 0), 'monoton': ('monoton-l-3a1d1', {}, 0), 'climate': ('climatecrisis-l-0a838', {}, 0), 'unbounded9': ('unbounded-l-5fe66', {'wght': 900}, 0), **{n: (f, {'wght': w}, 0) for n, (f, w) in H.items()}}
def load(n, f, ax):
    if n not in H: t = TTFont(F + f + '.woff2'); t.flavor = None; return instancer.instantiateVariableFont(t, {k: v for k, v in ax.items()}) if 'fvar' in t else t
    import glob, tempfile
    from fontTools.merge import Merger
    P = []
    for part, uni in (('l', [*range(0x20, 0x7f), 0xb0, 0xb7, 0x2019, 0x2026, 0x2013]), ('h', [*range(0x5d0, 0x5eb), 0x5be, 0x5f3, 0x5f4])):
        t = TTFont(glob.glob(f'{F}{f}-{part}-*.woff2')[0]); t.flavor = None
        if 'fvar' in t: t = instancer.instantiateVariableFont(t, ax)
        o = subset.Options(); o.layout_features = ['kern'] if part == 'l' else []; o.hinting = False; o.notdef_outline = True; s = subset.Subsetter(o); s.populate(unicodes=uni); s.subset(t); p = tempfile.mktemp('.ttf'); t.save(p); P.append(p)
    return Merger().merge(P)
ONLY = sys.argv[1:]
tot = 0
for n, (f, ax, sl) in W.items():
    if ONLY and n not in ONLY: continue
    t = load(n, f, ax)
    o = subset.Options(); o.layout_features = ['kern']; o.hinting = False; o.name_IDs = [1, 2, 4, 6]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=[*range(0x20, 0x7f), 0xb0, 0xb7, 0x2019, 0x2026, 0x2013, *range(0x5d0, 0x5eb), 0x5be, 0x5f3, 0x5f4]); s.subset(t)
    g = t['glyf']; cm = t.getBestCmap(); e = t['head'].unitsPerEm; b = g[cm[ord('8')]]
    k = (b.yMax + b.yMin) / 2
    if sl:
        from fontTools.pens.ttGlyphPen import TTGlyphPen
        from fontTools.pens.transformPen import TransformPen
        gs = t.getGlyphSet(); new = {}
        for gn in t.getGlyphOrder():
            p = TTGlyphPen(gs); gs[gn].draw(TransformPen(p, (1, 0, sl, 1, 0, 0))); new[gn] = p.glyph()
        for gn, q in new.items(): g[gn] = q; q.recalcBounds(g); t['hmtx'][gn] = (t['hmtx'][gn][0], getattr(q, 'xMin', 0) or 0)
    a, d = round(.62 * e + k), round(.62 * e - k)
    h = t['hhea']; h.ascent, h.descent, h.lineGap = a, -d, 0
    x = t['OS/2']; x.sTypoAscender, x.sTypoDescender, x.sTypoLineGap, x.usWinAscent, x.usWinDescent = a, -d, 0, a, d; t['head'].yMax, t['head'].yMin = a, -d
    t.save(O + n + '.ttf', reorderTables=True); tot += os.path.getsize(O + n + '.ttf')
print(len(W), 'fonts', tot // 1024, 'KB')
