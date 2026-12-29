// The smith of the workshop. Every piece was photographed without a colour (tools/lux/bench.py); here it is poured in the metal or the colour that was asked for,
// and a whole watch is put together from its pieces. It runs as a worker, away from the screen; a phone that cannot start one runs the same code on the page.
const SMITH=(()=>{
const TOP=6,GAM=2.6,DEC=new Float32Array(256).map((_,v)=>TOP*(v/255)**GAM),GLOW=new Float32Array(256).map((_,v)=>(v/255)**2.2);
const OUT=new Uint8ClampedArray(4097).map((_,i)=>{const r=i/4096;return Math.round(255*(r<=.0031308?r*12.92:1.055*r**(1/2.4)-.055))});
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
// the metals as they were lit in the other photographs
const METAL={steel:[.66,.665,.68],white:[.74,.735,.72],gold:[.98,.66,.26],rose:[.95,.56,.38],platinum:[.78,.78,.77],dark:[.05,.05,.055],blue:[.035,.09,.34],bronze:[.62,.38,.2]};
const colour=c=>METAL[c]||lin(c);
const FLAT={l:.03,i:.035}; // the little that paint and lume throw back whatever their colour
let base='',cpu=false;const root=(b,c)=>{base=b;cpu=!!c}; // cpu: the graphics chip is left to the screen
const mk=(w,h)=>new OffscreenCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h))),pen=(c,o)=>c.getContext('2d',cpu?{willReadFrequently:true}:o);
// what was opened last stays open, up to a hundred megabytes of it
const kept=new Map(),HOLD=1e8;let heavy=0;
const read=(src,w,h,n=1)=>{const k=src+w+'x'+h;if(kept.has(k)){const v=kept.get(k);kept.delete(k);kept.set(k,v);return v.p}
 const v=(async()=>{const r=await fetch(base+src);if(!r.ok)throw new Error(src+' '+r.status);const b=await createImageBitmap(await r.blob()),c=mk(w*n,h),x=pen(c,{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close();return x.getImageData(0,0,c.width,c.height)})();
 const g=w*n*h*4;kept.set(k,{p:v,g});heavy+=g;v.catch(()=>{if(kept.delete(k))heavy-=g});for(const [q,x] of kept){if(heavy<=HOLD||q===k)break;kept.delete(q);heavy-=x.g}return v};
// One picture of a piece in its colours. e: the piece as the list has it, c: a colour for every part, z: pixels to a unit, i: which pose, night: how it looks in the dark.
const pour=async(e,c,z,i=0,night=null)=>{const w=Math.round((e.box[2]-e.box[0])*z),h=Math.round((e.box[3]-e.box[1])*z),hand=e.k===24,n=hand?24:i?4:1,at=hand?i:i?i-1:0,q=`shop/${e.id}/`,[A,M,S,E]=await Promise.all([read(q+(hand?'a':i?'a1':'a0')+'.webp',w,h,n),read(q+'m.webp',w,h),e.s?read(q+(hand?'s':i?'s1':'s0')+'.webp',w,h,n):null,night&&e.e?read(q+'e.webp',w,h):null]);
 const o=new ImageData(w,h),D=o.data,a=A.data,m=M.data,s=S&&S.data,g=E&&E.data,P=e.p.map((p,j)=>[...colour(c&&c[j]&&c[j].split('/')[0]||p[1]),FLAT[p[0]]||0]);while(P.length<4)P.push(P[P.length-1]);const [p0,p1,p2,p3]=P,row=w*n;
 const edge=e.p.findIndex((p,j)=>p[0]==='s'&&(c&&c[j]?c[j].split('/')[1]:p[2])),ec=edge<0?null:colour(c&&c[edge]?c[edge].split('/')[1]:e.p[edge][2]),dark=night?night.amb:1,G=night&&night.glow,F=night&&!e.e&&night.flat;
 for(let y=0,t=0;y<h;y++)for(let x=0;x<w;x++,t+=4){const al=m[t+3];if(!al)continue;const u=(y*row+x+at*w)*4,r=m[t]/255,gg=m[t+1]/255,b=m[t+2]/255,l=Math.max(0,1-r-gg-b);
  let cr=p0[0]*r+p1[0]*gg+p2[0]*b+p3[0]*l,cg=p0[1]*r+p1[1]*gg+p2[1]*b+p3[1]*l,cb=p0[2]*r+p1[2]*gg+p2[2]*b+p3[2]*l;const f=p0[3]*r+p1[3]*gg+p2[3]*b+p3[3]*l;
  if(ec){let d=(Math.hypot(e.box[0]+x/z,e.box[3]-y/z)-55)/130;if(d>0){d=d>1?1:d*d*(3-2*d);d*=[r,gg,b,l][edge];cr+=(ec[0]-cr)*d;cg+=(ec[1]-cg)*d;cb+=(ec[2]-cb)*d}}
  let R=DEC[a[u]]*cr+f,V=DEC[a[u+1]]*cg+f,B=DEC[a[u+2]]*cb+f;if(s){R+=DEC[s[u]];V+=DEC[s[u+1]];B+=DEC[s[u+2]]}
  if(night){R*=dark;V*=dark;B*=dark;if(g){const k=GLOW[g[t]]*3.2;R+=k*G[0];V+=k*G[1];B+=k*G[2]}else if(F){R+=F[0];V+=F[1];B+=F[2]}}
  // the film curve of the other photographs
  const mn=Math.min(R,V,B),of=mn<.08?mn-6.25*mn*mn:.04;R-=of;V-=of;B-=of;const pk=Math.max(R,V,B);if(pk>=.76){const nw=1-.0576/(pk-.52),k=nw/pk,q=1/(.15*(pk-nw)+1),v=nw*(1-q);R=R*k*q+v;V=V*k*q+v;B=B*k*q+v}
  D[t]=OUT[R*4096|0];D[t+1]=OUT[V*4096|0];D[t+2]=OUT[B*4096|0];D[t+3]=al}
 return o};
const sheet=o=>{const c=mk(o.width,o.height);pen(c).putImageData(o,0,0);return c};
// hours that would lie under something else are left out: a slice of the ring for each
const slices=(c,e,z,off)=>{if(!off||!off.length)return c;const x=pen(c),X=-e.box[0]*z,Y=e.box[3]*z;x.globalCompositeOperation='destination-out';for(const h of off){const a=h*Math.PI/6-Math.PI/2,d=Math.PI/12;x.beginPath();x.moveTo(X,Y);x.arc(X,Y,320*z,a-d,a+d);x.closePath();x.fill()}x.globalCompositeOperation='source-over';return c};
// how a piece throws its shade on what lies below: blur, right, down, strength; in units
const SHADE={hours:[1.9,.9,1.9,.6],logo:[1.4,.6,1.2,.5],bezel:[5,.9,2.8,.72],track:null};
const lay=(x,c,b,N,l,cat)=>{const K=N/450,k=l.k||1,s=SHADE[cat];x.save();if(s){x.shadowColor=`rgba(0,0,0,${s[3]})`;x.shadowBlur=s[0]*2*K;x.shadowOffsetX=s[1]*K;x.shadowOffsetY=s[2]*K}if(cat==='lens')x.globalCompositeOperation='screen';x.imageSmoothingQuality='high';x.drawImage(c,N/2+((l.x||0)+b[0]*k)*K,N/2+((l.y||0)-b[3]*k)*K,(b[2]-b[0])*k*K,(b[3]-b[1])*k*K);x.restore()};
const blob=(c,q=.9)=>c.convertToBlob({type:'image/webp',quality:q});
const POSE=[2,0,1,3,4]; // the first picture of a piece is the straight one
const ops={
 // one piece for the workbench: a picture that can be shown at once
 async tint({e,c,z,off,all,i=0,night}){if(e.k===24&&all){const w=Math.round((e.box[2]-e.box[0])*z),h=Math.round((e.box[3]-e.box[1])*z),t=mk(w*24,h),x=pen(t);for(let i=0;i<24;i++)x.putImageData(await pour(e,c,z,i),i*w,0);return t.transferToImageBitmap()}
  return slices(sheet(await pour(e,c,z,i,night)),e,z,off).transferToImageBitmap()},
 // the finished watch at one moment, small: for its picture in the list. H: hands {e,c,k,x,y,a: degrees}
 async glance({L,H,N=360}){const K=N/450,t=mk(N,N),x=pen(t);x.fillStyle='#000';x.fillRect(0,0,N,N);
  for(const l of L){if(l.pic){lay(x,l.pic,l.box,N,l,l.cat);continue}const {e}=l,z=Math.min(K*(l.k||1),960/450*(e.q||1));lay(x,slices(sheet(await pour(e,l.c,z)),e,z,l.off),e.box,N,l,e.lens?'lens':e.c)}
  for(const h of H){const z=Math.min(K*h.k*1.5,960/450*(h.e.q||1)),a=((h.a%360)+360)%360,c=sheet(await pour(h.e,h.c,z,Math.round(a/15)%24)),b=h.e.box;for(const s of [1,0]){x.save();x.translate(N/2+(h.x+(s?1.4:0))*K,N/2+(h.y+(s?3:0))*K);x.rotate(a*Math.PI/180);if(s){x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=5.6*K;x.shadowOffsetX=4*N;x.translate(-4*N*Math.cos(a*Math.PI/180),4*N*Math.sin(a*Math.PI/180))}x.imageSmoothingQuality='high';x.drawImage(c,b[0]*h.k*K,-b[3]*h.k*K,(b[2]-b[0])*h.k*K,(b[3]-b[1])*h.k*K);x.restore()}}
  x.globalCompositeOperation='destination-in';x.beginPath();x.arc(N/2,N/2,N/2,0,7);x.fill();return blob(t,.86)},
 // the whole dial in its five tilts and in the dark. L: the layers from below, each a piece {e,c,k,x,y,off} or a drawing {pic,box,x,y,k,glow}
 async dial({L,N=960,glow,flat},say){const K=N/450,T=POSE.map(()=>mk(N,N)),D=mk(N,N),X=T.map(c=>pen(c)),d=pen(D);for(const x of [...X,d]){x.fillStyle='#000';x.fillRect(0,0,N,N)}let n=0;const lit=L.some(l=>l.e&&l.e.e&&l.e.c==='hours');
  for(const l of L){if(l.pic){for(const x of X)lay(x,l.pic,l.box,N,l,l.cat);if(l.glow)lay(d,l.dark||l.pic,l.box,N,l)}
   else{const {e}=l,z=Math.min(K*(l.k||1),960/450*(e.q||1)),cat='lens'in e?'lens':e.c;let one=null;for(let i=0;i<5;i++){const c=e.k>1||!one?slices(sheet(await pour(e,l.c,z,e.k>1?i:0)),e,z,l.off):one;one=c;lay(X[i],c,e.box,N,l,cat)}
    if(cat!=='lens'){const c=slices(sheet(await pour(e,l.c,z,0,{amb:.012,glow,flat:e.c==='hours'&&!lit?flat:null})),e,z,l.off);lay(d,c,e.box,N,l)}}
   say&&say(++n/(L.length+1))}
  // the round glass
  const cut=x=>{x.globalCompositeOperation='destination-in';x.beginPath();x.arc(N/2,N/2,N/2,0,7);x.fill();x.globalCompositeOperation='destination-over';x.fillStyle='#000';x.fillRect(0,0,N,N)};[...X,d].forEach(cut);
  const small=c=>{const s=mk(300,300),x=pen(s);x.imageSmoothingQuality='high';x.drawImage(c,0,0,300,300);return blob(s,.84)},o={};await Promise.all([...T.map(async(c,i)=>{o['d'+POSE[i]]=await blob(c,i?.86:.92)}),(async()=>{o.n=await blob(D,.88);o.s=await small(T[0]);o.t=await small(D)})()]);say&&say(1);return o},
 // a hand: its directions side by side, the dark one last, and its shade
 async hand({e,c,glow,flat}){const z=960/450*(e.q||1),w=Math.round((e.box[2]-e.box[0])*z),h=Math.round((e.box[3]-e.box[1])*z),n=24,t=mk(w*(n+1),h),x=pen(t);for(let i=0;i<n;i++)x.putImageData(await pour(e,c,z,i),i*w,0);x.putImageData(await pour(e,c,z,0,{amb:.05,glow,flat}),n*w,0);
  const g=12,W=Math.round((e.box[2]-e.box[0]+2*g)*z/2),H=Math.round((e.box[3]-e.box[1]+2*g)*z/2),s=mk(W,H),y=pen(s),far=W*4;y.shadowColor='rgba(0,0,0,.5)';y.shadowBlur=5.6*z/2*1.0;y.shadowOffsetX=far;y.drawImage(t,0,0,w,h,g*z/2-far,g*z/2,w/2,h/2);
  return {src:await blob(t,.92),shade:await blob(s,.8),sbox:[e.box[0]-g,e.box[1]-g,e.box[2]+g,e.box[3]+g]}}};
return {ops,root,METAL};
})();
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){let line=Promise.resolve();
 onmessage=({data:{id,op,o,at}})=>{if(at){SMITH.root(at,o);postMessage({ready:1});return}line=line.then(async()=>{try{const r=await SMITH.ops[op](o,p=>postMessage({id,p})),l=r instanceof ImageBitmap?[r]:[];postMessage({id,r},l)}catch(e){postMessage({id,bad:String(e&&(e.stack||e)||e)})}})}}
