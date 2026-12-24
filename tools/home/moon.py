"""The moon as it looks from here: real surface, relief at the edge of the shadow. 28 ages, new to new."""
import numpy as np, sys, math
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
D=sys.argv[1]+'/'; A=Image.open(D+'lunar_surface.jpg').convert('RGB'); B=Image.open(D+'lunar_bumpmap.jpg').convert('L')
def disc(N):
    y,x=np.mgrid[0:N,0:N]; r=N/2-3; u=(x+.5-N/2)/r; v=-(y+.5-N/2)/r; rr=u*u+v*v; z=np.sqrt(np.clip(1-rr,0,1)); a=np.clip((1-np.sqrt(rr))*r+.5,0,1); return u,v,z,a
def sample(im,lon,lat):
    W,H=im.shape[1],im.shape[0]; fx=(lon/(2*np.pi)+.5)*W-.5; fy=(.5-lat/np.pi)*H-.5; x0=np.floor(fx).astype(int); y0=np.floor(fy).astype(int); tx=fx-x0; ty=fy-y0; g=lambda i,j: im[np.clip(j,0,H-1),i%W]
    if im.ndim==3: tx=tx[...,None]; ty=ty[...,None]
    return (g(x0,y0)*(1-tx)+g(x0+1,y0)*tx)*(1-ty)+(g(x0,y0+1)*(1-tx)+g(x0+1,y0+1)*tx)*ty
def moon(N,ages,k=9,ss=2):
    n=N*ss; u,v,z,a=disc(n); lat=np.arcsin(np.clip(v,-1,1)); lon=np.arctan2(u,z)
    al=np.asarray(A,dtype=np.float32)/255; al=sample(al,lon,lat); bm=np.asarray(B.filter(ImageFilter.GaussianBlur(1.2)),dtype=np.float32)/255; h=sample(bm,lon,lat)
    gy,gx=np.gradient(h); f=k*n/900; nx=u-gx*f; ny=v+gy*f; nz=z+1e-3; L=np.sqrt(nx*nx+ny*ny+nz*nz); nx,ny,nz=nx/L,ny/L,nz/L
    out=[]
    for age in ages:
        ph=age/28*2*np.pi; s=(np.sin(ph),0,-np.cos(ph))      # full at 14, lit from the right while it grows
        d=nx*s[0]+nz*s[2]; d0=u*s[0]+z*s[2]
        # the full moon is flat, not a ball: almost no falloff to the rim
        lit=np.clip(d,0,None)/(np.clip(d,0,None)+np.clip(nz,.05,None)*.55+1e-3)*1.45; lit*=np.clip(d0*9+.35,0,1); lit=np.clip(lit,0,1.25)
        g=al.mean(-1,keepdims=True); c=np.clip((g-.16)*1.32,0,1)**1.12; col=c*np.array([1.,.975,.93])*lit[...,None]; es=1+2.6*((1+np.cos(ph))/2)**3; col=col+c*np.array([.035,.045,.07])*es*(1-np.clip(lit,0,1))[...,None]  # earthshine: brightest around the new moon
        im=np.dstack([np.clip(col,0,1)**(1/1.12),a]); im=Image.fromarray((im*255+.5).astype(np.uint8),'RGBA').resize((N,N),Image.LANCZOS); out.append(im)
    return out
if __name__=='__main__':
    # usage: moon.py <folder with lunar_surface.jpg and lunar_bumpmap.jpg (NASA, from the globe.gl examples)> <out>
    import os; os.makedirs(sys.argv[2],exist_ok=True); L=moon(720,range(28)); t=0
    for i,m in enumerate(L): f=f'{sys.argv[2]}/m{i:02d}.webp'; m.save(f,'WEBP',quality=78,alpha_quality=70,method=6); t+=os.path.getsize(f)
    print(t//1024,'KB')
