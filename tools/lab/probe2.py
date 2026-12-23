"""Second probe: hiding a rest picture while the wake picture plays, group layers, live texts, orbits and slots."""
import os, sys, shutil
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; D = out + '/drawable'; os.makedirs(D, exist_ok=True); os.makedirs(out + '/font', exist_ok=True)
R = 'app/src/main/assets/studio/ttf/'
for f in ('jost5', 'saira7', 'geist6', 'doto'): shutil.copy(R + f + '.ttf', out + '/font/')
F = ImageFont.load_default(40)
def fr(i, c, fill=None, s=80):
    im = Image.new('RGBA', (s, s)); d = ImageDraw.Draw(im); d.ellipse((4, 4, s - 4, s - 4), outline=c, width=5, fill=fill); d.text((s / 2, s / 2), str(i), fill=c, font=F, anchor='mm'); return im
def anim(n, fs, ms): fs[0].save(f'{D}/{n}.webp', save_all=True, append_images=fs[1:], duration=ms, loop=1, lossless=True)
rest = fr('R', (255, 255, 255, 255)); anim('wake', [fr(i, (90, 255, 120, 255)) for i in range(12)] + [rest], [100] * 12 + [200]); anim('tap', [rest] + [fr(i, (255, 200, 60, 255)) for i in range(12)] + [rest], 100)
W = Image.new('RGBA', (8, 8), (255, 255, 255, 255)); W2 = W.copy(); W2.putpixel((0, 0), (255, 255, 255, 250)); anim('mask', [W, W2], [600, 650])
rest.save(D + '/rest.png'); Image.new('RGBA', (40, 40), (255, 255, 255, 255)).save(D + '/full.png')
fr('8', (255, 90, 90, 255), (60, 20, 20, 255), 60).save(D + '/ball.png')
g = Image.new('RGB', (450, 450)); [g.putpixel((x, y), (30 + x // 6, 20, 60 + y // 5)) for x in range(450) for y in range(450)]; g.save(D + '/bg.png')
def pa(play, img, at='', b='HIDE', a='HIDE', x=0, y=0, w=80, h=80): return f'<PartAnimatedImage x="{x}" y="{y}" width="{w}" height="{h}" {at}><AnimationController play="{play}" beforePlaying="{b}" afterPlaying="{a}"/><AnimatedImage resource="{img}" format="WEBP"/></PartAnimatedImage>'
G = lambda n, x, y, s, w=80, h=80, at='': f'<Group name="{n}" x="{x}" y="{y}" width="{w}" height="{h}" {at}>{s}</Group>'
I = lambda r, x, y, w, h, at='', s='': f'<PartImage x="{x}" y="{y}" width="{w}" height="{h}" {at}>{s}<Image resource="{r}"/></PartImage>'
def T(x, y, w, h, fam, z, t, al='CENTER', extra=''): return f'<PartDraw x="{x}" y="{y}" width="{w}" height="{h}"><Rectangle x="0" y="0" width="{w}" height="{h}"><Stroke color="#66FFFFFF" thickness="1"/></Rectangle><Line startX="0" startY="{h/2}" endX="{w}" endY="{h/2}"><Stroke color="#99FF6060" thickness="1"/></Line></PartDraw><PartText x="{x}" y="{y}" width="{w}" height="{h}"><Text align="{al}" ellipsis="TRUE"><Font family="{fam}" size="{z}" color="#FFFFFFFF">{t}</Font></Text></PartText>'
P = lambda e: '<Parameter expression="' + e.replace('"', '&quot;') + '"/>'
B = pa('TAP', 'tap', '', 'FIRST_FRAME', 'FIRST_FRAME'); K = pa('ON_VISIBLE', 'mask', 'blendMode="DST_OUT"'); A = pa('ON_VISIBLE', 'wake')
s = ''
s += G('a', 70, 50, B + K + A)                                                                           # rest, hidden while the wake plays
s += G('b', 170, 50, I('rest', 0, 0, 80, 80) + I('full', 0, 0, 40, 80, 'blendMode="DST_OUT"'))           # does a hole reach the dial?
s += G('c', 270, 50, I('rest', 0, 0, 80, 80) + G('c2', 0, 0, I('full', 0, 0, 40, 80, 'blendMode="DST_OUT"')))  # hole from an inner group
s += G('d', 350, 100, '<Condition><Expressions><Expression name="z"><![CDATA[[MINUTE] % 2 == 0]]></Expression></Expressions><Compare expression="z">' + G('d1', 0, 0, B + K + A) + '</Compare><Default>' + G('d2', 0, 0, B + K + A) + '</Default></Condition>')
s += T(20, 150, 130, 30, 'jost5', 24, '<Upper><Template>%s %s' + P('[DAY_OF_WEEK_S]') + P('[DAY]') + '</Template></Upper>')
s += T(160, 150, 120, 30, 'jost5', 24, '<Template>%s' + P('[DAY_OF_WEEK] == 4 ? "WED" : "OTHER"') + '</Template>')
s += T(20, 190, 130, 40, 'saira7', 32, '<Template>%s' + P('numberFormat("#,##0", 7482)') + '</Template>', 'START')
s += T(160, 190, 120, 40, 'geist6', 32, '<Template>%s%%' + P('[BATTERY_PERCENT]') + '</Template>', 'END')
s += T(290, 190, 120, 40, 'doto', 32, '<Template>%s' + P('subText("SUNMONTUEWEDTHUFRISAT", ([DAY_OF_WEEK]-1)*3, [DAY_OF_WEEK]*3)') + '</Template>')
s += '<PartText x="0" y="0" width="450" height="450"><TextCircular centerX="225" centerY="225" width="400" height="400" startAngle="-60" endAngle="60" direction="CLOCKWISE" align="CENTER"><Font family="jost5" size="22" color="#FFFFFFFF"><Upper><Template>%s %s %s' + P('[DAY_OF_WEEK_S]') + P('[DAY]') + P('[MONTH_S]') + '</Template></Upper></Font></TextCircular></PartText>'
s += G('v', 40, 250, G('v1', 0, 0, I('ball', 0, 0, 60, 60), 60, 60, '') + '', 60, 60)
# x moved by an expression and by the ambient variant at once
s += '<Group name="vx" x="110" y="250" width="60" height="60"><Variant mode="AMBIENT" target="x" value="170" duration="0.8" startOffset="0.2" interpolation="CUBIC_BEZIER" controls="0.24 1.8 0.36 1.0"/><Transform target="x" value="110 + 10 * ([SECOND] % 2)"/>' + I('ball', 0, 0, 60, 60) + '</Group>'
s += '<Group name="vs" x="190" y="250" width="60" height="60" pivotX="0.5" pivotY="0.5"><Variant mode="AMBIENT" target="scaleX" value="0.5" interpolation="CUBIC_BEZIER" controls="0.24 1.8 0.36 1.0"/><Variant mode="AMBIENT" target="scaleY" value="0.5" interpolation="CUBIC_BEZIER" controls="0.24 1.8 0.36 1.0"/>' + I('ball', 0, 0, 60, 60) + '</Group>'
# upright ball riding on a hand, one lap on wake
piv = lambda n, a, v, s: f'<Group name="{n}" x="0" y="0" width="60" height="60" pivotX="0.5" pivotY="0.5"><Variant mode="AMBIENT" target="angle" value="{v}" interpolation="CUBIC_BEZIER" controls="0.24 1.8 0.36 1.0"/>{s}</Group>'
tr = lambda n, e, w, s, x=0, y=0: f'<Group name="{n}" x="{x}" y="{y}" width="{w}" height="{w}" pivotX="0.5" pivotY="0.5"><Transform target="angle" value="{e}"/>{s}</Group>'
s += f'<Group name="o0" x="260" y="250" width="160" height="160" pivotX="0.5" pivotY="0.5"><Variant mode="AMBIENT" target="angle" value="-360" interpolation="CUBIC_BEZIER" controls="0.24 1.8 0.36 1.0"/>' + tr('o1', '[SECOND_MILLISECOND] * 6', 160, tr('o2', '-[SECOND_MILLISECOND] * 6', 60, piv('o3', 0, 360, I('ball', 0, 0, 60, 60)), 50, 0)) + '</Group>'
s += '<PartDraw x="60" y="320" width="80" height="80"><Arc centerX="40" centerY="40" width="60" height="60" startAngle="0" endAngle="90" direction="CLOCKWISE"><Stroke color="#FFFFD040" thickness="14" cap="BUTT"/><Transform target="endAngle" value="90 + [SECOND]"/></Arc></PartDraw>'
s += '<ComplicationSlot x="150" y="330" width="100" height="70" slotId="3" name="slot3" displayName="app_name" supportedTypes="RANGED_VALUE SHORT_TEXT MONOCHROMATIC_IMAGE EMPTY" isCustomizable="TRUE"><DefaultProviderPolicy defaultSystemProvider="WATCH_BATTERY" defaultSystemProviderType="RANGED_VALUE"/><BoundingOval x="0" y="0" width="100" height="70"/>'
def ct(ty, body): return f'<Complication type="{ty}">{body}</Complication>'
tx = lambda e, y: f'<PartText x="0" y="{y}" width="100" height="26"><Text align="CENTER"><Font family="geist6" size="20" color="#FFFFFFFF"><Template>%s{P(e)}</Template></Font></Text></PartText>'
s += ct('RANGED_VALUE', tx('[COMPLICATION.TEXT]', 0) + tx('round([COMPLICATION.RANGED_VALUE_VALUE])', 24) + '<PartImage x="40" y="50" width="20" height="20" tintColor="#FFFFD040"><Image resource="[COMPLICATION.MONOCHROMATIC_IMAGE]"/></PartImage>') + ct('SHORT_TEXT', tx('[COMPLICATION.TEXT]', 10)) + ct('EMPTY', '<Group name="e" x="0" y="0" width="1" height="1"/>') + '</ComplicationSlot>'
gy = '<Group name="gy" x="20" y="250" width="60" height="60"><Gyro x="10 * clamp([ACCELEROMETER_ANGLE_X], -40, 40) / 40" y="10 * clamp([ACCELEROMETER_ANGLE_Y], -40, 40) / 40"/><Launch target="ALARM"/>' + I('ball', 0, 0, 60, 60) + '</Group>'
s = s.replace(G('v', 40, 250, G('v1', 0, 0, I('ball', 0, 0, 60, 60), 60, 60, '') + '', 60, 60), gy)
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF000000"><PartImage x="0" y="0" width="450" height="450"><Image resource="bg"/></PartImage>{s}</Scene></WatchFace>')
