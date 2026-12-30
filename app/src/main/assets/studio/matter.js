// Matter: widgets made of a material instead of flat ink. What stands out is drawn first as a mask, in the ordinary nodes of vec.js, and then every point
// of the picture is reckoned out of it: light, shadow, the body of the thing. widget/Matter.kt does the very same sums on the phone, once for every
// picture that is really new. So a new hour, a new size or another colour needs nothing baked beforehand.
// Node: vx, m: which matter, c: its colours and v: its numbers, as that matter reads them, kids: the mask (a node with cut takes away instead), keep: what the matter keeps clear of, for a matter that asks.
// U: one unit of the sketches (368 across a wide one) in the units of the widgets (900 across)
const MATTER={U:900/368,q:1,kept:new Map(),
 rgb:h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),
 mix:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),
 // smooth noise, the same on both sides
 table(seed){const k='t'+seed;if(this[k])return this[k];const r=new Float32Array(4096);let s=seed|0;for(let i=0;i<4096;i++){s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;r[i]=((t^t>>>14)>>>0)/4294967296}return this[k]=r},
 // a row at a time: where every point falls among the knots is reckoned once
 rows(W,k){const T=this.table(3),p=new Int32Array(W),n=new Int32Array(W),u=new Float32Array(W),o=new Float32Array(W);for(let x=0;x<W;x++){const v=x*k,i=Math.floor(v),f=v-i;p[x]=(i&63)*64;n[x]=(i+1&63)*64;u[x]=f*f*(3-2*f)}return y=>{const q=y*k,i=Math.floor(q),f=q-i,v=f*f*(3-2*f),c=i&63,d=i+1&63;for(let x=0;x<W;x++){const a=p[x],b=n[x],g=u[x],up=T[a+c]+(T[b+c]-T[a+c])*g;o[x]=up+(T[a+d]+(T[b+d]-T[a+d])*g-up)*v}return o}},
 // and the same with a step of its own down the rows
 lace(W,k,l){const F=this.rows(W,k);return y=>F(y*l/k)},
 // two box passes, as near to a soft lens as the eye can tell
 blur(a,W,H,r){r=Math.max(1,Math.round(r));let s=a;const m=2*r+1,line=(s,t,o,k,n)=>{let v=0;for(let i=-r;i<=r;i++)v+=s[o+Math.min(n-1,Math.max(0,i))*k];for(let i=0;i<n;i++){t[o+i*k]=v/m;v+=s[o+Math.min(n-1,i+r+1)*k]-s[o+Math.max(0,i-r)*k]}},t=new Float32Array(a.length),o=new Float32Array(a.length);
  for(let p=0;p<2;p++){for(let y=0;y<H;y++)line(s,t,y*W,1,W);for(let x=0;x<W;x++)line(t,o,x,W,H);s=o}return o},
 // what a thing covers when it is drawn along a way: every copy doubles the last. The way always goes down, and to one of the sides
 sweep(t,W,H,ux,uy,L){for(let r=1;r<L;r*=2){const e=Math.min(r,L-r+1),sx=Math.round(ux*e),sy=Math.round(uy*e);if(!sx&&!sy)continue;for(let y=H-1;y>=sy;y--){const b=y*W,f=(y-sy)*W-sx;if(sx>0)for(let x=W-1;x>=sx;x--){const v=t[f+x];if(v>t[b+x])t[b+x]=v}else for(let x=0;x<W+sx;x++){const v=t[f+x];if(v>t[b+x])t[b+x]=v}}}return t},
 // half as large, and a point of it read between its neighbours
 half(a,W,H){const w=W+1>>1,h=H+1>>1,t=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*2*W+x*2,r=x*2+1<W?1:0,d=y*2+1<H?W:0;t[y*w+x]=(a[i]+a[i+r]+a[i+d]+a[i+r+d])/4}return {t,w,h}},
 row(t,w,h,y,o){const v=(y-.5)/2,a=Math.min(h-1,Math.max(0,Math.floor(v))),b=Math.min(h-1,a+1),k=Math.min(1,Math.max(0,v-a));for(let x=0;x<w;x++){const p=t[a*w+x];o[x]=p+(t[b*w+x]-p)*k}},
 // where the sun stands now, in steps of ten minutes: the way of the shadow, its length, how warm, how much of it is the moon, and how deep it is while the one takes the place of the other
 sun(){const t=Math.floor(ex('now')/10)*10,R=ex('rise'),S=ex('set'),moon=Math.min(1,Math.max(0,(Math.max(R-t,t-S)+20)/40)),day=Math.min(1,Math.max(0,(t-R)/Math.max(1,S-R))),up=Math.sin(day*Math.PI),night=moon>.5;return {dx:night?.8:1-2*day,dy:.62,len:night?20:44-31*up,warm:1-up,moon,force:.3+.7*Math.abs(2*moon-1)}},
 // a smooth wall and what stands out of it, told by its shadow. c: the wall, the shadow. v: how far it stands out. The shadow is soft, and is reckoned at half the size
 shade(a,W,H,q,n){const s=this.sun(),g=q*this.U,{mix}=this,[w0,s0]=n.c.map(this.rgb),base=mix(mix(w0,[250,196,150],s.warm*.38),mix(w0,[34,42,78],.62),s.moon),sh=mix(mix(s0,[128,72,96],s.warm*.5),[24,27,48],s.moon),top=mix(base,[255,255,255],.35),l=Math.hypot(s.dx,s.dy),ux=s.dx/l,uy=s.dy/l,
   {t,w,h}=this.half(a,W,H);this.sweep(t,w,h,ux,uy,s.len*n.v[0]*g/2);const near=this.blur(t,w,h,.35*g),far=this.blur(t,w,h,1.5*g);for(let i=0;i<t.length;i++)t[i]=(near[i]*.62+far[i]*.38)*.74*s.force;
  const r=new Float32Array(w),out=new Uint32Array(W*H),x1=Math.round(ux*1.4*g),y1=Math.round(uy*1.4*g),x2=Math.round(ux*.7*g),y2=Math.round(uy*.7*g),at=(x,y)=>x<0||y<0||x>=W||y>=H?0:a[y*W+x],F=this.rows(W,.9/g),C=this.rows(W,1/40/g),[br,bg,bb]=base,[dr,dg,db]=sh,[tr,tg,tb]=top,B=v=>v<0?0:v>254.5?255:v+.5|0;
  for(let y=0,i=0;y<H;y++){this.row(t,w,h,y,r);const f=F(y),c=C(y),down=1-.0175-.025-(y/H-.5)*.05+.025*s.dx,across=.05*s.dx/W;for(let x=0;x<W;x++,i++){const v=a[i],e=x?x-1:0,o=e>>1,d=x?r[o]+(r[o+1<w?o+1:w-1]-r[o])*(e&1?.75:.25):r[0],m=down+f[x]*.035+c[x]*.05-x*across;let R=br*m,G=bg*m,L=bb*m;R+=(dr-R)*d;G+=(dg-G)*d;L+=(db-L)*d;
   if(v>0){const j=(1-(at(x-x1,y-y1)+at(x-x2,y-y2))/2)*.85,k=1-.12*(1-(at(x+x1,y+y1)+at(x+x2,y+y2))/2);R+=((tr+(255-tr)*j)*k-R)*v;G+=((tg+(255-tg)*j)*k-G)*v;L+=((tb+(255-tb)*j)*k-L)*v}
   out[i]=(255<<24|B(L)<<16|B(G)<<8|B(R))>>>0}}
  return new Uint8ClampedArray(out.buffer)},
 // how far every point inside is from the edge, in points. The edge is where a passes a half, somewhere between two points: first down the columns, then along the rows
 dist(a,w,h){const I=1e9,f=new Float32Array(w*h),n=2*w+2,v=new Float32Array(n),u=new Float32Array(n),z=new Float32Array(n+1);
  for(let x=0;x<w;x++){let d=I;for(let y=0,i=x;y<h;y++,i+=w){const c=a[i];d=c<=.5?0:d?d+1:(c-.5)/(c-a[i-w]);f[i]=d}d=I;for(let y=h-1,i=x+y*w;y>=0;y--,i-=w){const c=a[i];d=c<=.5?0:d?d+1:(c-.5)/(c-a[i+w]);if(d<f[i])f[i]=d}}
  for(let y=0;y<h;y++){const o=y*w;let j=-1;const put=(p,q)=>{let s=-I;while(j>=0){s=(q+p*p-u[j]-v[j]*v[j])/(2*(p-v[j]));if(s>z[j])break;j--}if(j<0)s=-I;j++;v[j]=p;u[j]=q;z[j]=s};
   for(let x=0;x<w;x++){const c=a[o+x];if(c>.5){const d=f[o+x];if(d<3e4)put(x,d*d);continue}const l=x?a[o+x-1]:0,r=x+1<w?a[o+x+1]:0;if(l>.5)put(x-Math.min(.98,(.5-c)/(l-c)),0);if(r>.5)put(x+Math.min(.98,(.5-c)/(r-c)),0)}
   if(j<0)continue;z[j+1]=I;for(let x=0,k=0;x<w;x++){if(a[o+x]<=.5)continue;while(z[k+1]<x)k++;f[o+x]=Math.sqrt((x-v[k])**2+u[k])}}return f},
 // a body with round edges out of a flat shape, at half the size: s its edge, z how high it is, x and y how steep. R: how round, melt: how much neighbours run into each other
 body(a,W,H,g,R,melt){const {t,w,h}=this.half(a,W,H),s=melt?this.blur(t,w,h,melt*g/2):t,d=this.dist(s,w,h),k=2/g;for(let i=0;i<d.length;i++){const e=1-Math.min(R,d[i]*k)/R;d[i]=R*Math.sqrt(1-e*e)}const z=this.blur(d,w,h,g/2),x=new Float32Array(w*h),y=new Float32Array(w*h);
  for(let j=0,i=0;j<h;j++)for(let c=0;c<w;c++,i++){x[i]=((c?z[i-1]:0)-(c+1<w?z[i+1]:0))*g/4;y[i]=((j?z[i-w]:0)-(j+1<h?z[i+w]:0))*g/4}return {s,z,x,y,w,h}},
 // a row of what was reckoned at half the size, as wide as the picture
 full(t,w,h,y,r,W,o){this.row(t,w,h,y,r);o[0]=r[0];for(let x=1;x<W;x++){const e=x-1,i=e>>1,p=r[i];o[x]=p+(r[i+1<w?i+1:w-1]-p)*(e&1?.75:.25)}return o},
 sm(a,b,v){v=(v-a)/(b-a);return v<=0?0:v>=1?1:v*v*(3-2*v)},
 wave:Float32Array.from({length:1024},(_,i)=>.5+.5*Math.cos(i/512*Math.PI)),
 // quicksilver over a dark lake: a round body that mirrors a bright sky and a dark ground, under a thin film of colour. c: the lake, two lights over it, the metal. v: how much film, how round, how much it melts
 quick(a,W,H,q,n){const g=q*this.U,[bg,la,lb,T]=n.c.map(this.rgb),[film,R,melt]=n.v,{sm,mix,wave}=this,B=this.body(a,W,H,g,R,melt),{w,h}=B,sh=this.blur(B.s,w,h,3.5*g),lum=(bg[0]*.3+bg[1]*.6+bg[2]*.1)/255,rim=.2*(1-lum),glad=Math.min(1,Math.max(0,(lum-.35)/.35))*.42,c0=mix(bg,la,.15),c1=bg.map(v=>v*(.62+.28*lum)),r=new Float32Array(w),N=()=>new Float32Array(W),S=N(),Z=N(),X=N(),Y=N(),D=N(),F=this.rows(W,1.7/g),out=new Uint32Array(W*H),b8=v=>v<0?0:v>254.5?255:v+.5|0,off=Math.round(7*g),
   gx=.342*W,gy=.94*H,gl=1/(gx*gx+gy*gy),ra=1/Math.max(W*.55,H*.45),rb=1/Math.max(W*.5,H*.42);
  for(let y=0,i=0;y<H;y++){this.full(B.s,w,h,y,r,W,S);this.full(B.z,w,h,y,r,W,Z);this.full(B.x,w,h,y,r,W,X);this.full(B.y,w,h,y,r,W,Y);if(y>=off)this.full(sh,w,h,y-off,r,W,D);const f=F(y),v=y/H,fl=.22+.16*(1-v);
   for(let x=0;x<W;x++,i++){let k=((x-W/2)*gx+(y-H/2)*gy)*gl+.5,e=1-Math.hypot(x-W*.8,y)*ra,u=1-Math.hypot(x-W*.1,y-H)*rb,m=1-.6*D[x];k=k<0?0:k>1?1:k;e=e>0?e*e*.34:0;u=u>0?u*u*.26:0;const gr=(f[x]-.5)*1.6;let P=c0[0]+(c1[0]-c0[0])*k,G=c0[1]+(c1[1]-c0[1])*k,L=c0[2]+(c1[2]-c0[2])*k;P+=(la[0]-P)*e;G+=(la[1]-G)*e;L+=(la[2]-L)*e;P+=(lb[0]-P)*u;G+=(lb[1]-G)*u;L+=(lb[2]-L)*u;P=P*m+gr;G=G*m+gr;L=L*m+gr;
    const c=sm(.44,.56,S[x]);
    if(c>0){const j=1/Math.sqrt(1+X[x]*X[x]+Y[x]*Y[x]),nx=X[x]*j,ny=Y[x]*j,rx=2*j*nx,vv=-2*j*ny,l=fl*sm(.7,1,j)+.05+rim*(1-j)+glad*sm(.96,1,Z[x]/R)+sm(-.12,.8,vv)*.78+sm(.14,0,Math.abs(vv-.4+rx*.3))*.8+sm(-.1,-.95,vv)*.5,ph=j*1.7+rx*.35+v*.35+8,q=film*(1-j*.45);let s=-nx*.5-ny*.62+j*.6;s=s>0?s:0;const s2=s*s,s4=s2*s2,s8=s4*s4,s32=s8*s8*s8*s8,p=s32*s8*s4*s2*220;
     const o=t=>{const z=l*(1+(wave[(ph+t)*1024&1023]*1.35-1)*q);return z>1?1:z};P+=(T[0]*o(.12)+p-P)*c;G+=(T[1]*o(.43)+p-G)*c;L+=(T[2]*o(.74)+p-L)*c}
    out[i]=(255<<24|b8(L)<<16|b8(G)<<8|b8(P))>>>0}}
  return new Uint8ClampedArray(out.buffer)},
 // the hue of a colour, and the bright colour of a hue
 hue([r,g,b]){const m=Math.max(r,g,b),d=m-Math.min(r,g,b);return d?60*(m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4):0},
 pure(h,l){const a=Math.min(l,1-l),f=n=>{const k=((n+h/30)%12+12)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};return [f(0),f(8),f(4)]},
 // white light in the dark: only the edges of the mask are lit, and what goes on behind them is taken apart into its colours. c: the dark, the light, the first and the last colour, which run up the wheel.
 // v: how far the colours are dragged (x, y), how bright they are, how thick the edge is; then 1 for a fan (from x, y, between two angles, how far), 2 for a ring (round x, y, from one radius to another, how many degrees) or 3 for a bar (x, y, width, height, and how long all the colours are, below zero from the right), 0 for none
 prism(a,W,H,q,n){const [bg,ink,ca,cb]=n.c.map(this.rgb),[dx,dy,B,sw,kind,fx,fy,p,o,far]=n.v,{sm}=this,h0=this.hue(ca),h1=h0+((this.hue(cb)-h0)%360+360)%360,T=Array.from({length:64},(_,i)=>this.pure(h0+(h1-h0)*i/63,.58+.06*i/63)),
   d=this.dist(a,W,H),e=new Float32Array(W*H),k0=sw*q+.5;for(let i=0;i<e.length;i++){const v=a[i];if(v>0){const k=k0-d[i];e[i]=k>=1?v:k>0?v*k:0}}
  const {t,w,h}=this.half(e,W,H),L=[0,1,2].map(()=>new Float32Array(w*h)),way=Math.hypot(dx,dy),N=way?Math.min(48,Math.max(8,Math.ceil(way*q/2))):0,at=[],lead=.12+.2*Math.min(1,Math.max(0,(40-way)/24));for(let i=0;i<t.length;i++)if(t[i]>.02)at.push(i);
  for(let s=0;s<N;s++){const u=(s+.5)/N,c=T[u*63+.5|0],k=B*way/(sw*N),x=(u-lead)*dx*q/2,y=(u-lead)*dy*q/2,X=Math.floor(x),Y=Math.floor(y),fu=x-X,fv=y-Y,W4=[(1-fu)*(1-fv)*k,fu*(1-fv)*k,(1-fu)*fv*k,fu*fv*k];
   for(const i of at){const v=t[i],cx=i%w+X,cy=(i/w|0)+Y;for(let j=0;j<4;j++){const xx=cx+(j&1),yy=cy+(j>>1);if(xx<0||yy<0||xx>=w||yy>=h)continue;const b=yy*w+xx,g=v*W4[j];L[0][b]+=c[0]*g;L[1][b]+=c[1]*g;L[2][b]+=c[2]*g}}}
  const out=new Uint32Array(W*H),r=new Float32Array(w),R=[0,1,2].map(()=>new Float32Array(W)),F=this.rows(W,.9/q/this.U),b8=v=>v<0?0:v>254.5?255:v+.5|0,light=(bg[0]*.3+bg[1]*.6+bg[2]*.1)>140,rad=Math.PI/180,ux=Math.cos((p+o)/2*rad),uy=Math.sin((p+o)/2*rad),near=Math.cos((o-p)/2*rad),gx=W*.5,gy=H*.55,gr=1/(W*.6);
  for(let y=0,i=0;y<H;y++){for(let j=0;j<3;j++)this.full(L[j],w,h,y,r,W,R[j]);const f=F(y),Y=(y+.5)/q-fy;
   for(let x=0;x<W;x++,i++){let l0=R[0][x],l1=R[1][x],l2=R[2][x];
    if(kind){const X=(x+.5)/q-fx,m=Math.sqrt(X*X+Y*Y);let u=-1,k=0;
     if(kind===1){if(m>.5&&(X*ux+Y*uy)>=near*m){const g=Math.atan2(Y,X)/rad-(p+o)/2;u=.5+(g-360*Math.floor(g/360+.5))/(o-p);k=sm(0,.07,u)*sm(1,.93,u)*(.85-.73*Math.min(1,m/far))*sm(0,15,m)*sm(far*1.7,far,m)}}
     else if(kind===3){if(X>-1&&Y>-1&&X<p+1&&Y<o+1&&p>0){const c=v=>v<0?0:v>1?1:v;u=far>0?X/far:(X-p)/far;k=c(X*q+.5)*c((p-X)*q+.5)*c(Y*q+.5)*c((o-Y)*q+.5)}}
     else if(m>p-1&&m<o+1&&far>0){let g=Math.atan2(X,-Y)/rad;if(g<0)g+=360;const edge=Math.min(1,Math.max(0,(m-p)*q+.5))*Math.min(1,Math.max(0,(o-m)*q+.5));u=(m-p)/(o-p);k=far>=359.9?edge:edge*Math.min(1,Math.max(0,(far-g)*rad*m*q+.5))*Math.min(1,g*rad*m*q+.5)}
     if(k>0){const s=Math.min(62.999,Math.max(0,u*63)),i=s|0,f=s-i,c=T[i],d=T[i+1];l0+=(c[0]+(d[0]-c[0])*f)*k;l1+=(c[1]+(d[1]-c[1])*f)*k;l2+=(c[2]+(d[2]-c[2])*f)*k}}
    const m=1-Math.hypot(x-gx,y-gy)*gr,z=(m>0?m*m*.075:0),v=(f[x]-.5)*2.4;let P=bg[0]+(ink[0]-bg[0])*z+v,G=bg[1]+(ink[1]-bg[1])*z+v,K=bg[2]+(ink[2]-bg[2])*z+v;
    if(light){const t=Math.max(l0,l1,l2);P-=t-l0;G-=t-l1;K-=t-l2}else{P+=l0;G+=l1;K+=l2}
    P=P<0?0:P>255?255:P;G=G<0?0:G>255?255:G;K=K<0?0:K>255?255:K;const s=e[i];out[i]=(255<<24|b8(K+(ink[2]-K)*s)<<16|b8(G+(ink[1]-G)*s)<<8|b8(P+(ink[0]-P)*s))>>>0}}
  return new Uint8ClampedArray(out.buffer)},
 // smooth noise at one point, and numbers out of a hat that are the same on both sides
 noise(x,y){const T=this.table(3),i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),a=(i&63)*64,b=(i+1&63)*64,c=j&63,d=j+1&63,p=T[a+c]+(T[b+c]-T[a+c])*u;return p+(T[a+d]+(T[b+d]-T[a+d])*u-p)*v},
 hat(s){return()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
 // thousands of short strokes that lie as the wind blows, and in the mask it blows another way. c: the ground, the strokes from one colour to another, and in the mask from one to another.
 // v: how fine the strokes in the mask are, the seed, how far the field has moved on, how hard it blows, how quiet the ground is
 wind(a,W,H,q,n){const g=q*this.U,[bg,o1,o2,i1,i2]=n.c.map(this.rgb),[fine,seed,on,gust,calm]=n.v,w=W/g,h=H/g,P=new Float32Array(W*H*3),r=this.hat(seed*977+8),many=Math.ceil(w*h/3),turn=2.4*(.75+.9*Math.min(1,gust/40));for(let i=0;i<P.length;i+=3){P[i]=bg[0];P[i+1]=bg[1];P[i+2]=bg[2]}
  for(const [want,N] of [[false,many],[true,Math.ceil(many*1.5/fine)]])for(let i=0;i<N;i++){const x=r()*w,y=r()*h,l=.6+r()*.7,j=r(),z=.7+r()*.6,cx=x*g,cy=y*g;if(a[Math.min(H-1,cy|0)*W+Math.min(W-1,cx|0)]>.5!==want)continue;
    const t=(this.noise(x/70+seed*7.3+on,y/70+seed*3.1)-.5)*turn+.1+(want?1.45:0),L=(want?7.2*fine:9)*l*g/2,X=Math.cos(t)*L,Y=Math.sin(t)*L,hw=(want?1.25*(1+(fine-1)*.6):.8)*z*g/2,f=want?j:j*(1-calm),A=want?i1:o1,B=want?i2:o2,cr=A[0]+(B[0]-A[0])*f,cg=A[1]+(B[1]-A[1])*f,cb=A[2]+(B[2]-A[2])*f,al=want?.95:.8;
    // along the longer way, a slice at a time
    const flat=Math.abs(X)>=Math.abs(Y),m=flat?Math.abs(X):Math.abs(Y),k=flat?Y/X:X/Y,th=hw*L/m,c0=flat?cx:cy,d0=flat?cy:cx,top=flat?W:H,side=flat?H:W;
    for(let s=Math.max(0,Math.floor(c0-m)),e=Math.min(top-1,Math.floor(c0+m));s<=e;s++){const cap=Math.min(s+1,c0+m)-Math.max(s,c0-m),mid=d0+(s+.5-c0)*k;for(let u=Math.max(0,Math.floor(mid-th)),v=Math.min(side-1,Math.floor(mid+th));u<=v;u++){const c=(Math.min(u+1,mid+th)-Math.max(u,mid-th))*cap*al,b=(flat?u*W+s:s*W+u)*3;P[b]+=(cr-P[b])*c;P[b+1]+=(cg-P[b+1])*c;P[b+2]+=(cb-P[b+2])*c}}}
  const out=new Uint8ClampedArray(W*H*4);for(let i=0,j=0;i<P.length;i+=3,j+=4){out[j]=P[i];out[j+1]=P[i+1];out[j+2]=P[i+2];out[j+3]=255}return out},
 // what stands out is warm, and the warmth leaks out of it: three lenses, one softer than the other, and the heat is told by its colour. c: seven colours, from the cold to the hottest.
 // v: how far it leaks, how warm it is outside. What is far away is reckoned at half the size
 ramp(c){const S=[0,.12,.28,.44,.6,.76,.92],C=c.map(this.rgb),R=new Float32Array(1536);for(let i=0;i<512;i++){const v=i/511;let k=0;while(k<5&&v>S[k+1])k++;const f=Math.min(1,(v-S[k])/(S[k+1]-S[k]));for(let j=0;j<3;j++)R[i*3+j]=C[k][j]+(C[k+1][j]-C[k][j])*f}return R},
 heat(a,W,H,q,n){const g=q*this.U,[z,gain]=n.v,R=this.ramp(n.c),A=this.blur(a,W,H,1.6*z*g),{t,w,h}=this.half(a,W,H),B=this.blur(t,w,h,4*z*g),D=this.blur(t,w,h,12*z*g),F=this.rows(W,1/52/g),r=this.hat(4),b=new Float32Array(W),d=new Float32Array(W),e=new Float32Array(w),out=new Uint8ClampedArray(W*H*4);
  for(let y=0,i=0;y<H;y++){this.full(B,w,h,y,e,W,b);this.full(D,w,h,y,e,W,d);const f=F(y);for(let x=0;x<W;x++,i++){const v=(d[x]*.52+b[x]*.5+A[i]*.16+(f[x]-.5)*.2*(.25+d[x]*1.5))*gain+(r()-.5)*.075,k=(v<=0?0:v>=1?511:v*511|0)*3,o=i*4;out[o]=R[k];out[o+1]=R[k+1];out[o+2]=R[k+2];out[o+3]=255}}return out},
 // sheets of coloured paper, cut one under the other, down to the figures. c: the top sheet, four walls, the floor. v: how wide a step is, and which cut it is this time.
 // K: what is written on the top sheet. The paper keeps clear of it: where there is little room the steps are narrow, and the wall is steep. All but the figures is reckoned at half the size
 canyon(a,W,H,q,n,K){const g=q*this.U,[step,seed]=n.v,C=n.c.map(this.rgb),N=5,{t,w,h}=this.half(a,W,H),out=new Uint8ClampedArray(W*H*4),k2=2/g,F1=this.rows(w,k2/34),F2=this.rows(w,k2/13),off=Math.round(seed*53/k2),dim=Math.min(1.15,Math.max(.42,step/6)),m=w*h,neg=new Float32Array(m),P=new Float32Array(m),Q=new Float32Array(m),one=v=>v<0?0:v>1?1:v;
  for(let i=0;i<m;i++)neg[i]=1-t[i];const D=this.dist(neg,w,h);let R=null;if(K){for(let i=0;i<m;i++)neg[i]=1-one((K[i]-t[i])*3);R=this.dist(neg,w,h)}
  for(let y=0,i=0;y<h;y++){const u=F1(y+off),v=F2(y+off);for(let x=0;x<w;x++,i++){D[i]=Math.min(4e3,D[i]*k2);const s=R?Math.min(step,Math.max(.5,(D[i]+R[i]*k2-1.6)/5.2)):step;P[i]=s;Q[i]=s*((u[x]-.5)*1.3+(v[x]-.5)*.35)}}
  // how far the hole in every sheet goes, and the soft shadow of its edge
  const wide=[0,1,2,3,4].map(L=>.5+1.4*(N-L)/N),S=[1,2,3,4,5].map(L=>{const u=new Float32Array(m),j=N-L;for(let i=0;i<m;i++)u[i]=1-(j?one((j*P[i]+wide[L]*Q[i]-D[i])*g/2+.5):t[i]);return this.blur(u,w,h,(j?1.7:1.2)*dim*g)});
  const row=()=>new Float32Array(W),e=new Float32Array(w),d=row(),p=row(),z=row(),d2=row(),p2=row(),z2=row(),sh=S.map(row),ox=Math.round(1.6*dim*g),oy=Math.round(3.4*dim*g),lp=Math.max(1,Math.round(.8*g));
  for(let y=0,i=0;y<H;y++){const y2=Math.min(H-1,y+lp),ys=Math.max(0,y-oy);this.full(D,w,h,y,e,W,d);this.full(P,w,h,y,e,W,p);this.full(Q,w,h,y,e,W,z);this.full(D,w,h,y2,e,W,d2);this.full(P,w,h,y2,e,W,p2);this.full(Q,w,h,y2,e,W,z2);for(let L=0;L<N;L++)this.full(S[L],w,h,ys,e,W,sh[L]);
   for(let x=0;x<W;x++,i++){const s=[0,0,0,0,0,a[i]];let L=5;while(L>0&&s[L]<1){L--;if(L)s[L]=one(((N-L)*p[x]+wide[L]*z[x]-d[x])*g+.5)}let [r,G,b]=C[0];const xs=Math.max(0,x-ox);
    for(L=Math.max(1,L);L<=N;L++){const c=s[L];if(c<=0)continue;const u=L<N?one(((N-L)*p2[x]+wide[L]*z2[x]-d2[x])*g+.5):a[y2*W+x],f=1-.62*Math.min(1,sh[L-1][xs]*1.05),l=.28*(1-u),q=C[L];r+=(q[0]*f+(255-q[0]*f)*l-r)*c;G+=(q[1]*f+(255-q[1]*f)*l-G)*c;b+=(q[2]*f+(255-q[2]*f)*l-b)*c}
    const o=i*4;out[o]=r;out[o+1]=G;out[o+2]=b;out[o+3]=255}}return out},
 // one stitch: two legs of twisted wool that lean on each other, with a few hairs. Four of them, each at sixteen places between the points. a: where there is wool, k: its shade, 0 to 63, 37 is the wool itself
 stitch(sw){if(this.sts&&this.sts.sw===sw)return this.sts;const sh=sw*.84,w=Math.ceil(sw*1.3)+1,h=Math.ceil(sh*1.75)+1,A=[],ca=Math.cos(.42),sa=Math.sin(.42),a=.285*sw,b=.8*sh,one=v=>v<0?0:v>1?1:v;
  for(let j=0;j<4;j++){const r=this.hat(j+1),hair=Array.from({length:14},()=>[(r()-.5)*sw*.4,r()>.5?.3:-.4]);
   for(let p=0;p<16;p++){const al=new Float32Array(w*h),kk=new Uint8Array(w*h);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let c=0,k=0;for(let l=0;l<2;l++){const s=l?1:-1,dx=x+.5-((p&3)+.5)/4-sw*(.65+s*.25),dy=y+.5-((p>>2)+.5)/4-sh*.86,u=dx*ca-dy*sa*s,v=dx*sa*s+dy*ca,f=Math.sqrt(u*u/(a*a)+v*v/(b*b)),e=f<.01?1:one((1-f)*f/Math.sqrt(u*u/(a*a*a*a)+v*v/(b*b*b*b))+.5);if(e<=0)continue;
     const t=one((u/(.3*sw)+1)/2);let o=s<0?(t<.45?.1*t/.45:.1-.52*(t-.45)/.55):(t<.45?-.42+.52*t/.45:.1*(1-t)/.55);const q=one((v/(.6*sh)+1)/2);if(Math.abs(v)<.6*sh)for(let n=0;n<7;n++){const [x0,d]=hair[l*7+n],c2=one(.057*sw/2-Math.abs(u-x0-sw*(-.05*(1-q)*(1-q)+.24*q*(1-q)+.02*q*q))+.5);o+=(d-o)*.4*c2}
     k=c>0?(k*c*(1-e)+o*e)/(c*(1-e)+e):o;c+=(1-c)*e}al[i]=c;kk[i]=Math.max(0,Math.min(63,Math.round((k+.58)*64)))}A.push({al,kk})}}
  return this.sts={sw,w,h,A}},
 // the borders of the cloth, a stitch to a letter: the ordinary one, flakes in the winter, drops in the rain. The first one is the same from both sides
 BORDER:[['B...','AA.A','.B.B'],['...A....','.A.A.A..','..AAA..B','.A.A.A..','...A....'],['.A......','.A...B..','AAA..B..','AAA.BBB.','.A..BBB.','.....B..']],
 // knitted out of wool, one stitch after the other, and the figures with it. c: the cloth, the figures, the other wool (what is white in the mask). v: how wide a stitch is, and which border there is, none below zero
 knit(a,W,H,q,n,K,b){const g=q*this.U,sw=n.v[0]*g,sh=sw*.84,edge=n.v[1],C=n.c.map(this.rgb),T=this.stitch(sw),nx=Math.ceil(W/sw-.01)+1,ny=Math.ceil(H/sh-.01)+1,x0=(W-(nx-1)*sw)/2,r=this.hat(3),R=new Float32Array(W*H*3),mid=nx>>1,B=edge<0?null:this.BORDER[edge];for(let i=0;i<R.length;i++)R[i]=C[0][i%3]*.45;
  const L=C.map(c=>{const t=new Float32Array(192);for(let k=0;k<64;k++){const v=k/64-.58+.002;for(let j=0;j<3;j++)t[k*3+j]=v<0?c[j]*(1+v):c[j]+(255-c[j])*v}return t});
  for(let y=ny;y>=-1;y--)for(let x=0;x<nx;x++){const X=x0+x*sw,Y=y*sh,j=(r()*4|0)*16;let on=0,sa=0,sb=0,m=0;const ax=Math.max(0,Math.round(X-sw/2)),bx=Math.min(W,Math.round(X+sw/2)),ay=Math.max(0,Math.round(Y-sh*.25)),by=Math.min(H,Math.round(Y+sh*.75));
   for(let v=ay;v<by;v++)for(let u=ax,i=v*W+ax;u<bx;u++,i++){sa+=a[i];sb+=b[i];m++}if(m&&sa>m*.44)on=sb>sa*.5?2:1;
   else if(B){const e=y-1<B.length?y-1:edge===2?B.length-(ny-2-y):ny-3-y,l=B[e];if(l){const c=l[((x-mid)%l.length+l.length)%l.length];on=c==='A'?1:c==='B'?2:0}}
   const fx=X-sw*.65,fy=Y-sh*.9,ix=Math.floor(fx),iy=Math.floor(fy),{al,kk}=T.A[j+((fx-ix)*4|0)+((fy-iy)*4|0)*4],t=L[on];
   for(let v=Math.max(0,-iy);v<T.h&&v+iy<H;v++)for(let u=Math.max(0,-ix);u<T.w&&u+ix<W;u++){const i=v*T.w+u,c=al[i];if(c<=0)continue;const o=((v+iy)*W+u+ix)*3,k=kk[i]*3;R[o]+=(t[k]-R[o])*c;R[o+1]+=(t[k+1]-R[o+1])*c;R[o+2]+=(t[k+2]-R[o+2])*c}}
  const out=new Uint8ClampedArray(W*H*4);for(let i=0;i<W*H;i++){out[i*4]=R[i*3];out[i*4+1]=R[i*3+1];out[i*4+2]=R[i*3+2];out[i*4+3]=255}return out},
 // things that stand in the fog, and the light comes from behind them: their shadows fan out of the light, away from it. c: the sky above and below, the light, the dark.
 // v: where the light is, in the units of the widget, and how far the shadows go. The shadows are reckoned at half the size
 haze(a,W,H,q,n){const g=q*this.U,[lx,ly,far]=n.v,[s0,s1,lg,dk]=n.c.map(this.rgb),{sm}=this;let {t,w,h}=this.half(a,W,H);const cx=lx*q/2-.5,cy=ly*q/2-.5;
  // every pass throws what there is a little further, so that six of them are a long way
  for(let p=0,e=.012*far;p<6;p++,e*=1.75){const o=new Float32Array(w*h),k=1/(1+e),X=new Int32Array(w),U=new Float32Array(w);for(let x=0;x<w;x++){const v=Math.min(w-1.001,Math.max(0,cx+(x-cx)*k));X[x]=v;U[x]=v-X[x]}
   for(let y=0,i=0;y<h;y++){const v=Math.min(h-1.001,Math.max(0,cy+(y-cy)*k)),j=v|0,f=v-j,b=j*w;for(let x=0;x<w;x++,i++){const c=b+X[x],u=U[x],m=t[c]+(t[c+1]-t[c])*u,r=t[c+w]+(t[c+w+1]-t[c+w])*u;o[i]=1-(1-t[i])*(1-.5*(m+(r-m)*f))}}t=o}
  const S=this.blur(t,w,h,.4*g),A=this.blur(a,W,H,.35*g),F=this.lace(W,1/46/g,1/22/g),r=this.hat(7),s=new Float32Array(W),e=new Float32Array(w),out=new Uint8ClampedArray(W*H*4),rad=1/(W*.62),sd=[0,1,2].map(j=>s1[j]+(dk[j]-s1[j])*.55),one=v=>v<0?0:v>1?1:v;
  for(let y=0,i=0;y<H;y++){this.full(S,w,h,y,e,W,s);const f=F(y),dy=(y+.5-ly*q)*1.25,yy=y/H;for(let x=0;x<W;x++,i++){const dx=x+.5-lx*q,d=Math.sqrt(dx*dx+dy*dy)*rad,b=sm(1,0,d),n=(f[x]-.5)*.16,v=one(yy+n),lit=Math.max(0,b*b*.95+n*.3),z=one(s[x]*1.05)*(.62-.32*one(d*1.3)),k=.12*b+.1*yy,G=(r()-.5)*7,al=A[i];
    for(let j=0;j<3;j++){let c=s0[j]+(s1[j]-s0[j])*v;c+=(lg[j]-c)*lit;c+=(sd[j]-c)*z;out[i*4+j]=c+(dk[j]+(lg[j]-dk[j])*k-c)*al+G}out[i*4+3]=255}}return out},
 // the mask of some nodes, q points to a unit. b: how much of it is white
 mask(kids,e,q){const c=document.createElement('canvas'),W=c.width=Math.round(CANVAS.w*q),H=c.height=Math.round(CANVAS.h*q),g=c.getContext('2d',{willReadFrequently:true});g.scale(q,q);STAMP.draw(g,kids,e);const p=g.getImageData(0,0,W,H).data,a=new Float32Array(W*H),b=new Float32Array(W*H);for(let i=0;i<a.length;i++){a[i]=p[i*4+3]/255;b[i]=a[i]*p[i*4]/255}return {a,b,W,H}},
 picture(o,e){const q=this.q,{a,b,W,H}=this.mask(o.kids,e,q),K=o.keep&&this.mask(o.keep,e,q),kept=K&&this.half(K.a,W,H).t,n={...o,v:o.v.map(v=>Math.round(ex(v,e)*1e3)/1e3)};let h=5381;for(let i=0;i<a.length;i++)h=Math.imul(h,33)^a[i]*255^b[i]*65280;if(K)for(let i=0;i<K.a.length;i++)h=Math.imul(h,33)^K.a[i]*255;const k=[n.m,h>>>0,W,H,n.c,n.v,n.m==='shade'?JSON.stringify(this.sun()):''].join(),was=this.kept.get(k);if(was)return was;
  const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(this[n.m](a,W,H,q,n,kept,b),W,H),0,0);const u=c.toDataURL('image/jpeg',.95);this.kept.set(k,u);if(this.kept.size>40)this.kept.delete(this.kept.keys().next().value);return u}};
// the nodes of vec.js on a canvas, as far as a mask asks for them: only where there is ink, never which, but for white
const WHITE='#ffffff';
const STAMP={draw(g,l,e){for(const n of l)this[n.k](g,n,e)},
 put(g,n,e,p){const v=k=>ex(n[k],e);g.save();g.fillStyle=g.strokeStyle=n.f===WHITE||n.s===WHITE?WHITE:'#000000';g.globalAlpha=n.a===undefined?1:ex(n.a,e);if(n.cut)g.globalCompositeOperation='destination-out';if(n.f)g.fill(p);if(n.s){g.lineWidth=v('sw');g.lineCap=n.cap||'round';g.lineJoin='round';g.stroke(p)}g.restore()},
 vr(g,n,e){const v=k=>ex(n[k],e),p=new Path2D(),w=Math.max(0,v('w')),h=Math.max(0,v('h'));p.roundRect(v('x'),v('y'),w,h,Math.min(v('r'),w/2,h/2));this.put(g,n,e,p)},
 vo(g,n,e){const p=new Path2D();p.arc(ex(n.x,e),ex(n.y,e),Math.max(0,ex(n.r,e)),0,7);this.put(g,n,e,p)},
 vp(g,n,e){const z=n.z===undefined?1:ex(n.z,e);g.save();g.translate(ex(n.x,e),ex(n.y,e));g.rotate((n.rot?ex(n.rot,e):0)*RAD);g.scale(z,z);this.put(g,n,e,new Path2D(n.d));g.restore()},
 va(g,n,e){const a=ex(n.a0,e),b=ex(n.a1,e),p=new Path2D();if(b-a<=.01)return;p.arc(ex(n.x,e),ex(n.y,e),ex(n.r,e),(a-90)*RAD,(b-90)*RAD);if(b-a>=359.9)p.closePath();this.put(g,{...n,f:null},e,p)},
 vl(g,n,e){this.put(g,n,e,new Path2D(NODE.vl(n,e).match(/ d="([^"]*)"/)[1]))},
 vg(g,n,e){const z=n.z===undefined?1:ex(n.z,e);g.save();g.translate(ex(n.x||0,e),ex(n.y||0,e));if(n.rot!==undefined)g.rotate(ex(n.rot,e)*RAD);g.scale(z,z);this.draw(g,n.kids,e);g.restore()},
 vf(g,n,e){const c=Math.round(ex(n.n,e));for(let i=0;i<c;i++)this.draw(g,n.kids,{...e,[n.v||'i']:i})},
 vi(g,n,e){this.draw(g,ex(n.q,e)?n.kids:n.other||[],e)},
 vt(g,n,e){const q=textOf(n,e);if(!q)return;g.save();if(n.cut)g.globalCompositeOperation='destination-out';g.globalAlpha=q.a;g.textAlign={start:'left',middle:'center',end:'right'}[q.an];g.direction=hasHe(q.l[0][0])?'rtl':'ltr';for(const [t,y,z] of q.l){g.font=`${q.f.w} ${z}px ${q.f.ff}`;g.letterSpacing=(n.ls||0)*z+'px';g.fillText(t,q.x,y)}g.restore()}};
// what only feels a finger, or stands for somebody's face, leaves no mark
for(const k of ['vq','vz','vm','vk','vh'])STAMP[k]=()=>{};
// flat: the mask as it is, for the checks that read the words
Object.assign(NODE,{vx:(n,e={})=>MATTER.flat?`<rect width="${CANVAS.w}" height="${CANVAS.h}" fill="${n.c[0]}"/>`+VEC.draw(n.kids,e):`<image x="0" y="0" width="${CANVAS.w}" height="${CANVAS.h}" preserveAspectRatio="none" href="${MATTER.picture(n,e)}"/>`});
