"""Pieces the watch moves by itself, by a clock that starts when it wakes. usage: glide.py <outdir> <kind>
kinds: there    the clock runs to 1000 awake and back to 0 asleep
       latch    the clock only ever runs forward: every wake sends it 1000 further
       latch30  the same, with the animation asked for thirty times a second
       order    still: does a group turn first or stretch first, and does it cut what leaves its box?"""
import os, sys
from PIL import Image, ImageDraw
out, kind = sys.argv[1], sys.argv[2]; D = out + '/drawable'; os.makedirs(D, exist_ok=True); D += '/'
Image.new('RGBA', (30, 30), (255, 180, 60, 255)).save(D + 'dot.png')
on = '<Group name="on" x="0" y="0" width="2" height="2"><Variant mode="AMBIENT" target="x" value="50" duration="0.1" startOffset="0"/><Reference name="on" source="x" defaultValue="0"/></Group>'
hid = lambda n, v, a='', d=0: f'<Group name="{n}" x="0" y="0" width="2" height="2"><Transform target="x" value="{v}">{a}</Transform><Reference name="{n}" source="x" defaultValue="{d}"/></Group>'
anim = lambda f: f'<Animation duration="1.5" fps="{f}" interpolation="LINEAR"/>'
dot = '<PartImage x="0" y="0" width="30" height="30"><Image resource="dot"/></PartImage>'
if kind == 'order':
    im = Image.new('RGBA', (100, 60)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 99, 59), fill=(60, 120, 255, 255)); d.rectangle((0, 0, 30, 20), fill=(255, 180, 60, 255)); im.save(D + 'box.png')
    p = '<PartImage x="0" y="0" width="100" height="60"><Image resource="box"/></PartImage>'
    g = lambda n, x, y, a, inner, w=100, h=60: f'<Group name="{n}" x="{x}" y="{y}" width="{w}" height="{h}" pivotX="0.5" pivotY="0.5" {a}>{inner}</Group>'
    s = g('both', 90, 80, 'angle="40" scaleX="1.5" scaleY="0.6"', p) + g('nest', 250, 80, 'angle="40"', g('in', 0, 0, 'scaleX="1.5" scaleY="0.6"', p))
    s += g('tsen', 90, 200, 'scaleX="1.5" scaleY="0.6"', g('in2', 0, 0, 'angle="40"', p)) + g('cut', 270, 215, '', p, 60, 30)
    s += '<Group name="mv" x="200" y="330" width="100" height="60" pivotX="0.5" pivotY="1.0"><Transform target="scaleY" value="0.5"/><Transform target="scaleX" value="1.2"/>' + p + '</Group>'
else:
    f = 30 if kind.endswith('30') else 60
    if kind == 'there': s = on + hid('t', '[REFERENCE.on] &lt; 25 ? 1000 : 0', anim(f), 1000); T = '[REFERENCE.t]'
    else:
        s = on + hid('base', '[REFERENCE.on] &gt;= 25 ? [REFERENCE.goal] : [REFERENCE.base]') + hid('goal', '[REFERENCE.on] &lt; 25 ? [REFERENCE.base] + 1000 : [REFERENCE.goal]') + hid('t', '[REFERENCE.goal]', anim(f))
        T = 'clamp([REFERENCE.t] - [REFERENCE.base], 0, 1000)'
    s += f'<Group name="ball" x="210" y="380" width="30" height="30"><Transform target="y" value="[REFERENCE.on] &gt;= 25 ? 380 : 380 - 300 * abs(sin({T} * 0.0062832))"/>{dot}</Group>'
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF101018">{s}</Scene></WatchFace>')
