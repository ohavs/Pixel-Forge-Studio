// The workshop: a watch that is a list of pieces (tools/lux/shop.py photographed them, smith.js colours them and lays them on each other).
// face.w={v:1,g,l:[layers]}. A layer is {i, e: the piece, c: a colour for every part of it, k, x, y} in units of the dial, from its middle, down is more;
// hours also {off: hours left out}, a small dial {h: its hand, hc: the hand's colours}, words {e:'text', t, f, z, c, b: bent}.
// Once forged (ready) it is a photographed watch like all the others: five tilts, a night, hands in 24 directions. So the preview, the sleeping watch, the stopwatch and the export know it already.
const SHOP=(()=>{
const D=Object.fromEntries((globalThis.SHOP_DATA||[]).map(e=>[e.id,e])),of=c=>(globalThis.SHOP_DATA||[]).filter(e=>e.c===c);
const RANK={plate:0,track:1,hours:2,sub:3,window:4,logo:5,text:5,bezel:6,lens:7},HANDS=['h','m','s','g'],catOf1=l=>l.e==='text'?'text':D[l.e]?D[l.e].lens?'lens':D[l.e].c:null;
const FREE=['sub','window','logo','text','lens'],ONE=['plate','bezel','track','hours','h','m','s','g'];
const METALS={steel:'#c9cacd',white:'#d6d4d0',platinum:'#dbdad7',gold:'#e0b354',rose:'#d39a7c',bronze:'#a5794f',dark:'#3a3a3e',blue:'#2f4fa8'};
const GLOWS={blue:['#a1d3fd',[.16,.55,1]],green:['#b6f7c1',[.2,1,.42]],orange:['#ffc08a',[1,.42,.1]],white:['#e8eef2',[.7,.8,.9]]};
// how long the dial was that a hand was made for: a hand keeps its share of any dial
const SPAN={sub:149,exp:186,dj:173,dd:173,mil:186,land:173,dayt:152,smp:158,moon:174,aqua:188,ro:173,naut:163,perp:188,por:189,pil:200,nav:186,bal:187,kray:194,lan:186,pan:186,pat:199,ov:164,div:152,gmt:149,exp2:157};
const edge=c=>c.includes('/')?c:c+'/'+mix(c,'#000000',lumOf(c)>150?.1:.52),cols=l=>D[l.e].p.map((p,i)=>{const c=l.c&&l.c[i];return c?(p[0]==='s'&&!METALS[c]?edge(c):c):p[2]?p[1]+'/'+p[2]:p[1]});
// the opening the dial lies in
const open=w=>{const b=w.l.find(l=>catOf1(l)==='bezel');return b?D[b.e].r*(b.k||1):225};
const natural=(l,R)=>{const e=D[l.e],c=e.c;if(c==='plate')return (R+4)/200;if(c==='track'||c==='hours')return R/e.r;return HANDS.includes(c)?R/(SPAN[l.e.slice(2)]||180):1};
// half of a free piece: [half width, half height]
const half=l=>{if(l.e==='text'){const b=text(l).box;return [(b[2]-b[0])/2,(b[3]-b[1])/2]}const b=D[l.e].box,k=l.k||1;return [(b[2]-b[0])/2*k-3,(b[3]-b[1])/2*k-3]};
// an hour that would lie under a window or a small dial steps aside
// the hours a window or a small dial lies on: a mark that would show only in part goes altogether
const covered=(w,R)=>{const h=w.l.find(l=>catOf1(l)==='hours');if(!h)return [];if(h.off)return h.off;const k=R*(h.k||1)/D[h.e].r,o=[],over=w.l.filter(l=>['sub','window'].includes(catOf1(l)));if(!over.length)return o;(D[h.e].hb||[]).forEach((b,i)=>{if(!b)return;const [x0,y0,x1,y1]=[b[0]*k,-b[3]*k,b[2]*k,-b[1]*k];if(over.some(l=>{const [W,H]=half(l),x=l.x||0,y=l.y||0;
 if(catOf1(l)==='window')return Math.min(x1,x+W)-Math.max(x0,x-W)>1&&Math.min(y1,y+H)-Math.max(y0,y-H)>1;let n=0;for(let a=0;a<5;a++)for(let c=0;c<5;c++)if(Math.hypot(x0+(x1-x0)*(a+.5)/5-x,y0+(y1-y0)*(c+.5)/5-y)<W-1)n++;return n>4}))o.push(i)});return o};
/* ---- words ---- */
const FONTS=[['Jost',500,'Jost'],['Marcellus',400,'Marcellus'],['Playfair Display',600,'Playfair'],['Instrument Serif',400,'Serif'],['Bodoni Moda',900,'Bodoni'],['Michroma',400,'Michroma'],['Oswald',500,'Oswald'],['Saira Semi Condensed',600,'Saira'],['Red Hat Display',600,'Red Hat'],['Poiret One',400,'Poiret'],['Rubik',500,'רוביק'],['Frank Ruhl Libre',400,'פרנק'],['Heebo',700,'חיבו'],['Karantina',700,'קרנטינה']];
const SHEEN={steel:['#f6f7f8','#9ea1a6','#e4e5e8','#75787e'],white:['#fbfaf7','#b3b0aa','#efede8','#8b8882'],platinum:['#fbfaf8','#b4b2ae','#f0efec','#8d8b87'],gold:['#ffe7a8','#b98a35','#f3cd78','#7d5a1c'],rose:['#ffdcc6','#b27556','#eeb597','#7a4a34'],bronze:['#e6bd92','#7e5834','#c4966a','#56391f'],dark:['#6b6b70','#232326','#4a4a4f','#101012'],blue:['#7f9ce8','#1f3a8e','#4a6acb','#132459']};
const words=new Map(),probe=document.createElement('canvas').getContext('2d');
const text=l=>{const key=[l.t,l.f,l.z,l.c,l.b,l.s].join('|');if(words.has(key))return words.get(key);const [n,wt]=FONTS[l.f||0]||FONTS[0],z=l.z||14,x=probe,sp=(l.s||0)*z,t=l.t||' ',he=/[\u0590-\u05ff]/.test(t),font=q=>`${wt} ${q}px '${n}','Rubik',sans-serif`;x.font=font(100);const w1=s=>x.measureText(s).width*z/100;
 const ch=[...t],lw=ch.map(w1),sum=lw.reduce((a,b)=>a+b,0)+sp*(ch.length-1),b=l.b||0;let W=sum/2+3,H=z*.62+3;if(b){const r=Math.abs(b),a=Math.min(Math.PI,sum/r/2);W=(r+z)*Math.sin(Math.min(Math.PI/2,a))+z*.4+3;const sag=r*(1-Math.cos(a));H=sag/2+z*.8+3}
 const box=[-W,-H,W,H],draw=K=>{const c=new OffscreenCanvas(Math.ceil(2*W*K),Math.ceil(2*H*K)),y=c.getContext('2d');y.scale(K,K);y.translate(W,H);y.font=font(z);y.textBaseline='alphabetic';y.textAlign='center';const g=SHEEN[l.c];let ink=l.c||'#ffffff';if(g){ink=y.createLinearGradient(0,-z*.5,0,z*.5);g.forEach((q,i)=>ink.addColorStop([0,.46,.56,1][i],q))}y.fillStyle=ink;const base=z*.35;
  if(!b){if('letterSpacing' in y)y.letterSpacing=sp+'px';y.direction=he?'rtl':'ltr';y.fillText(t,sp/2,base);return c}
  // bent: every letter stands on a circle, read from the left, and from the right in Hebrew. b>0 around the top, b<0 along the bottom
  const r=Math.abs(b),up=b>0?1:-1,sag=r*(1-Math.cos(Math.min(Math.PI,sum/r/2)));let at=-sum/2;(he?ch.map((q,i)=>[q,lw[i]]).reverse():ch.map((q,i)=>[q,lw[i]])).forEach(([q,m])=>{const a=(at+m/2)/r*up;at+=m+sp;y.save();y.translate(0,up*(r-sag/2));y.rotate(a);y.translate(0,-up*r);y.fillText(q,0,base);y.restore()});return c};
 const o={box,draw};words.set(key,o);if(words.size>60)words.delete(words.keys().next().value);return o};
/* ---- numbers in a window ---- */
const WEEK={en:['SUN','MON','TUE','WED','THU','FRI','SAT'],he:['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת']},YEAR={en:['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],he:['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספט׳','אוקט׳','נוב׳','דצמ׳']};
const KEYN={dom:[31,1],big:[31,1],dow:[7,0],mon:[12,1]};
const inkOn=l=>{if(l.n)return l.n;const p=D[l.e].p.findIndex(p=>p[0]==='i'),c=l.c&&l.c[p]||D[l.e].p[p]&&D[l.e].p[p][1]||'#f6f6f3';return isHex(c)&&lumOf(c)<120?'#f4f4ef':'#131416'};
const strip=(l,K)=>{const q=D[l.e].num,k=l.k||1,[n]=KEYN[q.t],w=Math.round(q.w*k*K),h=Math.round(q.h*k*K),c=new OffscreenCanvas(w*n,h),x=c.getContext('2d'),u=k*K,he=l.he?'he':'en';x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle=inkOn(l);
 for(let i=0;i<n;i++){const X=(i+.5)*w;if(q.t==='dow'||q.t==='mon'){const t=(q.t==='dow'?WEEK:YEAR)[he][i];let z=q.z*(l.he?1.08:1);x.font=`600 ${z*u}px 'Saira Semi Condensed','Rubik',sans-serif`;const m=x.measureText(t).width,most=w*.88;if(m>most){z*=most/m;x.font=`600 ${z*u}px 'Saira Semi Condensed','Rubik',sans-serif`}x.fillText(t,X,h/2+z*u*.35)}
  else{x.font=`500 ${q.z*u}px 'Dial Wheel'`;const y=h/2+q.z*u*.35,s=String(i+1);if(q.t==='big'){const [a,b]=s.padStart(2,'0');if(a!=='0')x.fillText(a,X-q.x*u,y);x.fillText(b,X+q.x*u,y)}else x.fillText(s,X,y)}}return c};
/* ---- the watch as the others are described ---- */
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)};
const list=w=>w.l.filter(l=>catOf1(l)).map((l,n)=>({l,n,c:catOf1(l)}));
const dialOf=w=>{const R=open(w),off=covered(w,R);return list(w).filter(q=>q.c in RANK).sort((a,b)=>RANK[a.c]-RANK[b.c]||a.n-b.n).map(({l,c})=>c==='text'?{l,c,k:1,x:l.x||0,y:l.y||0}:{l,c,k:FREE.includes(c)?l.k||1:c==='bezel'?l.k||1:natural(l,R)*(l.k||1),x:FREE.includes(c)?l.x||0:0,y:FREE.includes(c)?l.y||0:0,off:c==='hours'?off:null})};
// every hand: what turns it, where it stands, its size
const handsOf=w=>{const R=open(w),o=[];for(const {l} of list(w).filter(q=>q.c==='sub')){const e=D[l.h];if(!e)continue;const s=(D[l.e].box[2]-D[l.e].box[0])/2-3;o.push({l,e,c:l.hc,turn:D[l.e].fn==='Z'?'H':D[l.e].fn,x:l.x||0,y:l.y||0,k:(l.k||1)*s*.8/(e.box[3]-3)})}
 for(const c of ['g','h','m','s']){const q=list(w).find(q=>q.c===c);if(q)o.push({l:q.l,e:D[q.l.e],c:q.l.c,turn:{g:'D',h:'H',m:'M',s:'S'}[c],x:0,y:0,k:natural(q.l,R)*(q.l.k||1)})}return o};
const lumeOf=w=>GLOWS[w.g]||GLOWS.blue,flat=w=>lumeOf(w)[1].map(v=>v*.1+.03);
const memo=new Map();
const pal=f=>{const w=f.w,j=JSON.stringify([w.g,w.l.map(({i,...l})=>l)]);if(memo.has(j))return memo.get(j);const sig='~'+hash(j),dir='shop/'+sig,pl=w.l.find(l=>catOf1(l)==='plate'),bg=(pl?cols(pl)[0]:'#101114').split('/')[0],ground=isHex(bg)?bg:METALS[bg]||'#101114',G=w.g||'blue';
 const hands=handsOf(w).map(h=>{const c=h.c?h.e.p.map((p,i)=>h.c[i]||p[1]):null,s=(q,g)=>q.map((v,i)=>v*h.k+(i<2?-g:g)*h.k);return {src:'shop/h/~'+hash(JSON.stringify([h.e.id,c,G])),turn:h.turn,x:h.x,y:-h.y,dirs:24,box:s(h.e.box,0),sbox:s(h.e.box,12),of:{e:h.e,c}}});
 const spr=list(w).filter(q=>q.c==='window'&&D[q.l.e].num).map(({l})=>{const q=D[l.e].num,k=l.k||1,t=q.t==='big'?'dom':q.t,[n,base]=KEYN[q.t];return {key:t,n,base,l,box:[(l.x||0)-q.w*k/2,-(l.y||0)-q.h*k/2,(l.x||0)+q.w*k/2,-(l.y||0)+q.h*k/2]}}).filter((q,i,a)=>a.findIndex(z=>z.key===q.key)===i);
 QUIET.tone[sig]=['s',lumeOf(w)[0]];const o={bg:ground,ink:lumOf(ground)>140?'#15171a':'#eef0ee',a:lumeOf(w)[0],lx:{dir,hands,spr,w,n:'',c:{}}};memo.set(j,o);if(memo.size>40){const k=memo.keys().next().value;memo.delete(k)}return o};
/* ---- the smith, away from the screen ---- */
const WORK=(()=>{let up=null,w=null,n=0;const wait=new Map(),at=new URL('.',document.baseURI).href;
 const start=()=>up||(up=new Promise(r=>{const no=()=>{if(w){w.terminate();w=null}SMITH.root(at,!!window.Press);for(const q of wait.values())q.no(new Error('the smith left'));wait.clear();r(false)},t=setTimeout(no,5000);try{w=new Worker('smith.js');w.onerror=e=>{clearTimeout(t);no()};w.onmessage=({data:d})=>{if(d.ready){clearTimeout(t);r(true);return}const q=wait.get(d.id);if(!q)return;if('p' in d){q.say&&q.say(d.p);return}wait.delete(d.id);d.bad?q.no(new Error(d.bad)):q.ok(d.r)};w.postMessage({at,o:!!window.Press})}catch(e){clearTimeout(t);no()}}));
 return {start,get away(){return !!w},async do(op,o,say,give=[]){await start();if(!w)return SMITH.ops[op](o,say);return new Promise((ok,no)=>{const id=++n;wait.set(id,{ok,no,say});w.postMessage({id,op,o},give)})}}})();
const plain=e=>({id:e.id,c:e.c,box:e.box,p:e.p,k:e.k,...(e.s?{s:1}:{}),...(e.e?{e:1}:{}),...(e.q?{q:e.q}:{}),...(e.lens?{lens:1}:{})});
const put=(n,b)=>{if(LPICS[n])URL.revokeObjectURL(LPICS[n]);LPICS[n]=URL.createObjectURL(b)};
// Everything the watch needs is made once; a hand that was already made in these colours stays. Watches that were not looked at for long are put away.
const done=new Map(),jobs={},madeH=new Map();
const make=async(f,L,say)=>{const w=L.w,[,glow]=lumeOf(w),fl=flat(w),need=[...new Map(L.hands.map(h=>[h.src,h])).values()].filter(h=>!madeH.has(h.src)),all=need.length+2.2;let base=0;await fonts(w);
 for(const h of need){const r=await WORK.do('hand',{e:plain(h.of.e),c:h.of.c,glow,flat:fl});put(h.src+'.webp',r.src);put(h.src+'-s.webp',r.shade);madeH.set(h.src,1);say&&say(++base/all)}
 const K=960/450,{L:l,give}=layersOf(w,K/2);
 const r=await WORK.do('dial',{L:l,glow,flat:fl},p=>say&&say((base+2.2*p)/all),give);for(const k in r)put(`${L.dir}/${k}.webp`,r[k]);for(const q of L.spr)put(`${L.dir}/${q.key}.webp`,await strip(q.l,K).convertToBlob({type:'image/webp',quality:.96}));
 done.set(L.dir,L);if(done.size>8){const [d,o]=done.entries().next().value;done.delete(d);for(const k of Object.keys(LPICS))if(k.startsWith(d+'/')){URL.revokeObjectURL(LPICS[k]);delete LPICS[k]}}};
// a small picture of the watch at ten past ten, long before all of it is forged
const layersOf=(w,K)=>{const give=[],L=dialOf(w).map(q=>{if(q.c==='text'){const t=text(q.l),b=t.draw(K*2).transferToImageBitmap();give.push(b);return {pic:b,box:t.box,x:q.x,y:q.y,k:1,cat:'logo'}}return {e:plain(D[q.l.e]),c:cols(q.l),k:q.k,x:q.x,y:q.y,off:q.off}});return {L,give}};
const fonts=w=>{const l=[];for(const q of w.l)if(q.e==='text'){const [n,wt]=FONTS[q.f||0];l.push(`${wt} 20px '${n}'`)}else if(D[q.e]&&D[q.e].num)l.push("500 20px 'Dial Wheel'","600 20px 'Saira Semi Condensed'","500 20px Rubik");return Promise.all(l.flatMap(s=>[document.fonts.load(s,'A1'),document.fonts.load(s,'א')]).map(p=>p.catch(()=>{})))};
const TEN=[304,48,216],glance=async(w,N=360)=>{await fonts(w);const K=N/450,{L,give}=layersOf(w,K),P=pal({w}).lx.spr;for(const q of P){const n=q.key==='dom'?27:q.key==='dow'?3:11,s=strip(q.l,K*2),cw=s.width/q.n,c=new OffscreenCanvas(cw,s.height);c.getContext('2d').drawImage(s,-n*cw,0);const b=c.transferToImageBitmap();give.push(b);L.push({pic:b,box:q.box,x:0,y:0,k:1,cat:'num'})}
 const H=handsOf(w).map(h=>({e:plain(h.e),c:h.e.p.map((p,i)=>h.c&&h.c[i]||p[1]),k:h.k,x:h.x,y:h.y,a:{H:h.x||h.y?0:TEN[0],M:TEN[1],S:TEN[2],D:152,Q:0,T:325,W:154,N:330,B:34}[h.turn]||0}));const b=await WORK.do('glance',{L,H,N},null,give);return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
const has=f=>{if(f.d!=='shop')return true;const d=pal(f).lx.dir,o=done.get(d);if(o){done.delete(d);done.set(d,o)}return !!o};
const ready=(f,say)=>{if(f.d!=='shop'||has(f))return Promise.resolve();const L=pal(f).lx;return jobs[L.dir]||(jobs[L.dir]=make(f,L,say).finally(()=>delete jobs[L.dir]))};
return {D,of,FREE,ONE,HANDS,RANK,METALS,GLOWS,FONTS,WEEK,YEAR,cat:catOf1,cols,open,natural,half,covered,text,strip,dialOf,handsOf,pal,ready,has,glance,fonts,flat,work:WORK,plain,KEYN,lumeOf,inkOn};
})();
const SHOPD={id:'shop',n:'השעון שלי',g:'lux',mk:'shop',own:1,x:luxPasses,p:[['',{bg:'#101114',ink:'#eef0ee',a:'#a1d3fd',lx:{dir:'shop/~',hands:[],spr:[]}}]]};
// a new watch of the workshop, and a new piece of one
const wface=w=>Object.assign(newFace('shop'),{w:w||{v:1,g:'blue',l:[]}});
let WNO=Date.now()%1e6;const wlay=(e,o={})=>({i:++WNO,e,...o});
