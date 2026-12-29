# The land of the dotted map in world.js (LANDS): a row of dots is a hexadecimal number, from 78 north to 56 south.
# usage: python3 tools/studio/land.py <land-110m.json of the npm package world-atlas (Natural Earth, public domain)> 84
import json,sys
j=json.load(open(sys.argv[1]));sx,sy=j['transform']['scale'];tx,ty=j['transform']['translate']
arcs=[]
for a in j['arcs']:
    x=y=0;o=[]
    for dx,dy in a: x+=dx;y+=dy;o.append((x*sx+tx,y*sy+ty))
    arcs.append(o)
def ring(r):
    o=[]
    for i in r:
        a=arcs[i] if i>=0 else arcs[~i][::-1];o+=a if not o else a[1:]
    return o
polys=[]
def walk(g):
    if g['type']=='GeometryCollection': [walk(x) for x in g['geometries']]
    elif g['type']=='Polygon': polys.append([ring(r) for r in g['arcs']])
    elif g['type']=='MultiPolygon': polys.extend([[ring(r) for r in p] for p in g['arcs']])
walk(j['objects']['land'])
edges=[(a,b) for p in polys for r in p for a,b in zip(r,r[1:])]
def inside(x,y): 
    c=0
    for (x1,y1),(x2,y2) in edges:
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c^=1
    return c
N,TOP,BOT=int(sys.argv[2]),78,-56
step=360/N;rows=round((TOP-BOT)/step);out=[]
for r in range(rows):
    y=TOP-(r+.5)*(TOP-BOT)/rows;s=''
    for c in range(N):
        x=-180+(c+.5)*step;k=sum(inside(x+dx*step,y+dy*step) for dx in(-.3,0,.3) for dy in(-.3,0,.3));s+='1' if k>=3 else '0'
    out.append(s)
print(rows,sum(s.count('1') for s in out),file=sys.stderr)
for s in out: print(s.replace('0',' ').replace('1','#'),file=sys.stderr)
print(json.dumps([format(int(s,2),'0%dx'%(N//4)) for s in out]))
