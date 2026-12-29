// A digital watch made from nothing. Its name says what it is made of: dig~style~font~layout~ground~rim,
// so everything that knows a design by its name (the preview, the parts, the motions, the export) knows these too.
// The styles are the ones of the ready designs (arts.js), drawn with the letters and in the places chosen here.
const DIGI=(()=>{
 const FO=Object.fromEntries([
  ['outfit','Outfit',800],['outfit3','Outfit',300],['flex','Google Sans Flex',900,"font-variation-settings:'ROND' 100"],['unbounded','Unbounded',900],['chango','Chango'],['bagel','Bagel Fat One'],['climate','Climate Crisis'],['dela','Dela Gothic One'],['mono1','Rubik Mono One'],['rubik','Rubik',900],['archivo','Archivo',900,'font-stretch:112%'],['savate','Savate',900],['anton','Anton'],['shoulders','Big Shoulders',900,"font-variation-settings:'opsz' 72"],['oswald','Oswald',500],['sixcaps','Six Caps'],['karantina','Karantina',700],['michroma','Michroma'],['syne','Syne',800],['anybody','Anybody',900,'font-stretch:115%'],['saira','Saira',700],['geist','Geist Mono',500],['doto','Doto',900],['bits','Bitcount Prop Double',500],['dseg','DSEG'],['tilt','Tilt Neon'],['monoton','Monoton'],['poiret','Poiret One'],['jost','Jost',500],['heebo','Heebo',500],['redhat','Red Hat Display',800],['abril','Abril Fatface'],['bodoni','Bodoni Moda',900,"font-variation-settings:'opsz' 28"],['fraunces','Fraunces',800,"font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 144"],['instrument','Instrument Serif'],['gloock','Gloock'],['frank','Frank Ruhl Libre',900],['marcellus','Marcellus']
 ].map(([k,n,w=400,st=''])=>[k,fn(n,w,st)]));
 // the real height of digits that are h high and at most w wide, two of them (or a whole line)
 const fit=(f,h,w,line)=>{const A=adv(f,0);return Math.min(h/met(f).h,w/(line?4*A.max+A[':']:2*A.max))*met(f).h},wide=(f,h)=>2*adv(f,0).max*h/met(f).h;
 const LAY={
  stack:['זה על זה',f=>{const h=fit(f,164,344),d=(h+Math.max(12,h*.12))/2;return [[0,-d,h],[0,d,h]]}],
  row:['בשורה',f=>{const h=fit(f,200,404,1);return [[0,0,h]]}],
  tall:['זה ליד זה',f=>{const h=fit(f,290,196),w=wide(f,h),d=(w+10)/2;return [[-d,0,h],[d,0,h]]}],
  big:['שעה גדולה',f=>{const h=fit(f,220,250),m=h*.42,a=wide(f,h),b=wide(f,m),w=a+14+b;return [[a/2-w/2,0,h],[w/2-b/2,(m-h)/2,m]]}],
  step:['מדרגה',f=>{const h=fit(f,150,250),d=(h+12)/2;return [[-46,-d,h],[46,d,h]]}],
  over:['חופפים',f=>{const h=fit(f,186,300);return [[-26,-h*.36,h],[26,h*.36,h]]}],
  under:['דקות קטנות',f=>{const h=fit(f,214,330),m=h*.36,t=h+16+m;return [[0,(h-t)/2,h],[0,(t-m)/2,m]]}]};
 // the corners stay on the round screen
 const seats={},seat=(k,l)=>{const id=k+l;if(seats[id])return seats[id];const f=FO[k],L=LAY[l][1](f),far=Math.max(...L.map(([x,y,h],i)=>{const w=L.length>1?wide(f,h)/2:(4*adv(f,0).max+adv(f,0)[':'])*h/met(f).h/2;return Math.hypot((Math.abs(x)+w)*.95,(Math.abs(y)+h/2)*.97)})),z=Math.min(1,212/far);const o=L.map(q=>q.map(v=>v*z));return TYPE.has(f)?seats[id]=o:o};
 // takes the place of both() of core.js while a pass of a borrowed style is drawn
 let cur='#000000'; // the ground under the digits: where they lie on each other an edge in its colour keeps them apart
 const own=(k,l)=>(c,o={})=>{const f=FO[k],S=seat(k,l),q={x:o.x,st:o.st,c2:o.c2},e=cur&&l==='over'&&!o.x&&!o.only&&isHex(c)&&{x:`stroke="${cur}" stroke-width="15" stroke-linejoin="round" paint-order="stroke"`};return S.length<2?o.only==='M'?'':X('H:M',0,S[0][1],f,S[0][2],c,q):(o.only==='M'?'':X('H',...S[0].slice(0,2),f,S[0][2],c,{...q,c2:0}))+(o.only==='H'?'':X('M',...S[1].slice(0,2),f,S[1][2],o.c2||c,{...q,...e,c2:0}))};
 const all=(c,o)=>both(null,0,0,c,o),R=()=>F2(DR+1),inDisk=s=>clipT(circ(R(),'#000'),s);
 // [name, design it comes from, its passes when they are not simply those of that design]
 const STY={
  flat:['חלק','',C=>[dg(()=>all(C.ink))]],duo:['שני צבעים','',C=>[dg(()=>all(C.ink,{c2:C.a}))]],line:['קו','',C=>[dg(()=>all('none',{x:`stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"`}))]],
  fade:['מעבר צבע','',C=>[dg(()=>{const [u,d]=lin([C.ink,C.a],0,-150,0,150,'gradientUnits="userSpaceOnUse"');return d+all(u)})]],shade:['צל','',C=>[dg(()=>g(9,10,all(C.a)),{L:.8,nr:1}),dg(()=>all(C.ink))]],
  cut:['נייר חתוך','papercut'],air:['בלון','balloon'],metal:['כרום','chrome'],echo:['הד','echo'],sun:['פסי שקיעה','sunset'],slice:['חיתוך','slice',(C,L)=>[dg(()=>{const T=Math.min(...L.map(q=>q[1]-q[2]/2)),B=Math.max(...L.map(q=>q[1]+q[2]/2)),H=B-T,cs=L.length>1&&Math.abs(L[0][1]-L[1][1])>L[1][2]*.6?[[-1,.17,0],[.17,.36,26],[.36,.68,-20],[.68,.86,24],[.86,2,0]]:[[-1,.3,0],[.3,.52,22],[.52,.74,-18],[.74,2,0]];return cs.map(([a,b,dx],i)=>clipT(`<rect x="-420" y="${F2(T+a*H+1.5)}" width="840" height="${F2((b-a)*H-3)}"/>`,g(F2(dx*VF('cut',i,1)),0,all(i%2?C.a:C.ink)))).join('')})]],block:['בלוק','stack3d'],neon:['ניאון','neon'],dots:['רשת דפוס','halftone'],
  print:['הדפס כפול','',C=>[dg(()=>all(C.a,{only:'H'})),dg(()=>all(C.b,{only:'M'}),{blend:lumOf(C.bg)>120?'multiply':'screen'})]]};
 const seed=n=>{let a=n;return ()=>{a=a*16807%2147483647;return a/2147483647}},full=c=>`<rect x="-240" y="-240" width="480" height="480" fill="${c}"/>`;
 // what is behind the digits, in the colours bg and c2
 const GND={
  plain:['חלק',()=>''],glow:['זוהר',C=>{const [u,d]=rad([[C.c2,0],[mix(C.bg,C.c2,.35),.55],[C.bg,1]]);return d+disk(u)}],lamp:['מנורה',C=>{const [u,d]=rad([[C.c2,0],[mix(C.bg,C.c2,.4),.42],[C.bg,1]],'cx=".28" cy=".2" r=".95"');return d+disk(u)}],
  fade:['מעבר',C=>{const [u,d]=lin([C.bg,C.c2]);return d+disk(u)}],aurora:['עננים',C=>{const i=uid(),m=mix(C.c2,C.a||C.ink,.45);return `<filter id="${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="46"/></filter>`+inDisk(`<g filter="url(#${i})">${g(-120,-110,circ(104,C.c2))}${g(130,20,circ(92,m))}${g(-50,150,circ(98,mix(C.c2,C.bg,.35)))}</g>`)}],
  split:['חצי',C=>inDisk(`<rect x="-240" y="0" width="480" height="240" fill="${C.c2}"/>`)],slant:['אלכסון',C=>inDisk(`<path d="M-240 170L240 -170V240H-240Z" fill="${C.c2}"/>`)],
  rings:['טבעות',C=>[212,172,132,92,52].map((r,i)=>circ(r,i%2?C.bg:C.c2)).join('')],lines:['מעגלים',C=>Array.from({length:14},(_,i)=>circ(F2(18+i*15.6),'none',`stroke="${C.c2}" stroke-width="1.6"`)).join('')],
  rays:['קרניים',C=>inDisk(`<path d="${Array.from({length:16},(_,i)=>`M0 0L${pt(330,i*22.5)}L${pt(330,i*22.5+11.25)}Z`).join('')}" fill="${C.c2}"/>`)],
  bars:['פסים',C=>inDisk(`<path d="${Array.from({length:12},(_,i)=>`M${-230+i*40} -240h20v480h-20z`).join('')}" fill="${C.c2}"/>`)],slash:['אלכסונים',C=>inDisk(rot(38,`<path d="${Array.from({length:19},(_,i)=>`M${-340+i*37} -340h16v680h-16z`).join('')}" fill="${C.c2}"/>`))],
  grid:['רשת',C=>inDisk(`<path d="${Array.from({length:15},(_,i)=>`M${-224+i*32} -240v480M-240 ${-224+i*32}h480`).join('')}" stroke="${C.c2}" stroke-width="1.6" fill="none"/>`)],dots:['נקודות',C=>{let d='';for(let y=-216;y<=216;y+=24)for(let x=-216;x<=216;x+=24)d+=`M${x-3.4} ${y}a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0`;return inDisk(`<path d="${d}" fill="${C.c2}"/>`)}],
  waves:['גלים',C=>inDisk([[-20,34,.4,.22],[46,30,2.1,.48],[108,26,4,.74],[166,18,5.4,1]].map(([y,a,p,k])=>{let q='M-236 240';for(let x=-236;x<=236;x+=8)q+=`L${x} ${F2(y+Math.sin(x/88+p)*a+Math.sin(x/40+p*2)*a*.25)}`;return `<path d="${q}L236 240Z" fill="${mix(C.bg,C.c2,k)}"/>`}).join(''))],
  sun:['שמש',C=>inDisk(g(64,84,circ(128,C.c2)))],moon:['ירח',C=>inDisk(g(70,-66,circ(112,C.c2))+g(32,-92,circ(104,C.bg)))],
  stars:['כוכבים',C=>{const r=seed(77);let s='';for(let i=0;i<120;i++){const a=r()*360,d=Math.sqrt(r())*220,[x,y]=pt(d,a);s+=`<circle cx="${x}" cy="${y}" r="${F2(.7+r()*r()*2.8)}" opacity="${F2(.35+r()*.65)}"/>`}return `<g fill="${C.c2}">${s}</g>`}],
  terrazzo:['טראצו',C=>{const r=seed(19),c=[C.c2,mix(C.c2,C.bg,.45),mix(C.c2,C.ink,.3)];let s='';for(let i=0;i<64;i++){const [x,y]=pt(Math.sqrt((i+.5)/64)*222,i*137.5),n=5+(r()*3|0),z=7+r()*14;s+=`<path d="M${Array.from({length:n},(_,j)=>{const q=pt(z*(.55+r()*.6),j*360/n+r()*20);return F2(+x+ +q[0])+' '+F2(+y+ +q[1])}).join('L')}Z" fill="${c[i%3]}"/>`}return inDisk(s)}],
  relief:['קווי גובה',C=>{let s='';for(let k=1;k<=11;k++){let q='';for(let a=0;a<=360;a+=6){const t=a*RAD,r=k*24*(1+.17*Math.sin(2*t+.8+k*.12)+.09*Math.sin(5*t+k*.3));q+=(a?'L':'M')+F2(46+r*Math.sin(t))+' '+F2(-38-r*Math.cos(t))}s+=`<path d="${q}Z"/>`}return inDisk(`<g fill="none" stroke="${C.c2}" stroke-width="1.7">${s}</g>`)}]};
 // what runs along the edge, in the colours t2 and a
 const RIMS={
  none:['בלי',()=>[]],ticks:['דקות',C=>[bg(()=>ticks(60,205,214,2,C.t2,i=>i%5)+ticks(12,199,214,3.8,C.t2))]],twelve:['שעות',C=>[bg(()=>ticks(12,194,214,5,C.t2))]],pearls:['נקודות',C=>[bg(()=>Array.from({length:12},(_,i)=>g(...pt(206,i*30),circ(i%3?3.4:6,C.t2))).join(''))]],
  hoop:['קו',C=>[bg(()=>circ(211,'none',`stroke="${C.t2}" stroke-width="3"`))]],nums:['מספרים',C=>[bg(()=>Array.from({length:12},(_,i)=>X(String(i*5||60).padStart(2,'0'),...pt(204,i*30),FO.jost,13,C.t2)).join(''))]],
  second:['נקודה רצה',C=>[hand('S',()=>g(0,-206,circ(7,C.a)))]],comet:['שביט',C=>[hand('S',()=>Array.from({length:12},(_,i)=>`<path d="M${pt(206,-(i+1)*6)}A206 206 0 0 1 ${pt(206,-i*6+.4)}" fill="none" stroke="${C.a}" stroke-width="${F2(7-i*.42)}" opacity="${F2(1-i/12)}"/>`).join('')+g(0,-206,circ(5,C.a)))]],
  race:['דקות ונקודה',C=>[bg(()=>ticks(60,205,214,2,C.t2,i=>i%5)+ticks(12,199,214,3.8,C.t2)),hand('S',()=>g(0,-187,circ(5.6,C.a)))]]};
 // palettes that go with every style: ground, digits, and three more for the styles that need them
 const PAL=[['Night','#0b0c10','#f4f4f2','#ff5a36','#4aa8ff','#8b8d94'],['Bone','#efe8da','#191613','#d8401f','#1d53b5','#f4b21c'],['Cobalt','#1238d6','#ffffff','#ffe03a','#7ec8ff','#0b1f6b'],['Oxblood','#5a0f16','#ffe9dc','#ff8a65','#f4b21c','#2a0709'],['Pine','#0e2a20','#d9f7d2','#ff9d6e','#6cc79a','#06150f'],['Lemon','#ffdf2b','#141414','#e8321e','#1238d6','#ffffff'],['Orchid','#2a1452','#ffe9a8','#f58fc0','#a04fc4','#58298f'],['Reef','#0e5a63','#ffe3b0','#ff6b4a','#7fcfb8','#1c8a8a'],['Peach','#ffd3c2','#4a1016','#e5472d','#7a1350','#fff4ea'],['Mint','#c8efdd','#0c3a2d','#0f7a60','#e5472d','#ffffff'],['Steel','#2c2e32','#f0f0f0','#ff8a4a','#8fb7d6','#151619'],['Lilac','#dcd3f2','#221a3a','#6b3df0','#ff5c9e','#ffffff'],['Terra','#b34a2c','#ffeedd','#ffc27a','#5e1b0c','#6b2513'],['Sky','#bfe0ff','#0f2a8a','#e5482c','#3a5cff','#ffffff']];
 const S0='flat',ID=(s,f,l,b,r)=>['dig',s,f,l,b,r].join('~'),split=id=>{const [,s,f,l,b,r]=id.split('~');return {s:STY[s]?s:S0,f:FO[f]?f:'outfit',l:LAY[l]?l:'stack',b:GND[b]?b:'plain',r:RIMS[r]?r:'none'}};
 const art=id=>{const {s,f,l,b,r}=split(id),as=STY[s][1],B=as&&BY[as],draw=own(f,l),wear=(q,C)=>(...a)=>{const k=OWN;OWN=(_,__,___,c,o)=>draw(c,o);cur=STY[s][1]?'':C.bg;try{return q(...a)}finally{OWN=k}};
  const fill=([n,C])=>[n,{...C,c2:C.c2||mix(C.bg,isHex(C.a)?C.a:C.ink,.38),t2:C.t2||mix(C.bg,C.ink,.62)}],p=[...(B?B.p:[]),...(s==='metal'?[]:PAL.map(([n,...c])=>P(n,...c)))].map(fill);
  return {id,n:'דיגיטלי',g:'art',own:1,dig:1,as:as||'',p,pp:B?B.p.length:0,rn:{c2:'דוגמה',t2:'שוליים'},x(C){const base=STY[s][2]?STY[s][2](C,seat(f,l)):B.x(C),mine=base.filter((q,i)=>!(!STY[s][2]&&q.t==='bg'&&i===0)).map(q=>({...q,...(q.s?{s:wear(q.s,C)}:{}),...(q.holes?{holes:wear(q.holes,C)}:{})}));
   return [bg(()=>disk(s==='cut'?C.c:C.bg)+(C.dk||s==='cut'?'':GND[b][1](C))),...(s==='cut'?[]:RIMS[r][1](C)),...mine,...(s==='cut'?RIMS[r][1](C):[])]}}};
 const change=(id,o)=>{const q={...split(id),...o};return ID(q.s,q.f,q.l,q.b,q.r)};
 const surprise=(rnd=Math.random)=>{const one=o=>{const k=Object.keys(o);return k[rnd()*k.length|0]},s=one(STY),big=['chango','bagel','climate','dela','mono1','rubik','unbounded','flex','savate','archivo','anton','outfit','shoulders'],heavy=['cut','air','metal','echo','sun','slice','dots','block'].includes(s);
  return ID(s,heavy?big[rnd()*big.length|0]:one(FO),one(LAY),rnd()<.3?'plain':one(GND),rnd()<.4?'none':one(RIMS))};
 const show=(f,l,c)=>own(f,l)(c);
 return {FO,LAY,STY,GND,RIMS,PAL,split,change,art,surprise,show,START:ID('flat','outfit','stack','plain','none'),is:id=>typeof id==='string'&&id.startsWith('dig~')}})();
