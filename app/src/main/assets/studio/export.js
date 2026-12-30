// Turns a face into things a watch can run: pictures, short animations and a tree of nodes that says where
// they go, what they follow (hour digit, minute hand, battery…) and how they move when the watch wakes.
// The same tree is written as Watch Face Format for the watch and as JSON for the phone widgets.
const EXPORT=(()=>{
// U: one pixel of the screen in units of the design. Every box lies on whole pixels, so that a picture is shown exactly as it was drawn:
// the watch has 480 across the design's 450. Widgets have no pixel of their own and keep to whole units.
const PIX=480/450;let U=1;const dn=v=>Math.floor(v/U+1e-4)*U,up=v=>Math.ceil(v/U-1e-4)*U,rd=v=>Math.round(v/U)*U;
const FULL=()=>{const e=U===1?62:60;return [-e,-e,CANVAS.w+e,CANVAS.h+e]};
const REF='0',DIG={h1:[0,1,2],h2:[0,1,2,3,4,5,6,7,8,9],m1:[0,1,2,3,4,5],m2:[0,1,2,3,4,5,6,7,8,9]},KEY=['h1','h2','m1','m2'];
// every picture made here is read back a moment later, thousands of them for one face: kept out of the graphics chip, where each reading back waits its turn
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));c.getContext('2d',{willReadFrequently:true});return c};
const doc=(box,s,w=box[2]-box[0],h=box[3]-box[1])=>`<svg viewBox="${box[0]} ${box[1]} ${box[2]-box[0]} ${box[3]-box[1]}" direction="ltr"><defs>${SOFT}</defs>${s}</svg>`;
const raster=(box,s,k)=>RASTER.canvas(doc(box,s),Math.round((box[2]-box[0])*k),Math.round((box[3]-box[1])*k),{read:true});
// smallest box with something in it, in canvas pixels
const inked=(c,min=3)=>{const w=c.width,h=c.height,d=new Uint32Array(c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data.buffer);let a=w,b=h,e=-1,f=-1;const on=v=>v>>>24>min;
 for(let y=0;y<h;y++){const o=y*w;let x=0;while(x<w&&!on(d[o+x]))x++;if(x===w)continue;if(b===h)b=y;f=y;if(x<a)a=x;let z=w-1;while(z>e&&!on(d[o+z]))z--;if(z>e)e=z}return e<0?null:[a,b,e+1,f+1]};
const union=l=>{l=l.filter(Boolean);return l.length?[Math.min(...l.map(b=>b[0])),Math.min(...l.map(b=>b[1])),Math.max(...l.map(b=>b[2])),Math.max(...l.map(b=>b[3]))]:null};
const grow=(b,n)=>[dn(b[0]-n),dn(b[1]-n),up(b[2]+n),up(b[3]+n)];
const clampBox=b=>{const f=FULL();return [Math.max(f[0],b[0]),Math.max(f[1],b[1]),Math.min(f[2],b[2]),Math.min(f[3],b[3])]};
// The average of n drawings (n is a power of two). Halved again and again: adding sixteenths of a dark colour loses the colour.
const BUF=[],blend=(n,w,h,draw)=>{const c=cv(w,h);if(n===1){const x=c.getContext('2d');draw(x,0);return c}
 const buf=d=>{let b=BUF[d];if(!b)b=BUF[d]=cv(w,h);if(b.width!==c.width||b.height!==c.height){b.width=c.width;b.height=c.height}const x=b.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,b.width,b.height);return x};
 const go=(x,d,a,z)=>{if(z-a===1){draw(x,a);x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;return}const m=(a+z)/2;for(const [p,q] of [[a,m],[m,z]]){const y=buf(d);go(y,d+1,p,q);x.globalCompositeOperation='lighter';x.globalAlpha=.5;x.drawImage(y.canvas,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over'}};
 go(c.getContext('2d'),0,0,n);return c};
const calm=f=>{const k=UID;UID=5e5;try{return f()}finally{UID=k}};

/* ---------- the picture store ---------- */
// A picture gets its name the moment it is drawn, by what is in it. Packing it goes on beside the drawing, and done() waits for the last one.
class Store{
 constructor(){this.l=[];this.seen=new Map();this.mem=0;this.bytes=0;this.work=[];this.load=0;this.bad=null;this.wake=[]}
 take(k,job,w,h,frames=1){if(this.seen.has(k))return this.seen.get(k);const e={n:'s'+String(this.l.length).padStart(3,'0'),b:null},z=w*h*4*frames;this.l.push(e);this.seen.set(k,e.n);this.mem+=z;this.load+=z;
  this.work.push(job().then(b=>{e.b=b;this.bytes+=b.length},x=>{this.bad=this.bad||x}).then(()=>{this.load-=z;this.wake.splice(0).forEach(f=>f())}));return e.n}
 draw(c,q){return this.take('p'+q+WEBP.print(c),()=>WEBP.sharp(c,q),c.width,c.height)}
 // frames: [{c, ms}]
 reel(fr,q){const w=fr[0].c.width,h=fr[0].c.height,m=new Map(),ks=fr.map(({c})=>{const k=WEBP.print(c);if(!m.has(k))m.set(k,c);return k});
  return this.take('r'+q+ks.map((k,i)=>k+'/'+Math.round(fr[i].ms)).join(),async()=>{const b=new Map(await Promise.all([...m].map(async([k,c])=>[k,await WEBP.still(c,q)])));return WEBP.anim(fr.map((x,i)=>({bytes:b.get(ks[i]),ms:x.ms})),w,h)},w,h,fr.length)}
 // the drawing may run ahead of the packing, but not by more than the phone has room for
 async room(){while(this.load>9e7)await new Promise(r=>this.wake.push(r));if(this.bad)throw this.bad}
 async done(){await Promise.all(this.work);if(this.bad)throw this.bad;return this}
 put(b,w,h,frames=1){let x=2166136261;for(let i=0;i<b.length;i++)x=Math.imul(x^b[i],16777619);const k=b.length+':'+(x>>>0);if(this.seen.has(k))return this.seen.get(k);const n='s'+String(this.l.length).padStart(3,'0');this.l.push({n,b});this.seen.set(k,n);this.mem+=w*h*4*frames;this.bytes+=b.length;return n}
}
/* ---------- timing ---------- */
// Films are laid on a grid of thirty steps a second. Where something moves fast every step has a picture of its own, where it moves slowly every
// second one does, and only a picture that truly stands still stays longer. A watch that draws fifteen times a second lands on every second step.
const PACE={fps:30},step=()=>1/PACE.fps,at30=j=>Math.round(j*1000/PACE.fps),beatMs=j=>at30(j+1)-at30(j),beats=(D,sp)=>Math.max(3,Math.round(D/(sp||1)*PACE.fps));
const SY=[-150,-75,0,75,150],feel=(v)=>{const o=[];for(const k in v){const x=v[k];if(typeof x==='number')o.push(k==='sun'||k==='ph'?x*4:x*60);else if(k==='tile')o.push(NaN);else if(typeof x==='function')for(const y of k==='dot'?SY:[0,2,5,9,14,20,25])o.push(x(y)*30)}return o};
const poseN=(m,h)=>m?[m.x||0,m.y||0,(m.r||0)*h*.008,(m.k||0)*h*.008,((m.sx??1)-1)*h*.5,((m.sy??1)-1)*h*.5,(m.o??1)*40,(m.roll||0)*h*.6]:[0,0,0,0,0,0,40,0];
const plan=(at,D,sp,max)=>{const n=beats(D,sp),P=[];for(let j=0;j<=n;j++)P.push(at(Math.min(D,j*step()*sp)));const R=P[n],off=p=>p.some((x,i)=>x!==x||Math.abs(x-R[i])>.35);let end=n;while(end>1&&!off(P[end-1]))end--;
 const go=(a,b)=>P[a].reduce((m,x,i)=>{const e=Math.abs(x-P[b][i]);return e!==e?99:Math.max(m,e)},0);
 const lay=q=>{const T=[0];let j=0;while(j<end){let k=1;if(PACE.fps>15&&j>0&&j+2<=end&&go(j,j+2)<q*2)k=2;while(j>0&&j+k<end&&k<10&&go(j,j+k)<.12)k++;j=Math.min(end,j+k);if(j<end||T.length<2)T.push(j)}return T};
 // too heavy for the watch's memory: every second step where it is seen least, then smaller pictures
 let q=1.6,T=lay(q);while(T.length*.5>max&&q<60){q*=1.5;T=lay(q)}
 const o=T.map((j,i)=>({t:Math.min(D,j*step()*sp),ms:at30(i+1<T.length?T[i+1]:end+1)-at30(j)}));o.fit=Math.max(.5,Math.min(1,Math.sqrt(max/o.length)));return o};

/* ---------- nodes ---------- */
const img=(r,b,o={})=>({k:'img',r,x:b[0],y:b[1],w:b[2]-b[0],h:b[3]-b[1],...o});
const an=(r,b,play,rest,o={})=>({k:'an',r,x:b[0],y:b[1],w:b[2]-b[0],h:b[3]-b[1],play,rest,...o});
const grp=(b,kids,o={})=>({k:'g',x:b[0],y:b[1],w:b[2]-b[0],h:b[3]-b[1],kids,...o});
const shift=(n,dx,dy)=>({...n,x:n.x-dx,y:n.y-dy});

// opt: still (widgets: no motion), progress(0..1)
const HOLD=420;let GLMS=0;
const TIGHT={}; // what a hand really takes of its frame, by picture
const build=async(f,opt={})=>{setCanvas(opt.canvas||WATCH);GLMS=0;U=opt.still?1:1/PIX;const a=BY[f.d],st=new Store(),still=!!opt.still,C=palOf(f),look=still?'same':f.aod.look,C2=look==='same'?null:aodOf(f,C),kind=kindOf(a),K0=still?(CANVAS.w>450?1.25:1.7):PIX; // widgets are drawn larger than the watch page
 const F=frameOf(f),keepDG=DG,keepH=[HH,MM,AH,AM,AS,HR];let done=0,total=1;const tick=()=>{done++;opt.progress&&opt.progress(Math.min(.99,done/total))};
 const paint=(p,q)=>{const k=Q,r=DR;DR=F.R;Q=q||null;try{return F.wrap(p,drawPass(p))}finally{Q=k;DR=r}};
 const still8=c=>WEBP.still(c,.9);
 // one still picture, cut to what is painted
 const picture=async(s,box=FULL(),k=K0,o={})=>{const c=await raster(box,s,k),b=inked(c);if(!b)return null;const x=cv(b[2]-b[0],b[3]-b[1]);x.getContext('2d').drawImage(c,-b[0],-b[1]);const B=[box[0]+b[0]/k,box[1]+b[1]/k,box[0]+b[2]/k,box[1]+b[3]/k];
  // watch parts sit on whole pixels: widen to whole and redraw in place
  const W=grow(B,0),y=cv((W[2]-W[0])*k,(W[3]-W[1])*k);y.getContext('2d').drawImage(x,(B[0]-W[0])*k,(B[1]-W[1])*k);return {c:y,b:W,raw:c}};
 const keep=async(p,q=.9)=>p&&(await st.room(),{r:st.draw(p.c,q),b:p.b});
 // the same drawing in day colours and in always-on colours; equal ones are stored once
 const pair=async(draw,o={})=>{const s1=calm(()=>draw(C,0)),s2=C2&&!o.day?calm(()=>draw(C2,1)):null,box=o.box||FULL(),A=await keep(await picture(s1,box,o.k||K0),o.q);if(s2===null||s2===s1){tick();return A?[img(A.r,A.b,o.day?{vis:'act',...o.at}:o.at)]:[]}
  const B=await keep(await picture(s2,box,o.k||K0),o.q);tick();return [A&&img(A.r,A.b,{vis:'act',...o.at}),B&&img(B.r,B.b,{vis:'amb',...o.at})].filter(Boolean)};

 /* wake: either the watch moves whole pieces, or every digit has a film of its own */
 const WK=still?null:MOTION.get(MOTION.WAKE,a,f.wake.id),WP=f.wake.P,TK=still?null:MOTION.get(MOTION.TAP,a,f.tap.id),TP=f.tap.P;
 const films=WK&&(!WK.v||WK.mix),taps=TK&&!TK.over;
 const move=(nm,q={})=>{if(!WK||!WK.pose||!nm)return null;const p=WK.pose(WP,nm);if(!p||!(p.x||p.y||p.r||(p.s??1)!==1))return null;const c=MOTION.curve(WP),e={off:Math.min(.95,Math.max(0,WK.off(WP,nm))),dur:Math.max(.05,Math.min(1,WK.span(WP))),c};const v=[];if(p.x)v.push({t:'x',by:p.x*F.z,...e});if(p.y)v.push({t:'y',by:p.y*F.z,...e});if(p.r)v.push({t:'angle',by:(q.neg?-1:1)*p.r,...e});if((p.s??1)!==1)v.push({t:'scaleX',to:p.s,...e},{t:'scaleY',to:p.s,...e});return v};
 const R0=up((CANVAS.round?236:Math.hypot(CANVAS.w,CANVAS.h)/2+10)+Math.hypot(F.x-CANVAS.w/2,F.y-CANVAS.h/2)),SQ=()=>{const x=rd(F.x),y=rd(F.y);return [x-R0,y-R0,x+R0,y+R0]};
 const centred=(kids,o={})=>{const b=SQ();return grp(b,kids.map(n=>shift(n,b[0],b[1])),o)};
 const piece=(nm,kids)=>{const v=move(nm);return v?[centred(kids,{vr:v})]:kids};

 /* ---- digits ---- */
 const setD=(i,v)=>{DG=[REF,REF,REF,REF];if(i<4)DG[i]=String(v)};
 // How far a digit slides because its neighbours are narrower or wider than the reference.
 const slide=(rows,i)=>{const r=rows.find(q=>q.i===i);if(!r||r.fixed)return null;const z=r.z*r.k/2,o=[];r.ids.forEach((d,j)=>{if(d===4||j===r.j)return;const sg=j<r.j?1:-1,w=DIG[KEY[d]].map(v=>+(sg*(r.A[v]-r.A[REF])*z).toFixed(1));if(w.some(Boolean))o.push([KEY[d],w])});return o.length?o:null};
 // films: the bytes they may take, how many the next digit groups need, and the frames each may have
 const MB=1048576,FILMS={left:82*MB*(opt.tight||1),later:0,cap:99};
 const rowsOf=ps=>locate(()=>{const r=DR;DR=F.R;const s=ps.map(p=>F.wrap(p,drawPass(p))).join('');DR=r;return s});
 // main: the digits this group answers a touch for
 const digits=async(ps,main)=>{
  const o0=ps[0],k=(o0.res||1)*K0,out=[],ids=[0,1,2,3];let rows,cen={};setD(0,0);
  rows=rowsOf(ps);
  if(rows.some(r=>r.i===4))ids.push(4);
  const present=ids.filter(i=>rows.some(r=>r.i===i));
  const pals=C2&&ps[0].s2?[ps,ps[0].s2]:[ps];
  const E1=films&&!o0.nr0?WK:null,E2=main.size&&taps?TK:null;
  const seat=i=>{const r=rows.find(q=>q.i===i);if(r.fixed)return [r.X,r.Y,r];const A=r.A,z=r.z*r.k,wd=r.ids.map(d=>(d===4?A[':']:A[REF])*z),tot=wd.reduce((p,q)=>p+q,0);return [r.X-tot/2+wd.slice(0,r.j).reduce((p,q)=>p+q,0)+wd[r.j]/2,r.Y,r]};
  // Digits the watch moves by itself (glide.js). A drawing in several depths is laid in runs of one depth each, every run with a way of its own.
  // Films stay where the drawing itself changes on the way, where it is seen through a window that stands still, and where a slanting digit mixes its ink with what is under it.
  const runs=ps.reduce((l,p)=>{const L=p.L||0,q=l[l.length-1];if(q&&q.L===L)q.ps.push(p);else l.push({L,ps:[p]});return l},[]),V1=E1&&E1.b(E1.d(WP)*.37,WP,null).v,tube=!!(V1&&V1.tube);
  const GL={};if(E1&&opt.glide!=='off'&&(!V1||Object.keys(V1).every(k=>k==='tube'))&&!(o0.blend&&runs.length>1)&&!/clip-path|mask/.test(calm(()=>ps.map(p=>paint(p,{m:()=>null,only:present[0]})).join(''))))for(const i of present){const [x,y,r]=seat(i),H=r.h*r.k,
   gs=runs.map(({L})=>GLIDE.read(t=>(E1.b(t,WP,null).m||(()=>null))(i,L,(x-F.x)/F.z,(y-F.y)/F.z,H/F.z),E1.d(WP),WP.sp||1,F.z));if(gs.some(g=>!g||o0.blend&&(g.w2||g.w.o)))continue;
   GL[i]=gs.map(g=>({...g,cx:x,cy:y+g.p*H,on:Object.keys(g.w).length>0}));if(GL[i].some(g=>g.on))GLMS=Math.max(GLMS,gs[0].ms)}
  const joined=l=>calm(()=>l.map(p=>paint(p,p.q)).join(''));
  const svg=(l,i,q)=>calm(()=>l.map(p=>paint(p,{m:()=>null,...q,only:i})).join(''));
  const one0=svg(ps,present[0],{}),clips=/clip-path|filter|mask/.test(one0),fixed=/clip-path|mask/.test(one0);
  // A digit that looks and moves the same in two places is one film, shown twice (moved by whole pixels). What it looks like is compared by eye:
  // a small picture of the zero, so a colour that changes across the dial keeps the films apart.
  const kin=[],pool=new Map(),look=async i=>{if(i>3)return -1;setD(i,0);const p=await picture(svg(ps,i,{}),FULL());if(!p)return -1;const c=cv(24,24),x=c.getContext('2d'),w=p.b[2]-p.b[0],h=p.b[3]-p.b[1];x.imageSmoothingQuality='high';x.drawImage(p.c,0,0,24,24);const d=x.getImageData(0,0,24,24).data;
   const n=kin.findIndex(o=>{if(Math.abs(o.w-w)>1||Math.abs(o.h-h)>1)return false;let t=0,m=0;for(let q=0;q<d.length;q++){const a=q%4===3?1:d[q|3]/255,b=q%4===3?1:o.d[q|3]/255,e=Math.abs(d[q]*a-o.d[q]*b);t+=e;m=Math.max(m,e)}return t/d.length<6&&m<70});if(n>=0)return n;kin.push({w,h,d});return kin.length-1},looks={};if(E1||E2)for(const i of present)looks[i]=await look(i);
  for(const i of present){
   const vals=i===4?[':']:DIG[KEY[i]],[cx,cy,r]=seat(i),H=r.h*r.k,cases=[],gl=GL[i],EW=gl?null:E1,deep=gl&&gl.length>1&&gl.some(g=>g.on);
   const film=async(v,E,P,H0,rest,first,size,lo=1)=>{ // frames of one digit
    const D=E.d(P),sp=P.sp||1,q=t=>{const e=E.b(t,P,H0);return {m:e.m||(()=>null),v:e.v,off:0}};
    const probe=q(D*.37);const affine=!clips&&!probe.v&&!(probe.m(i,0,0,0,100)||{}).roll;
    const T=plan(t=>{const e=q(t);return [...poseN(e.m(i,0,(cx-F.x)/F.z,(cy-F.y)/F.z,H/F.z),H),...feel(e.v||{})]},D,sp,FILMS.cap);if(T.length<2)return null;const total=T.length;if(size){for(let j=T.length-1;j>0;j--)if(j%4)T.splice(j,1)}else lo*=T.fit;T.hold=first==='wake'&&E2&&main.has(i);
    let boxes;
    const mat=(m)=>{const M=new DOMMatrix();if(!m)return M;const h=H,py=cy+(m.p||0)*h;M.translateSelf(cx+(m.x||0)*F.z,py+(m.y||0)*F.z).rotateSelf(m.r||0).skewXSelf(m.k||0).scaleSelf(m.sx??1,m.sy??1).translateSelf(-cx,-py);return M};
    const pose=(t,L)=>q(t).m(i,L,(cx-F.x)/F.z,(cy-F.y)/F.z,H/F.z);
    // The shutter stays open for most of a beat. How far the farthest corner goes meanwhile decides how many moments are laid over each other.
    const open=.8*step()*sp,far=(t,l)=>{let d=0;for(const {b:[x0,y0,x1,y1],L} of l){const A=mat(pose(Math.max(0,t-open/2),L)),B=mat(pose(t+open/2,L));for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]]){const p=A.transformPoint({x,y}),q=B.transformPoint({x,y});d=Math.max(d,Math.hypot(p.x-q.x,p.y-q.y))}}return d};
    const moments=(t,l)=>{const d=far(t,l);return d<3?1:d<7?2:d<14?4:d<40?8:16},when=(t,k,K)=>Math.max(0,t+((k+.5)/K-.5)*open);
    if(affine){ // move the finished picture around: fast and sharp
     const layers=[];for(const p of ps){const pic=await picture(svg([p],i,{}),FULL());if(pic)layers.push({pic,L:p.L||0})}if(!layers.length)return null;
     boxes=[];for(const {t} of T)for(const l of layers){const M=mat(pose(t,l.L)),[x0,y0,x1,y1]=l.pic.b,c=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(([x,y])=>M.transformPoint({x,y}));boxes.push([Math.min(...c.map(p=>p.x)),Math.min(...c.map(p=>p.y)),Math.max(...c.map(p=>p.x)),Math.max(...c.map(p=>p.y))])}
     const box=clampBox(grow(union(boxes),1)),g=K0;
     const put1=(x,t,a)=>{for(const l of layers){const m=t===null?null:pose(t,l.L),M=mat(m);x.setTransform(M.a*g,M.b*g,M.c*g,M.d*g,(M.e-box[0])*g,(M.f-box[1])*g);x.globalAlpha=a*(m&&m.o!==undefined?Math.max(0,Math.min(1,m.o)):1);x.drawImage(l.pic.c,l.pic.b[0],l.pic.b[1],l.pic.b[2]-l.pic.b[0],l.pic.b[3]-l.pic.b[1])}};
     const one=t=>{const w=(box[2]-box[0])*g,h=(box[3]-box[1])*g,K=t===null?1:moments(t,layers.map(l=>({b:l.pic.b,L:l.L})));return blend(K,w,h,(x,k)=>put1(x,K>1?when(t,k,K):t,1))};
     return seal(T.map(({t},j)=>one(j?t:null)),one(null),T,box,size,lo,total)}
    // the drawing itself changes: lay all frames on one sheet and cut it up
    const pic=await picture(svg(ps,i,{}),FULL());if(!pic)return null;boxes=[pic.b];
    for(const {t} of T){const m=q(t).m(i,0,(cx-F.x)/F.z,(cy-F.y)/F.z,H/F.z);if(m){const s=Math.max(m.sx??1,m.sy??1),an=(m.r||0)*Math.PI/180,co=Math.abs(Math.cos(an)),si=Math.abs(Math.sin(an)),w0=(pic.b[2]-pic.b[0])/2*s,h0=(pic.b[3]-pic.b[1])/2*s,kx=Math.abs(Math.tan((m.k||0)*Math.PI/180))*h0,w=w0*co+h0*si+kx,h=w0*si+h0*co,X=(pic.b[0]+pic.b[2])/2+(m.x||0)*F.z,Y=(pic.b[1]+pic.b[3])/2+(m.y||0)*F.z;boxes.push([X-w,Y-h,X+w,Y+h])}}
    const box=clampBox(grow(union(boxes),probe.v?14:4)),w=box[2]-box[0],h=box[3]-box[1],KS=(probe.m(i,0,0,0,100)||{}).roll?8:1,cols=Math.max(1,Math.min((T.length+1)*KS,Math.floor(2400/w))),rowsN=Math.ceil((T.length+1)*KS/cols),lb=[(box[0]-F.x)/F.z-8,(box[1]-F.y)/F.z-8,(box[2]-F.x)/F.z+8,(box[3]-F.y)/F.z+8];
    const cell=(j,s)=>`<svg x="${j%cols*w}" y="${(j/cols|0)*h}" width="${w}" height="${h}" viewBox="${box[0]} ${box[1]} ${w} ${h}" overflow="hidden">${s}</svg>`;
    UID=6e5;let s='';for(let j=0;j<=T.length;j++)for(let u=0;u<KS;u++){const e=j&&j<T.length?q(Math.max(0,T[j].t+((u+.5)/KS-.5)*(KS>1?.8*step()*sp:0))):{m:()=>null};s+=cell(j*KS+u,ps.map(p=>paint(p,{...e,only:i,box:lb})).join(''))}
    const big=await RASTER.canvas(`<svg viewBox="0 0 ${cols*w} ${rowsN*h}" direction="ltr"><defs>${SOFT}</defs>${s}</svg>`,cols*w*k,rowsN*h*k,{read:true}),cut0=j=>blend(KS,w*k,h*k,(x,n)=>{const u=j*KS+n;x.drawImage(big,u%cols*w*k,(u/cols|0)*h*k,w*k,h*k,0,0,w*k,h*k)}),
     // what moves as a whole gets its blur from the finished frame, carried a little back and forth along its way
     cut1=j=>{const c=cut0(j),t=j&&j<T.length?T[j].t:null,K=t===null||KS>1||fixed?1:moments(t,[{b:pic.b,L:0}]);if(K===1)return c;const I=mat(pose(t,0));if(Math.abs(I.a*I.d-I.b*I.c)<.02)return c;const V=I.inverse();
      return blend(K,w*k,h*k,(x,n)=>{const M=new DOMMatrix([k,0,0,k,-box[0]*k,-box[1]*k]).multiply(mat(pose(when(t,n,K),0))).multiply(V).multiply(new DOMMatrix([1/k,0,0,1/k,box[0],box[1]]));x.setTransform(M);x.drawImage(c,0,0)})};
    return seal(T.map((_,j)=>cut1(j)),cut1(T.length),T,box,size,lo,total)};
   // A watch keeps every frame of every film in memory, so films are cut to what they paint and share one budget.
   const seal=async(cs,rest,T,box,size,lo,total)=>{const kk=rest.width/(box[2]-box[0]),all=cv(rest.width,rest.height),ax=all.getContext('2d');for(const c of cs)ax.drawImage(c,0,0);ax.drawImage(rest,0,0);const I=inked(all);if(!I)return null;
    const B=clampBox(grow([box[0]+I[0]/kk,box[1]+I[1]/kk,box[0]+I[2]/kk,box[1]+I[3]/kk],0)),kz=kk*lo,w1=Math.round((B[2]-B[0])*kz),h1=Math.round((B[3]-B[1])*kz),hold=T.hold?1:0,cost=w1*h1*4*(total+1+hold);if(size)return w1*h1*4;
    const trim=c=>{const x=cv(w1,h1),g=x.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,(box[0]-B[0])*kz,(box[1]-B[1])*kz,c.width*lo,c.height*lo);return x};cs=cs.map(trim);rest=trim(rest);box=B;
    await st.room();const w=rest.width,h=rest.height,ms=T.map(t=>t.ms),jobs=cs.slice(1).map(c=>WEBP.light(c,.62)),had=st.l.length,
     r=st.take('f'+WEBP.print(rest)+hold+jobs.map(x=>x.no).join()+ms.join(),async()=>{const [R,...e]=await Promise.all([WEBP.still(rest,.9),...jobs]);return WEBP.anim([R,...e,...hold?[R]:[],R].map((bytes,j)=>({bytes,ms:ms[j]??(hold&&j===ms.length?HOLD:200)})),w,h)},w,h,ms.length+1+hold);if(st.l.length>had)FILMS.left-=cost;return {r,b:box,T:T.map(t=>t.ms)}};
   const H0={i,cx:(cx-F.x)/F.z,cy:(cy-F.y)/F.z,x:(cx-F.x)/F.z,y:(cy-F.y)/F.z};
   if(i===present[0]&&(E1||E2)){ // frames per film: digits that move alike share their films
    setD(i,vals[0]);let need=0;FILMS.cap=99;FILMS.lo=FILMS.lt=1;const tall=i=>{const q=rows.find(q=>q.i===i);return q.h*q.k/H},at=l=>{const g=new Map();for(const i of present){const z=tall(i),k=z.toFixed(2)+(looks[i]<0?'i'+i:looks[i])+l(i),o=g.get(k)||{z:z*z,s:new Set()};if(l(i)!=='gl')for(const d of i===4?[':']:DIG[KEY[i]])o.s.add(d);g.set(k,o)}return [...g.values()].reduce((t,o)=>t+o.s.size*o.z,0)};
    const alike=(E,P,h)=>at(i=>{if(!h&&GL[i])return 'gl';const e=[.07,.2,.33,.5,.71].map(x=>{const b=E.b(E.d(P)*x,P,h&&{...h,i});return [b.m&&b.m(i,0,h?h.cx:0,h?h.cy:0,H/F.z),b.v&&Object.keys(b.v).map(k=>typeof b.v[k]==='function'?k+i:k)]});return JSON.stringify(e)});
    const w=EW?await film(vals[0],EW,WP,null,null,'wake',1)*alike(E1,WP):0,t=E2?await film(vals[0],E2,TP,H0,null,'tap',1)*alike(E2,TP,H0):0;need=w+t;if(w&&t&&FILMS.left/(need*(1+FILMS.later))<22){FILMS.lo=.72;need=w*.52+t}if(t&&FILMS.left/(need*(1+FILMS.later))<11){FILMS.lt=.85;need-=t*.28}
    if(need)FILMS.cap=Math.max(8,Math.floor(FILMS.left/(need*(1+FILMS.later))/.93)-2)}
   const g=looks[i]??-1,layers=[...new Set(ps.map(p=>p.L||0))],sign=(E,P,h)=>{if(g<0||!E)return null;const D=E.d(P),o=[];for(let j=0;j<=16;j++){const b=E.b(D*(j+.3)/16.6,P,h);for(const q in b.v||{}){if(typeof b.v[q]==='function')return null;o.push(q,+b.v[q].toFixed?.(3))}if(b.m)for(const L of layers)o.push(Object.entries(b.m(i,L,H0.x,H0.y,H/F.z)||{}).map(([k,x])=>k+(+x).toFixed(3)).join())}return JSON.stringify(o)};
   const sW=sign(EW,WP,null),sT=sign(E2,TP,H0),inside=b=>{const f=FULL();return b[0]>f[0]&&b[1]>f[1]&&b[2]<f[2]&&b[3]<f[3]};
   const play=async(v,E,P,h,first,lo,s)=>{const key=s&&[g,first,v,lo,E2&&main.has(i),s].join('|'),o=key&&pool.get(key);if(o){const x=rd(cx-o.cx),y=rd(cy-o.cy),b=[o.f.b[0]+x,o.f.b[1]+y,o.f.b[2]+x,o.f.b[3]+y];if(inside(b))return {...o.f,b}}const f=await film(v,E,P,h,null,first,0,lo);if(key&&!o&&f&&inside(f.b))pool.set(key,{f,cx,cy});return f};
   const depth=runs.map(()=>[]),under=[];
   for(const v of vals){setD(i,v);const kids=[];
    if(ps[0].s2){const s2=svg(ps[0].s2,i,{}),s1=svg(ps,i,{});if(s1!==s2){const B=await keep(await picture(s2,FULL(),k));if(B)kids.push(img(B.r,B.b,{vis:'amb'}))}}
    const vis=kids.length?{vis:'act'}:{};
    const W=EW&&await play(v,EW,WP,null,'wake',E2&&main.has(i)?FILMS.lo:1,sW),TT=E2&&main.has(i)&&await play(v,E2,TP,H0,'tap',FILMS.lt,sT);
    if(W&&!TT)kids.push(an(W.r,W.b,'wake','first',vis));
    else{if(TT)kids.push(an(TT.r,TT.b,'tap','first',vis));else if(!deep||E2&&main.has(i)){let S=await picture(svg(ps,i,{}),FULL(),k);
      // ink that mixes is a picture that moves without a group around it, and the point it turns about lies inside it
      if(S&&gl&&o0.blend){const B=grow(union([S.b,[gl[0].cx-1,gl[0].cy-1,gl[0].cx+1,gl[0].cy+1]]),0),c=cv((B[2]-B[0])*k,(B[3]-B[1])*k);c.getContext('2d').drawImage(S.c,Math.round((S.b[0]-B[0])*k),Math.round((S.b[1]-B[1])*k));S={c,b:B}}
      S=await keep(S,.92);if(S)kids.push(img(S.r,S.b,vis))}
     if(deep)for(const [j,q] of runs.entries()){const S=await keep(await picture(svg(q.ps,i,{}),FULL(),k),.92);if(S)depth[j].push([v,[img(S.r,S.b,vis)]])}
     if(gl&&tube){const S=await keep(await picture(svg(ps,i,{v:{tube:1},m:()=>Q&&Q.off?null:{o:0}}),FULL(),k),.9);if(S)under.push([v,[img(S.r,S.b,vis)]])}
     if(W){kids.push(an(await hider(W.T),TT.b,'wake','hide',{blend:'DST_OUT'}));kids.push(an(W.r,W.b,'wake','hide'))}}
    if(kids.length)cases.push([v,kids]);tick()}
   if(!cases.length&&!depth.some(l=>l.length))continue;
   const all=[cases,under,...depth],G1=gl&&gl.filter(g=>g.on),box=grow(union([...all.flatMap(c=>c.flatMap(([,l])=>l.map(n=>[n.x,n.y,n.x+n.w,n.y+n.h]))),...(G1&&!o0.blend?G1.map(g=>[g.cx-1,g.cy-1,g.cx+1,g.cy+1]):[])]),0),d=(i===4?.75:i%4<2?.55:1)*(1-Math.min(1.5,(ps[0].L||0)*.16)),dx=slide(rows,i);
   // what a digit is made of, from below: sets of pictures, each with the groups that carry it
   const wide=[0,0,box[2]-box[0],box[3]-box[1]],key=i===4?null:KEY[i],set=c=>!c.length?[]:key?[{k:'sw',key,cases:c.map(([v,l])=>[v,l.map(n=>shift(n,box[0],box[1]))])}]:c[0][1].map(n=>shift(n,box[0],box[1])),
    carry=(g,kids)=>{if(!g||!g.on||!kids.length)return kids;const at={ms:g.ms,px:(g.cx-box[0])/wide[2],py:(g.cy-box[1])/wide[3]};if(g.w2)kids=[grp(wide,kids,{gl:{...at,w:g.w2}})];return [grp(wide,kids,{gl:{...at,w:g.w}})]},gate=(how,kids)=>kids.length?[grp(wide,kids,{gl:{ms:gl[0].ms,gate:how}})]:[];
   // in several depths: the runs are seen while they move. With a film for the touch, the digit that waits for the finger takes their place once they are home
   const tapped=deep&&E2&&main.has(i),kids=deep?[...tapped?gate('home',set(cases)):set(cases),...(q=>tapped?gate('way',q):q)(depth.flatMap((c,j)=>carry(gl[j],set(c))))]:[...set(under),...carry(gl&&gl[0],set(cases))];
   out.push({id:i,key,b:box,dx,gy:!still&&f.tilt&&!o0.nr?+(f.tilt*20*d*F.z).toFixed(1):0,cases,kids,gl:gl&&gl[0].on&&gl[0]})}
  // lower rows first, so a tap on the hours reaches the hours
  if(E2&&!BELOW[a.id])out.sort((p,q)=>(q.id===4?1:q.id>>1)-(p.id===4?1:p.id>>1));
  return out.map(({key,b,dx,gy,cases,kids,gl})=>o0.blend?{k:'sw',key,cases:cases.map(([v,l])=>[v,l.map(n=>({...n,blend:(n.vis==='amb'?ps[0].s2[0].blend:o0.blend).toUpperCase(),dx,...gl&&n.vis!=='amb'?{gl:{ms:gl.ms,w:gl.w,px:(gl.cx-n.x)/n.w,py:(gl.cy-n.y)/n.h}}:{}}))])}:grp(b,kids,{dx,...gy?{gy:{x:gy,y:gy}}:{}}))};
 // Covers the resting digit while its film plays. A slow watch drags a film frame by frame, so the cover has the film's own
 // timing; the film then stands still for HOLD, already home, and the cover lifts somewhere inside that moment.
 const hid={};const hider=async T=>{const ms=[...T,HOLD*.62,100],key=ms.map(Math.round).join();if(hid[key])return hid[key];const c=cv(8,8),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,8,8);const bytes=await WEBP.still(c,1);return hid[key]=st.put(WEBP.anim(ms.map(q=>({bytes,ms:Math.round(q)})),8,8),8,8,ms.length)};

 /* ---- paper sheets: a coloured disc and a shadow, both with digit holes knocked out ---- */
 const sheet=async(p,p2)=>{const rows=(setD(0,0),locate(()=>F.wrap(p,p.holes(p.w())))),holes=[],soft=[];const draw=(i)=>calm(()=>paint({t:'x',s:()=>p.holes(p.w())},{m:()=>null,only:i,L:p.n,nr:true}));
  for(const i of [0,1,2,3]){const c1=[],c2=[],dx=slide(rows,i);for(const v of DIG[KEY[i]]){setD(i,v);const pic=await picture(draw(i));if(!pic)continue;const A=await keep(pic,.9);c1.push([v,[img(A.r,A.b,{blend:'DST_OUT'})]]);
    if(p.o){const bl=p.b*F.z*2.2,B=grow(pic.b,Math.ceil(bl)),kk=.34,c=cv((B[2]-B[0])*kk,(B[3]-B[1])*kk),x=c.getContext('2d');x.filter=`blur(${F2(p.b*F.z*kk)}px)`;x.drawImage(pic.c,(pic.b[0]-B[0])*kk,(pic.b[1]-B[1])*kk,(pic.b[2]-pic.b[0])*kk,(pic.b[3]-pic.b[1])*kk);const r=st.draw(c,.8),dy=rd(p.dy*F.z);c2.push([v,[img(r,[B[0],B[1]+dy,B[2],B[3]+dy],{blend:'DST_OUT'})]])}tick()}
   for(const [c,l] of [[c1,holes],[c2,soft]])if(c.length)l.push({k:'sw',key:KEY[i],cases:c.map(([v,ns])=>[v,ns.map(n=>({...n,dx}))])})}
  const R=(DR0())*F.z,disc=(c,vis)=>({k:'disc',x:F.x,y:F.y,r:R,c,vis}),base=SQ(),kids=l=>l.map(n=>n.k==='sw'?{...n,cases:n.cases.map(([v,ns])=>[v,ns.map(q=>shift(q,base[0],base[1]))])}:{...n,x:n.x-base[0],y:n.y-base[1]});
  const col=p2&&p2.c!==p.c?[disc(p.c,'act'),disc(p2.c,'amb')]:[disc(p.c)],sh=soft.length?[grp(base,kids([disc('#000000'+Math.round(p.o*255).toString(16).padStart(2,'0')),...soft]))]:[];
  const both=[...sh,grp(base,kids([...col,...holes]))],v=move('c'+p.n);return v?[centred(both,{vr:v})]:both};
 const DR0=()=>F.R+9;

 /* ---- photographed watches ---- */
 const PICS={},photo=u=>PICS[u]||(PICS[u]=fetch(lsrc(u)).then(async r=>{const b=await r.blob();if(!r.ok||!b.size)throw Error('missing picture '+u);return createImageBitmap(b).catch(e=>{throw Error('broken picture '+u+' '+b.size+' '+b.type+': '+e.message)})}));
 const LK=still?K0:480/450; // the watch's own pixels
 // Hands are photographed in a frame far larger than themselves. The part of it that any of the n directions uses, in the measures of the frame q:
 // the empty rest would take the watch's memory, and the check of the face reads it dot by dot
 const tight=(src,q,n)=>TIGHT[src]||(TIGHT[src]=(async()=>{const im=await photo(src),w=im.width/n,h=im.height,l=[];for(let i=0;i<n;i++){const c=cv(w,h);c.getContext('2d').drawImage(im,i*w,0,w,h,0,0,c.width,c.height);l.push(inked(c,0))}
  const b=union(l)||[0,0,w,h],kx=(q[2]-q[0])/w,ky=(q[3]-q[1])/h;return [Math.max(q[0],q[0]+(b[0]-1)*kx),Math.max(q[1],q[3]-(b[3]+1)*ky),Math.min(q[2],q[0]+(b[2]+1)*kx),Math.min(q[3],q[3]-(b[1]-1)*ky)]})().catch(e=>{delete TIGHT[src];throw e}));
 const luxDialNodes=async(p,p2)=>{const D=luxAt(p.L,p.over),T=D+(p.over?'':'d'),E=[rd(F.x-225*F.z),rd(F.y-225*F.z),rd(F.x+225*F.z),rd(F.y+225*F.z)],B=[Math.max(0,E[0]),Math.max(0,E[1]),Math.min(CANVAS.w,E[2]),Math.min(CANVAS.h,E[3])],W=Math.round((B[2]-B[0])*LK); // E: the whole watch, B: what the screen shows of it
  const at=(im,c=cv(W,W),a=1)=>{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.globalAlpha=a;const k=c.width/(B[2]-B[0]);x.drawImage(im,(E[0]-B[0])*k,(E[1]-B[1])*k,(E[2]-E[0])*k,(E[3]-E[1])*k);return c},put=async(c,q)=>st.draw(c,q),day=[];
  const need=still||!f.tilt&&!WK?.glint&&!TK?.beam?[2]:[0,1,2,3,4];const bare=p.qt&&p.qt.src&&await photo(p.qt.src);for(const i of need){day[i]=await photo(T+`${i}.webp`);if(bare){const c=cv(day[i].width,day[i].height),x=c.getContext('2d'),k=c.width/450,b=p.qt.b,h=bare.height/5;x.drawImage(day[i],0,0);x.drawImage(bare,0,i*h,bare.width,h,(b[0]+225)*k,(b[1]+225)*k,(b[2]-b[0])*k,(b[3]-b[1])*k);day[i]=c}}tick();
  const kids=[];for(const i of still||!f.tilt?[2]:[0,1,2,3,4])kids.push(img(await put(at(day[i]),.97),[0,0,B[2]-B[0],B[3]-B[1]],i&&!still&&f.tilt?{gy:{alpha:[LTILT[i-1],LTILT[i],+(f.tilt*2).toFixed(2)]},a0:i>2?0:255}:{}));
  if(p.over)kids.unshift(img(await put(at(await photo(D+'w.webp')),.86),[0,0,B[2]-B[0],B[3]-B[1]])); // the shadow they throw on the wheels, once
  const out=[grp(B,kids,p2?{vis:'act',fade:.5}:{})],lin=[0,0,1,1],whole=[0,0,B[2]-B[0],B[3]-B[1]];
  if(WK&&WK.glint){const l=[];for(const [i,off,dur] of WK.glint)l.push(img(await put(at(day[i]),.97),whole,dur?{vr:[{t:'alpha',to:0,off,dur,c:lin}]}:{}));out.push(grp(B,l,{a0:0,vr:[{t:'alpha',to:255,off:.94,dur:.06,c:lin}]}))}
  // the light's films get what the rest of the watch leaves of its memory: the hands come later and hold a picture for every direction
  const lit=[TK&&TK.beam&&[TK,TP]].filter(Boolean);let room=((p.L.over?58:86)*1048576-st.mem)*(p.L.over&&!p.over?.5:1);if(lit.length)for(const h of p.L.hands){const n=h.dirs+1,q=h.box,t=await tight(h.src+'.webp',q,n),im=await photo(h.src+'.webp');room-=im.width*im.height*((t[2]-t[0])*(t[3]-t[1]))/((q[2]-q[0])*(q[3]-q[1]))*4*1.1}
  const frames=lit.reduce((n,[E,P])=>n+beats(E.d(P),P.sp)+1,0);
  const film=async(E,P,play)=>{const T=E.d(P),N=beats(T,P.sp),w=Math.round(Math.max(W*(p.L.over?.46:.55),Math.min(W*.8,Math.sqrt(Math.max(0,room)/4/frames)))),fr=[];for(let j=0;j<=N;j++){const x=j===N?0:(E.b(T*j/N,P).v||{}).beam||0,c=cv(w,w);let lo=0;while(lo<4&&x>=LTILT[lo+1])lo++;at(day[lo],c);if(lo<4&&x>LTILT[lo])at(day[lo+1],c,lerpA(x,lo+1));fr.push({c,ms:j===N?60:beatMs(j)})}await st.room();tick();return an(st.reel(fr,.82),B,play,'hide',p2?{vis:'act'}:{})};
  if(TK&&TK.beam)out.push(await film(TK,TP,'tap'));
  if(p2)out.push(img(await put(at(await photo(D+'n.webp')),.9),B,{vis:'amb',fade:.5}));return out};
 const luxHandNodes=async(p,p2)=>{const h=p.h,cx=rd(F.x+p.x*F.z),cy=rd(F.y+p.y*F.z),b=[cx-R0,cy-R0,cx+R0,cy+R0],v=move(p.w),z=F.z,box=q=>[R0+q[0]*z,R0-q[3]*z,R0+q[2]*z,R0-q[1]*z].map((k,i)=>i<2?dn(k):up(k));
  const cell=async(src,q,n,i)=>{const im=await photo(src),w=im.width/n,B=box(await tight(src,q,n)),k=still?K0*1.2:im.height/((q[3]-q[1])*z),c=cv((B[2]-B[0])*k,(B[3]-B[1])*k),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,i*w,0,w,im.height,(R0+q[0]*z-B[0])*k,(R0-q[3]*z-B[1])*k,(q[2]-q[0])*z*k,(q[3]-q[1])*z*k);await st.room();return img(st.draw(c,.94),B)};
  const n=h.dirs+1,S=`${h.src}.webp`,kids=[],act=p2?{vis:'act',fade:.5}:{},turned=(l,o={},dx=0,dy=0)=>{const B=[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy];let g1=grp(B,l,{rot:p.w,...o});if(v)g1=grp(B,[{...g1,x:0,y:0}],{vr:v});return g1};
  if(h.dirs<2)kids.push(await cell(S,h.box,n,0));else{const cs=[];for(let i=0;i<(still?1:h.dirs);i++)cs.push([i,[await cell(S,h.box,n,i)]]);kids.push(still?cs[0][1][0]:{k:'sw',key:`ang:${p.w}:${h.dirs}`,cases:cs})}
  const sec=p.w==='S'||p.w==='X',out=[];if(h.dirs>1)out.push(turned([await cell(`${h.src}-s.webp`,h.sbox,1,0)],sec?{vis:'act'}:act,1,3));out.push(turned(kids,sec?{vis:'act'}:act));if(p2&&'XYZ'.includes(p.w)){const P=await keep(await picture(chLine(p.w,chLume(C.lx)),[-44,-150,44,44],K0*z),.94),B=[b[0],b[1],b[2],b[3]];out.push(grp(B,[turned([img(P.r,P.b.map(v=>R0+v*z))],{x:0,y:0,vis:'amb',fade:.5})],{when:p.w==='X'?'still':'used'}))}
  else if(p2&&!sec&&!h.low)out.push(turned([await cell(S,h.box,n,h.dirs)],{vis:'amb',fade:.5}));tick();return out};
 // The hands of a stopwatch. What they show lives in the watch app, and a face can read it only inside a place meant for apps: one for the counters, under the hands, and one for the great hand above them.
 const chrono=()=>f.ch&&P1.some(p=>p.t==='lh'&&'XYZ'.includes(p.w))?PUSH.map(([act,x,y,r],i)=>({k:'chrono',id:101+i,act,x:CANVAS.w/2+x,y:CANVAS.h/2+y,r})):[];

 /* ---- widgets born for the phone: pictures are stored, everything live stays a node ---- */
 const homeNodes=async l=>{const out=[];for(const n of l){
  if(n.k==='pic'){const A=await keep(await picture(calm(()=>g(n.x||0,n.y||0,n.s())),[0,0,CANVAS.w,CANVAS.h]),.92);if(A)out.push(img(A.r,A.b,still?{m:1}:undefined))}
  else if(n.k==='img'){const B=[n.x,n.y,n.x+n.w,n.y+n.h],o={...n.a<1?{a:n.a}:{},...n.tint==='sky'?{tint:'sky'}:{},...n.blend?{blend:n.blend}:{}},own=n.tint&&n.tint!=='sky',im=await photo(n.src),c=cv(im.width,im.height),x=c.getContext('2d');if(n.flip){x.translate(im.width,0);x.scale(-1,1)}x.drawImage(im,0,0);if(own){x.globalCompositeOperation='multiply';x.fillStyle=n.tint;x.fillRect(0,0,im.width,im.height);x.globalCompositeOperation='destination-in';x.drawImage(im,0,0)}
   out.push({...img(n.flip||own?st.draw(c,.84):st.put(new Uint8Array(await (await fetch(n.src)).arrayBuffer()),im.width,im.height),B),...o})}
  else if(n.k==='sw'){const cases=[];for(const [v,k] of n.cases)cases.push([v,await homeNodes(k)]);out.push({...n,cases})}
  else if(n.k==='if')out.push({...n,kids:await homeNodes(n.kids),other:await homeNodes(n.other||[])});
  else if(n.k==='g'||n.k==='vg'||n.k==='vf')out.push({...n,kids:await homeNodes(n.kids)});
  else if(n.k==='vi')out.push({...n,kids:await homeNodes(n.kids),...n.other?{other:await homeNodes(n.other)}:{}});
  else if(n.k==='flap')out.push({...n,src:st.put(new Uint8Array(await (await fetch(n.src)).arrayBuffer()),CANVAS.w,CANVAS.h),ink:FLAPINK});
  else if(n.k==='hand'){const h=n.h,R=225,b=q=>[R+q[0],R-q[3],R+q[2],R-q[1]],one=async(src,q,m,i)=>{const im=await photo(src),w=Math.round(im.width/m),c=cv(w,im.height);c.getContext('2d').drawImage(im,-i*w,0);await st.room();return img(st.draw(c,.92),b(q))},turned=(l,dx,dy)=>grp([n.x-R+dx,n.y-R+dy,n.x+R+dx,n.y+R+dy],l,{rot:n.turn}),cases=[];
   for(let i=0;i<h.dirs;i++)cases.push([i,[await one(h.src+'.webp',h.box,h.dirs+1,i)]]);out.push(turned([await one(h.src+'-s.webp',h.sbox,1,0)],3,6),turned([{k:'sw',key:`ang:${n.turn}:${h.dirs}`,cases}],0,0))}
  else if(n.k==='globe'){const file=async u=>st.put(new Uint8Array(await (await fetch(u)).arrayBuffer()),1,1);out.push({...n,day:await file(n.day),night:await file(n.night)})}
  else out.push(n.k==='sky'?{...n,stars:STARS}:n.k==='arc'?{...n,rings:ARCR}:n.k==='week'?{...n,heat:HEAT}:n);tick()}return out};

 /* ---- hands, values, words ---- */
 const turn=(p,kids)=>{const b=SQ(),v=move(p.w),dy=(p.dy||0)*F.z;let n=grp(b,kids.map(x=>shift(x,b[0],b[1])),{rot:p.w});if(p.w==='S')n.vis='act';const B0=[0,0,b[2]-b[0],b[3]-b[1]];if(v)n=grp(b,[{...n,x:0,y:0}],{vr:v});if(dy){n={...n,y:n.y+Math.round(dy)}}return [n]};
 const handPic=async(p,p2)=>{const flat=(q,c)=>F.wrap(q,q.s());return turn(p,await pair((c,k)=>{const r=DR;DR=F.R;try{return flat(k?p2:p)}finally{DR=r}},{day:p.w==='S',at:{}}))};
 const valPic=async(p,p2)=>{const key=p.key,vals=key==='h12'?Array.from({length:12},(_,i)=>i+1):key==='mon'?Array.from({length:12},(_,i)=>i+1):key==='dom'?Array.from({length:31},(_,i)=>i+1):Array.from({length:key==='hh'?24:{dow:7,moon:28,leap:4,night:2}[key]||60},(_,i)=>i),cases=[];
  for(const v of vals){const t=!/^(hh|mm)$/.test(key)?String(v):String(v).padStart(2,'0');cases.push([v,await pair((c,k)=>F.wrap(p,(k?p2:p).s(t)))])}
  const b=grow(union(cases.flatMap(([,l])=>l.map(n=>[n.x,n.y,n.x+n.w,n.y+n.h]))),0),X=Math.round(F.x),Y=Math.round(F.y);
  const sw=(ox,oy)=>({k:'sw',key,cases:cases.map(([v,l])=>[v,l.map(n=>shift(n,ox,oy))])});
  if(!p.orbit){const dx=rd((p.x||0)*F.z),dy=rd((p.y||0)*F.z);return piece('v',[grp([b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy],[sw(b[0],b[1])])])}
  // rides on a hand and stays upright: turned out with the hand, turned back in place
  const h=Math.max(Math.abs(b[0]-X),Math.abs(b[2]-X),Math.abs(b[1]-Y),Math.abs(b[3]-Y))+2,q=[X-h,Y-h,X+h,Y+h],r=rd(p.orbit.r*F.z),base=SQ(),v=move(p.orbit.w),inner=grp([0,0,2*h,2*h],[sw(q[0],q[1])],v?{vr:move(p.orbit.w,{neg:1})}:{}),mid=grp([R0-h,R0-r-h,R0+h,R0-r+h],[inner],{rot:'-'+p.orbit.w}),arm=grp([0,0,2*R0,2*R0],[mid],{rot:p.orbit.w});
  return piece('v',[grp(base,[arm],v?{vr:v}:{})])};
 const wordPics=async(p,p2)=>{const L=WORDS[p.lang],long=m=>L.m(m).length>1,tw=h=>L.h(h||12).length>1,out={h:[],m:[]};const half=(which,h,m,q,c)=>F.wrap(p,wordHalf(which,L.h(h||12),(which==='h'?L.h(h||12).length:tw(h)?2:1),L.m(m).length,q.f,q.cs,q.o));
  const H12=Array.from({length:12},(_,i)=>i),M60=Array.from({length:60},(_,i)=>i),box=l=>l;
  const draw=(which,h,m)=>pair((c,k)=>{const q=k?p2:p;return F.wrap(p,which==='h'?wordHalf('h',L.h(h||12),L.h(h||12).length,L.m(m).length,q.f,q.cs,q.o):wordHalf('m',L.m(m),L.h(h||12).length,L.m(m).length,q.f,q.cs,q.o))});
  const two=M60.filter(long),one=M60.filter(m=>!long(m)),h2=H12.filter(tw),h1=H12.filter(h=>!tw(h));
  const hs=async m=>{const c=[];for(const h of H12)c.push([h,await draw('h',h,m)]);return {k:'sw',key:'h0',cases:c}},ms=async h=>{const c=[];for(const m of M60)c.push([m,await draw('m',h,m)]);return {k:'sw',key:'mm',cases:c}};
  const hour=!one.length?[await hs(two[0])]:!two.length?[await hs(one[0])]:[{k:'if',key:'mm',in:one,kids:[await hs(one[0])],other:[await hs(two[0])]}];
  const min=!h2.length?[await ms(h1[0])]:[{k:'if',key:'h0',in:h2,kids:[await ms(h2[0])],other:[await ms(h1[0])]}];
  return [...piece('h',hour.map(n=>grp([0,0,CANVAS.w,CANVAS.h],[n]))),...piece('m',min.map(n=>grp([0,0,CANVAS.w,CANVAS.h],[n])))]};

 /* ---- parts ---- */
 const FAM=new Map();for(const [s,[n,l]] of Object.entries(TTF)){FAM.set(SKINS[s].num,n);FAM.set(SKINS[s].lab,l)}
 const argb=c=>c.length===9?'#'+c.slice(7)+c.slice(1,7):c;
 const soft=C.lx?{fade:.5}:{}; // on a photographed watch everything goes dark together
 const partNodes=async(p,c,vis)=>{const out=[],s=RIM(p.f)?1:p.s,X=RIM(p.f)?CANVAS.w/2:p.x,Y=RIM(p.f)?CANVAS.h/2:p.y,slotted=DATA[p.k].src==='slot';REC={texts:[],progs:[],icons:[],wx:[],vals:[],curve:null};let R,svg;try{svg=partSVG(f,p,c);R=REC}finally{REC=null}
  const V=vis?{vis,...soft}:{},at=(x,y,d)=>`<g transform="translate(${F2(X+x*s)} ${F2(Y+y*s)}) scale(${F2(s)})">${d}</g>`,here=grow([X-partBox(p)[0],Y-partBox(p)[1],X+partBox(p)[0],Y+partBox(p)[1]],3),slot=[];
  const area=RIM(p.f)?FULL():clampBox(grow(here,26));
  const add=n=>(slotted?slot:out).push(n);
  for(const q of R.progs){const n=p.f==='ring'?32:p.f==='card'?28:22,c1=[];for(let i=0;i<=n;i++){const A=await keep(await picture(calm(()=>at(q.x,q.y,q.draw(i/n))),area));if(A)c1.push([i,[img(A.r,A.b,V)]])}tick();add({k:'sw',key:`pct:${slotted?'slot':q.d}:${n}`,cases:c1})}
  for(const q of R.vals){const c1=[];for(let i=0;i<q.n;i++){const A=await keep(await picture(calm(()=>at(0,0,q.draw(i))),area));if(A)c1.push([i,[img(A.r,A.b,V)]])}add({k:'sw',key:q.key,cases:c1})}
  for(const q of R.wx){const c1=[];for(const [i,[n]] of WX.entries()){const A=await keep(await picture(calm(()=>at(0,0,ico(q.fam,n,q.x,q.y,q.z,q.c))),area));if(A)c1.push([i,[img(A.r,A.b,V)]])}add({k:'sw',key:'wx',cases:c1})}
  for(const q of R.icons){const z=q.z*s*.92;slot.push({k:'icon',x:X+q.x*s-z/2,y:Y+q.y*s-z/2,w:z,h:z,c:argb(q.c),...V})}
  for(const q of R.texts){const z=+(q.z*s).toFixed(2),fam=FAM.get(q.f)||'jost5',sample=TOKMAX[q.k]||tokText(q.k),free=q.k==='d'||q.k==='line'||q.k.includes(':'),W=Math.round(q.max?q.max*s:free&&slotted?SLOTW[p.f]*s||80:wid(sample,q.f,q.ls)*z*(free?1.5:1.12)+10),H2=Math.round(z*1.5),x=X+q.x*s,y=Y+q.y*s,al=q.a==='start'?'START':q.a==='end'?'END':'CENTER';
   add({k:'tx',key:q.k,x:Math.round(al==='CENTER'?x-W/2:al==='START'?x:x-W),y:Math.round(y-H2/2),w:W,h:H2,al,fam,z,c:argb(q.c),ls:q.ls,fit:slotted&&!q.max,he:he(),...(q.k==='sec'?{vis:'act'}:V)})}
  if(R.curve)out.push({k:'curve',r:R.curve.r,z:R.curve.z,c:argb(R.curve.c),fam:FAM.get(R.curve.f),ls:.04,he:he(),...V});
  return {svg,out,slot,here}};
 const partsAll=async()=>{if(!f.parts.length)return {low:[],top:[]};const hide=!f.aod.parts&&!still,day=[],night=[],live1=[],slots=[],keys=[];
  for(const p of f.parts){const A=await partNodes(p,C,C2&&!hide?'act':hide?'act':'');day.push(A.svg);live1.push(...A.out);let sl=A.slot;if(C2&&!hide){const B=await partNodes(p,C2,'amb');night.push(B.svg);live1.push(...B.out);sl=[...sl,...B.slot]}
   if(DATA[p.k].src==='slot'){const b=A.here;slots.push({k:'slot',id:slots.length+1,data:p.k,form:p.f,x:b[0],y:b[1],w:b[2]-b[0],h:b[3]-b[1],round:p.f==='round'||p.f==='gauge'||p.f==='btn',hide,kids:sl.map(n=>n.k==='sw'?{...n,cases:n.cases.map(([v,l])=>[v,l.map(m=>shift(m,b[0],b[1]))])}:shift(n,b[0],b[1]))})}
   else if(!still&&LAUNCH[p.k]&&!RIM(p.f)){const b=A.here;keys.push(grp(b,[],{launch:LAUNCH[p.k]}))}}
  const chrome=async(l,vis)=>{const A=await keep(await picture(l.join(''),FULL()),.92);return A?[img(A.r,A.b,vis?{vis,...soft}:{})]:[]};
  return {low:[...await chrome(day,C2||hide?'act':''),...(night.length?await chrome(night,'amb'):[]),...live1],top:[...keys,...slots]}};

 /* ---- everything, back to front ---- */
 const P1=a.x(C),P2=C2?a.x(C2):null,n0=seam(P1),nodes=[];
 total=8+f.parts.length*2;P1.forEach((p,i)=>{total+=p.t==='dg'?(i&&P1[i-1].t==='dg'&&!own1(P1[i-1])&&!own1(p)?0:30):p.t==='cut'?30:p.t==='val'?({h12:12,hh:24,dom:31,dow:7,mon:12,moon:28,leap:4,night:2}[p.key]||60):p.t==='words'?144:1});
 // every digit answers a touch once, in the topmost group that draws it
 const touch=new Map();{setD(0,0);const seen=new Set();for(let hi=P1.length;hi>0;hi--){if(P1[hi-1].t!=='dg')continue;let lo=hi-1;while(lo>0&&P1[lo-1].t==='dg'&&!own1(P1[lo-1])&&!own1(P1[lo]))lo--;const p=P1[lo],set=new Set();if(!p.halo&&!(p.L>=1&&p.nr))for(const r of rowsOf(P1.slice(lo,hi)))if(!seen.has(r.i)){seen.add(r.i);set.add(r.i)}touch.set(lo,set);hi=lo+1}}
 // digit groups still to come, and room kept for a touch effect and a moving backdrop
 const runs=P1.filter((p,i)=>p.t==='dg'&&!(i&&P1[i-1].t==='dg'&&!own1(P1[i-1])&&!own1(p))).length;if(TK&&TK.over)FILMS.left-=8*MB;if(films&&P1.some(p=>p.t!=='dg'&&!p.nm))FILMS.left-=11*MB;
 let run=0;const later=()=>{run++;FILMS.later=runs-run};
 const ov=async()=>{if(!TK||!TK.over)return [];const D=TK.d(TP),N=beats(D,TP.sp),k=.6,w=CANVAS.w,h=CANVAS.h,fr=[];const blank=cv(w*k,h*k);fr.push({c:blank,ms:33});for(let j=1;j<N;j++){const o=TK.b(D*j/N,TP);fr.push({c:await RASTER.canvas(doc([0,0,w,h],`<g transform="translate(${w/2} ${h/2})">${MOTION.overlay(o.over,C,TP.st)}</g>`),w*k,h*k,{read:true}),ms:beatMs(j)})}fr.push({c:blank,ms:40});tick();return [an(st.reel(fr,.8),[0,0,w,h],'tap','first')]};
 const layer=async(lo,hi)=>{let i=lo;while(i<hi){const p=P1[i];
   if(p.t==='dg'){let j=i+1;while(j<hi&&P1[j].t==='dg'&&!own1(p)&&!own1(P1[j]))j++;const ps=P1.slice(i,j);if(P2)ps[0].s2=P2.slice(i,j);const ring=p.L>=1&&p.nr;ps[0].nr0=ring&&own1(p);later();nodes.push(...piece(ring?'e'+p.L:p.nm,await digits(ps,touch.get(i)||new Set())));i=j;continue}
   if(p.t==='cut'){nodes.push(...await sheet(p,P2&&P2[i]));i++;continue}
   if(p.t==='home'){nodes.push(...await homeNodes(a.pics?PIC.sets(f):p.n()));i++;continue}
   if(p.t==='lux'){nodes.push(...await luxDialNodes(p,P2&&P2[i]));i++;continue}
   if(p.t==='lh'){nodes.push(...await luxHandNodes(p,P2&&P2[i]));i++;continue}
   if(p.t==='sr'){const q=p.q,o={k:'sr',x:F.x,y:F.y,r:(q.r0+q.r1)/2*F.z,at:p.at};nodes.push({...o,w:(q.r1-q.r0)*F.z,c:[q.night,...q.dusk,q.day],vis:P2?'act':'',fade:.5});if(P2)nodes.push({...o,w:2.4*F.z,c:[mix(q.day,'#000000',.45)],vis:'amb',fade:.5});i++;continue}
   if(p.t==='hand'){nodes.push(...await handPic(p,P2&&P2[i]));i++;continue}
   if(p.t==='val'){nodes.push(...await valPic(p,P2&&P2[i]));i++;continue}
   if(p.t==='words'){nodes.push(...await wordPics(p,P2&&P2[i]));i++;continue}
   if(p.t==='sun'){const l=await pair((c,k)=>F.wrap(p,circ(p.r,(k?P2[i]:p).c))),b=SQ();nodes.push(...piece('sun',[grp(b,l.map(n=>shift(n,b[0],b[1])),{sun:F.z})]));i++;continue}
   if(p.t==='fan'){const fan=(q,vis)=>({k:'fan',x:F.x,y:F.y,r:F.R*F.z,n:30,a:q.a,b:q.b,vis});nodes.push(...piece('fan',P2?[fan(p,'act'),fan(P2[i],'amb')]:[fan(p)]));i++;continue}
   let j=i+1;while(j<hi&&P1[j].t==='bg'&&P1[j].nm===p.nm)j++;const l=await pair((c,k)=>(k?P2:P1).slice(i,j).map(q=>F.wrap(q,(()=>{const r=DR;DR=F.R;try{return q.s()}finally{DR=r}})())).join(''),{box:i?FULL():[0,0,CANVAS.w,CANVAS.h],q:.93});
   nodes.push(...piece(p.nm,p.nm==='orb'&&f.tilt&&!still?[centred(l,{gy:{angle:f.tilt*80}})]:l));
   if(films&&!p.nm)nodes.push(...await scenery(P1.slice(i,j)));i=j}};
 // a backdrop that moves with the wake (the water): a full film over the still one
 const scenery=async ps=>{const D=WK.d(WP),q=t=>({m:()=>null,...WK.b(t,WP,null)}),s=t=>calm(()=>ps.map(p=>paint(p,t===null?null:{v:q(t).v})).join('')),rest=s(null);if(s(D*.3)===rest&&s(D*.11)===rest)return [];const N=beats(D,WP.sp),k=.6,w=CANVAS.w,h=CANVAS.h,fr=[];for(let j=0;j<=N;j++)fr.push({c:await raster([0,0,w,h],j===N?rest:s(D*j/N),k),ms:j===N?60:beatMs(j)});return [an(st.reel(fr,.85),[0,0,w,h],'wake','hide')]};
 try{
  await layer(0,n0);nodes.push(...await ov());const PN=await partsAll();nodes.push(...PN.low);await layer(n0,P1.length);if(P1[0].t==='lux')nodes.push(...luxKeys(P1[0].L,P1[0].qt).map(([launch,...b])=>grp(b.map((v,i)=>rd((i%2?F.y:F.x)+v*F.z)),[],{launch})));nodes.push(...PN.top.filter(n=>n.k!=='slot'));const slots=PN.top.filter(n=>n.k==='slot').slice(0,8-chrono().length);nodes.push(...chrono());
  if(!still&&f.aod.dim)nodes.push({k:'dim',a:f.aod.dim});nodes.push(...slots);
  const back=a.bare?'#00000000':isHex(C.bg)&&kind!=='x'?C.bg:'#000000';
  // on the phone every place opens what the person chose
  const T=still?ZONES.tree(f):null;if(T)nodes.push(...T.nodes);
  if(!still&&st.mem>95*MB&&FILMS.cap>8&&(opt.tight||1)>.4)return await build(f,{...opt,tight:(opt.tight||1)*.8});
  await st.done();return {w:CANVAS.w,h:CANVAS.h,k:K0,...a.flex?{flex:true,heat:HEAT}:{},...a.bare?{bare:true}:{},...a.fold?{fold:FOLD.tree(f,a.fold(C))}:{},...a.page?{page:PAGE.tree(f,{kind:a.page,ink:C.ink,a:C.a,bg:a.bare?mix(C.bg,'#ffffff',.74):C.bg,...a.open?a.open(C):{}})}:{},...a.pics?{pics:PIC.tree(f,C)}:{},...a.world?{world:(WORLD.set(f.world,a.world),WORLD.tree(a.fit))}:{},...a.song?{song:a.song}:{},...a.view?{view:VISTA.tree(a.view)}:{},...a.glass?{glass:1}:{},...T&&T.swap?{swap:T.swap}:{},nodes,open:T?T.open:'',images:st.l,mem:st.mem,bytes:st.bytes,back,glide:GLMS,amb:C2?'#000000':back,digital:kind!=='h'}
 }finally{DG=keepDG;[HH,MM,AH,AM,AS,HR]=keepH}};
const own1=p=>!!(p.res||p.blend||p.at||p.nm||p.halo||(p.L>=1&&p.nr));
// designs whose lower row must stay on top (shadows and depth fall downwards)
const BELOW={stack3d:1,balloon:1};
const TTF={ridge:['saira7','saira6'],segment:['dseg','saira7'],matrix:['doto','geistmono'],bloom:['flex8','flex7'],stack:['anybody115','anybody100'],blocks:['geist6','geist5'],atelier:['marcellus','jost5'],meridian:['jost5','jost5'],glass:['redhat6','redhat7'],velocity:['sairai8','sairai7']};
const SLOTW={round:70,gauge:64,pill:94,dial:80,mini:74,card:230,text:110};
const LAUNCH={music:'MUSIC_PLAYER',phone:'PHONE',message:'MESSAGE',clock:'ALARM',calendar:'CALENDAR',pulse:'HEALTH_HEART_RATE',heart:'HEALTH_HEART_RATE',battery:'BATTERY_STATUS',date:'CALENDAR'};
return {build,TTF};
})();
// what the phone keeps of a widget; widget/Scene.kt draws it
const stillTree=(e,cv)=>({w:e.w,h:e.h,k:e.k,round:!!cv.round,r:cv.r||60,back:e.back,open:e.open,...e.flex?{flex:true,heat:e.heat}:{},...e.bare?{bare:true}:{},...e.fold?{fold:e.fold}:{},...e.page?{page:e.page}:{},...e.pics?{pics:e.pics}:{},...e.world?{world:e.world}:{},...e.song?{song:e.song}:{},...e.view?{view:e.view}:{},...e.glass?{glass:1}:{},...e.swap?{swap:e.swap}:{},nodes:e.nodes});
