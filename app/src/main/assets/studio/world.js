// The world clock: the hour in the cities a person chose, where it is night now, and when it suits everybody to talk.
// face.world: [{n, e, z, a, o, t}] cities as in place.js; t is a name of one's own for it ("Dad"). Without a list a few big cities stand there.
// The phone reads the same list and works out the same hours by itself (widget/World.kt). City -1 is here.
const LANDS=["0003263ffc000183f0000","7ffffbfffffffdfffffff","e00063bc3ffc3c0000000","1ffffae3041ffffffffff","0e3ff0f0005dfffffffd0","001ffff800dfffffffe30","000ffff8007ffffffff00","0007ffe0007fffffffc00","0007ff8000efffffff800","0007ff0000f8fffffd200","0003ff0000fd3ffffc000","0001f20001fffffffc000","0000600003ffffbffc000","00007c4003ffff1cf0000","00001e0003fffc18e2000","000002e003fffc0822000","000000f801fffc0045000","000001fc000ff800cc000","000001ff800ff00068600","000001ffc007e00010300","000000ffc007f00000000","000000ff8007f40001d00","0000007f8007ec0003f80","0000007f0007c8000ffc0","0000007e0003c0000ffc0","0000007c0003800007fc0","000000780000000000380","000000700000000000002","000000600000000000004","000000e00000000000000","000000400000000000000"];
const WORLD={q:null,MOST:8,TOP:78,BOT:-56,
 FIRST:['ניו יורק','לונדון','טוקיו','לוס אנג׳לס','בנגקוק','פריז','דובאי','סידני'],from:null,
 // whoever lives in one of them needs the others
 get first(){const l=this.from||this.FIRST;return l.its||(l.its=l.map(n=>CITIES.find(c=>c.n===n)).filter(c=>PLACE.off(c.z,this.t)+this.west))},
 get l(){return this.q&&this.q.length?this.q:this.first},
 // the moment whose clocks count: now, unless a picture has to look the same on every day
 when:0,get t(){return this.when||Date.now()},get west(){return new Date(this.t).getTimezoneOffset()},
 // minutes ahead of here
 far(i){const c=this.l[i];return c?PLACE.off(c.z,this.t)+this.west:0},
 min(i){return (((hAt()+this.far(i))%1440)+1440)%1440},
 day(i){return Math.floor((hAt()+this.far(i))/1440)},
 // the sun: the sine of its height above the equator, and how far west of Greenwich it stands
 get sun(){const n=yearDay(new Date(this.t)),k=n+'|'+hAt()+'|'+this.west;if(this.sk===k)return this.sv;this.sk=k;const B=.0172142*(n-81),d=-.39779*Math.cos(.0172028*(n+9.5)+.0334*Math.sin(.0172028*(n-2.5))),E=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);return this.sv={d,w:(hAt()+this.west+E)/4-180}},
 night(i){const c=this.l[i];if(!c)return +inDark();const {d,w}=this.sun,f=c.a*RAD;return +(Math.sin(f)*d+Math.cos(f)*Math.sqrt(1-d*d)*Math.cos((w+c.o)*RAD)<-.0145)},
 // on the map, from its left and from its top
 x(i){const c=this.l[i];return c?(c.o+180)/360:0},y(i){const c=this.l[i];return c?(this.TOP-c.a)/(this.TOP-this.BOT):0},
 // how low the edge of the night stands at x
 dusk(x){const {d,w}=this.sun,t=d/Math.sqrt(1-d*d),q=Math.abs(t)<1e-3?(t<0?-1e-3:1e-3):t;return Math.min(1.1,Math.max(-.1,(this.TOP-Math.atan(-Math.cos((w+x*360-180)*RAD)/q)/RAD)/(this.TOP-this.BOT)))},
 // the hours when nobody is asleep: eight in the morning to ten at night. n cities and here, h hours from the hour that is on now
 awake(i,h){const m=this.min(i)-(+MM)+h*60;return +((((m%1440)+1440)%1440)>=480&&(((m%1440)+1440)%1440)<1320)},
 all(n,h){for(let i=-1;i<Math.min(n,this.l.length);i++)if(!this.awake(i,h))return 0;return 1},
 clock(m){const h=m/60|0;return [H24?h:(h%12)||12,String(m%60).padStart(2,'0')]},
 text(k,i,h){const c=this.l[i];switch(k){
  case 'zc':return i<0?(h?'כאן':'Here'):!c?'':c.t||(h?c.n:c.e||c.n);
  case 'zt':return this.clock(this.min(i)).join(':');case 'zh':return String(this.clock(this.min(i))[0]).padStart(2,'0');case 'zi':return this.clock(this.min(i))[1];
  case 'zd':return c?({'-1':h?'אתמול':'Yesterday','1':h?'מחר':'Tomorrow'})[this.day(i)]||'':'';
  case 'zw':{const d=this.far(i),a=Math.abs(d),H=a/60|0,m=a%60;if(!d)return h?'כמו כאן':'Same time';return h?`${a===60?'שעה':a===120?'שעתיים':a<60?a+' דקות':(m?H+':'+String(m).padStart(2,'0'):H)+' שעות'} ${d>0?'קדימה':'אחורה'}`:`${a<60?a+' min':(m?H+':'+String(m).padStart(2,'0'):H)+' h'} ${d>0?'ahead':'behind'}`}
  case 'zg':{const d=this.text('zd',i,h);return (d?d+', ':'')+this.text('zw',i,h)}
  // where there is room for one thing only: the day, when it is another one
  case 'ze':return this.text('zd',i,h)||this.text('zw',i,h);
  // when to talk, with the first i cities
  case 'zb':{for(let n=0;n<24;n++)if(this.all(i,n)){const t=this.clock((HR+n)%24*60).join(':');return n?(h?'נוח לכולם מ־'+t:'Good for all from '+t):h?'עכשיו נוח לכולם':'Now is good for all'}return h?'אין שעה שנוחה לכולם':'No hour suits all'}}},
 set(q,own){this.q=q;this.from=Array.isArray(own)?own:null},
 // for the phone: only the cities this size of the design has room for
 tree(fit){const s=Object.keys(SHAPE_).find(s=>SHAPE_[s][0]===CANVAS.w&&SHAPE_[s][1]===CANVAS.h);return {l:this.l.slice(0,(fit||{})[s]||this.MOST).map(c=>({n:c.t||c.n,e:c.t||c.e||c.n,z:c.z,a:c.a,o:c.o,m:PLACE.off(c.z,this.t)}))}}};
Object.assign(EXV,{zn:()=>WORLD.l.length,zs:()=>+(WORLD.sun.d>0)});
// zup(i*100+h): are they awake there h hours from now; zall(n*100+h): is everybody
Object.assign(EXF,{zm:i=>WORLD.min(i),zk:i=>WORLD.night(i),zx:i=>WORLD.x(i),zy:i=>WORLD.y(i),dusk:i=>WORLD.dusk(i/60),zup:v=>WORLD.awake(Math.floor(v/100),((v%100)+100)%100),zall:v=>WORLD.all(Math.floor(v/100),v%100)});
const worldOf=o=>({world:1,z:()=>[['all','הכול','ALARM']],...o});
// the name of a city: one that is too long ends in dots before it is too small to read
const N_=(t,x,y,z,f,c,o={})=>T_(t,x,y,z,f,c,{...o,lines:1,from:'mid',least:Math.min(1,22/z)});
const ZH='mod(zm(i),720)/2',ZM='mod(zm(i),60)*6';
// a small clock of the city i, dark where it is night
const zdial=(c,x,y,r)=>{const on={q:'zk(i)',a:c.bg,b:c.ink};return [O_(x,y,r,{q:'zk(i)',a:c.ink,b:c.line}),G_(x,y,[R_(-r*.055,-r*.52,r*.11,r*.56,r*.055,on)],{rot:ZH}),G_(x,y,[R_(-r*.04,-r*.76,r*.08,r*.8,r*.04,{q:'zk(i)',a:c.c,b:c.a})],{rot:ZM}),O_(x,y,r*.085,on)]};
// day or night as a small sign
const zsign=(x,y,r,day,night)=>I_('zk(i)',[P_(MOON,x,y,r/15,night)],[O_(x,y,r*.82,day)]);
// the land as dots, 840 by 310, with the night over it and the cities on it
const atlas=(c,x,y,z,n)=>{const S=840/84,d=LANDS.map((s,j)=>[...BigInt('0x'+s).toString(2).padStart(84,'0')].map((q,i)=>q==='1'?`M${F2((i+.5)*S)} ${F2((j+.5)*S)}h.01`:'').join('')).join('');
 return G_(x,y,[P_(d,0,0,1,null,{s:c.ink,sw:7.2}),{k:'vl',n:'61',px:'i*14',py:'310*dusk(i)',to:'pick(zs,319,-9)',hard:1,f:c.bg,a:.74},F_(n,[O_('840*zx(i)','310*zy(i)',17,c.bg),O_('840*zx(i)','310*zy(i)',11,c.a)])],{z})};
const NOWZ=(t,w)=>({z:sh=>{const q=[['time','השעה','ALARM',...t[sh]||[]],['wx','מזג האוויר','WEATHER',...w[sh]||[]]];return t[sh]?q:[q[0]]}});
FAMS.push(
/* ---------- the hour elsewhere ---------- */
clean('czone','Meridian',['wide','square','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return [F_(1,[N_('{zc:i}','W/2','H/2-58',30,'geist5',c.mute,{fh:'heebo5',al:'c',w:'W-36'}),T_('{zt:i}','W/2','H/2-2',66,'geist6',c.ink,{al:'c',w:'W-30'}),zsign('W/2','H/2+58',17,c.c,c.a)])];
 if(sh==='wide'){const N='min(zn,4)',x=S_(`30+(W-60)/${N}*(i+.5)`),w=`(W-60)/${N}-24`;return [F_(N,[...zdial(c,x,'H/2-92',86),T_('{zt:i}',x,'H/2+48',62,'geist6',c.ink,{al:'c',w}),N_('{zc:i}',x,'H/2+105',35,'geist6',c.ink,{fh:'heebo7',al:'c',w}),T_('{ze:i}',x,'H/2+151',26,'geist5',c.mute,{fh:'heebo5',al:'c',w})])]}
 if(sh==='strip'){const N='min(zn,4)',x=S_(`30+(W-60)/${N}*(i+.5)`),w=`(W-60)/${N}-28`;return [F_(N,[N_('{zc:i}',x,'H/2-56',31,'geist6',c.ink,{fh:'heebo7',al:'c',w}),T_('{zt:i}',x,'H/2+4',68,'geist6',c.ink,{al:'c',w}),zsign(x,'H/2+62',14,c.c,c.a),I_('i>0',[R_(`${S_(`30+(W-60)/${N}*i`)}-1.5`,'H/2-62',3,124,1.5,c.line)])])]}
 const [n,r,p,z]={square:[3,31,14,[33,25,58]],tall:[6,36,20,[36,27,60]],big:[6,50,30,[50,34,98]]}[sh],y=`${p}+(H-${2*p})/min(zn,${n})*(i+.5)`,T=sh==='big'?300:164,x0=r*2+(sh==='big'?72:46);
 return [F_(`min(zn,${n})`,[...zdial(c,S_(r+(sh==='big'?44:26)),y,r),N_('{zc:i}',S_(x0),`${y}-${F2(z[0]*.5)}`,z[0],'geist6',c.ink,{fh:'heebo7',w:`W-${x0+T+34}`}),T_(sh==='big'?'{zg:i}':'{ze:i}',S_(x0),`${y}+${F2(z[0]*.62)}`,z[1],'geist5',c.mute,{fh:'heebo5',w:`W-${x0+T+34}`}),T_('{zt:i}',E_(sh==='big'?46:28),y,z[2],'geist6',c.ink,{al:'e',w:T})])]},worldOf({fit:{mini:1,wide:4,strip:4,square:3,tall:6,big:6},look:'wide'})),
// every hour of the coming day is a stick, and a stick stands tall while they are awake there
clean('cspan','Overlap',['wide','square','tall','big'],(c,sh)=>{const n={wide:3,square:2,tall:5,big:5}[sh],N=`min(zn,${n})`,R=`(${N}+1)`,side=sh==='wide'||sh==='big',b=sh==='big',[top,z]={wide:[96,38],square:[88,31],tall:[118,36],big:[164,58]}[sh],p=b?46:36,x0=side?(b?270:212):p,x1=side?(b?212:150):p,u=`(W-${x0+x1})/24`,each=`(H-${top}-${b?34:20})/${R}`,mid=`${top}+${each}*(i+.5)`,y=side?mid:`${mid}+22`,h=b?64:side?46:28;
 const stick=[R_(SB(`${x0}+${u}*j+${u}*.14`,`${u}*.72`),`${y}-pick(zup((i-1)*100+j),${h/2},${b?7:5})`,`${u}*.72`,`pick(zup((i-1)*100+j),${h},${b?14:10})`,`${u}*.36`,{q:`zall(${n}*100+j)`,a:c.b,b:{q:'zup((i-1)*100+j)',a:c.a,b:c.line}})];
 return [T_(`{zb:${n}}`,S_(p),top/2+6,z,'geist6',c.ink,{fh:'heebo7',w:`W-${2*p}`}),F_(R,[N_('{zc:i-1}',S_(p),side?y:`${mid}-20`,b?40:29,'geist6',{q:'i==0',a:c.mute,b:c.ink},{fh:'heebo7',w:side?x0-p-22:'W-200'}),T_('{zt:i-1}',E_(p),side?y:`${mid}-20`,b?54:side?38:32,'geist6',{q:'i==0',a:c.mute,b:c.ink},{al:'e',w:side?x1-p-16:120}),F_(24,stick,'j')])]},worldOf({fit:{wide:3,square:2,tall:5,big:5},look:'wide',world:['ניו יורק','לונדון','פריז','דובאי','מומבאי','ברלין','רומא','מדריד']})),
dotted('dmap','Atlas',['wide','square','strip','tall','big'],(c,sh)=>{
 if(sh==='strip'){const z='(H-44)/310';return [atlas(c,EB(30,`840*${z}`),22,z,1),F_(1,[N_('{zc:i}',S_(44),'H/2-52',34,'rubik6',c.ink,{w:`W-104-840*${z}`}),D_('{zt:i}',S_(42),'H/2+4',92,c.ink,{w:`W-96-840*${z}`}),T_('{ze:i}',S_(44),'H/2+62',26,'rubik6',c.mute,{w:`W-104-840*${z}`})])]}
 if(sh==='wide'){const z='min((W-56)/840,(H-150)/310)',N='min(zn,4)',x=S_(`20+(W-40)/${N}*(i+.5)`),w=`(W-40)/${N}-20`;return [atlas(c,`(W-840*${z})/2`,20,z,N),F_(N,[N_('{zc:i}',x,'H-101',27,'rubik6',c.mute,{al:'c',w}),D_('{zt:i}',x,'H-55',58,c.ink,{al:'c',w})])]}
 const [n,p,nz,gz,tz]={square:[2,22,33,25,64],tall:[6,22,34,25,64],big:[4,30,50,34,112]}[sh],z=`(W-${2*p})/840`,top=`(${p+(sh==='big'?26:14)}+310*${z})`,each=`(H-${top}-16)/min(zn,${n})`,y=`${top}+${each}*(i+.5)`,T=sh==='big'?340:178;
 return [atlas(c,p,p,z,`min(zn,${n})`),F_(`min(zn,${n})`,[N_('{zc:i}',S_(p+12),`${y}-${nz*.48}`,nz,'rubik6',c.ink,{w:`W-${2*p+T+32}`}),T_(sh==='big'?'{zg:i}':'{ze:i}',S_(p+12),`${y}+${nz*.6}`,gz,'rubik6',c.mute,{w:`W-${2*p+T+32}`}),D_('{zt:i}',E_(p+10),y,tz,{q:'zk(i)',a:c.mute,b:c.ink},{al:'e',w:T})])]},worldOf({fit:{strip:1,wide:4,square:2,tall:6,big:4},look:'wide'})),
shapes('szone','Postcards',['wide','square','strip','mini','tall','big'],(c,sh)=>{
 // the day is a flower and the night is a cloud of ink
 const one=(x,y,r,z,nz,w)=>G_(x,y,[I_('zk(i)',[FL(5,r,.09,0,0,c.ink)],[P_(bloom(12,r,.065),0,0,1,{q:'mod(i,2)==0',a:c.a,b:c.c})]),T_('{zt:i}',0,-r*.06,z,'flex8',{q:'zk(i)',a:c.a,b:c.ink},{al:'c',w:r*1.56}),G_(0,r*.62,[R_(`-${w/2}`,-nz*.86,w,nz*1.72,nz*.86,c.b),N_('{zc:i}',0,1,nz,'rubik6',c.on(c.b),{al:'c',w:w-nz*1.1})],{rot:'pick(mod(i,2)==0,-4,4)'})]);
 if(sh==='mini')return [F_(1,[one('W/2','H/2-4',92,58,27,156)])];
 if(sh==='strip'){const N='min(zn,4)';return [F_(N,[one(S_(`W/${N}*(i+.5)`),'H/2-2',90,55,28,164)])]}
 if(sh==='wide'){const N='min(zn,3)';return [F_(N,[one(S_(`W/${N}*(i+.5)`),'H/2+pick(mod(i,2)==0,-52,52)',134,86,40,232)])]}
 if(sh==='square')return [F_('min(zn,2)',[one(`pick(i==0,${S_(142)},${E_(140)})`,'pick(i==0,142,H-138)',126,82,35,212)])];
 if(sh==='tall')return [F_('min(zn,3)',[one(`W/2+pick(mod(i,2)==0,${hb()?66:-66},${hb()?-66:66})`,'158+(H-314)/max(1,min(zn,3)-1)*i',142,92,40,244)])];
 return [F_('min(zn,5)',[one(`pick(i<2,${S_('W*(.27+.46*i)')},pick(i==2,W/2,${S_('W*(.27+.46*(i-3))')}))`,'pick(i<2,H*.21,pick(i==2,H*.5,H*.79))',160,104,46,276)])]},worldOf({fit:{mini:1,strip:4,wide:3,square:2,tall:3,big:5},look:'wide'})),
poster('pzone','Departures',['wide','square','strip','tall','big'],(c,sh)=>{const day={q:'mod(i,3)==0',a:c.a,b:{q:'mod(i,3)==1',a:c.b,b:c.c}},on={q:'mod(i,3)==0',a:c.on(c.a),b:{q:'mod(i,3)==1',a:c.on(c.b),b:c.on(c.c)}},dark=lumOf(c.ink)>128?c.b:c.ink,lit=lumOf(c.ink)>128?c.ink:c.a,f={q:'zk(i)',a:dark,b:day},k={q:'zk(i)',a:lit,b:on};
 if(sh==='strip'){const N='min(zn,3)',u=`W/${N}`;return [F_(N,[B_(SB(`${u}*i`,u),0,`${u}+1`,'H',f),I_('zk(i)*zk(i-1)*min(i,1)',[{...B_(`${S_(`${u}*i`)}-1.5`,0,3,'H',lit),a:.22}]),W_('{zt:i}',SB(`${u}*i+26`,`${u}-52`),24,`${u}-52`,'H-96',k,{al:'c'}),N_('{zc:i}',S_(`${u}*(i+.5)`),'H-38',38,'anton',k,{fh:'karantina7',al:'c',w:`${u}-44`})])]}
 const n={wide:3,square:3,tall:6,big:6}[sh],N=`min(zn,${n})`,h=`H/${N}`,p={wide:26,square:18,tall:22,big:28}[sh],s=sh==='wide'||sh==='big'?36:22;
 return [F_(N,[B_(0,`${h}*i`,'W',`${h}+1`,f),I_('zk(i)*zk(i-1)*min(i,1)',[{...B_(0,`${h}*i-1.5`,'W',3,lit),a:.22}]),W_('{zc:i}',SB(s,`W*.54-${s}`),`${h}*i+${p}`,`W*.54-${s}`,`${h}-${2*p}`,k),W_('{zt:i}',EB(s,`W*.4-${s}`),`${h}*i+${p}`,`W*.4-${s}`,`${h}-${2*p}`,k,{al:'e'})])]},worldOf({fit:{strip:3,wide:3,square:3,tall:6,big:6},look:'square'})),
// here and there, each half in its own light
poster('pfar','Far away',['wide','square','strip','mini','tall'],(c,sh)=>{const dark=lumOf(c.ink)>128?c.b:c.ink,lit=lumOf(c.ink)>128?c.ink:'#ffffff',k={q:'zk(i-1)',a:lit,b:c.on(c.a)},g={q:'zk(i-1)',a:dark,b:c.a},same=(x,y,w,h)=>I_('zk(-1)==zk(0)',[{...B_(x,y,w,h,k),a:.22}]),orb=(x,y,r)=>I_('zk(i-1)',[P_(MOON,x,y,r/15,c.a)],[O_(x,y,r,c.b)]);
 if(sh==='mini')return [F_(1,[B_(0,0,'W','H',{q:'zk(i)',a:dark,b:c.a}),W_('{zt:i}',22,30,'W-44','H-106',{q:'zk(i)',a:lit,b:c.on(c.a)},{al:'c'}),N_('{zc:i}','W/2','H-42',40,'anton',{q:'zk(i)',a:lit,b:c.on(c.a)},{fh:'karantina7',al:'c',w:'W-40'})])];
 if(sh==='wide'||sh==='strip'){const s=sh==='strip',p=s?28:36,x=`W/2*i`,b=s?66:120;return [F_(2,[B_(SB(x,'W/2'),0,'W/2+1','H',g),I_('i',[same("W/2-1.5",0,3,'H')]),W_('{zt:i-1}',SB(`${x}+${p}`,`W/2-${2*p}`),p,`W/2-${2*p}`,`H-${p+b}`,k,{al:'c'}),N_('{zc:i-1}',S_(`${x}+${p}`),`H-${s?36:64}`,s?42:72,'anton',k,{fh:'karantina7',w:`W/2-${2*p+(s?58:110)}`}),orb(S_(`${x}+W/2-${p+(s?19:32)}`),`H-${s?37:64}`,s?17:32)])]}
 const t=sh==='tall',p=t?34:26,y='H/2*i',b=t?116:70;return [F_(2,[B_(0,y,'W','H/2+1',g),I_('i',[same(0,'H/2-1.5','W',3)]),W_('{zt:i-1}',p,`${y}+${p}`,`W-${2*p}`,`H/2-${p+b}`,k,{al:'c'}),N_('{zc:i-1}',S_(p),`${y}+H/2-${t?64:39}`,t?76:46,'anton',k,{fh:'karantina7',w:`W-${2*p+(t?96:62)}`}),orb(E_(p+(t?30:18)),`${y}+H/2-${t?64:40}`,t?30:17)])]},worldOf({fit:{wide:1},look:'square'})),
/* ---------- the hour and the sky ---------- */
// a window on the sky outside, beside the hour
clean('ctw','Window',['wide','square','strip','tall','big'],(c,sh)=>{const G=(a,b)=>({l:[0,0,0,'H'],c:[[0,a],[1,b]]}),sky={q:'ic(0)==4',a:G('#0d1b46','#3c4f9a'),b:{q:'ic(0)==3',a:G('#4b6078','#8ea3b8'),b:{q:'ic(0)==2',a:G('#7f9ab8','#b9c8d8'),b:G('#2f8bf5','#8ccbff')}}},s={sun:'#ffd23e',moon:'#fff2c4',cloud:'#ffffff',back:'#dfe9f5',rain:'#ffffff'},W1='#ffffff';
 if(sh==='wide')return [T_('{time}',S_(42),'H/2-42',206,'geist6',c.ink,{ls:-.03,w:'W-430'}),T_('{wd}, {dm}',S_(48),'H-86',38,'geist5',c.mute,{fh:'heebo5',w:'W-430'}),R_(EB(24,320),24,320,'H-48',56,sky),sign(E_(184),'H/2-94',3.3,'ic(0)',s),T_('{temp}',E_(178),'H/2+38',112,'geist6',W1,{al:'c'}),T_('{cond}',E_(184),'H/2+122',35,'geist6',W1,{fh:'heebo7',al:'c',w:270}),T_('{hilo}',E_(184),'H/2+166',29,'geist5',W1,{al:'c',a:.85})];
 if(sh==='strip')return [T_('{time}',S_(44),'H/2+2',126,'geist6',c.ink,{ls:-.02}),T_('{wd}',S_(424),'H/2-22',35,'geist6',c.ink,{fh:'heebo7',w:'W-746'}),T_('{dm}',S_(424),'H/2+26',30,'geist5',c.mute,{fh:'heebo5',w:'W-746'}),R_(EB(20,280),20,280,'H-40',56,sky),sign(E_(230),'H/2',2.3,'ic(0)',s),T_('{temp}',E_(104),'H/2+2',76,'geist6',W1,{al:'c'})];
 if(sh==='square')return [R_(20,20,'W-40','H-184',58,sky),sign(S_(122),'(H-144)/2',3,'ic(0)',s),T_('{temp}',E_(56),'(H-144)/2-18',102,'geist6',W1,{al:'e'}),T_('{cond}',E_(58),'(H-144)/2+60',30,'geist6',W1,{fh:'heebo7',al:'e',w:'W-258'}),T_('{time}',S_(38),'H-84',116,'geist6',c.ink,{ls:-.03,w:'W-160'}),T_('{n}',E_(42),'H-82',62,'geist6',c.a,{al:'e',w:76})];
 if(sh==='tall')return [R_(20,20,'W-40','H*.44',58,sky),sign('W/2','20+H*.13',4.2,'ic(0)',s),T_('{temp}','W/2+8','20+H*.295',130,'geist6',W1,{al:'c'}),T_('{cond}','W/2','20+H*.395',34,'geist6',W1,{fh:'heebo7',al:'c',w:'W-110'}),T_('{time}','W/2','H*.44+118',156,'geist6',c.ink,{al:'c',ls:-.03,w:'W-64'}),T_('{wd}, {dm}','W/2','H*.44+226',33,'geist5',c.mute,{fh:'heebo5',al:'c',w:'W-70'}),F_(4,[T_('{hh:i*3+3}',S_('30+(W-60)/4*(i+.5)'),'H-172',27,'geist5',c.mute,{al:'c'}),sign(S_('30+(W-60)/4*(i+.5)'),'H-114',1.2,'ic(i*3+3)',c.sky),T_('{ht:i*3+3}',S_('32+(W-60)/4*(i+.5)'),'H-54',36,'geist6',c.ink,{al:'c'})])];
 return [R_(24,24,'W-48','H*.55',60,sky),sign(E_(184),'24+H*.17',5,'ic(0)',s),T_('{time}',S_(66),'24+H*.175',230,'geist6',W1,{ls:-.03,w:'W-430'}),T_('{wd}, {dm}',S_(74),'24+H*.335',44,'geist5',W1,{fh:'heebo5',w:'W-430'}),T_('{temp}',S_(70),'24+H*.455',104,'geist6',W1),T_('{cond}',E_(72),'24+H*.43',46,'geist6',W1,{fh:'heebo7',al:'e',w:'W-440'}),T_('{hilo}',E_(72),'24+H*.49',38,'geist5',W1,{al:'e',a:.85}),F_(6,[T_('{dn:i}',S_('40+(W-80)/6*(i+.5)'),'H*.55+100',32,'geist5',c.mute,{fh:'heebo5',al:'c',w:'(W-80)/6-14'}),sign(S_('40+(W-80)/6*(i+.5)'),'H*.55+178',1.7,'di(i)',c.sky),T_('{dh:i}',S_('43+(W-80)/6*(i+.5)'),'H*.55+264',48,'geist6',c.ink,{al:'c'}),T_('{dw:i}',S_('43+(W-80)/6*(i+.5)'),'H*.55+320',36,'geist5',c.mute,{al:'c'})])]},
 {sky:1,look:'wide',...NOWZ({wide:[0,0,'W-344','H'],strip:[0,0,'W-300','H'],square:[0,'H-164','W',164],tall:[0,'H*.44+20','W','H*.56-230'],big:[0,0,'W-300','H*.55']},{wide:['W-344',0,344,'H'],strip:['W-300',0,300,'H'],square:[0,0,'W','H-164'],tall:[0,0,'W','H*.44+20'],big:[0,'H*.55','W','H*.45']})}),
shapes('stw','Duet',['wide','square','strip','tall'],(c,sh)=>{const s=c.sky,wx=(x,y,r,z)=>[FL(12,r,.07,x,y,c.a),sign(x,`${y}-${F2(r*.34)}`,r/82,'ic(0)',s),T_('{temp}',`${x}+${F2(r*.06)}`,`${y}+${F2(r*.36)}`,z,'flex8',c.ink,{al:'c',w:r*1.4})],clk=(x,y,w,h,z,r,dx=0)=>pill(x,y,w,h,r,c.b,[T_('{time}',dx,h*.02,z,'flex8',c.on(c.b),{al:'c',w:`${w}-${F2(h*.5)}`})]);
 if(sh==='strip')return [R_(0,'H/2-88','W',176,88,c.b),T_('{time}',S_(62),'H/2+3',132,'flex8',c.on(c.b)),T_('{wd} {n}',S_(434),'H/2+3',42,'rubik6',c.on(c.b),{w:'W-680'}),...wx(E_(112),'H/2',98,56)];
 if(sh==='wide')return [clk(S_('(W-190)/2'),'H/2-40','W-200',250,178,hb()?3:-3,hb()?48:-48),pill(S_('W*.3'),'H-74',360,98,hb()?-3:3,c.c,[T_('{wd} {n}',0,2,48,'rubik6',c.on(c.c),{al:'c',w:300})]),...wx(E_(164),'H/2+34',150,90)];
 if(sh==='tall')return [...wx('W/2+14','H*.25',186,118),clk('W/2','H*.65','W-14',212,152,-4),pill('W/2-34','H*.65+182',300,92,4,c.c,[T_('{wd} {n}',0,2,42,'rubik6',c.on(c.c),{al:'c',w:244})]),];
 return [...wx(E_(146),146,132,80),clk('W/2','H-124','W-14',178,136,-4)]},{sky:1,look:'square',...NOWZ({wide:[0,0,'W-330','H'],strip:[0,0,'W-216','H'],square:[0,'H-222','W',222],tall:[0,'H*.5','W','H*.5']},{wide:['W-330',0,330,'H'],strip:['W-216',0,216,'H'],square:[0,0,'W','H-222'],tall:[0,0,'W','H*.5']})}),
poster('ptw','Front page',['wide','square','strip','tall','big'],(c,sh)=>{const A=c.ink,k=lumOf(A)>128?c.b:c.a,B=c.on(c.b),D=c.on(c.bg);
 if(sh==='strip')return [B_(0,0,'W','H',A),B_(EB(0,'W*.24'),0,'W*.24','H',c.b),B_(EB('W*.24','W*.28'),0,'W*.28+1','H',c.bg),W_('{time}',SB(30,'W*.48-56'),28,'W*.48-56','H-56',k,{al:'c'}),W_('{skw}',EB('W*.24+24','W*.28-48'),32,'W*.28-48','H-64',D,{al:'c'}),W_('{temp}',EB(26,'W*.24-52'),36,'W*.24-52','H-72',B,{al:'c',hi:2})];
 const y={wide:'H*.6',square:'H*.56',tall:'H*.6',big:'H*.62'}[sh],p={wide:30,square:24,tall:26,big:38}[sh],w='W*.6';
 return [B_(0,0,'W',y,A),B_(SB(0,w),y,w+'+1',`H-${y}`,c.bg),B_(EB(0,'W*.4'),y,'W*.4',`H-${y}`,c.b),...sh==='tall'?[W_('{h2d}',p,p,`W-${2*p}`,`${y}/2-${p*1.4}`,k,{al:'c'}),W_('{m2d}',p,`${y}/2+${p*.4}`,`W-${2*p}`,`${y}/2-${p*1.4}`,k,{al:'c'})]:[W_('{time}',p,p,`W-${2*p}`,`${y}-${2*p}`,k,{al:'c'})],
  W_('{skw}',SB(p,`${w}-${2*p}`),`${y}+${p}`,`${w}-${2*p}`,`H-${y}-${2*p}`,D,{al:'c'}),W_('{temp}',EB(p*.8,`W*.4-${p*1.6}`),`${y}+${p*1.3}`,`W*.4-${p*1.6}`,`H-${y}-${p*2.6}`,B,{al:'c',hi:2})]},{sky:1,look:'square',...NOWZ({wide:[0,0,'W','H*.6'],strip:[0,0,'W*.48','H'],square:[0,0,'W','H*.56'],tall:[0,0,'W','H*.6'],big:[0,0,'W','H*.62']},{wide:[0,'H*.6','W','H*.4'],strip:['W*.48',0,'W*.52','H'],square:[0,'H*.56','W','H*.44'],tall:[0,'H*.6','W','H*.4'],big:[0,'H*.62','W','H*.38']})}),
dotted('dtw','Readout',['wide','square','strip','mini','tall'],(c,sh)=>{
 if(sh==='mini')return [D_('{time}','W/2','H/2-26',66,c.ink,{al:'c',w:'W-26'}),D_('{temp}','W/2+6','H/2+42',52,c.a,{al:'c'})];
 if(sh==='strip')return [D_('{time}',S_(44),'H/2+2',140,c.ink,{w:'W-520'}),D_('{temp}',E_(252),'H/2+2',84,c.a,{al:'e',w:200}),skyDots(c,EB(40,182),'H/2-84.5',13,.8)];
 if(sh==='wide')return [D_('{time}',S_(38),'H/2-58',226,c.ink,{w:'W-340'}),skyDots(c,EB(40,238),'H/2-170',17,.8),D_('{temp}',S_(42),'H-90',92,c.a,{w:220}),T_('{cond}',S_(272),'H-110',36,'rubik6',c.ink,{w:'W-330'}),T_('{wd}, {dm}',S_(272),'H-64',31,'rubik6',c.mute,{w:'W-330'})];
 if(sh==='square')return [skyDots(c,EB(36,196),34,14,.8),D_('{temp}',S_(34),84,88,c.a,{w:180}),T_('{cond}',S_(38),158,29,'rubik6',c.mute,{w:'W-290'}),D_('{time}','W/2','H-118',156,c.ink,{al:'c',w:'W-60'}),T_('{wd} {n}',S_(38),'H-38',28,'rubik6',c.mute,{w:'W-80'})];
 return [skyDots(c,'W/2-182',50,26,.8),D_('{temp}',S_(38),500,112,c.a,{w:210}),T_('{cond}',E_(42),502,36,'rubik6',c.ink,{al:'e',w:'W-310'}),D_('{h2d}','W/2','H-282',210,c.ink,{al:'c',w:'W-70'}),D_('{m2d}','W/2','H-122',210,c.ink,{al:'c',w:'W-70'})]},{sky:1,look:'strip',...NOWZ({wide:[0,0,'W-300','H-170'],strip:[0,0,'W-460','H'],square:[0,'H-210','W',210],tall:[0,'H-390','W',390]},{wide:[0,'H-170','W',170],strip:['W-460',0,460,'H'],square:[0,0,'W','H-210'],tall:[0,0,'W','H-390']})})
);
