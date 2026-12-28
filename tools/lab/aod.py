"""Can a face know how long it has been asleep, and go black by itself? Two ways side by side, with what each of them remembers.
A: a hidden part whose place is the minute of the day while the watch is awake, and its own last place while it sleeps.
B: a hidden part that starts to walk when the watch falls asleep and needs <minutes> for its way.
usage: aod.py <outdir> <minutes>"""
import os, sys
out, N = sys.argv[1], int(sys.argv[2]); os.makedirs(out + '/drawable', exist_ok=True); from PIL import Image; Image.new('RGBA', (4, 4), (0, 0, 0, 0)).save(out + '/drawable/none.png')
MIN = '([HOUR_0_23] * 60 + [MINUTE])'
hid = lambda name, inner: f'<Group name="{name}" x="0" y="0" width="2" height="2">{inner}</Group>'
s = hid('on', '<Variant mode="AMBIENT" target="x" value="50" duration="0.1" startOffset="0"/><Reference name="on" source="x" defaultValue="0"/>')
s += hid('last', f'<Transform target="x" value="[REFERENCE.on] &lt; 25 ? {MIN} : [REFERENCE.last]"/><Reference name="last" source="x" defaultValue="0"/>')
s += hid('walk', f'<Transform target="x" value="[REFERENCE.on] &lt; 25 ? 0 : 100"><Animation duration="{N * 60}" fps="1" interpolation="LINEAR"/></Transform><Reference name="walk" source="x" defaultValue="0"/>')
def text(y, t, *p): return f'<PartText x="40" y="{y}" width="370" height="34"><Text align="CENTER"><Font family="SYNC_TO_DEVICE" size="24" color="#FFFFFFFF"><Template>{t}' + ''.join(f'<Parameter expression="{e}"/>' for e in p) + '</Template></Font></Text></PartText>'
s += text(70, 'now %s last %s', MIN, '[REFERENCE.last]') + text(105, 'on %s walk %s', '[REFERENCE.on]', '[REFERENCE.walk]')
s += text(300, 'dst %s off %s', '[TIMEZONE_OFFSET_MINUTES_DST]', '[TIMEZONE_OFFSET_MINUTES]') + text(335, 'min %s', '[MINUTES_SINCE_EPOCH]') + text(370, 'acos %s doy %s', 'round(acos(0.5) * 1000)', '[DAY_OF_YEAR]')
def lamp(x, col, off): return f'<PartDraw x="{x}" y="160" width="120" height="120"><Ellipse x="0" y="0" width="120" height="120"><Fill color="{col}"/></Ellipse></PartDraw><PartDraw x="{x}" y="160" width="120" height="120"><Transform target="alpha" value="{off} ? 255 : 0"/><Rectangle x="0" y="0" width="120" height="120"><Fill color="#FF000000"/></Rectangle></PartDraw>'
s += lamp(90, '#FFFFB43C', f'([REFERENCE.on] &gt;= 25 &amp;&amp; (({MIN} - [REFERENCE.last] + 1440) % 1440) &gt;= {N})') + lamp(240, '#FF3CB4FF', '[REFERENCE.walk] &gt;= 99')
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF000000">{s}</Scene></WatchFace>')
