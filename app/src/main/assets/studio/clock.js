// The digital time on a watch with hands, made to look as if the watch had left the factory with it. It takes the place of the small print
// under the hands (quiet.js: the bare piece of dial that belongs there), or moves into windows the dial already has, and it is made of what
// that very watch is made of: its print, its date wheel, its metal, its lume. The hands and their shadows pass over it.
DATA.time={t:'10:08',i:'alarm',en:'TIME',he:'שעה דיגיטלית',src:'live'};
FORMS.time=['tprint','twin','tmetal','tlcd'];
Object.assign(FORMN,{tprint:'הדפס',twin:'חלון',tmetal:'מתכת',tlcd:'צג'});
Object.assign(BOX,{tprint:[36,13],twin:[45,18],tmetal:[38,14],tlcd:[43,18]});
// Where the time sits, from the middle of the dial: x, y, size. Then, for a dial that has windows of its own: their middles, width, height, and what they stop showing.
const SEAT={'v-pat':[0,-62,.9],'k-any':[0,-58,.92],'a-open':[0,112,.84],'r-sub':[0,70],'r-gmt':[0,69],'r-sea':[0,71],'r-ym':[0,69],'r-exp2':[0,70],'r-dayt':[0,-42,.92],'r-dj':[0,72],'r-dd':[0,64],'r-op':[0,77],'r-exp':[0,68],'r-air':[0,80],'r-mil':[0,87],'r-land':[0,72],'r-sky':[0,46,.86],
 'o-speed':[0,-40,.92],'o-smp':[0,58],'o-aqua':[0,76],'p-naut':[0,70],'p-aqn':[0,64],'a-ro':[0,70],'v-ov':[0,70],'c-bal':[0,52],'i-por':[-92,-3,.9],'i-pil':[0,76],'b-nav':[0,-37,.86],'t-lum':[0,38,.9],'x-diver':[0,58],
 sweep:[0,96,1.25],porcelain:[0,96,1.25],satellite:[0,96,1.25],wander:[0,96,1.25],thread:[0,92,1.2],jump:[0,38,1.3],'f-equator':[0,60],
 'l-one':[64,-93,1,{x:[-18,18],w:32,h:36,not:['dom']}],'p-perp':[0,-85,1,{x:[-24,24],w:38,h:24,not:['dow','mon']}]};
// the digits of each maker, as close as an open typeface comes (the Dial ones: tools/lux/digits.py)
const dial=n=>fn('Dial '+n,500),HOUSEF={r:dial('Mont'),o:dial('Mont'),p:fn('Jost',500),a:dial('Mont'),v:dial('Narrow'),l:dial('Caslon'),c:dial('Garamond'),i:fn('Jost',500),b:dial('Narrow'),t:fn('Jost',500),k:dial('Mont'),x:dial('Mont')};
const WHEELF=dial('Wheel'),LCDF=SKINS.segment.num;
// metals from the light above to the dark below; the second row is for a bright dial, where bright metal would be lost
const METALS={s:[['#ffffff','#d3d6d8','#8d9194','#e9ebec','#a3a7aa'],['#8d9195','#4f5357','#202326','#63676b','#303336']],g:[['#fff3cf','#e6c680','#a87f39','#f3dca2','#bd934a'],['#a87c34','#74501a','#3f2a08','#875f22','#563a0e']],
 r:[['#ffe9dc','#e2b598','#a06d50','#f0cdb6','#b98468'],['#a66f4f','#75472d','#432416','#8a563b','#573120']],b:[['#8fb6ff','#4a7fe0','#1f4ea8','#6c9cf0','#2c5fc0'],['#2f62bd','#134293','#07265c','#1f51a8','#0c3377']],k:[['#b8bcc2','#80858b','#464a50','#9ba0a6','#5f6369'],['#4a4d53','#1f2125','#08090b','#34373c','#141518']]};
const hasHands=f=>kindOf(BY[f.d])==='h',timeOf=f=>f.parts.find(p=>p.k==='time');
const seatOf=f=>{const s=SEAT[f.d],z=luxZoom(f);return s?{x:225+s[0]*z,y:225+s[1]*z,s:(s[2]||1)*z,in:s[3],z}:null};
const seated=(f,p)=>{const s=seatOf(f);return !!s&&Math.hypot(p.x-s.x,p.y-s.y)<6*s.z&&Math.abs(p.s/s.s-1)<.35};
// what leaves the dial for the time: the small print it stands on, and what was shown in the windows it took
const quietOf=(f,L)=>{const p=timeOf(f);if(!p)return null;const z=luxZoom(f),b=QUIET.box[L.dir.split('/').pop().slice(0,-1)],s=seatOf(f),[w,h]=partBox(p).map(v=>v/z),x=(p.x-225)/z,y=(p.y-225)/z,on=b&&x+w>b[0]+6&&x-w<b[2]-6&&y+h>b[1]+4&&y-h<b[3]-4,not=s&&s.in&&seated(f,p)?s.in.not:null;return on||not?{src:on?L.dir+'/quiet.webp':'',b,not}:null};
// one tilt of the bare piece
const lbare=(q,i,op=1)=>!q||!q.src||op<=0?'':`<svg x="${q.b[0]}" y="${q.b[1]}" width="${q.b[2]-q.b[0]}" height="${q.b[3]-q.b[1]}" viewBox="0 ${i} 1 1" preserveAspectRatio="none"${op<1?` opacity="${op.toFixed(3)}"`:''}><image href="${q.src}" width="1" height="5" preserveAspectRatio="none"/></svg>`;

/* ---------- drawing ---------- */
const TH=22; // height of a digit
// middles of the four digits. The colon is two dots at the height of the digits: typefaces hang theirs too low.
const timeLay=(ft,h,gap=.02)=>{const z=h/met(ft).h,w=adv(ft,0).max*z+h*gap,c=h*.36;return {z,w,c,W:4*w+c,x:[-1.5*w-c/2,-.5*w-c/2,.5*w+c/2,1.5*w+c/2]}};
// on a dial with two windows: a pair of digits in the middle of each, as tall as the window lets them be
const lay=(K,ft,h,gap)=>{if(!K.in)return {...timeLay(ft,h,gap),h};const a=timeLay(ft,h,gap),k=Math.min(1,(K.in.w-7)/(2*a.w)),L=k<1?timeLay(ft,h*k,gap):a;return {...L,h:h*k,x:K.in.x.flatMap(c=>[c-L.w/2,c+L.w/2])}};
const DKEY=[['h1',3],['h2',10],['m1',6],['m2',10]];
// each digit by itself, so that the watch can change it
const four=(x,draw)=>{const now=HH+MM;if(REC){DKEY.forEach(([key,n],i)=>REC.vals.push({key,n,draw:v=>g(x[i],0,draw(String(v)))}));return ''}return x.map((q,i)=>g(q,0,draw(now[i]))).join('')};
const dots=(h,c,o='')=>`<circle cy="${F2(-h*.19)}" r="${F2(h*.075)}" fill="${c}" ${o}/><circle cy="${F2(h*.19)}" r="${F2(h*.075)}" fill="${c}" ${o}/>`;
// a metal edge around an opening, and the opening itself with the shadow its upper edge throws in
const opening=(w,h,r,m,fill,e=1.7)=>{const [u,d]=lin([[m[0],0],[m[2],.3],[m[3],.5],[m[2],.72],[m[1],1]],0,0,1,1),[v,k]=lin([['#000000',0],['#000000',1]],0,0,0,1),i=uid();
 return `${d}<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".2" stop-color="#000" stop-opacity=".12"/><stop offset=".42" stop-color="#000" stop-opacity="0"/></linearGradient>`+g(.5,1.1,rrect(w+2*e,h+2*e,r+e,'#000000','opacity=".28"'))+rrect(w+2*e,h+2*e,r+e,u)+rrect(w+.8,h+.8,r+.4,'#000000','opacity=".45"')+rrect(w,h,r,fill)+rrect(w,h,r,`url(#${i})`)};
const TIMES={
 // printed like the rest of the dial
 tprint:(K)=>{const L=lay(K,K.ft,TH,.04),x=L.x,c=K.col||(K.in?K.wheel[1]:K.ink);return (K.in?'':dots(TH,c))+four(x,v=>T(v,0,0,F2(L.z),c,K.ft,{num:1,ls:0}))},
 // an opening in the dial with a wheel behind it, like the date
 twin:(K)=>{const h=K.in?TH:19,L=lay(K,K.wf,h,.06),x=L.x,c=K.col||K.wheel[1];return (K.in?'':opening(L.W+10,30,1.6,K.metal,K.wheel[0])+dots(h,c))+four(x,v=>T(v,0,0,F2(L.z),c,K.wf,{num:1,ls:0}))},
 // cut from the metal of the hands and set on the dial
 tmetal:(K)=>{const ft=K.ft,L=lay(K,ft,TH+1,.07),x=L.x,m=K.metal,one=(s,k)=>{const i=uid(),b=uid(),h=TH/2;return `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="${-h*.35}" y1="${-h}" x2="${h*.35}" y2="${h}">${[[m[0],0],[m[1],.4],[m[2],.52],[m[3],.64],[m[4],1]].map(([c,o])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient><filter id="${b}" filterUnits="userSpaceOnUse" x="-20" y="-24" width="40" height="48"><feGaussianBlur stdDeviation=".8"/></filter>`+g(.9,1.7,s('#000000',`filter="url(#${b})" opacity=".55"`))+g(0,.45,s(k?'#000000':m[4],'opacity=".6"'))+s(`url(#${i})`,`stroke="${m[0]}" stroke-width=".35" stroke-opacity=".7"`)};
  return (K.in?'':one((c,o)=>`<g ${o}>${dots(TH*1.1,c)}</g>`))+four(x,v=>one((c,o)=>T(v,0,0,F2(L.z),c,ft,{num:1,ls:0,x:o})))},
 // dark glass with lit segments
 tlcd:(K)=>{const h=20,L=lay(K,LCDF,h,.1),x=L.x,c=K.col||K.lit,w=L.W+12,seg=(v,q,o='')=>T(v,0,0,F2(L.z),q,LCDF,{num:1,ls:0,x:o}),i=uid(),glass=(w,h,at=0)=>g(at,0,`<linearGradient id="${i}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/></linearGradient>`+rrect(w,h,2,`url(#${i})`));
  const back=K.in?K.in.x.map(q=>rrect(K.in.w,K.in.h,1,'#07090b').replace('<rect','<rect transform="translate('+q+' 0)"')).join(''):opening(w,30,2.4,K.metal,'#07090b');return back+x.map(q=>g(q,0,seg('8',c,'opacity=".09"'))).join('')+(K.in?'':dots(h,c)+glass(w,30))+four(x,v=>seg(v,c))}};
// in the dark only the lume is left: thin digits, and a hair of the frame where there was one
const timeNight=(form,K)=>{const ft=form==='tlcd'?LCDF:form==='twin'?K.wf:K.ft,h=form==='tlcd'?20:form==='twin'&&!K.in?19:TH,L=lay(K,ft,h,form==='tlcd'?.1:.05),x=L.x,c=K.col&&lumOf(K.col)>70?K.col:K.lume;
 return (K.in?'':dots(h,c)+(form==='twin'||form==='tlcd'?rrect(L.W+11,30,2.4,'none',`stroke="${c}" stroke-width=".8" opacity=".32"`):''))+four(x,v=>T(v,0,0,F2(L.z),c,ft,{num:1,ls:0}))};
const shades=c=>['#ffffff','#ffffff','#000000','#ffffff','#000000'].map((q,i)=>mix(c,q,[.6,.18,.35,.4,.22][i]));
const timeSVG=(f,p,C)=>{const L=C.lx,col=p.col&&p.col!=='auto'?p.col:'';let K,nt=0;
 if(L){const [tone,lume,ground,ink]=QUIET.tone[L.dir.split('/').pop()]||['s','#b4defc'],day=palDay(f),s=seatOf(f),wins=!!(s&&s.in&&seated(f,p)),pale=lumOf(day.ink)<120;nt=C.nt||0;
  K={ft:HOUSEF[f.d[0]]||HOUSEF.x,wf:WHEELF,ink:day.ink,lume,metal:col?shades(col):METALS[tone][wins||pale?1:0],wheel:wins?['#f2f0ea','#141414']:ground?[ground,ink]:f.d[0]==='r'||pale?['#eaebe6','#111111']:['#141618','#eef1ee'],lit:tone==='g'?'#ffe3ad':tone==='r'?'#ffd9c2':'#dff2f6',in:wins?s.in:null}}
 else{nt=C.dk?1:0;const P=partPal(f,{...p,col:'auto'},C),S=SKINS[p.skin||'meridian'],dark=lumOf(isHex(P.ink)?P.ink:'#ffffff')>120,font=S.num.ff.startsWith('DSEG')?S.lab:S.num,num=font.ff.includes('Marcellus')?dial('Garamond'):font,own=P.m1&&P.m2&&P.m1!==P.ink?(dark?P.m1:mix(P.m1,'#000000',.45)):'';K={ft:num,wf:num,ink:P.ink,lume:P.ink,metal:col?shades(col):own?shades(own):METALS.s[dark?0:1],wheel:dark?['#f1f0eb','#121212']:['#16171a','#f4f3ef'],lit:isHex(P.a)&&lumOf(P.a)>90?P.a:'#dff2f6',in:null}}
 K.col=col;const day=nt<1?TIMES[p.f](K):'';if(!nt)return day;const dark=timeNight(p.f,K);return nt>=1?dark:`<g opacity="${F2(1-nt)}">${day}</g><g opacity="${F2(nt)}">${dark}</g>`};
const palDay=f=>BY[f.d].p[f.pal][1];

/* ---------- adding ---------- */
// One time on a watch: asked for again it only changes its look. On a dial it goes to its seat, elsewhere it finds a place like every part.
const putTime=(f,form,col)=>{let p=timeOf(f);if(p){p.f=form;return p}const s=seatOf(f);if(s){p=addIds(BY[f.d],[{k:'time',f:form,x:s.x,y:s.y,s:s.s}])[0];if(!BY[f.d].sk)p.skin=SKINFOR[f.d]||'meridian';f.parts.push(p)}else p=addPart(f,'time',form).p;if(col)p.col=col;return p};
// taking the surround off makes the dial larger, and the time stays on its spot
const zoomTime=(f,cut,bare)=>{const p=timeOf(f),a=luxZoom(f);f.cut=cut;if(bare)f.bare=1;else delete f.bare;const k=luxZoom(f)/a;if(p&&k!==1){p.x=225+(p.x-225)*k;p.y=225+(p.y-225)*k;p.s*=k}};

/* ---------- one choice for every watch with hands ---------- */
// S.hands: {f, col}. These tell the hour in digits as they are.
const TELLS=new Set(['jump','satellite','wander','f-quarter']);
const EVERY={
 same:p=>!!S.hands&&(!p||S.hands.f===p.f&&(S.hands.col||'auto')===(p.col||'auto')),
 set(p){S.hands=p?{f:p.f,col:p.col||'auto'}:null;save();DECK.remark()},
 dress(f){if(S.hands&&hasHands(f)&&!TELLS.has(f.d)&&!timeOf(f))putTime(f,S.hands.f,S.hands.col);return f}};
// The pictures in the deck were made without it: the time is laid over them. Where the hands pass over it, or it took a window, the whole watch is drawn.
const timeMark=f=>{const p=timeOf(f);if(!p)return '';setCanvas(WATCH);const C=palOf(f),q=C.qt;if(C.lx&&(p.y<245||q&&q.not))return faceSVG(f,{cls:'ontop'});
 return `<svg class="ontop" viewBox="0 0 450 450" direction="ltr" aria-hidden="true"><defs>${SOFT}</defs>${q&&q.src?g(225,225,lbare(q,2)):''}${partSVG(f,p,C)}</svg>`};
// a slice of this very watch with the time in it, so that the choice is made on the real dial. Without a form: the same place as it came
const timePic=(f,form)=>{const q=structuredClone(f);setCanvas(WATCH);const p=putTime(q,form||(timeOf(q)||{f:'tprint'}).f),w=62*p.s;if(!form)q.parts=q.parts.filter(x=>x!==p);return faceSVG(q,{canvas:WATCH,cls:'slice'}).replace('viewBox="0 0 450 450"',`viewBox="${F2(p.x-w)} ${F2(p.y-w*.8)} ${F2(2*w)} ${F2(1.6*w)}"`)};
