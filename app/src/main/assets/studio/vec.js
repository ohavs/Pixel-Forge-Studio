// A small language of shapes for the widgets of the phone. A widget is a list of nodes, and every number in a node may be a sum in the
// values of the moment: 'W-40', '300*bat/100', 't(i)'. widget/Vec.kt reads the very same nodes on the home screen, so one description
// draws both. W and H are the size the widget really has there, which the launcher decides.
// mode: multiply or screen, a colour that mixes with what is under it.
// drop on a group that stands in the widget itself: how far below its shadow falls, how soft it is, and its colour.
// Nodes: vr rect · vo circle · vp path · va arc · vl line through points · vt text · vw words that fill a box · vg group (moved, turned, cut) · vf loop · vi condition
const EXF={pick:(c,a,b)=>c?a:b,min:Math.min,max:Math.max,abs:Math.abs,floor:Math.floor,round:Math.round,ceil:Math.ceil,sin:a=>Math.sin(a*Math.PI/180),cos:a=>Math.cos(a*Math.PI/180),sqrt:Math.sqrt,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),mix:(a,b,t)=>a+(b-a)*t,mod:(a,b)=>((a%b)+b)%b,
 // lists of the moment: the coming hours, the coming days
 t:i=>HNOW.hours[i]??0,ic:i=>homeVal('wxh:'+i),wet:i=>HNOW.wet[i]??0,hi:i=>HNOW.days[i][0],lo:i=>HNOW.days[i][1],di:i=>HNOW.days[i][2],
 tmin:n=>Math.min(...HNOW.hours.slice(0,n)),tmax:n=>Math.max(...HNOW.hours.slice(0,n)),wmin:n=>Math.min(...HNOW.days.slice(0,n).map(d=>d[1])),wmax:n=>Math.max(...HNOW.days.slice(0,n).map(d=>d[0])),
 ev:i=>i<HEV.length?1:0};
const EXV={W:()=>CANVAS.w,H:()=>CANVAS.h,bat:()=>DATA.battery.v,chg:()=>0,hr:()=>HR,mn:()=>+MM,now:()=>hAt(),HA:()=>hAt()%720/2,MA:()=>+MM*6,dom:()=>DAY0.getDate(),dow:()=>DAY0.getDay(),mon:()=>DAY0.getMonth()+1,first:()=>new Date(DAY0.getFullYear(),DAY0.getMonth(),1).getDay(),
 mlen:()=>new Date(DAY0.getFullYear(),DAY0.getMonth()+1,0).getDate(),yday:()=>yearDay(DAY0),ylen:()=>yearLen(DAY0),sun:()=>dayAt(),dark:()=>+inDark(),temp:()=>HNOW.temp,wx:()=>HNOW.wx,rain:()=>HNOW.rain,uv:()=>HNOW.uv,wind:()=>HNOW.wind,hum:()=>HNOW.hum,moon:()=>HNOW.moon,rise:()=>HNOW.rise,set:()=>HNOW.set,store:()=>HNOW.store,mem:()=>HNOW.mem,till:()=>HEV.length?562:-1,wait:()=>(HNOW.alarm-hAt()+1440)%1440};
// a sum becomes a function once; what is not in the language stops it at once, here and not on somebody's phone
const EXC=new Map(),exOf=s=>{let f=EXC.get(s);if(f)return f;const names=[...new Set(s.match(/[A-Za-z]\w*/g)||[])],vars=names.filter(n=>!EXF[n]);if(/[^\w\s.,()+\-*/%<>=!]/.test(s))throw new Error('sum: '+s);
 for(const n of vars)if(!EXV[n]&&!/^[ijk]$/.test(n))throw new Error('no value '+n+' in '+s);const g=new Function('F','V','E',`${names.map(n=>EXF[n]?`const ${n}=F.${n};`:`const ${n}=${EXV[n]?`V.${n}()`:`E.${n}`};`).join('')}return +(${s})`);f=e=>g(EXF,EXV,e);EXC.set(s,f);return f};
// a choice between two is for colours: as a number the phone would read it as nothing
const ex=(v,e={})=>{if(typeof v==='string')return exOf(v)(e);if(v&&typeof v==='object')throw new Error('not a number: '+JSON.stringify(v));return v??0};
// what stands in a text: {key} is a word of the moment, {key:sum} one of a list, {=sum} a number
const says=(s,he,e)=>s.replace(/\{(=?)([^}:]*):?([^}]*)\}/g,(_,q,k,i)=>q?String(Math.round(ex(k+(i?':'+i:''),e))):homeText(i?`${k}:${/^[a-z]+$/.test(i)&&!/^[ijk]$/.test(i)?i:Math.round(ex(i,e))}`:k,he));
// the ink of a line at 1px: where it begins, how wide it is, how far above and below the line it reaches
const LINKS={},lineInk=(s,f)=>{const k=s+'|'+f.ff+f.w;if(LINKS[k])return LINKS[k];MCV=MCV||document.createElement('canvas').getContext('2d');MCV.font=`${f.w} 400px ${f.ff}`;const m=MCV.measureText(s),r={l:-m.actualBoundingBoxLeft/400,w:(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)/400||.01,t:m.actualBoundingBoxAscent/400,b:m.actualBoundingBoxDescent/400};return TYPE.has(f)?LINKS[k]=r:r};
const hasHe=s=>/[\u0590-\u05ff]/.test(s);
const VEC={
 // a colour, a choice between two, the colour of a temperature, or a gradient given in the numbers of the shape
 // a photograph used as an ink (pics.js), also as one of two
 pic(c,e){while(c&&c.q!==undefined)c=ex(c.q,e)?c.a:c.b;return c&&c.pic!==undefined?c:null},
 ink(c,e){if(c==null||c.pic!==undefined)return ['none',''];if(typeof c==='string')return [c,''];if(c.tone)return [toneOf(c.tone),''];if(c.q!==undefined)return this.ink(ex(c.q,e)?c.a:c.b,e);if(c.heat!==undefined)return [heat(ex(c.heat,e)),''];const i=uid(),st=c.c.map(([o,k])=>`<stop offset="${o}" stop-color="${k.tone?toneOf(k.tone):k}"/>`).join(''),n=(c.l||c.r).map(v=>F2(ex(v,e)));
  return [`url(#${i})`,c.l?`<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="${n[0]}" y1="${n[1]}" x2="${n[2]}" y2="${n[3]}">${st}</linearGradient>`:`<radialGradient id="${i}" gradientUnits="userSpaceOnUse" cx="${n[0]}" cy="${n[1]}" r="${n[2]}">${st}</radialGradient>`]},
 look(n,e){const [f,d]=this.ink(n.f,e),[s,d2]=this.ink(n.s,e),a=n.a===undefined?1:ex(n.a,e);return [d+d2,`fill="${f}"${n.s?` stroke="${s}" stroke-width="${F2(ex(n.sw,e))}" stroke-linecap="${n.cap||'round'}" stroke-linejoin="round"`:''}${a<1?` opacity="${F2(a)}"`:''}${n.mode?` style="mix-blend-mode:${n.mode}"`:''}`]},
 shape(n,e){const v=k=>F2(ex(n[k],e));if(n.k==='vr')return [`<rect x="${v('x')}" y="${v('y')}" width="${F2(Math.max(0,ex(n.w,e)))}" height="${F2(Math.max(0,ex(n.h,e)))}" rx="${v('r')}"`,''];
  if(n.k==='vo')return [`<circle cx="${v('x')}" cy="${v('y')}" r="${F2(Math.max(0,ex(n.r,e)))}"`,''];const t=`transform="translate(${v('x')} ${v('y')})${n.rot?` rotate(${v('rot')})`:''}${n.z!==undefined?` scale(${ex(n.z,e).toFixed(4)})`:''}"`;return [`<path d="${n.d}" ${t}`,'']},
 draw(l,e){return l.map(n=>NODE[n.k](n,e)).join('')}};
const vshape=(n,e={})=>{const p=VEC.pic(n.f,e);if(p)return PIC.fill(VEC.shape(n,e)[0]+'/>',p,e);const [d,a]=VEC.look(n,e);return d+VEC.shape(n,e)[0]+' '+a+'/>'};
const curveD=P=>{let s=`M${F2(P[0][0])} ${F2(P[0][1])}`;for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],k=1/6;s+=`C${F2(b[0]+(c[0]-a[0])*k)} ${F2(b[1]+(c[1]-a[1])*k)} ${F2(c[0]-(d[0]-b[0])*k)} ${F2(c[1]-(d[1]-b[1])*k)} ${F2(c[0])} ${F2(c[1])}`}return s};
// the lines of a text as they stand: [words, the line they stand on, their size]
const textOf=(n,e)=>{const s=says(n.t,n.he,e),f=HF[hasHe(s)&&n.fh||n.fam],x=ex(n.x,e),y=ex(n.y,e),w=n.w===undefined?1e9:ex(n.w,e),an={s:'start',c:'middle',e:'end'}[n.al||'s'],a=n.a===undefined?1:ex(n.a,e);let z=ex(n.z,e);if(!s.trim())return null;
 const put=(t,y,z)=>[t,y+z*met(f).k,z],o=l=>({f,x,an,a,l});
 if(!n.lines){const q=s.replace(/\n/g,' '),W=wid(q,f,n.ls||0)*z;return o([put(q,y,W>w?z*w/W:z)])}
 const least=z*(n.least||.6);let L;const wrap=(z,w)=>s.split('\n').flatMap(s=>{const L=[''];for(const q of s.split(' ')){const t=L[L.length-1]?L[L.length-1]+' '+q:q;if(!L[L.length-1]||wid(t,f)*z<=w)L[L.length-1]=t;else L.push(q)}return L}),fits=(L,z,w)=>L.every(t=>wid(t,f)*z<=w);for(;;z*=.95){L=wrap(z,w);if(z<least||L.length<=n.lines&&fits(L,z,w))break}
 // lines of one length, not a last word alone
 if(L.length<=n.lines)for(let q=w*.95;L.length>1;q*=.95){const M=wrap(z,q);if(M.length>L.length||!fits(M,z,q))break;L=M}
 const lead=z*(n.lead||1.12);if(L.length>n.lines){L[n.lines-1]=L.slice(n.lines-1).join(' ');L.length=n.lines}L=L.map(t=>{if(wid(t,f)*z<=w)return t;while(t.length>1&&wid(t+'…',f)*z>w)t=t.slice(0,-1).trimEnd();return t+'…'});
 const top=n.from==='mid'?y-lead*(L.length-1)/2:n.from==='end'?y-lead*(L.length-1):y;return o(L.map((t,i)=>put(t,top+i*lead,z)))};
Object.assign(NODE,{vr:vshape,vo:vshape,vp:vshape,
 // degrees run from twelve o'clock, with the clock
 va(n,e={}){const x=ex(n.x,e),y=ex(n.y,e),r=ex(n.r,e),a=ex(n.a0,e),b=ex(n.a1,e),[d,s]=VEC.look({...n,f:null},e);if(b-a<=.01)return '';const P=q=>`${F2(x+r*Math.sin(q*RAD))} ${F2(y-r*Math.cos(q*RAD))}`,full=b-a>=359.9;
  return d+(full?`<circle cx="${F2(x)}" cy="${F2(y)}" r="${F2(r)}" ${s}/>`:`<path d="M${P(a)}A${F2(r)} ${F2(r)} 0 ${b-a>180?1:0} 1 ${P(b)}" ${s}/>`)},
 // n points, each at (px(i), py(i)); to: closes the line down to that height and fills it
 vl(n,e={}){const c=Math.round(ex(n.n,e)),P=Array.from({length:c},(_,i)=>[ex(n.px,{...e,i}),ex(n.py,{...e,i})]);let d=n.hard?'M'+P.map(p=>p.map(F2).join(' ')).join('L'):curveD(P);if(n.to!==undefined){const y=F2(ex(n.to,e));d+=`L${F2(P[c-1][0])} ${y}L${F2(P[0][0])} ${y}Z`}const [q,s]=VEC.look(n,e);return q+`<path d="${d}" ${s}/>`},
 // the middle of the digits stands on y. w: no wider than that. lines: a title that breaks between words
 vt(n,e={}){const p=VEC.pic(n.c,e);if(p)return PIC.fill(NODE.vt({...n,c:'#000'},e),p,e);const [c]=VEC.ink(n.c,e),q=textOf(n,e);if(!q)return '';const {f,x,an,a}=q;
  return q.l.map(([t,y,z])=>`<text x="${F2(x)}" y="${F2(y)}" font-size="${F2(z)}" fill="${c}"${a<1?` opacity="${F2(a)}"`:''} text-anchor="${an}" direction="ltr" font-family="${f.ff}" font-weight="${f.w}" style="unicode-bidi:plaintext${n.ls?`;letter-spacing:${F2(n.ls*z)}px`:''}">${t.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`).join('')},
 // Words drawn out until their ink fills a box, like the wood type of a poster: up to 'lines' lines, broken where the letters keep nearest
 // to their own shape. A letter grows no taller than 'hi' times its width and no flatter than 'lo'; then it leaves room in the box
 vw(n,e={}){const p=VEC.pic(n.c,e);if(p)return PIC.fill(NODE.vw({...n,c:'#000'},e),p,e);const s=says(n.t,n.he,e),f=HF[hasHe(s)&&n.fh||n.fam],[c]=VEC.ink(n.c,e),x=ex(n.x,e),y=ex(n.y,e),w=Math.max(1,ex(n.w,e)),h=Math.max(1,ex(n.h,e)),gap=ex(n.gap||0,e),a=n.a===undefined?1:ex(n.a,e),hi=n.hi||2.7,lo=n.lo||.8;if(!s)return '';
  let q=s.split(/\s+/).filter(Boolean);if(!q.length)return '';if(q.length>10)q=[...q.slice(0,9),q[9]+'…'];let best=null;
  const tall=(t,row)=>{const m=lineInk(t,f);return row/(m.t+m.b)/(w/m.w)},go=(L,from,left)=>{if(!left){const row=(h-gap*(L.length-1))/L.length,v=Math.max(...L.map(t=>Math.abs(Math.log(tall(t,row)/1.3))));if(!best||v<best.v-1e-3)best={v,L,row};return}for(let i=from+1;i<=q.length-left+1;i++)if(left>1||i===q.length)go([...L,q.slice(from,i).join(' ')],i,left-1)};
  for(let l=1;l<=Math.min(n.lines||1,q.length);l++)go([],0,l);
  return best.L.map((t,i)=>{const m=lineInk(t,f);let sx=w/m.w,sy=best.row/(m.t+m.b);if(sy>sx*hi)sy=sx*hi;if(sy<sx*lo)sx=sy/lo;const W=m.w*sx,H=(m.t+m.b)*sy,X=x+(n.al==='c'?(w-W)/2:n.al==='e'?w-W:0)-m.l*sx,Y=y+i*(best.row+gap)+(best.row-H)/2+m.t*sy;
   return `<text transform="translate(${F2(X)} ${F2(Y)}) scale(${(sx/100).toFixed(5)} ${(sy/100).toFixed(5)})" font-size="100" fill="${c}"${a<1?` opacity="${F2(a)}"`:''} text-anchor="start" direction="ltr" font-family="${f.ff}" font-weight="${f.w}" style="unicode-bidi:plaintext">${t.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`}).join('')},
 vg(n,e={}){if(n.drop){const i=uid();return `<filter id="${i}" filterUnits="userSpaceOnUse" x="0" y="0" width="${CANVAS.w}" height="${CANVAS.h}" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="${F2(n.drop[0])}" stdDeviation="${F2(n.drop[1])}" flood-color="${n.drop[2].slice(0,7)}" flood-opacity="${(parseInt(n.drop[2].slice(7),16)/255).toFixed(3)}"/></filter><g filter="url(#${i})">${VEC.draw(n.kids,e)}</g>`}const v=(k,d=0)=>n[k]===undefined?d:ex(n[k],e),a=v('a',1),t=`translate(${F2(v('x'))} ${F2(v('y'))})${n.rot!==undefined?` rotate(${F2(v('rot'))})`:''}${n.z!==undefined?` scale(${v('z').toFixed(4)})`:''}`,s=VEC.draw(n.kids,e);if(!n.clip)return `<g transform="${t}"${a<1?` opacity="${F2(a)}"`:''}>${s}</g>`;const i=uid();
  return `<g transform="${t}"${a<1?` opacity="${F2(a)}"`:''}><clipPath id="${i}">${VEC.shape(n.clip,e)[0]}/></clipPath><g clip-path="url(#${i})">${s}</g></g>`},
 vf(n,e={}){let s='';const c=Math.round(ex(n.n,e));for(let i=0;i<c;i++)s+=VEC.draw(n.kids,{...e,[n.v||'i']:i});return s},
 vi:(n,e={})=>VEC.draw(ex(n.q,e)?n.kids:n.other||[],e)});
