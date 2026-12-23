// Parts: everything that is not the clock itself. Each part is a data source in a form (gauge, card, pill…),
// drawn at (0,0) by one of ten skins. Live texts and meters go through live() and prog(), so the export can
// lift them out of the picture and let the watch draw them.
Object.assign(DATA,{
 any:{t:'···',v:50,m:100,i:'spark',en:'ANY APP',he:'לבחירה בשעון',src:'slot'},
 app:{t:'',i:'spark',en:'APP',he:'אפליקציה לבחירה',src:'slot',btn:1},
 calendar:{t:'',i:'calendar',en:'CALENDAR',he:'יומן',src:'btn'},pulse:{t:'',i:'heart',en:'HEART',he:'מדידת דופק',src:'btn'},
 clock:{t:'',i:'alarm',en:'ALARM',he:'שעון מעורר',src:'btn'},sec:{t:'36',i:'timer',en:'SECONDS',he:'שניות',src:'live'},date:{t:'',i:'calendar',en:'DATE',he:'תאריך',src:'live'}});
DATA.weather.hi=27;DATA.weather.lo=18;
let REC=null;
const TOK={battery:()=>DATA.battery.v+'%',batteryn:()=>''+DATA.battery.v,steps:()=>DATA.steps.v.toLocaleString('en-US'),stepsk:()=>(Math.floor(DATA.steps.v/100)/10).toFixed(1)+'K',stepsn:()=>''+DATA.steps.v,
 heart:()=>''+DATA.heart.v,weather:()=>DATA.weather.v+'°',weathern:()=>''+DATA.weather.v,whi:()=>DATA.weather.hi+'°',wlo:()=>DATA.weather.lo+'°',rain:()=>DATA.rain.v+'%',rainn:()=>''+DATA.rain.v,uv:()=>''+DATA.uv.v,bell:()=>''+DATA.bell.v,moon:()=>Math.round((1-Math.cos(DATA.moon.v/28*2*Math.PI))*50)+'%',moonn:()=>''+Math.round((1-Math.cos(DATA.moon.v/28*2*Math.PI))*50),
 sec:()=>SS,d:()=>DATE().d,n:()=>DATE().n,line:()=>{const D=DATE();return `${D.d} ${D.n} ${D.ms}`}};
const tokText=k=>k.startsWith('slot:')?DATA[k.slice(5)].t:k.startsWith('title:')?(he()?DATA[k.slice(6)].lh:DATA[k.slice(6)].l)||nm(k.slice(6)):TOK[k]();
const TOKMAX={battery:'100%',batteryn:'100',steps:'28,888',stepsk:'28.8K',stepsn:'28888',heart:'188',weather:'-28°',weathern:'28',whi:'28°',wlo:'28°',rain:'100%',rainn:'100',uv:'11',bell:'88',moon:'100%',moonn:'100',sec:'88',n:'28'};
// Shortens a text to the room it has, the way the watch does.
const trimT=(s,z,f,o)=>{if(!o.max)return s;MCV=MCV||document.createElement('canvas').getContext('2d');MCV.font=`${f.w} 100px ${f.ff}`;const w=t=>MCV.measureText(t).width*z/100+t.length*(o.ls??f.ls??0)*z;if(w(s)<=o.max+1)return s;while(s.length>1&&w(s+'…')>o.max)s=s.slice(0,-1);return s.trimEnd()+'…'};
const live=(k,x,y,z,c,f,o={})=>{if(REC){REC.texts.push({k,x,y,z,c,f,a:o.a||'middle',ls:o.ls??f.ls??0,max:o.max});return ''}const s=trimT(tokText(k),z,f,o);return T(s,x,y,z,c,f,{num:!/[\u0590-\u05ff]/.test(s),...o})};
const prog=(d,draw,x=0,y=0)=>{if(REC){REC.progs.push({d,draw,x,y});return ''}return g(x,y,draw(pc(d)))};
const WX=[['sun',[1]],['partly',[6,3]],['cloud',[2,4,12]],['rain',[5,7,8,10,11,13,14,15]]];
const adaptPal=(under,ink,a)=>{const far=(x,y)=>Math.abs(lumOf(x)-lumOf(y));return {bg:under,ink,a,b:a,sf:mix(under,ink,.13),tr:mix(under,ink,.3),mut:mix(ink,under,.22),on:far(a,under)>90?under:lumOf(a)>140?'#141414':'#ffffff',one:1,m1:ink,m2:mix(ink,under,.22),ms:null,lume:ink}};

function kit(id,C0){
 const S=SKINS[id];
 // Skins with dark parts on a bright dial flip ink inside a surface.
 const IN=C0.inv?{...C0,ink:mix(C0.bg,'#ffffff',id==='velocity'?.92:.1),a:C0.bg,mut:mix(C0.bg,'#888888',.35),tr:'#4a4a4a',on:'#111111'}:C0;
 const tn=(d,C)=>{const t=S.tint&&!C.one&&S.tint[d];return t?{...C,a:C.dk?mix(t,'#000000',.22):t,on:'#0a0a0a'}:C};
 const seg=id==='segment',meter=METER[S.meter],bar=BAR[S.meter];
 const LAB=(s,x,y,z,c,o={})=>T(s,x,y,z,c,S.lab,o);
 // Live number in the skin's digits. LCD digits have no letters or units, so units become a small static sign.
 const NUM=(k,x,y,z,c,o={})=>{if(k.startsWith('slot:'))return live(k,x,y,z*.9,c,seg?S.lab:S.num,o);
  if(!seg)return live(k,x,y,z,c,S.num,o);const q=z*.74,kk=TOK[k+'n']?k+'n':k==='stepsk'?'stepsn':k,m=TOKMAX[kk]||'88',zz=kk==='stepsn'&&k==='stepsk'?q*.72:q,deg=k==='weather';
  return (S.ghost?T(m.replace(/\d/g,'8'),x,y,zz,C0.tr,S.num,{num:1,a:o.a}):'')+live(kk,x,y,zz,c,S.num,o)+(deg?T('°',o.a==='start'?x+q*1.75:x+q*.95,y-z*.1,z*.7,c,S.lab,{num:1,a:'start'}):'')};
 const I=(d,x,y,z,c)=>{if(REC&&DATA[d].src==='slot'){REC.icons.push({x,y,z,c});return ''}if(d==='weather'){if(REC){REC.wx.push({x,y,z,c,fam:S.icon});return ''}return ico(S.icon,'partly',x,y,z,c)}return ico(S.icon,DATA[d].i,x,y,z,c)};
 const slot=d=>DATA[d].src==='slot',tk=d=>slot(d)?'slot:'+d:d,tks=d=>d==='steps'?'stepsk':tk(d);
 const fit=(k,max,z)=>{const s=TOKMAX[k]||tokText(k);return Math.min(z,max/(s.length*.58))};
 const K={id,S,C:C0,LAB,
  round(d){const C=tn(d,IN);return S.disc(46,C,d)+I(d,0,-16,27,C.a)+NUM(tks(d),0,16,fit(tks(d),68,30),C.ink)},
  gauge(d){const C=tn(d,C0),k=tks(d),z=fit(k,60,34);
   if(id==='atelier'||id==='velocity'){const c=tn(d,IN);return S.disc(48,c,d)+prog(d,p=>meter(37,-125,125,p,8,c))+NUM(k,0,30,17,c.ink)}
   return (id==='glass'?S.disc(49,C,d):'')+prog(d,p=>meter(id==='glass'?39:42,-132,132,p,8,C))+NUM(k,0,-1,id==='glass'?z*.86:z,C.ink)+I(d,0,id==='glass'?28:35,21,C.a)},
  btn(d){const C=tn(d,IN),c={...C,sf:C.a};return (id==='atelier'?S.disc(38,C0,d):id==='glass'?S.disc(38,C0,d):seg?S.disc(38,C,d):id==='blocks'?circ(38,mix(C.sf,C.a,.24)):id==='velocity'?S.disc(38,C0,d)+circ(32,C.a):S.disc(38,c,d))+I(d,0,0,36,id==='atelier'||id==='glass'||id==='blocks'?C.a:seg?C.ink:id==='velocity'&&C0.inv?C0.ink:C.on)},
  pill(d){const C=tn(d,IN),k=tk(d),w=PILLW(d);return S.panel(w,54,C)+I(d,-w/2+31,0,29,C.a)+NUM(k,20,0,30,C.ink)},
  mini(d){const C=tn(d,C0),k=tks(d);return I(d,-28,0,24,C.a)+NUM(k,-10,0,26,C.ink,{a:'start'})},
  text(d){const C=tn(d,C0);return I(d,-92,0,22,C.a)+live('title:'+d,-76,0,18,C.ink,S.lab,{a:'start',max:106})+live('slot:'+d,104,0,17,C.mut,S.lab,{a:'end',max:68})},
  bar(d){const C=tn(d,C0);return prog(d,p=>bar(190,p,id==='matrix'?14:seg?20:12,C))},
  ring(d){const C=tn(d,C0);return prog(d,p=>meter===METER.needle?METER.thin(204,-150,150,p,12,C):(S.meter==='redline'?METER.solid:meter)(204,-150,150,p,13,C))},
  card(d){const w=296,C=tn(d,IN),L=-w/2+22,R=w/2-22,s=S.panel(w,96,C);
   if(d==='weather')return s+I(d,L+20,0,46,C.a)+NUM('weather',L+58,0,44,C.ink,{a:'start'})+NUM('whi',R,-17,26,C.ink,{a:'end'})+NUM('wlo',R,18,24,C.mut,{a:'end'});
   if(slot(d))return s+(seg?'':`<rect x="${L}" y="-28" width="5" height="56" rx="2.500" fill="${C.a}"/>`)+live('title:'+d,L+18,-15,25,C.ink,S.lab,{a:'start',max:230})+live('slot:'+d,L+18,17,20,C.mut,S.lab,{a:'start',max:230});
   return s+I(d,L+13,-17,28,C.a)+NUM(tk(d),L+36,-17,36,C.ink,{a:'start'})+LAB(nm(d),R,-15,17,C.mut,{a:'end'})+prog(d,p=>bar(w-44,p,id==='matrix'?11:id==='bloom'?14:12,C),0,25)},
  dial(d){const C=tn(d,IN),r=66,k=tks(d);
   if(id==='atelier'||id==='velocity')return S.disc(r,C,d)+prog(d,p=>meter(r-15,-135,135,p,10,C))+I(d,0,-24,17,C.mut)+NUM(k,0,42,20,C.ink);
   return S.disc(r,C,d)+prog(d,p=>meter(r-13,-140,140,p,id==='bloom'?9:8,C))+I(d,0,-20,24,C.a)+NUM(k,0,10,fit(k,74,34),C.ink)+LAB(nm(d),0,37,13,C.mut)},
  // A meter that hugs the rim; its corner follows where the part is placed.
  arc(d,p0){const C=tn(d,C0),[mid]=ARCMID(p0),up=Math.cos(mid*RAD)>0,R=206,m=S.meter==='needle'?'thin':S.meter==='redline'?'solid':S.meter;const s=up===Math.sin(mid*RAD)>0?[mid-26,mid+20]:[mid+26,mid-20];const [ix,iy]=pt(R-3,s[1]+Math.sign(s[1]-s[0])*7);
   return prog(d,p=>METER[m](R,s[0],s[1],p,id==='stack'?12:9,C))+I(d,ix,iy,20,C.a)},
  week(){const C=IN,w=DATE().w,at=(x,i,on)=>LAB(x,(he()?-1:1)*(-108+i*36),0,19,on?(id==='matrix'?'#ffffff':C.on):C.mut),mark=i=>g((he()?-1:1)*(-108+i*36),0,id==='bloom'?shape('Cookie7Sided',38,C.a):seg||id==='meridian'?rrect(30,30,seg?3:15,C.a):circ(16,id==='matrix'?C.b:C.a))+at(w[i],i,1);
   if(REC){REC.vals.push({key:'dow',n:7,draw:mark});return S.panel(268,44,C)+w.map((x,i)=>at(x,i)).join('')}
   return S.panel(268,44,C)+w.map((x,i)=>i===DATE().i?'':at(x,i)).join('')+mark(DATE().i)},
  date0(){return live('line',0,0,24,C0.mut===undefined?C0.ink:mix(C0.mut.slice(0,7),C0.ink,.35),S.lab)},
  date1(){const c=IN;return S.panel(98,48,c)+live('d',-20,0,17,c.b===c.ink?c.mut:c.b,S.lab)+NUM('n',26,0,25,c.ink)},
  date2(){return NUM('n',0,8,54,C0.ink)+live('d',0,-31,18,C0.b,S.lab)},
  date3(){const w=C0.ink==='#eef3fb';return PAN.frame(48,38,{...C0,m1:C0.m1||C0.ink,m2:C0.m2||C0.mut,sf:w?'#f4f6fa':C0.sf})+live('n',0,0,24,w?'#0b1a31':C0.ink,S.num)},
  curve(){return REC?(REC.curve={r:204,z:22,c:C0.ink,f:S.lab},''):curve(TOK.line(),204,0,22,C0.ink,S.lab,0)},
  moon(){const C=IN,lit=seg?C.ink:id==='atelier'?'#e9d3a0':C0.lume||C.b;const draw=k=>{const i=uid(),p=k/28,r=31,a=Math.cos(p*2*Math.PI)*r,wax=p<.5;return `<clipPath id="${i}"><circle r="${r}"/></clipPath><g clip-path="url(#${i})">${circ(r,mix(C.tr.slice(0,7),'#000000',.3))}<path d="M0 ${-r}A${r} ${r} 0 0 ${wax?1:0} 0 ${r}A${F2(Math.abs(a))} ${r} 0 0 ${(a>0)===wax?0:1} 0 ${-r}Z" fill="${lit}"/>${[[-14,-10,6],[-2,8,8],[-20,12,4],[6,-14,4]].map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#0002"/>`).join('')}</g>`};
   if(REC){REC.vals.push({key:'moon',n:28,draw});return S.disc(44,C,'moon')}return S.disc(44,C,'moon')+draw(DATA.moon.v)},
  sec(){const z=36;return seg?T('88',0,0,z*.62,C0.tr,S.num,{num:1})+live('sec',0,0,z*.62,C0.ink,S.num):live('sec',0,0,z,C0.a,S.num)},
  hands(st){return hands(st,C0)}
 };
 return K;
}
const PILLW=d=>d==='steps'?152:d==='battery'||d==='rain'||d==='moon'?134:DATA[d].src==='slot'?146:122;
const ARCMID=p=>{const a=p?((Math.atan2(p.x-225,225-p.y)/RAD)+360)%360:45;return [Math.round(a/15)*15%360]};
// half width and half height of each form, for snapping, spacing and hit tests
const BOX={round:[47,47],gauge:[50,50],btn:[39,39],mini:[46,15],text:[104,14],bar:[96,11],card:[148,48],dial:[67,67],week:[134,22],date0:[92,14],date1:[49,24],date2:[36,42],date3:[25,20],moon:[45,45],sec:[24,16]};
const RIM=f=>f==='arc'||f==='ring'||f==='curve';
const partBox=p=>{const b=p.f==='pill'?[PILLW(p.k)/2,27]:BOX[p.f]||[0,0];return [b[0]*p.s,b[1]*p.s]};
const FORMN={gauge:'מד',round:'עיגול',dial:'חוגה',pill:'קפסולה',mini:'שורה',card:'כרטיס',bar:'פס',arc:'קשת',ring:'טבעת',text:'טקסט',date0:'שורה',date1:'תווית',date2:'ספרה גדולה',date3:'חלון',week:'שבוע',curve:'בקשת',moon:'ירח',btn:'לחצן',sec:'שניות'};
const METRIC=['gauge','round','dial','pill','mini','card','bar','arc','ring'];
const FORMS={date:['date0','date2','date1','date3','week','curve'],battery:METRIC,steps:METRIC,heart:METRIC,rain:METRIC,uv:METRIC,bell:['round','pill','mini'],weather:['round','pill','mini','card'],moon:['moon','round','pill'],sec:['sec'],event:['card','text','pill','round'],sunset:['pill','round','text'],world:['round','pill','text'],any:['round','gauge','pill','card'],app:['btn'],music:['btn'],phone:['btn'],message:['btn'],clock:['btn'],calendar:['btn'],pulse:['btn']};
const PARTS=[['נתונים',['date','battery','steps','heart','weather','rain','uv','moon','bell','sec']],['מאפליקציות',['event','sunset','world','any']],['לחצנים',['music','phone','message','clock','calendar','pulse','app']]];
