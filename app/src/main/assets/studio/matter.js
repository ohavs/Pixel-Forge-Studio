// Matter: widgets made of a material instead of flat ink. What stands out is drawn first as a mask, in the ordinary nodes of vec.js, and then every point
// of the picture is reckoned out of it: light, shadow, the body of the thing. widget/Matter.kt does the very same sums on the phone, once for every
// picture that is really new. So a new hour, a new size or another colour needs nothing baked beforehand.
// Node: vx, m: which matter, kids: the mask (a node with cut takes away instead), and what the matter asks for.
// U: one unit of the sketches (368 across a wide one) in the units of the widgets (900 across)
const MATTER={U:900/368,q:1,kept:new Map(),
 rgb:h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),
 mix:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),
 // smooth noise, the same on both sides
 table(seed){const k='t'+seed;if(this[k])return this[k];const r=new Float32Array(4096);let s=seed|0;for(let i=0;i<4096;i++){s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;r[i]=((t^t>>>14)>>>0)/4294967296}return this[k]=r},
 // a row at a time: where every point falls among the knots is reckoned once
 rows(W,k){const T=this.table(3),p=new Int32Array(W),n=new Int32Array(W),u=new Float32Array(W),o=new Float32Array(W);for(let x=0;x<W;x++){const v=x*k,i=Math.floor(v),f=v-i;p[x]=(i&63)*64;n[x]=(i+1&63)*64;u[x]=f*f*(3-2*f)}return y=>{const q=y*k,i=Math.floor(q),f=q-i,v=f*f*(3-2*f),c=i&63,d=i+1&63;for(let x=0;x<W;x++){const a=p[x],b=n[x],g=u[x],up=T[a+c]+(T[b+c]-T[a+c])*g;o[x]=up+(T[a+d]+(T[b+d]-T[a+d])*g-up)*v}return o}},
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
 // a smooth wall and what stands out of it, told by its shadow. far: how far it stands out. The shadow is soft, and is reckoned at half the size
 shade(a,W,H,q,n){const s=this.sun(),g=q*this.U,{mix}=this,w0=this.rgb(n.wall),s0=this.rgb(n.dark),base=mix(mix(w0,[250,196,150],s.warm*.38),mix(w0,[34,42,78],.62),s.moon),sh=mix(mix(s0,[128,72,96],s.warm*.5),[24,27,48],s.moon),top=mix(base,[255,255,255],.35),l=Math.hypot(s.dx,s.dy),ux=s.dx/l,uy=s.dy/l,
   {t,w,h}=this.half(a,W,H);this.sweep(t,w,h,ux,uy,s.len*(n.far||1)*g/2);const near=this.blur(t,w,h,.35*g),far=this.blur(t,w,h,1.5*g);for(let i=0;i<t.length;i++)t[i]=(near[i]*.62+far[i]*.38)*.74*s.force;
  const r=new Float32Array(w),out=new Uint32Array(W*H),x1=Math.round(ux*1.4*g),y1=Math.round(uy*1.4*g),x2=Math.round(ux*.7*g),y2=Math.round(uy*.7*g),at=(x,y)=>x<0||y<0||x>=W||y>=H?0:a[y*W+x],F=this.rows(W,.9/g),C=this.rows(W,1/40/g),[br,bg,bb]=base,[dr,dg,db]=sh,[tr,tg,tb]=top,B=v=>v<0?0:v>254.5?255:v+.5|0;
  for(let y=0,i=0;y<H;y++){this.row(t,w,h,y,r);const f=F(y),c=C(y),down=1-.0175-.025-(y/H-.5)*.05+.025*s.dx,across=.05*s.dx/W;for(let x=0;x<W;x++,i++){const v=a[i],e=x?x-1:0,o=e>>1,d=x?r[o]+(r[o+1<w?o+1:w-1]-r[o])*(e&1?.75:.25):r[0],m=down+f[x]*.035+c[x]*.05-x*across;let R=br*m,G=bg*m,L=bb*m;R+=(dr-R)*d;G+=(dg-G)*d;L+=(db-L)*d;
   if(v>0){const j=(1-(at(x-x1,y-y1)+at(x-x2,y-y2))/2)*.85,k=1-.12*(1-(at(x+x1,y+y1)+at(x+x2,y+y2))/2);R+=((tr+(255-tr)*j)*k-R)*v;G+=((tg+(255-tg)*j)*k-G)*v;L+=((tb+(255-tb)*j)*k-L)*v}
   out[i]=(255<<24|B(L)<<16|B(G)<<8|B(R))>>>0}}
  return new Uint8ClampedArray(out.buffer)},
 // the mask of some nodes, q points to a unit
 mask(kids,e,q){const c=document.createElement('canvas'),W=c.width=Math.round(CANVAS.w*q),H=c.height=Math.round(CANVAS.h*q),g=c.getContext('2d',{willReadFrequently:true});g.scale(q,q);STAMP.draw(g,kids,e);const p=g.getImageData(0,0,W,H).data,a=new Float32Array(W*H);for(let i=0;i<a.length;i++)a[i]=p[i*4+3]/255;return {a,W,H}},
 picture(n,e){const q=this.q,{a,W,H}=this.mask(n.kids,e,q);let h=5381;for(let i=0;i<a.length;i++)h=Math.imul(h,33)^a[i]*255;const k=[n.m,h>>>0,W,H,n.wall,n.dark,n.far,JSON.stringify(this.sun())].join(),was=this.kept.get(k);if(was)return was;
  const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(this[n.m](a,W,H,q,n),W,H),0,0);const u=c.toDataURL('image/jpeg',.95);this.kept.set(k,u);if(this.kept.size>40)this.kept.delete(this.kept.keys().next().value);return u}};
// the nodes of vec.js on a canvas, as far as a mask asks for them: only where there is ink, never which
const STAMP={draw(g,l,e){for(const n of l)this[n.k](g,n,e)},
 put(g,n,e,p){const v=k=>ex(n[k],e);g.save();g.globalAlpha=n.a===undefined?1:ex(n.a,e);if(n.cut)g.globalCompositeOperation='destination-out';if(n.f)g.fill(p);if(n.s){g.lineWidth=v('sw');g.lineCap=n.cap||'round';g.lineJoin='round';g.stroke(p)}g.restore()},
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
Object.assign(NODE,{vx:(n,e={})=>MATTER.flat?`<rect width="${CANVAS.w}" height="${CANVAS.h}" fill="${n.wall}"/>`+VEC.draw(n.kids,e):`<image x="0" y="0" width="${CANVAS.w}" height="${CANVAS.h}" preserveAspectRatio="none" href="${MATTER.picture(n,e)}"/>`});
