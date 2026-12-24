"""Faces that move in one way each, to learn at what rate a watch draws every kind. usage: rate.py <outdir> <kind>"""
import os, sys
from PIL import Image, ImageDraw
out, kind = sys.argv[1], sys.argv[2]; gyro = kind.endswith('+gyro'); kind = kind.replace('+gyro', ''); kind, _, hand = kind.partition('+'); D = out + '/drawable'; os.makedirs(D, exist_ok=True)
Image.new('RGBA', (30, 30), (255, 180, 60, 255)).save(D + '/dot.png')
def film(n, w, h, count, ms, seq):
    fs = []
    for i in range(count):
        im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im); y = int((h - 30) * i / (count - 1)); d.ellipse((w // 2 - 15, y, w // 2 + 15, y + 30), fill=(255, 180, 60, 255))
        if w > 60:
            for k in range(12): d.arc((4 + k * 3, 4 + k * 5, w - 4 - k * 3, h - 4 - k * 5), i * 8 + k * 20, i * 8 + k * 20 + 200, fill=(255, 255 - k * 18, 120 + k * 9, 255), width=4)
        fs.append(im)
    if seq: [f.save(f'{D}/{n}_{i:02d}.webp', quality=80) for i, f in enumerate(fs)]
    else: fs[0].save(f'{D}/{n}.webp', save_all=True, append_images=fs[1:], duration=ms, loop=1, quality=80)
def part(n, x, y, w, h, count, rate, seq):
    img = f'<SequenceImages loopCount="1" frameRate="{rate}">' + ''.join(f'<Image resource="{n}_{i:02d}"/>' for i in range(count)) + '</SequenceImages>' if seq else f'<AnimatedImage resource="{n}" format="WEBP"/>'
    return f'<PartAnimatedImage x="{x}" y="{y}" width="{w}" height="{h}"><AnimationController play="TAP" beforePlaying="FIRST_FRAME" afterPlaying="FIRST_FRAME"/>{img}</PartAnimatedImage>'
dot = '<PartImage x="0" y="0" width="30" height="30"><Image resource="dot"/></PartImage>'
s = ''
if kind == 'variant':
    s = ''.join(f'<Group name="g{i}" x="{60 + i * 90}" y="300" width="30" height="30"><Variant mode="AMBIENT" target="y" value="100" duration="1.0" startOffset="0" interpolation="LINEAR"/>{dot}</Group>' for i in range(4))
if kind in ('refer', 'refer30', 'direct'):
    f = 30 if kind == 'refer30' else 60
    # a hidden part turns with the watch's own change to active, and starts a clock that others read
    s = '<Group name="on" x="0" y="0" width="2" height="2"><Variant mode="AMBIENT" target="x" value="50" duration="0.1" startOffset="0"/><Reference name="on" source="x" defaultValue="0"/></Group>'
    if kind == 'direct':
        s += ''.join(f'<Group name="g{i}" x="{60 + i * 90}" y="100" width="30" height="30"><Transform target="y" value="[REFERENCE.on] &lt; 25 ? 300 : 100"><Animation duration="1.5" fps="{f}" interpolation="OVERSHOOT"/></Transform>{dot}</Group>' for i in range(4))
    else:
        s += f'<Group name="clk" x="0" y="0" width="2" height="2"><Transform target="x" value="[REFERENCE.on] &lt; 25 ? 100 : 0"><Animation duration="1.5" fps="{f}" interpolation="LINEAR"/></Transform><Reference name="t" source="x" defaultValue="100"/></Group>'
        s += ''.join(f'<Group name="g{i}" x="{60 + i * 90}" y="300" width="30" height="30"><Transform target="y" value="300 - 180 * abs(sin([REFERENCE.t] * 0.0628 + {i} * 0)) "/>{dot}</Group>' for i in range(4))
if kind == 'sweep':
    s = f'<Group name="g" x="60" y="100" width="30" height="30"><Transform target="y" value="100 + 200 * abs(sin([SECOND_MILLISECOND] * 3.14159))"/>{dot}</Group>'
for k, (w, h, c, ms, seq, n) in {'web60': (60, 300, 90, 16, 0, 1), 'web30': (60, 300, 45, 33, 0, 1), 'seq60': (60, 300, 90, 60, 1, 1), 'seq30': (60, 300, 45, 30, 1, 1),
        'big4web': (110, 190, 30, 33, 0, 4), 'big4seq': (110, 190, 30, 30, 1, 4), 'big1web60': (110, 190, 60, 16, 0, 1)}.items():
    if kind == k:
        film('f', w, h, c, ms, seq); ps = ''.join(part('f', 225 - n * w // 2 + i * w, 225 - h // 2, w, h, c, ms, seq) for i in range(n)); s = ps
# "+hand": a second hand in step with the screen, seen or unseen. Does it make the watch draw everything at that pace?
if hand:
    Image.new('RGBA', (4, 200), (255, 90, 42, 255)).save(D + '/hand.png'); how, a = hand.split('-') if '-' in hand else (hand, '255')
    s += f'<AnalogClock x="0" y="0" width="450" height="450" alpha="{a}"><SecondHand resource="hand" x="223" y="25" width="4" height="200" pivotX="0.5" pivotY="1.0"><Sweep frequency="{how}"/></SecondHand></AnalogClock>'
if gyro: s = f'<Group name="gy" x="0" y="0" width="450" height="450"><Gyro x="10 * clamp([ACCELEROMETER_ANGLE_X], -40, 40) / 40"/>{s}</Group>'
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF101018">{s}</Scene></WatchFace>')
