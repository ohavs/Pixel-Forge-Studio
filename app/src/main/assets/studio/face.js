// A face the user owns: a design, its colours, its parts and how it moves. This file lays it out and paints it.
const ALL=[...ARTS,...INFO],BY=Object.fromEntries(ALL.map(a=>[a.id,a]));
const kindOf=a=>a.g==='hand'?'h':a.g==='word'?'w':a.g==='info'?a.kind:'d';
const isInfo=a=>a.g==='info';
let PID=0;
const addIds=(a,l)=>l.map(p=>({skin:a.sk||null,col:'auto',...p,id:p.id||'p'+(++PID)}));
// How each info set likes to move when its digits have no reaction of their own.
const INFO_MO={ridge:['roll','spin'],segment:['wave','poke'],matrix:['wave','shake'],bloom:['jelly','toss'],stack:['hop','toss'],blocks:['magnet','poke'],glass:['breath','poke'],velocity:['roll','spin'],atelier:['lap','glint'],meridian:['lap','ripple']};
const TAPS={balloon:'jelly',chrome:'twirl',tangram:'twirl',needle:'jelly',hairline:'turn',deco:'turn',crop:'poke',instrument:'poke',wide:'spin',orb:'poke',bits:'shake',neon:'shake',slice:'shake',fold:'turn',horizon:'jelly',echo:'poke'};
const newFace=id=>{const a=BY[id],m=a.sk&&INFO_MO[a.sk],h=kindOf(a)==='h',B=()=>({...MOTION.base});return {d:id,pal:a.dp||0,cc:{},parts:addIds(a,a.pt||[]),T:null,
 wake:{id:m?(h?'lap':m[0]==='lap'?'breath':m[0]):'sig',P:B()},tap:{id:h||kindOf(a)==='w'||id==='papercut'||id==='overprint'?'ripple':TAPS[id]||(m?m[1]:'toss'),P:B()},tilt:.5,aod:{look:'same',dim:.3,parts:true}}};
const h2=c=>{const [r,g1,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),M=Math.max(r,g1,b),m=Math.min(r,g1,b),d=M-m,l=(M+m)/2;let h=0;if(d)h=M===r?((g1-b)/d+6)%6:M===g1?(b-r)/d+2:(r-g1)/d+4;return [h*60,d?d/(1-Math.abs(2*l-1)):0,l]};
const h3=(h,s,l)=>{h=(h%360+360)%360;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),m=l-c/2,k=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][h/60|0];return '#'+k.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('')};
const turnHue=(c,d)=>{if(!isHex(c))return c;const [h,s,l]=h2(c);return s<.04?c:h3(h+d,s,l)};
// Preset, then one hue turn for the whole face, then single colours the user picked.
const palOf=f=>{let C={...BY[f.d].p[f.pal][1]};if(f.hue)C=Object.fromEntries(Object.entries(C).map(([k,v])=>[k,Array.isArray(v)?v.map(x=>turnHue(x,f.hue)):turnHue(v,f.hue)]));
 const cc=f.cc||{};if(!Object.keys(cc).length)return C;for(const [k,v] of Object.entries(cc)){const [q,i]=k.split('.');if(i!==undefined){C[q]=[...C[q]];C[q][i]=v}else C[q]=v}
 if(BY[f.d].sk&&(cc.bg||cc.ink)){C.sf=mix(C.bg,C.ink,.1);C.tr=mix(C.bg,C.ink,.24);C.mut=mix(C.ink,C.bg,.35);if(C.bg2)C.bg2=mix(C.bg,'#000000',.75)}return C};
// The colours a design really uses, with equal ones tied together.
const ROLES={},rolesOf=a=>{if(ROLES[a.id])return ROLES[a.id];const C=a.p[0][1],seen=new Set();a.x(new Proxy({...C},{get:(t,k)=>{typeof k==='string'&&seen.add(k);return t[k]}})).forEach(p=>{try{drawPass(p)}catch(e){}});
 const N={bg:'רקע',ink:kindOf(a)==='h'?'מחוגים':'ספרות',a:'הדגשה',b:'גוון שני',c:'גוון שלישי',c2:'צורה',t2:'צורה שנייה',lume:'זוהר',cs:'גוף',ct:'כיתוב'},out=[],ks=[...(C.ms?[0,1,2,3].map(i=>'ms.'+i):[]),...(C.g?C.g.map((_,i)=>'g.'+i):[]),'bg','ink','a','b','c','c2','t2','cs','lume'];
 for(const k of ks){const [q,i]=k.split('.');if(!seen.has(q)&&!(a.sk&&'a'===q))continue;const v=i===undefined?C[q]:C[q][i];if(!isHex(v))continue;out.push([k,i!==undefined?'גוון '+(+i+1):N[q]||k])}return ROLES[a.id]=out};

/* ---------- layout: digits and parts make room for each other ---------- */
const EXT={};
// Room around the digits that belongs to the design (paper layers, rings, block depth).
const HALO={papercut:46,echo:26,stack3d:10,neon:12};
// Half size and centre of the digit block at its natural size.
const ext=a=>{const k=a.id+WIDE;if(EXT[k])return EXT[k];const b={l:0,r:0,t:0,b:0,n:0};
 if(a.g==='word')return EXT[k]={w:180,h:152,cx:0,cy:0};
 const ps=a.x(a.p[0][1]).filter(p=>p.t==='dg'&&!p.at||p.t==='cut');for(const r of locate(()=>ps.map(p=>p.t==='cut'?p.holes(p.w()):p.s()).join(''))){const W=(r.fixed?46:r.ids.reduce((t,j)=>t+(j===4?r.A[':']:r.A.max),0)*r.z/2)*r.k,H=r.h*r.k/2;if(!b.n++)Object.assign(b,{l:r.X-W,r:r.X+W,t:r.Y-H,b:r.Y+H});else{b.l=Math.min(b.l,r.X-W);b.r=Math.max(b.r,r.X+W);b.t=Math.min(b.t,r.Y-H);b.b=Math.max(b.b,r.Y+H)}}
 if(HALO[a.id]){const o=HALO[a.id];b.l-=o;b.r+=o;b.t-=o;b.b+=o}
 return EXT[k]={w:(b.r-b.l)/2||60,h:(b.b-b.t)/2||60,cx:(b.l+b.r)/2,cy:(b.t+b.b)/2}};
let CANVAS={w:450,h:450,round:true};
// The page a face is drawn on: the round watch, or a widget. Wide widgets put the minutes beside the hours.
const setCanvas=c=>{CANVAS=c;WIDE=c.w>c.h*1.4};
const SCENE={dunes:1,orb:1,horizon:1,crop:1};
const flow=f=>{const a=BY[f.d],W=CANVAS.w,H=CANVAS.h,mx=W/2,my=H/2;if(f.T)return {...f.T};
 const base=CANVAS.round||a.g==='info'||kindOf(a)==='h'?1:(e=>Math.min(W*.86/(2*e.w),H*(a.g==='word'?.86:.8)/(2*e.h),1.5))(ext(a));
 if(a.g==='info'||kindOf(a)==='h'||SCENE[a.id])return {x:mx,y:my,z:1};
 const e=ext(a),big=f.parts.filter(p=>!RIM(p.f)),rim=f.parts.some(p=>p.f!=='curve'?RIM(p.f):true);
 if(!f.parts.length)return {x:mx,y:my,z:base};
 let lo=0,hi=H,le=0,ri=W;for(const p of big){const [w,h]=partBox(p),dx=p.x-mx,dy=p.y-my;if(Math.abs(dx)>w*.9&&Math.abs(dy)<Math.abs(dx)*.8){if(dx<0)le=Math.max(le,p.x+w);else ri=Math.min(ri,p.x-w)}else if(dy<0)lo=Math.max(lo,p.y+h);else hi=Math.min(hi,p.y-h)}
 const pad=12;lo=lo?lo+pad:0;hi=hi<H?hi-pad:H;le=le?le+pad:0;ri=ri<W?ri-pad:W;
 let z=Math.min(base,(hi-lo)/(2*e.h),(ri-le)/(2*e.w)*1.02),x,y;const nat=Math.hypot(e.w,e.h)*base,R=rim?186:Math.max(212,Math.min(nat,230));
 const put=()=>{x=Math.min(Math.max(mx,le+e.w*z),ri-e.w*z);y=Math.min(Math.max(my,lo+e.h*z),hi-e.h*z);if(ri-le<2*e.w*z)x=(ri+le)/2;if(hi-lo<2*e.h*z)y=(lo+hi)/2};
 put();if(CANVAS.round)for(let i=0;i<60;i++){const far=Math.hypot(Math.abs(x-mx)+e.w*z*.94,Math.abs(y-my)+e.h*z*.94);if(far<=R)break;z*=.975;put()}
 return {x,y,z:Math.max(.2,z)}};
// Free places that look right: the rim clock positions, the axes and the row under the digits.
const SPOTS=(()=>{const s=[];for(const r of [132,146,160])for(let i=0;i<12;i++)s.push([225+r*Math.sin(i*30*RAD),225-r*Math.cos(i*30*RAD)]);s.push([225,225]);return s})();
// Where the digits are now, as a box [x,y,half width,half height].
const digitBox=f=>{const a=BY[f.d];if(kindOf(a)==='h')return null;const e=ext(a),L=flow(f);return isInfo(a)&&!f.T?[225+e.cx,225+e.cy,e.w,e.h]:[L.x+e.cx*L.z,L.y+e.cy*L.z,e.w*L.z,e.h*L.z]};
const autoPlace=(f,p)=>{const a=BY[f.d],others=f.parts.filter(q=>q.id!==p.id&&!RIM(q.f));
 if(RIM(p.f)){if(p.f==='ring'||p.f==='curve')return [225,40];const used=f.parts.filter(q=>q.f==='arc'&&q.id!==p.id).map(q=>ARCMID(q)[0]);const m=[45,225,135,315].find(x=>!used.includes(x))??45;return [225+206*Math.sin(m*RAD),225-206*Math.cos(m*RAD)]}
 const flows=!isInfo(a)&&kindOf(a)!=='h'&&!SCENE[a.id],D=flows?null:digitBox(f),rim=f.parts.some(q=>RIM(q.f))?196:219,tall=partBox(p)[1]>34;
 const cost=(x,y)=>{const [w,h]=partBox(p);let c=0;const hit=(X,Y,W,H,k)=>{const ox=Math.min(w+W+6-Math.abs(x-X),2*w),oy=Math.min(h+H+6-Math.abs(y-Y),2*h);if(ox>0&&oy>0)c+=k*ox*oy/(4*w*h)};others.forEach(q=>hit(q.x,q.y,...partBox(q),3));D&&hit(...D,2.5);if(kindOf(a)==='h')hit(225,225,26,26,1.5);const far=Math.hypot(Math.abs(x-225)+w*.86,Math.abs(y-225)+h*.86);if(far>rim)c+=(far-rim)/9;return c};
 const pref=flows||SCENE[a.id]?[[225,tall?348:362],[225,tall?102:88]]:[[225,318],[225,132],[132,225],[318,225],[225,356],[225,96]];
 let best=null;for(const k of [1,.86,.74]){p.s=k;for(const [i,[x,y]] of [...pref,...SPOTS].entries()){const c=cost(x,y)+i*.002+(1-k)*.9;if(!best||c<best.c-1e-6)best={c,x,y,k}}if(best.c<.12)break}p.s=best.k;return [best.x,best.y]};
// Up to three parts under a digit design line up on their own until the user moves one of them.
const TRIO={1:[[0,350]],2:[[-54,346],[54,346]],3:[[-94,328],[0,366],[94,328]]};
const tidy=f=>{const a=BY[f.d];if(a.g==='info'||kindOf(a)==='h'||f.free||SCENE[a.id])return;const l=f.parts.filter(p=>!RIM(p.f)&&(p.f==='round'||p.f==='gauge'||p.f==='btn'));if(l.length&&l.length<4&&l.length===f.parts.filter(p=>!RIM(p.f)).length){l.forEach((p,i)=>{[p.x,p.y]=[225+TRIO[l.length][i][0],TRIO[l.length][i][1]];p.s=.92})}};

/* ---------- colours of the parts ---------- */
const UNDER={dunes:C=>C.a,horizon:C=>C.a,jump:C=>C.a,orb:C=>C.b,sweep:C=>mix(C.a,C.b,.6)};
const partPal=(f,p,C)=>{const a=BY[f.d],sk=p.skin||'meridian';let P;
 if(a.sk&&sk===a.sk)P={...C};
 else{const under=a.id==='horizon'&&p.y<225?C.bg:a.id==='dunes'&&p.y<235?C.bg:(UNDER[a.id]||(c=>c.ms?c.ms[2]:c.bg))(C),far=x=>Math.abs(lumOf(x)-lumOf(under)),lit=lumOf(under)>140?'#141414':'#ffffff';
  const c=[C.ink,C.b,C.c,C.a].filter(isHex),ink=c.find(x=>far(x)>105)||lit,A=[C.a,C.b,C.c].filter(isHex).find(x=>far(x)>70)||ink;P=adaptPal(under,ink,a.id==='sweep'?ink:A)}
 if(p.col&&p.col!=='auto')P={...P,a:p.col,b:p.col,one:1,on:lumOf(p.col)>140?'#141414':'#ffffff',lume:p.col};
 return P};
const partSVG=(f,p,C,off=[0,0])=>{const K=kit(p.skin||'meridian',partPal(f,p,C)),s=p.f==='arc'?K.arc(p.k,p):K[p.f](p.k);if(RIM(p.f))return g(CANVAS.w/2,CANVAS.h/2,s);return `<g transform="translate(${F2(p.x+off[0])} ${F2(p.y+off[1])}) scale(${F2(p.s)})">${s}</g>`};

/* ---------- always-on colours ---------- */
const lift=c=>isHex(c)&&lumOf(c)<84?mix(c,'#ffffff',.5):c;
const aodInfo=C=>{const bright=lumOf(C.bg)>110,d=c=>isHex(c)?mix(c,'#000000',.86):c,o={...C,bg:'#000000'};if(C.bg2)o.bg2='#000000';if(C.cs)o.cs='#000000';if(C.ms)o.ms=C.ms.map((c,i)=>mix(c,'#000000',.8+i*.05));
 if(bright){o.ink=mix(C.bg,'#ffffff',.15);o.a=lumOf(C.a)>70?C.a:o.ink;o.b=lumOf(C.b)>70?C.b:lift(C.b);o.mut=mix(o.ink,'#000000',.4);o.on='#000000';if(C.ct)o.ct=mix(C.bg,'#000000',.5)}o.sf=isHex(C.sf)?mix(bright?C.bg:C.sf,'#000000',bright?.88:.45):C.sf;o.tr=isHex(C.tr)?mix(bright?C.bg:C.tr,'#000000',bright?.75:.35):C.tr;
 if(C.c2)o.c2=mix(C.c2,'#000000',.7);if(C.t2)o.t2=bright?o.ink:C.t2;if(C.hand)o.hand=mix(C.bg,'#000000',.3);if(C.m1&&bright){o.m1=C.bg;o.m2=mix(C.bg,'#000000',.35)}return o};
const redOf=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,isHex(v)?mix('#000000','#ff3b21',Math.min(1,lumOf(v)/215)):Array.isArray(v)?v.map(x=>isHex(x)?mix('#000000','#ff3b21',Math.min(1,lumOf(x)/300)):x):v]));
const aodOf=(f,C)=>{const a=BY[f.d],l=f.aod.look;if(l==='same')return C;if(a.g!=='info')return aodPal(a,C,l);const o=aodInfo(C);return l==='red'?redOf(o):o};

/* ---------- painting ---------- */
// Where the passes of a design sit on the page. Info faces keep their dial still and only move the digits.
const frameOf=f=>{const a=BY[f.d],L=flow(f),mx=CANVAS.w/2,my=CANVAS.h/2,far=CANVAS.round?227:Math.hypot(mx,my)+8;
 if(!isInfo(a))return {R:far/L.z+Math.hypot(mx-L.x,my-L.y)/L.z,x:L.x,y:L.y,z:L.z,wrap:(p,s)=>`<g transform="translate(${F2(L.x)} ${F2(L.y)}) scale(${L.z.toFixed(4)})">${s}</g>`};
 const e=ext(a),mv=!!f.T,at=mv?`translate(${F2(L.x-mx)} ${F2(L.y-my)}) scale(${F2(L.z)}) translate(${F2(-e.cx)} ${F2(-e.cy)})`:'';
 return {R:far,x:mx,y:my,z:1,dz:mv?L.z:1,wrap:(p,s)=>`<g transform="translate(${mx} ${my})">${mv&&p.t==='dg'?`<g transform="${at}">${s}</g>`:s}</g>`}};
// Hands turn above the parts, everything else lies below them.
const seam=ps=>{let i=ps.findIndex(p=>p.t==='hand'&&p.w==='H');if(i<0)i=ps.findIndex(p=>p.t==='hand'&&p.w==='M');return i<0?ps.length:i};
// which: 0 below the parts, 1 above them, nothing for all
const bodySVG=(f,C,which)=>{const F=frameOf(f),ps=BY[f.d].x(C),n=seam(ps),l=which===undefined?ps:which?ps.slice(n):ps.slice(0,n);DR=F.R;const s=l.length?`<g style="isolation:isolate">${l.map(p=>F.wrap(p,drawPass(p))).join('')}</g>`:'';DR=227;return s};
const partsSVG=(f,C,skip)=>f.parts.map(p=>p.id===skip?'':`<g data-p="${p.id}">${partSVG(f,p,C)}</g>`).join('');
const frameClip=()=>CANVAS.round?'<circle cx="225" cy="225" r="225"/>':`<rect width="${CANVAS.w}" height="${CANVAS.h}" rx="${CANVAS.r||60}"/>`;
const faceSVG=(f,o={})=>{if(o.canvas)setCanvas(o.canvas);const i=uid(),C=o.C||palOf(f),name=BY[f.d].n;return `<svg class="${o.cls||'face'}" viewBox="0 0 ${CANVAS.w} ${CANVAS.h}" direction="ltr" role="img" aria-label="${name}"><defs>${SOFT}<clipPath id="${i}">${frameClip()}</clipPath></defs><g clip-path="url(#${i})">${o.parts===false?bodySVG(f,C):bodySVG(f,C,0)+partsSVG(f,C)+bodySVG(f,C,1)}</g></svg>`};
const SOFT='<filter id="soft" filterUnits="userSpaceOnUse" x="-240" y="-240" width="480" height="480"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter>';
