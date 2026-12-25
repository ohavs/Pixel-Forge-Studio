// Photographed watches: every piece was built and lit as a real object (tools/lux) and arrives here as pictures.
// The dial is there in five tilts of the wrist and once in the dark, each hand in 24 directions of the light.
// lux/index.js and house/index.js list them, each next to its own pictures.
const LUXD=['lux','house'].flatMap(at=>((globalThis.LUX_DATA||{})[at]||[]).map(d=>({...d,p:d.p.map(p=>({...p,dir:at+'/'+p.dir,hands:p.hands.map(h=>({...h,src:at+'/h/'+h.src}))}))})));
const TODAY={d:28,w:3,m:12,moon:11,leap:2,night:0}; // day of the month, weekday from Sunday, month, age of the moon, year after a leap year
const LUXQ={low:false};     // small pictures for grids and thumbnails
const luxOf=C=>C.lx;
const lerpA=(x,i)=>i?Math.max(0,Math.min(1,(x-LTILT[i-1])/(LTILT[i]-LTILT[i-1]))):1;
const LTILT=[-30,-15,0,15,30]; // wrist angle at which each of the five pictures is the whole truth
const lpic=(src,op=1)=>op<=0?'':`<image href="${src}" x="-225" y="-225" width="450" height="450"${op<1?` opacity="${op.toFixed(3)}"`:''}/>`;
// one cell of a strip of pictures: b the box of a cell in dial units, n cells, i the one to show
const lcell=(src,b,n,i,op=1)=>op<=0?'':`<svg x="${b[0]}" y="${-b[3]}" width="${F2(b[2]-b[0])}" height="${F2(b[3]-b[1])}" viewBox="${i} 0 1 1" preserveAspectRatio="none"${op<1?` opacity="${op.toFixed(3)}"`:''}><image href="${src}" width="${n}" height="1" preserveAspectRatio="none"/></svg>`;
const luxAng={D:()=>(HR+(+MM)/60)*15,d:()=>-(HR+(+MM)/60)*15,Q:()=>((+MM)%30+AS/360)*12,N:()=>TODAY.m*30,T:()=>TODAY.d*360/31,W:()=>TODAY.w*360/7,B:()=>DATA.battery.v*1.2-60,P:()=>126-DATA.battery.v*.72};
const luxTurn=w=>(luxAng[w]||ANG[w])();
// where the pictures of the dial are; a dial without what the case pushes into it was photographed apart, as x*.webp
const luxAt=L=>`${L.dir}/${L.bare?'x':''}`;
// the dial at a wrist angle, C.nt: how dark it is
const luxDial=(L,x,nt,qt)=>{const D=luxAt(L);if(LUXQ.low)return lpic(`${D}${nt>=1?'t':'s'}.webp`)+(nt>=1?'':lbare(qt,2));let s='';if(nt<1){let lo=0;while(lo<4&&x>=LTILT[lo+1])lo++;const next=lo<4&&x>LTILT[lo]?lerpA(x,lo+1):0;s=lpic(`${D}d${lo}.webp`)+(next?lpic(`${D}d${lo+1}.webp`,next):'')+lbare(qt,lo)+(next?lbare(qt,lo+1,next):'')}return s+lpic(`${D}n.webp`,nt)};
const luxHand=(h,a,nt)=>{const n=h.dirs+1,i=Math.round((((a%360)+360)%360)/(360/h.dirs))%h.dirs;return lcell(`${h.src}.webp`,h.box,n,i,1-nt)+lcell(`${h.src}.webp`,h.box,n,h.dirs,nt)};
const luxShade=(h,nt)=>nt>=1||h.dirs<2?'':lcell(`${h.src}-s.webp`,h.sbox,1,0,1-nt);
const luxPasses=C=>{const L=C.lx,nt=C.nt||0,qt=C.qt,gone=k=>!!(qt&&qt.not&&qt.not.includes(k)),o=[{t:'lux',L,nt,qt,s:()=>luxDial(L,V('tl',0)*30/40+V('beam',0),nt,qt)}],D=L.date,W=L.day;
 if(D)o.push(val('dom',v=>nt>=1?'':lcell(`${L.dir}/date.webp`,[D.x-D.w/2,D.y-D.h/2,D.x+D.w/2,D.y+D.h/2],31,v-1,1-nt)));
 if(W)o.push(val('dow',v=>nt>=1?'':lcell(`${L.dir}/day.webp`,W.box,7,+v,1-nt)));
 for(const q of L.spr||[])if(!gone(q.key))o.push(val(q.key,v=>nt>=1?'':lcell(`${L.dir}/${q.key}.webp`,q.box,q.n,v-q.base,1-nt)));
 for(const h of L.hands)o.push({t:'lh',w:h.turn,h,nt,x:h.x,y:-h.y,s:a=>luxHand(h,a,nt),sh:()=>luxShade(h,nt)});return o};
// what opens under a finger: the calendar behind every date, the clock app behind the counters, the battery behind its hand
const luxKeys=(L,qt)=>{const o=[],D=L.date;if(D)o.push(['CALENDAR',D.x-D.w/2-9,-D.y-D.h/2-9,D.x+D.w/2+9,-D.y+D.h/2+9]);
 for(const q of [L.day,...(L.spr||[]).filter(q=>q.key!=='night'&&!(qt&&qt.not&&qt.not.includes(q.key)))])if(q)o.push(['CALENDAR',q.box[0]-6,-q.box[3]-6,q.box[2]+6,-q.box[1]+6]);
 for(const h of L.hands)if((h.x||h.y)&&'QBP'.includes(h.turn)){const r=36;o.push([h.turn!=='Q'?'BATTERY_STATUS':'ALARM',h.x-r,-h.y-r,h.x+r,-h.y+r])}return o};
// Taking the surround off: how far from the middle the picture is cut. First without the outer metal, then the dial alone; both in dial units.
// A watch whose second cut would look like the first has only the dial.
const LUXR={'r-sub':[217.5,150],'r-gmt':[217.5,150],'r-sea':[217.5,150],'r-ym':[218,150],'r-dayt':[220.5,152.5],'r-exp2':[178,157],'r-dj':[174],'r-dd':[174],'r-sky':[174],'r-land':[174],'r-op':[186.5],'r-exp':[186.5],'r-air':[186.5],'r-mil':[186.5],
 'o-smp':[210.5,158.5],'o-speed':[221.5,174.5],'o-aqua':[188.5],'p-naut':[182,161],'p-aqn':[182,161],'p-perp':[188.5],'a-ro':[174],'v-ov':[184.5,164.5],'l-one':[190.5],'c-bal':[187],'i-por':[208,189.5],'i-pil':[200.5],'b-nav':[208.5,186.5],'t-lum':[187],'x-diver':[217.5,152.5]};
// A case that reaches into its own dial leaves a piece of itself there when it is taken off. These have a dial without it, and face.bare asks for that one.
// It is cut a hair closer, so that not even the shine of the metal's edge is left around it.
const LUXB={'c-bal':[185,'בלי הכתר']};
// every way to cut a watch: [where, its name, bare]
const luxCuts=id=>[[0,'שעון מלא',0],...(LUXR[id]||[]).map((r,i,l)=>[r,i<l.length-1?'בלי המתכת':'רק הלוח',0]),...(LUXB[id]?[[...LUXB[id],1]]:[])];
const luxBare=f=>!!(f.bare&&f.cut&&LUXB[f.d]);
const luxZoom=f=>f.cut?225/f.cut:1;
const LUX=LUXD.map(d=>({id:d.id,n:d.n,g:'lux',mk:d.mk,x:luxPasses,p:d.p.map(p=>[p.n,{...p.c,lx:p}])}));
