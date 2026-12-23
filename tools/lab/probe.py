"""Builds a probe face that answers how the watch really runs taps, wake-up animations, blending and ambient moves."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; os.makedirs(out + '/drawable', exist_ok=True)
F = ImageFont.load_default(40)
def frame(i, c, bg=None):
    im = Image.new('RGBA', (90, 90), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse((5, 5, 85, 85), outline=c, width=5); d.text((45, 45), str(i), fill=c, font=F, anchor='mm'); return im
def anim(n, c):
    fs = [frame(i, c) for i in range(20)]; fs[0].save(f'{out}/drawable/{n}.webp', save_all=True, append_images=fs[1:], duration=100, loop=1, lossless=True)
    return fs
anim('wake', (90, 255, 120, 255)); anim('tap', (255, 200, 60, 255))
for i, f in enumerate(anim('seq', (120, 180, 255, 255))): f.save(f'{out}/drawable/s{i}.png')
frame('S', (255, 60, 60, 255)).save(out + '/drawable/still.png')
Image.new('RGBA', (90, 90), (255, 255, 255, 255)).save(out + '/drawable/full.png')
g = Image.new('RGB', (450, 450)); [g.putpixel((x, y), (30 + x // 6, 20, 60 + y // 5)) for x in range(450) for y in range(450)]; g.save(out + '/drawable/bg.png')
Image.new('RGB', (450, 450)).save(out + '/drawable/preview.png')
def pai(x, y, play, img, extra='', b='HIDE', a='HIDE', at='', thumb=''):
    return f'<PartAnimatedImage x="{x}" y="{y}" width="90" height="90" {at}>{thumb}<AnimationController play="{play}" beforePlaying="{b}" afterPlaying="{a}"/>{img}</PartAnimatedImage>'
W = lambda n, t='': f'<AnimatedImage resource="{n}" format="WEBP"{t}/>'
still = '<PartImage x="0" y="0" width="90" height="90"><Image resource="still"/></PartImage>'
seq = '<SequenceImages frameRate="10" loopCount="1">' + ''.join(f'<Image resource="s{i}"/>' for i in range(20)) + '</SequenceImages>'
grp = lambda n, x, y, s: f'<Group name="{n}" x="{x}" y="{y}" width="90" height="90">{s}</Group>'
lab = lambda x, y, t: f'<PartText x="{x}" y="{y}" width="110" height="20"><Text align="CENTER"><Font family="SYNC_TO_DEVICE" size="14" color="#FFFFFFFF">{t}</Font></Text></PartText>'
s = ''
# row 1: wake by webp / wake by sequence / tap on its own area
s += pai(70, 60, 'ON_VISIBLE', W('wake'), b='HIDE', a='THUMBNAIL', thumb='<Thumbnail resource="still"/>') + lab(60, 150, 'A wake webp')
s += pai(180, 60, 'ON_VISIBLE', seq, b='FIRST_FRAME', a='DO_NOTHING') + lab(170, 150, 'B wake seq')
s += pai(290, 60, 'TAP', W('tap'), b='FIRST_FRAME', a='FIRST_FRAME') + lab(280, 150, 'C tap')
# row 2: still digit replaced while an animation runs, using SRC and DST_OUT
s += grp('d', 25, 175, still + pai(0, 0, 'ON_VISIBLE', W('wake'), at='blendMode="SRC"') + pai(0, 0, 'TAP', W('tap'), at='blendMode="SRC"')) + lab(15, 265, 'D SRC')
s += grp('e', 130, 175, still + '<PartImage x="0" y="0" width="45" height="90" blendMode="DST_OUT"><Image resource="full"/></PartImage>') + lab(120, 265, 'E DST_OUT')
s += grp('m', 235, 175, still + '<PartImage x="0" y="0" width="45" height="90" renderMode="MASK"><Image resource="full"/></PartImage>') + lab(225, 265, 'F MASK')
s += grp('sw', 340, 175, f'{pai(0,0,"ON_VISIBLE TAP",W("wake"),b="FIRST_FRAME",a="FIRST_FRAME")}') + lab(330, 265, 'G both')
# row 3: ambient moves
s += '<Group name="h" x="70" y="295" width="90" height="90" pivotX="0.5" pivotY="0.5"><Variant mode="AMBIENT" target="angle" value="-180" duration="1.0" interpolation="OVERSHOOT"/>' + still + '</Group>' + lab(60, 385, 'H angle')
s += '<Group name="i" x="180" y="295" width="90" height="90"><Variant mode="AMBIENT" target="alpha" value="60" duration="0.5" startOffset="0.5"/>' + still + '</Group>' + lab(170, 385, 'I alpha')
cyc = f'<AnimatedImages change="TAP">{W("wake")}{W("tap")}</AnimatedImages>'
s += pai(290, 295, 'ON_VISIBLE TAP', cyc, b='FIRST_FRAME', a='FIRST_FRAME') + lab(280, 385, 'J cycle')
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF000000"><PartImage x="0" y="0" width="450" height="450"><Variant mode="AMBIENT" target="alpha" value="0"/><Image resource="bg"/></PartImage>{s}</Scene></WatchFace>')
