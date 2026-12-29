# compare.py <folder> <out.png> [names]: want/ (the studio) beside got/ (the phone's own code), the most different first. N=how many pairs
import sys,os
from PIL import Image,ImageChops,ImageStat
from concurrent.futures import ThreadPoolExecutor
O,out,*only=sys.argv[1:]
def one(n):
    w=Image.open(f'{O}/want/{n}').convert('RGBA');g=Image.open(f'{O}/got/{n}').convert('RGBA').resize(w.size,Image.LANCZOS)
    def on(i):
        b=Image.new('RGBA',i.size,'#8a8f9c');b.alpha_composite(i);return b.convert('RGB')
    w,g=on(w),on(g);d=ImageStat.Stat(ImageChops.difference(w,g).convert('L')).mean[0];return d,n,w,g
names=[n for n in sorted(os.listdir(O+'/want')) if not only or any(k in n for k in only)]
with ThreadPoolExecutor(4) as p:r=sorted(p.map(one,names),key=lambda q:-q[0])
print(' '.join(f'{n[:-4]}:{d:.1f}' for d,n,_,_ in r))
r=r[:int(os.environ.get('N','14'))];S=.4;x=y=8;hh=0;W=1500;pl=[]
for d,n,w,g in r:
    a=(int(w.width*S),int(w.height*S));
    if x+2*a[0]+20>W:x=8;y+=hh+12;hh=0
    pl.append((x,y,w.resize(a),g.resize(a)));x+=2*a[0]+28;hh=max(hh,a[1])
c=Image.new('RGB',(W,y+hh+8),'#444')
for X,Y,a,b in pl:c.paste(a,(X,Y));c.paste(b,(X+a.width+6,Y))
c.save(out)
