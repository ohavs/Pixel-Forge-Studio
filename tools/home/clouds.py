"""Real clouds for the sky widget: heaps of droplets as a volume, light marched through them."""
import numpy as np, sys, os, time
from PIL import Image
f32=np.float32
def bands(shape,rng,cells,aniso=(1,1,1/3.4)):
    """Noise of one size each, about -1..1."""
    out=[]; k=[np.fft.fftfreq(shape[0]).astype(f32)[:,None,None]*aniso[0],np.fft.fftfreq(shape[1]).astype(f32)[None,:,None]*aniso[1],np.fft.rfftfreq(shape[2]).astype(f32)[None,None,:]*aniso[2]]; K=np.sqrt(k[0]**2+k[1]**2+k[2]**2)
    F=np.fft.rfftn(rng.standard_normal(shape).astype(f32)).astype(np.complex64)
    for c in cells: f=1/c; n=np.fft.irfftn(F*np.exp(-((K/f-1)/.42)**2),shape,axes=(0,1,2)).astype(f32); out.append(n/(n.std()*2.4)); F=np.roll(F,(17,31),(0,1))
    return out
ZS=3.4
def render(W,H,D,seed,heaps,sun=(-.55,.72,.3),dens=.16,rough=1.,flat=1.,veil=0):
    """heaps: (centre x, base y, half width, height, depth), in pixels, y down."""
    rng=np.random.default_rng(seed); t0=time.time(); y,x,z=np.meshgrid(np.arange(H,dtype=f32),np.arange(W,dtype=f32),np.arange(D,dtype=f32)*ZS,indexing='ij'); s=np.full((H,W,D),-1e3,f32)
    for cx,by,hw,hh,dz in heaps:
        n=int(20+hw/9); o=np.full((H,W,D),-1e3,f32)
        for i in range(n):
            u=np.clip(rng.normal(0,.46),-1,1); top=hh*(1-abs(u)**1.7)*(.45+.55*rng.random()); r=(.18+.26*rng.random())*hh*(1.05-.55*abs(u)); py=by-max(r*.55,top-r); px=cx+u*hw; pz=D*ZS/2+rng.normal(0,.55)*dz
            E=r+95; y0,y1=max(0,int(py-E)),min(H,int(py+E)); x0,x1=max(0,int(px-E)),min(W,int(px+E))
            if y0>=y1 or x0>=x1: continue
            q=(slice(y0,y1),slice(x0,x1)); d=r-np.sqrt((x[q]-px)**2+(y[q]-py)**2+(z[q]-pz)**2); m=o[q]; h=np.clip(.5+.5*(d-m)/(r*.35),0,1); o[q]=np.where(m<-900,d,np.maximum(m,d)+r*.24*h*(1-h))
        o-=np.clip(y-(by-6*flat),0,None)*1.15*flat; s=np.maximum(s,o); del o
    B=bands((H,W,D),rng,(90,46,24,13,7.5,4.6)); nz=np.zeros((H,W,D),f32); a=30*rough
    for i,b in enumerate(B): nz+=a*((.45-abs(b))*1.5 if i>0 else b); a*=.6
    d=np.clip((s+nz+4)/30,0,1); d=d*d*(3-2*d)
    if veil: d=np.maximum(d,veil*np.clip(B[0]*.6+B[1]*.4+.1,0,1)*.2)
    del s,nz,B; L=np.array(sun)/np.linalg.norm(sun); tau=np.zeros_like(d); cur=d; step=2.6
    # light: walk towards the sun
    w=1.; pos=0
    for i in range(34):
        pos=(i+.6)*step*(1+i*.09); sh=(int(round(L[1]*pos)),int(round(-L[0]*pos)),int(round(-L[2]*pos/ZS))); q=np.zeros_like(d); a0,a1,a2=sh
        sy=slice(a0,H),slice(0,H-a0); f=lambda n,N:(slice(min(n,N),N),slice(0,max(0,N-n))) if n>=0 else (slice(0,max(0,N+n)),slice(min(-n,N),N)); X=f(a1,W); Z=f(a2,D); q[sy[0],X[0],Z[0]]=d[sy[1],X[1],Z[1]]; tau+=q*step*(1+i*.18)
    tau*=dens; lit=sum(k*np.exp(-tau*e) for k,e in ((.44,.8),(.30,.22),(.26,.05))); lit*=1-.25*np.exp(-d*5)*np.clip(tau*2,0,1)
    up=np.cumsum(d,0)*dens*.5; amb=.42*np.exp(-up*.10)+.36; col=np.clip(lit*.84+amb*.42,0,1.35); T=np.ones((H,W),f32); C=np.zeros((H,W),f32)
    for k in range(D-1,-1,-1): o=1-np.exp(-d[:,:,k]*dens*1.6*ZS); C+=T*o*col[:,:,k]; T*=1-o
    A=1-T; C=np.where(A>1e-3,C/np.maximum(A,1e-3),1); print('volume',round(time.time()-t0,1),flush=True); return np.clip(C,0,1.2),A
def pack(name,C,A,hi=1.06,q=84):
    L=np.clip(C/hi,0,1)**.92; sh=(1-L)[...,None]*np.array([.12,.05,-.05]); im=np.dstack([L[...,None]-sh,np.clip(A,0,1)]); im=Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8),'RGBA'); im.save(name,'WEBP',quality=q,alpha_quality=84,method=6); return im
def show(name,L):
    H,W=L[0][0].size[1],L[0][0].size[0]; y=np.linspace(0,1,H)[:,None,None]; S=Image.new('RGB',(W*len(L),H))
    for i,(im,c0,c1,t) in enumerate(L):
        A,B,Tn=[np.array([int(c[k:k+2],16) for k in (1,3,5)]) for c in (c0,c1,t)]; bg=Image.fromarray(np.broadcast_to(A*(1-y)+B*y,(H,W,3)).astype(np.uint8)); r=np.asarray(im).astype(float); r[...,:3]*=Tn/255; r=Image.fromarray(r.astype(np.uint8),'RGBA'); bg.paste(r,(0,0),r); S.paste(bg,(i*W,0))
    S.save(name)
if __name__=='__main__' and len(sys.argv)>2:
    C,A=render(620,330,64,int(sys.argv[1]),[(310,250,220,170,46)]); print(np.percentile(C[A>.5],[2,20,50,80,98]).round(2)); im=pack('sky/one.webp',C,A,1.0); show('sky/sheet.png',[(im,'#1f6fd0','#bfe0fa','#ffffff'),(im,'#2b3a7c','#ffb35c','#ffc09c')])
elif __name__=='__main__':
    J=dict(few=(21,[(800,372,250,185,60),(455,492,120,74,40),(1040,190,95,56,30),(655,120,66,32,20)],1.04),
      cloud=(5,[(170,170,250,130,50),(600,150,300,130,60),(1010,180,240,130,50),(380,330,300,150,60),(850,345,320,170,60),(60,380,220,120,50),(560,520,360,160,60),(1040,535,260,150,50)],1.1),
      rain=(12,[(120,190,270,150,60),(520,160,300,140,60),(930,190,300,150,60),(300,340,320,150,60),(780,350,330,160,60),(1080,390,220,130,50),(200,540,320,170,60),(700,545,380,170,60)],1.12))
    n=sys.argv[1]; seed,h,hi=J[n]; C,A=render(1100,540,58,seed,h); im=pack(f'sky/{n}.webp',C,A,hi,82); im.save(f'sky/{n}.png'); print(n,os.path.getsize(f'sky/{n}.webp'))
