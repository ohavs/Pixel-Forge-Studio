"""The digits a watch prints with, as the smallest font the app can carry: only 0-9 and the colon, at the one weight the dial uses.
digits.py  writes app/.../fonts/dial-*.woff2 and prints the @font-face lines for fonts.css. All of the sources are under the SIL Open Font License."""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent.parent / 'app/src/main/assets/studio/fonts'
CUTS = {'Wheel': ('Archivo', dict(wght=440, wdth=106)), 'Narrow': ('Archivo', dict(wght=560, wdth=84)),
        'Caslon': ('LibreCaslonText', dict(wght=640)), 'Mont': ('Montserrat', dict(wght=540)), 'Garamond': ('EBGaramond', dict(wght=600))}

for name, (src, ax) in CUTS.items():
    f = instantiateVariableFont(TTFont(HERE / 'fonts' / f'{src}.ttf'), ax)
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['lnum', 'tnum']; o.hinting = False; o.name_IDs = [0, 13, 14]
    s = subset.Subsetter(o); s.populate(text='0123456789:'); s.subset(f)
    p = OUT / f'dial-{name.lower()}.woff2'; f.flavor = 'woff2'; f.save(p)
    print(f"@font-face {{ font-family: 'Dial {name}'; font-style: normal; font-weight: 500; font-display: block; src: url(fonts/{p.name}) format('woff2');}}")
