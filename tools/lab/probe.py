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
K = Image.new('RGBA', (4, 4), (255, 255, 255, 255)); K2 = K.copy(); K2.putpixel((0, 0), (255, 255, 255, 254)); K.save(f'{out}/drawable/mask.webp', save_all=True, append_images=[K2], duration=[1000, 1000], loop=1, lossless=True)
def pa(x, y, w, h, play, img, at='', b='FIRST_FRAME', a='FIRST_FRAME'):
    return f'<PartAnimatedImage x="{x}" y="{y}" width="{w}" height="{h}" {at}><AnimationController play="{play}" beforePlaying="{b}" afterPlaying="{a}"/>{img}</PartAnimatedImage>'
rest = lambda: pa(0, 0, 90, 90, 'ON_VISIBLE', W('wake'))
swap = lambda: rest() + pa(0, 0, 90, 90, 'TAP', W('mask'), 'blendMode="DST_OUT"', 'HIDE', 'HIDE') + pa(0, 0, 90, 90, 'TAP', W('tap'), '', 'HIDE', 'HIDE')
s = ''
# A: rest picture knocked out by a small mask while the tap picture plays
s += grp('a', 70, 60, swap()) + lab(60, 150, 'A swap')
# B: two pictures side by side whose tap areas cover each other: do both play?
s += grp('b1', 170, 60, pa(0, 0, 90, 90, 'TAP', W('tap'))) + grp('b2', 215, 60, pa(0, 0, 90, 90, 'TAP', W('wake'))) + lab(180, 150, 'B overlap')
# C: a group with a launch-free transparent tap plate on top of a tap picture
s += pa(320, 60, 90, 90, 'TAP', W('tap')) + '<PartImage x="320" y="60" width="90" height="90" alpha="1"><Image resource="full"/></PartImage>' + lab(310, 150, 'C covered')
# D: cycle that goes wake, tap
s += pa(25, 175, 90, 90, 'ON_VISIBLE TAP', f'<AnimatedImages change="TAP">{W("wake")}{W("tap")}</AnimatedImages>') + lab(15, 265, 'D cycle')
# E: tap picture inside a condition on the hour digit, inside a rotated and scaled group
s += '<Group name="e" x="130" y="175" width="90" height="90" pivotX="0.5" pivotY="0.5" angle="20" scaleX="0.8" scaleY="0.8"><Condition><Expressions><Expression name="z"><![CDATA[floor([MINUTE]/10) >= 0]]></Expression></Expressions><Compare expression="z">' + swap() + '</Compare></Condition></Group>' + lab(120, 265, 'E cond')
# F: animated picture with multiply blending over the dial
s += pa(235, 175, 90, 90, 'ON_VISIBLE TAP', W('wake'), 'blendMode="SCREEN"') + lab(225, 265, 'F screen')
# G: tap areas much larger than the picture, through a big almost empty frame
big = [Image.new('RGBA', (180, 180)) for _ in range(20)]
for i, im in enumerate(big): im.paste(frame(i, (255, 120, 220, 255)), (90, 0))
big[0].save(f'{out}/drawable/big.webp', save_all=True, append_images=big[1:], duration=100, loop=1, lossless=True)
s += pa(250, 175, 180, 180, 'TAP', W('big')) + lab(330, 265, 'G big')
s += '<Group name="h" x="70" y="295" width="90" height="90" pivotX="0.5" pivotY="0.5"><Variant mode="AMBIENT" target="angle" value="-360" duration="1.0" interpolation="OVERSHOOT"/>' + still + '</Group>' + lab(60, 385, 'H -360')
s += '<Group name="i" x="180" y="295" width="90" height="90"><Variant mode="AMBIENT" target="x" value="180"/><Transform target="x" value="180 + 20 * sin([SECOND_MILLISECOND] * 6.28)"/>' + still + '</Group>' + lab(170, 385, 'I x expr')
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF000000"><PartImage x="0" y="0" width="450" height="450"><Variant mode="AMBIENT" target="alpha" value="0"/><Image resource="bg"/></PartImage>{s}</Scene></WatchFace>')
