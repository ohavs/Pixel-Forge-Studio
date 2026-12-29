// Photographed watches: every piece was built and lit as a real object (tools/lux) and arrives here as pictures.
// The dial is there in five tilts of the wrist and once in the dark, each hand in 24 directions of the light.
// lux/index.js and house/index.js list them, each next to its own pictures.
const LUXD=['lux','house'].flatMap(at=>((globalThis.LUX_DATA||{})[at]||[]).map(d=>({...d,p:d.p.map(p=>({...p,dir:at+'/'+p.dir,hands:p.hands.map(h=>({...h,src:at+'/h/'+h.src}))}))})));
const TODAY={d:28,w:3,m:12,moon:11,leap:2,night:0}; // day of the month, weekday from Sunday, month, age of the moon, year after a leap year
const LUXQ={low:false};     // small pictures for grids and thumbnails
const luxOf=C=>C.lx;
const lerpA=(x,i)=>i?Math.max(0,Math.min(1,(x-LTILT[i-1])/(LTILT[i]-LTILT[i-1]))):1;
const LTILT=[-30,-15,0,15,30]; // wrist angle at which each of the five pictures is the whole truth
const LPICS={},lsrc=s=>LPICS[s]||s; // pictures that were made here (shop.js), under the names they would have had as files
const lpic=(src,op=1)=>op<=0?'':`<image href="${lsrc(src)}" x="-225" y="-225" width="450" height="450"${op<1?` opacity="${op.toFixed(3)}"`:''}/>`;
// one cell of a strip of pictures: b the box of a cell in dial units, n cells, i the one to show
const lcell=(src,b,n,i,op=1)=>op<=0?'':`<svg x="${b[0]}" y="${-b[3]}" width="${F2(b[2]-b[0])}" height="${F2(b[3]-b[1])}" viewBox="${i} 0 1 1" preserveAspectRatio="none"${op<1?` opacity="${op.toFixed(3)}"`:''}><image href="${lsrc(src)}" width="${n}" height="1" preserveAspectRatio="none"/></svg>`;
const luxAng={D:()=>(HR+(+MM)/60)*15,d:()=>-(HR+(+MM)/60)*15,Q:()=>((+MM)%30+AS/360)*12,N:()=>TODAY.m*30,T:()=>TODAY.d*360/31,W:()=>TODAY.w*360/7,B:()=>DATA.battery.v*1.2-60,P:()=>126-DATA.battery.v*.72,
 G:()=>TODAY.d*6-96,K:()=>(HR+(+MM)/60)*15+180,X:()=>CHR.ms()*.006,Y:()=>CHR.ms()*.0002,Z:()=>CHR.ms()/12e4};
// what turns a piece: a letter; a letter@zone for another place's time; g<degrees a second> for a wheel of the movement; o<degrees> for its balance
const luxTurn=w=>{if(w[1]==='@'){const m=((HR*60+(+MM)+PLACE.off(w.slice(2))+new Date().getTimezoneOffset())%1440+1440)%1440;return (w[0]==='d'?-m:m)/4}
 if(w[0]==='g')return +w.slice(1)*((+MM)*60+AS/6);if(w[0]==='o')return +w.slice(1)*Math.sin(AS/6*Math.PI);return (luxAng[w]||ANG[w])()};
// what a watch can do beyond telling the time, by its own hands
const luxCan=(a,f)=>{const L=a.own&&f?SHOP.pal(f).lx:a.g==='lux'&&a.p[0][1].lx,t=k=>L&&L.hands.some(h=>h.turn===k);return {ch:t('Q')&&L.hands.some(h=>h.turn==='S'&&!h.x&&!h.y),tz:t('D')||t('d'),sun:!!(L&&L.sun)}};
const luxPlace=f=>f.at||PLACE.home();
// The pieces of a face with what its owner asked of them. The stopwatch: the great hand counts its seconds, the counters its minutes and hours.
const luxSet=(f,L)=>{const can=luxCan(BY[f.d],f),o={};if(can.ch&&f.ch)o.hands=L.hands.map(h=>h.turn==='S'&&!h.x&&!h.y?{...h,turn:'X'}:h.turn==='Q'?{...h,turn:'Y'}:h.turn==='H'&&(h.x||h.y)?{...h,turn:'Z'}:h);
 if(can.tz&&f.at)o.hands=(o.hands||L.hands).map(h=>'Dd'.includes(h.turn)?{...h,turn:h.turn+'@'+f.at.z}:h);if(can.sun)o.at=luxPlace(f);return Object.keys(o).length?{...L,...o}:L};
// where the pictures of the dial are; a dial without what the case pushes into it was photographed apart, as x*.webp
const luxAt=(L,over)=>`${L.dir}/${over?'o':L.bare?'x':''}`;
// the dial at a wrist angle, C.nt: how dark it is
const luxDial=(L,x,nt,qt,over)=>{const D=luxAt(L,over),T=D+(over?'':'d');if(LUXQ.low)return lpic(`${D}${nt>=1?'t':'s'}.webp`)+(nt>=1?'':lbare(qt,2));let s='';if(nt<1){let lo=0;while(lo<4&&x>=LTILT[lo+1])lo++;const next=lo<4&&x>LTILT[lo]?lerpA(x,lo+1):0;s=lpic(`${T}${lo}.webp`)+(next?lpic(`${T}${lo+1}.webp`,next):'')+lbare(qt,lo)+(next?lbare(qt,lo+1,next):'');if(over)s=lpic(`${D}w.webp`,1-nt)+s}return s+lpic(`${D}n.webp`,nt)};
const luxHand=(h,a,nt)=>{const n=h.dirs+1,i=Math.round((((a%360)+360)%360)/(360/h.dirs))%h.dirs;return lcell(`${h.src}.webp`,h.box,n,i,1-nt)+lcell(`${h.src}.webp`,h.box,n,h.dirs,nt)};
const luxShade=(h,nt)=>nt>=1||h.dirs<2?'':lcell(`${h.src}-s.webp`,h.sbox,1,0,1-nt);
// A stopwatch goes on while the watch sleeps, and says so by thin lines of light. The watch draws only once a minute then, so the counters of minutes and hours
// are shown as long as it was ever started, and the great hand only when it stands still.
const chLume=L=>{const t=QUIET.tone[L.dir.split('/').pop()];return t&&t[1]||'#a3d4fc'},chShown=w=>CHR.ms()>0&&(w!=='X'||!CHR.run);
const chLine=(w,c)=>w==='X'?`<path d="M-1.4 34L-.8 -146H.8L1.4 34Z" fill="${c}"/><circle r="4" fill="${c}"/>`:`<circle r="33" fill="none" stroke="${c}" stroke-opacity=".34" stroke-width="1.5"/><path d="M-1.7 9L-1 -27H1L1.7 9Z" fill="${c}"/><circle r="3" fill="${c}"/>`;
const luxPasses=C=>{const L=C.lx,nt=C.nt||0,qt=C.qt,gone=k=>!!(qt&&qt.not&&qt.not.includes(k)),lit=()=>V('tl',0)*30/40+V('beam',0),o=[{t:'lux',L,nt,qt,s:()=>luxDial(L,lit(),nt,qt)}],D=L.date,W=L.day;
 if(D)o.push(val('dom',v=>nt>=1?'':lcell(`${L.dir}/date.webp`,[D.x-D.w/2,D.y-D.h/2,D.x+D.w/2,D.y+D.h/2],31,v-1,1-nt)));
 if(W)o.push(val('dow',v=>nt>=1?'':lcell(`${L.dir}/day.webp`,W.box,7,+v,1-nt)));
 for(const q of L.spr||[])if(!gone(q.key))o.push(val(q.key,v=>nt>=1?'':lcell(`${L.dir}/${q.key}.webp`,q.box,q.n,v-q.base,1-nt)));
 if(L.sun)o.push({t:'sr',q:L.sun,at:L.at,nt,s:()=>sunRing(L.sun,PLACE.today(L.at||PLACE.home()),nt)});
 const put=h=>o.push({t:'lh',w:h.turn,h,nt,low:h.low,x:h.x,y:-h.y,s:h.low?a=>nt>=1?'':nt?`<g opacity="${F2(1-nt)}">${luxHand(h,a,0)}</g>`:luxHand(h,a,0):'XYZ'.includes(h.turn)?a=>(nt>=1?'':nt?`<g opacity="${F2(1-nt)}">${luxHand(h,a,0)}</g>`:luxHand(h,a,0))+(nt&&chShown(h.turn)?`<g opacity="${F2(nt)}">${chLine(h.turn,chLume(L))}</g>`:''):a=>luxHand(h,a,nt),sh:()=>h.low&&nt>=1?'':luxShade(h,nt)}); // the wheels stand in the dark while the watch sleeps
 L.hands.filter(h=>h.low).forEach(put);
 if(L.over)o.push({t:'lux',L,nt,over:1,s:()=>luxDial(L,lit(),nt,null,1)});L.hands.filter(h=>!h.low).forEach(put);return o};
// The ring of day and night. It was photographed white; the colours lie on it like glass, and by night only a thin line tells the day.
const SUNG=[.8,.4]; // hours before sunrise and after sunset where each shade of dusk begins
const sunArc=(r,wd,s,g,c)=>{const h=Math.min(11.999,s.half+g),a=(s.noon-h)*15+180,b=(s.noon+h)*15+180,[x,y]=pt(r,a),[X,Y]=pt(r,b);return `<path d="M${F2(x)} ${F2(y)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${F2(X)} ${F2(Y)}" fill="none" stroke="${c}" stroke-width="${F2(wd)}"/>`};
const sunRing=(q,s,nt)=>{const r=(q.r0+q.r1)/2,w=q.r1-q.r0;return (nt>=1?'':`<g style="mix-blend-mode:multiply"${nt?` opacity="${F2(1-nt)}"`:''}><circle r="${r}" fill="none" stroke="${q.night}" stroke-width="${F2(w)}"/>${SUNG.map((g,i)=>sunArc(r,w,s,g,q.dusk[i])).join('')}${sunArc(r,w,s,0,q.day)}</g>`)+(nt?`<g opacity="${F2(nt)}">${sunArc(r,2.4,s,0,mix(q.day,'#000000',.45))}</g>`:'')};
// what opens under a finger: the calendar behind every date, the clock app behind the counters, the battery behind its hand
const luxKeys=(L,qt)=>{const o=[],D=L.date;if(D)o.push(['CALENDAR',D.x-D.w/2-9,-D.y-D.h/2-9,D.x+D.w/2+9,-D.y+D.h/2+9]);
 for(const q of [L.day,...(L.spr||[]).filter(q=>q.key!=='night'&&!(qt&&qt.not&&qt.not.includes(q.key)))])if(q)o.push(['CALENDAR',q.box[0]-6,-q.box[3]-6,q.box[2]+6,-q.box[1]+6]);
 for(const h of L.hands)if((h.x||h.y)&&'QBPT'.includes(h.turn)){const r=36;o.push([h.turn==='T'?'CALENDAR':h.turn!=='Q'?'BATTERY_STATUS':'ALARM',h.x-r,-h.y-r,h.x+r,-h.y+r])}return o};
// Taking the surround off: how far from the middle the picture is cut. First without the outer metal, then the dial alone; both in dial units.
// A watch whose second cut would look like the first has only the dial.
const LUXR={'r-sub':[217.5,150],'r-gmt':[217.5,150],'r-sea':[217.5,150],'r-ym':[218,150],'r-dayt':[220.5,152.5],'r-exp2':[178,157],'r-dj':[174],'r-dd':[174],'r-sky':[174],'r-land':[174],'r-op':[186.5],'r-exp':[186.5],'r-air':[186.5],'r-mil':[186.5],
 'o-smp':[210.5,158.5],'o-speed':[221.5,174.5],'o-aqua':[188.5],'p-naut':[182,161],'p-aqn':[182,161],'p-perp':[188.5],'a-ro':[174],'v-ov':[184.5,164.5],'v-pat':[198.5],'a-open':[174],'k-any':[200.5],'l-one':[190.5],'c-bal':[187],'i-por':[208,189.5],'i-pil':[200.5],'b-nav':[208.5,186.5],'t-lum':[187],'x-diver':[217.5,152.5]};
// A case that reaches into its own dial leaves a piece of itself there when it is taken off. These have a dial without it, and face.bare asks for that one.
// It is cut a hair closer, so that not even the shine of the metal's edge is left around it.
const LUXB={'c-bal':[185,'בלי הכתר']};
// every way to cut a watch: [where, its name, bare]
const luxCuts=id=>[[0,'שעון מלא',0],...(LUXR[id]||[]).map((r,i,l)=>[r,i<l.length-1?'בלי המתכת':'רק הלוח',0]),...(LUXB[id]?[[...LUXB[id],1]]:[])];
const luxBare=f=>!!(f.bare&&f.cut&&LUXB[f.d]);
const luxZoom=f=>f.cut?225/f.cut:1;
const LUX=LUXD.map(d=>({id:d.id,n:d.n,g:'lux',mk:d.mk,x:luxPasses,p:d.p.map(p=>[p.n,{...p.c,lx:p}])}));
