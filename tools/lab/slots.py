"""Where may a complication draw? Full-screen places, each with its own tappable area, with a mark inside and outside of it.
1 red+green: small oval. 2 blue: the whole screen. 3 a number kept on a hidden part and read from outside. 4 yellow: a turned group. 5 white: EMPTY.
usage: slots.py <outdir>"""
import os, sys
out = sys.argv[1]; os.makedirs(out + '/drawable', exist_ok=True); from PIL import Image; Image.new('RGBA', (4, 4), (0, 0, 0, 0)).save(out + '/drawable/none.png')
box = lambda x, y, c, w=50: f'<PartDraw x="{x}" y="{y}" width="{w}" height="{w}"><Rectangle x="0" y="0" width="{w}" height="{w}"><Fill color="{c}"/></Rectangle></PartDraw>'
def text(y, t, *p): return f'<PartText x="60" y="{y}" width="330" height="34"><Text align="CENTER"><Font family="SYNC_TO_DEVICE" size="24" color="#FFFFFFFF"><Template>{t}' + ''.join(f'<Parameter expression="{e}"/>' for e in p) + '</Template></Font></Text></PartText>'
ALL = '<BoundingBox x="0" y="0" width="450" height="450"/>'
def slot(i, bound, inner, kind='RANGED_VALUE'):
    p = 'defaultSystemProvider="WATCH_BATTERY" defaultSystemProviderType="RANGED_VALUE"' if kind != 'EMPTY' else 'defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY"'
    return f'<ComplicationSlot x="0" y="0" width="450" height="450" slotId="{i}" name="s{i}" displayName="slot1" supportedTypes="RANGED_VALUE EMPTY" isCustomizable="FALSE"><DefaultProviderPolicy {p}/>{bound}<Complication type="{kind}">{inner}</Complication></ComplicationSlot>'
V = '[COMPLICATION.RANGED_VALUE_VALUE]'
s = text(60, 'time %s', '[SECOND]')
s += slot(5, ALL, box(330, 200, '#FFFFFFFF'), 'EMPTY')
s += slot(2, ALL, box(130, 200, '#FF3C78FF'))
s += slot(4, ALL, f'<Group name="g4" x="0" y="0" width="450" height="450" pivotX="0.5" pivotY="0.5"><Transform target="angle" value="{V} * 0 + 20"/>{box(200, 260, "#FFFFDC3C")}</Group>')
s += slot(1, '<BoundingOval x="300" y="100" width="80" height="80"/>', box(70, 200, '#FFFF3C3C') + box(325, 125, '#FF3CFF78', 30))
s += slot(3, '<BoundingOval x="80" y="100" width="80" height="80"/>', f'<Group name="k3" x="0" y="0" width="2" height="2"><Transform target="x" value="{V}"/><Reference name="k3" source="x" defaultValue="-7"/></Group>' + box(105, 125, '#FFFF78FF', 30))
s += text(330, 'kept %s', '[REFERENCE.k3]')
open(out + '/watchface.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="450" height="450" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="DIGITAL"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="#FF000000">{s}</Scene></WatchFace>')
