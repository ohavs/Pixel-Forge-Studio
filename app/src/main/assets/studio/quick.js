// Mercury: heavy liquid that holds together. Digits are poured, drops that come near run into each other, and a dark lake is mirrored in all of it under a
// thin film of colour (matter.js, Matter.kt). What melts is only drawn near, so nothing here is a picture of a drop. Small words are written on the lake.
// A design gives up: what is liquid, and top: what is written, on the lake (ink) or on the liquid (on). R: how round it is, melt: how eager to run together
const QP=[['Copper',{bg:'#1d0c0a',ink:'#fff1ea',a:'#8a3d2c',b:'#5a2040',c:'#ffb999',film:.2}],['Oil',{bg:'#111215',ink:'#f2f2f4',a:'#466e78',b:'#823c50',c:'#ffffff',film:.62}],['Silver',{bg:'#cbd2da',ink:'#1c2430',a:'#ffffff',b:'#6f86a0',c:'#f4f8ff',film:.06}]];
const pour=(id,n,shapes,x,o={})=>fam(id,n,shapes,QP,(C,sh,q)=>{const c={wall:C.bg,ink:C.ink,on:lumOf(C.bg)>140?C.ink:'#ffffff',a:C.b,lit:[C.c,'#1c1516'],lamp:'#fff3cf',mute:C.ink,line:C.ink+'30'},{up,top=[],R,far=1,melt=far<.7?1.2:2.2}=x(c,sh,q);return [{k:'vx',m:'quick',c:[C.bg,C.a,C.b,C.c],v:[C.film,R||Math.max(6,5+far*9),melt],kids:up},...top]},{fam:'quick',rn:{bg:'אגם',a:'אור',b:'אור שני',c:'מתכת',ink:'כתב'},...o});
const qopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:mix(C.bg,C.ink,.16),c:C.ink}]});
const f6=(t,x,y,z,o)=>T_(t,x,y,z,'fredoka6',MK,{ls:-.01,...o}),fT=(x,y,z,o)=>T_('{temp}',x,y,z,'fredoka6',MK,{ls:.03,...o}),f5=(t,x,y,z,c,o)=>T_(t,x,y,z,'fredoka5',c.ink,o),f4=(t,x,y,z,c,o)=>T_(t,x,y,z,'fredoka5',c.ink,{a:.78,...o});
// drops that nobody asked for: from the side where reading starts, from the top, how large
const drip=(...l)=>l.map(([x,y,r])=>O_(S_(x),y,r,MK));
// the weather, poured: the sun throws drops round itself, and the rain is made of them
const wxq=(x,y,z,q='ic(0)')=>G_(x,y,[I_(q+'==0',[O_(0,0,13,MK),F_(8,[G_(0,0,[O_(0,-21.500,3,MK)],{rot:'i*45'})])]),I_(q+'==4',[P_(MOON,-1,0,1.15,MK),O_(12,-11,2.6,MK)]),I_(q+'==1',[O_(9,-10,11,MK),P_(CLOUD,-2,5,1.24,MK,{cut:1}),P_(CLOUD,-2,5,.95,MK)]),I_(q+'==2',[P_(CLOUD,-1,-3,1.08,MK),O_(-13,17,2.4,MK),O_(9,19,1.7,MK)]),I_(q+'==3',[P_(CLOUD,1,-7,1,MK),O_(-11,13,2.6,MK),O_(0,17,3.4,MK),O_(11,12.500,2.2,MK)])],{z});
// the battery as a ring that is not closed yet: what is missing runs after it in drops
const ringq=(x,y,r,sw)=>[A_(x,y,r,0,'3.6*max(bat,4)',MK,sw),I_('bat<86',[[.38,.3],[.64,.19],[.86,.12]].map(([d,k])=>O_(`${x}+${r}*sin(3.6*bat+${F2(d*57.3)})`,`${y}-${r}*cos(3.6*bat+${F2(d*57.3)})`,F2(sw*k),MK)))];
// the coming hours: a drop for each, as high as it is warm, and a thread that runs through all of them
const beads=(c,n,step,x0,w,y,h,r,z=30)=>{const at=i=>`(${h})*${NRM(`t((${i})*${step})`,(n-1)*step+1)}`,X=i=>S_(`${x0}+(${w})/${n}*(${i}+.5)`),x=X('i'),v=`${y}-${at('i')}`;return {up:[F_(n,[O_(x,v,`pick(i==0,${r},${F2(r*.72)})`,MK),R_(`${x}-${r*.2}`,v,r*.4,`${y}+${r*1.3}-(${v})`,r*.2,MK)]),R_(SB(`${x0}+(${w})/${n*2}`,`(${w})*${F2((n-1)/n)}`),`${y}+${r*1.1}`,`(${w})*${F2((n-1)/n)}`,r*.4,r*.2,MK)],
 top:[F_(n,[f5(`{ht:i*${step}}`,x,`${v}-${r+z*.72}`,z,c,{al:'c'}),f4(`{hh:i*${step}}`,x,`${y}+${r*1.5+z*.95}`,z*.9,c,{al:'c'})])]}};
// the month in numbers. Today is a large drop, and the days behind it dry up one after the other
const dried=(c,x0,w,top,bot,z)=>{const X=S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),Y=`(${top}+${F2(z*1.5)}+(H-(${bot})-(${top})-${F2(z*1.5)})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`,wet='(i+1<dom)*(dom-i<9)';return {up:[F_('mlen',[I_('i+1==dom',[O_(X,Y,z*1.04,MK)],[I_(wet,[O_(X,Y,`${F2(z*.62)}-(dom-i-1)*${F2(z*.055)}`,MK)])])])],
 top:[F_(7,[f4('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),top,Math.max(25,z*.86),c,{al:'c'})]),F_('mlen',[I_('i+1==dom',[O_(X,Y,z*.74,c.wall),T_('{=i+1}',X,Y,z*.94,'fredoka6',c.ink,{al:'c'})],[I_(wet,[],[T_('{=i+1}',X,Y,z,'fredoka5',c.ink,{al:'c',a:'pick(i+1<dom,.5,.9)'})])])])]}};
FAMS.push(
/* ---------- the time ---------- */
pour('qclk','Poured',['wide','square','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return {R:8,melt:1.1,up:[f6('{h2d}','W/2','H/2-44',122,{al:'c'}),f6('{m2d}','W/2','H/2+44',122,{al:'c'})]};
 if(sh==='strip')return {R:10,melt:1.5,up:[f6('{time}',S_(46),'H/2+2',182,{w:'W*.56'}),...drip(['W*.62',52,9],['W*.62+22',76,5])],top:[f5('{wd}',E_(50),'H/2-26',42,c,{al:'e',w:'W*.3'}),f4('{dm}',E_(50),'H/2+28',35,c,{al:'e',w:'W*.3'})]};
 if(sh==='square')return {R:14,up:[f6('{h2d}','W/2','H/2-92',250,{al:'c'}),f6('{m2d}','W/2','H/2+92',250,{al:'c'}),...drip([44,52,11],[66,30,6],['W-46','H-60',10],['W-30','H-92',5])]};
 if(sh==='tall')return {R:17,up:[f6('{h2d}','W/2','H*.25',352,{al:'c',w:'W-50'}),f6('{m2d}','W/2','H*.25+262',352,{al:'c',w:'W-50'}),...drip([52,60,14],[84,40,7],['W-56','H*.25+420',12],['W-90','H*.25+440',6])],top:[f5('{wd}','W/2','H-140',48,c,{al:'c',w:'W-80'}),f4('{dm}','W/2','H-82',38,c,{al:'c',w:'W-80'})]};
 if(sh==='big')return {R:18,up:[f6('{time}','W/2','H/2-70',400,{al:'c',w:'W-100'}),...drip([92,170,18],[134,132,10],['W-110','H/2+118',17],['W-74','H/2+84',8],['W-150','H/2+142',7])],top:[f5('{wd}','W/2','H/2+190',62,c,{al:'c',w:'W-140'}),f4('{dm}','W/2','H/2+266',48,c,{al:'c',w:'W-140'})]};
 return {R:15,up:[f6('{time}','W/2','H/2',340,{al:'c',w:'W-100'}),...drip([66,70,15],[104,44,8],['W-64','H-58',16],['W-32','H-98',8],['W-104','H-34',7])]}},{look:'wide',z:()=>[['time','השעון','ALARM']]}),
/* ---------- the time and the sky ---------- */
pour('qtw','Reflections',['wide','square','strip','tall','big'],(c,sh)=>{
 if(sh==='strip')return {R:9,melt:1.2,up:[f6('{time}',S_(44),'H/2+2',164,{w:'W*.5'}),wxq(E_(300),'H/2',2.8),fT(E_(42),'H/2+2',112,{al:'e',w:180})]};
 if(sh==='square')return {R:9,melt:1.2,up:[f6('{time}','W/2',106,168,{al:'c',w:'W-60'}),wxq(S_(118),'H-136',3.5),fT(E_(38),'H-152',120,{al:'e',w:204})],top:[f5('{cond}',E_(42),'H-58',31,c,{al:'e',w:'W-240'})]};
 if(sh==='tall')return {R:11,melt:1.3,up:[f6('{time}','W/2',136,176,{al:'c',w:'W-56'}),wxq('W/2','H*.49',5.8),fT('W/2+10','H*.49+236',196,{al:'c'})],top:[f4('{wd}, {dm}','W/2',246,35,c,{al:'c',w:'W-70'}),f5('{cond}','W/2','H-104',42,c,{al:'c',w:'W-80'}),f4('{hilo}','W/2','H-54',34,c,{al:'c'})]};
 if(sh==='big')return {R:17,up:[f6('{time}','W/2',210,360,{al:'c',w:'W-110'}),wxq(S_(230),'H-250',6.8),fT(E_(72),'H-292',230,{al:'e',w:410})],top:[f5('{wd}, {dm}','W/2',416,50,c,{al:'c',w:'W-140'}),f5('{cond}',E_(82),'H-142',48,c,{al:'e',w:400}),f4('{hilo}',E_(82),'H-82',40,c,{al:'e'})]};
 return {R:12,melt:1.5,up:[f6('{time}',S_(46),'H/2-34',236,{w:'W-400'}),wxq(E_(172),118,3.8),fT(E_(164),'H-148',124,{al:'c',w:280})],top:[f5('{wd}, {dm}',S_(54),'H-80',40,c,{w:'W-410'}),f4('{cond}',E_(172),'H-52',31,c,{al:'c',w:270})]}},{look:'wide',sky:1,z:()=>[['time','השעה','ALARM'],['wx','מזג האוויר','WEATHER',...{wide:['W-340',0,340,'H'],strip:['W-380',0,380,'H'],square:[0,'H/2','W','H/2'],tall:[0,'H*.3','W','H*.7'],big:[0,460,'W','H-460']}[shapeOf()]||[]]]}),
/* ---------- the time and the month ---------- */
pour('qtc','Evaporation',['wide','square','strip','tall','big'],(c,sh)=>{
 if(sh==='strip'){const q='i==mod(first+dom-1,7)',k='mod(first+dom-1,7)';return {R:8,melt:1.2,up:[f6('{time}',S_(44),'H/2+2',156,{w:'W*.42'}),weekly('W*.48','W*.52-34',x=>[I_(q,[O_(x,'H/2+30',33,MK)],[I_(`i<${k}`,[O_(x,'H/2+30',`19-(${k}-i)*2`,MK)])])])],top:[weekly('W*.48','W*.52-34',(x,Q,n)=>[f4('{lt:i}',x,'H/2-42',30,c,{al:'c'}),I_(Q,[O_(x,'H/2+30',25,c.wall),T_(n,x,'H/2+30',32,'fredoka6',c.ink,{al:'c'})],[I_(`i<${k}`,[],[T_(n,x,'H/2+30',34,'fredoka5',c.ink,{al:'c',a:.9})])])])]}}
 if(sh==='square')return {R:8,melt:1.1,...both_(dried(c,26,'W-52',178,22,25),{up:[f6('{time}',S_(34),84,138,{w:'W*.6'})],top:[f5('{wd}',E_(38),66,31,c,{al:'e',w:'W*.23'}),f4('{mon}',E_(38),106,27,c,{al:'e',w:'W*.23'})]})};
 if(sh==='tall')return {R:11,melt:1.8,...both_(dried(c,26,'W-52','H-424',26,26),{up:[f6('{h2d}','W/2',128,236,{al:'c',w:'W-60'}),f6('{m2d}','W/2',306,236,{al:'c',w:'W-60'})],top:[f4('{wd}, {dm}','W/2','H-476',33,c,{al:'c',w:'W-70'})]})};
 if(sh==='big')return {R:14,...both_(dried(c,46,'W-92',352,40,40),{up:[f6('{time}',S_(46),176,286,{w:'W*.63'})],top:[f5('{wd}',E_(58),138,50,c,{al:'e',w:'W*.27'}),f4('{mon}',E_(58),204,40,c,{al:'e',w:'W*.27'})]})};
 return {R:11,melt:1.8,...both_(dried(c,'W*.42','W*.58-40',52,24,29),{up:[f6('{h2d}',S_(56),'H/2-88',228,{w:'W*.34'}),f6('{m2d}',S_(56),'H/2+86',228,{w:'W*.34'})]})}},
 {look:'wide',...PZ([['time','השעה','ALARM'],['month','החודש','CALENDAR',{wide:['W*.42',0,'W*.58','H'],square:[0,140,'W','H-140'],strip:['W*.46',0,'W*.54','H'],tall:[0,'H-460','W',460],big:[0,310,'W','H-310']}]])}),
/* ---------- the day in one look ---------- */
pour('qall','Pool',['wide','square','strip','tall'],(c,sh)=>{const ring=(x,y,r,sw,z)=>({up:ringq(x,y,r,sw),top:[f5('{=bat}',x,`${y}+1`,z,c,{al:'c'})]});
 if(sh==='strip')return {R:7,melt:1.1,...both_({up:[f6('{time}',S_(44),'H/2-20',136,{w:'W*.4'}),wxq(S_('W*.51'),'H/2',2.3),fT(S_('W*.51+80'),'H/2+2',86,{w:126})],top:[f4('{wd}, {dm}',S_(50),'H-42',31,c,{w:'W*.4'})]},ring(E_(108),'H/2',62,21,48))};
 if(sh==='square')return {R:7,melt:1.1,...both_({up:[f6('{time}',S_(34),84,146,{w:'W-68'}),wxq(S_(84),'H-150',2.5),fT(S_(44),'H-64',84,{w:200})],top:[f4('{wd}, {dm}',S_(38),180,31,c,{w:'W-76'})]},ring(E_(112),'H-112',70,23,52))};
 if(sh==='tall')return {R:12,...both_({up:[f6('{h2d}','W/2',140,250,{al:'c',w:'W-60'}),f6('{m2d}','W/2',330,250,{al:'c',w:'W-60'}),wxq(S_(118),'H-316',3.6),fT(E_(38),'H-312',122,{al:'e',w:210})],top:[f5('{wd}, {dm}','W/2',464,34,c,{al:'c',w:'W-70'}),f5('{power}',E_(40),'H-112',36,c,{al:'e',w:'W-260',lines:2,from:'mid'})]},ring(S_(122),'H-112',74,25,54))};
 return {R:11,melt:1.4,...both_({up:[f6('{time}',S_(44),'H/2-44',226,{w:'W*.5'}),wxq(E_(300),106,3.1),fT(E_(44),110,108,{al:'e',w:176})],top:[f5('{wd}, {dm}',S_(52),'H-84',40,c,{w:'W*.5'}),f5('{power}',E_(48),'H-124',34,c,{al:'e',w:170,lines:3,from:'mid'})]},ring(E_(290),'H-122',72,25,54))}},
 {look:'wide',sky:1,...PZ([['time','השעה','ALARM'],['wx','מזג האוויר','WEATHER',{wide:['W-370',0,370,'H*.5'],square:[0,'H*.5','W*.62','H*.5'],strip:['W*.46',0,'W*.27','H'],tall:[0,'H-410','W',205]}],['bat','הסוללה','BATTERY_STATUS',{wide:['W-370','H*.5',370,'H*.5'],square:['W*.62','H*.5','W*.38','H*.5'],strip:['W*.75',0,'W*.25','H'],tall:[0,'H-205','W',205]}]])}),
/* ---------- the weather ---------- */
pour('qwx','Condensation',['square','wide','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return {R:8,melt:1,up:[wxq('W/2',74,2.3),fT('W/2+5','H-48',82,{al:'c'})]};
 if(sh==='strip')return {R:10,melt:1.4,up:[wxq(S_(112),'H/2',3.1),fT(S_(212),'H/2+2',150,{w:250})],top:[f5('{cond}',E_(48),'H/2-25',40,c,{al:'e',w:'W-530'}),f4('{hilo}',E_(48),'H/2+28',34,c,{al:'e'})]};
 if(sh==='square')return {R:16,up:[wxq('W/2',150,5.6),fT(S_(36),'H-80',128,{w:200})],top:[f5('{cond}',E_(38),'H-102',31,c,{al:'e',w:'W-284'}),f4('{hilo}',E_(38),'H-58',28,c,{al:'e'})]};
 if(sh==='tall')return {R:13,...both_(beads(c,5,3,26,'W-52','H-116',112,24,31),{up:[wxq('W/2',160,5.6),fT('W/2+10',374,186,{al:'c'})],top:[f5('{cond}','W/2',490,40,c,{al:'c',w:'W-80'}),f4('{hilo}','W/2',540,33,c,{al:'c'})]})};
 if(sh==='big')return {R:16,...both_(beads(c,8,2,44,'W-88','H-138',170,32,37),{up:[wxq(S_(212),190,7),fT(E_(64),158,248,{al:'e',w:420})],top:[f5('{cond}',E_(74),310,48,c,{al:'e',w:420}),f4('{hilo}',E_(74),370,40,c,{al:'e'})]})};
 return {R:13,...both_(beads(c,6,2,'W*.42','W*.58-36','H-118',150,25,30),{up:[wxq(S_(178),122,4.3),fT(S_(60),'H-142',152,{w:'W*.34'})],top:[f5('{cond}',S_(66),'H-44',32,c,{w:'W*.34'})]})}},{look:'square',sky:1,z:()=>[['sky','מזג האוויר','WEATHER']]}),
/* ---------- the date ---------- */
pour('qday','Ingot',['square','wide','strip','mini','tall'],(c,sh)=>{
 if(sh==='mini')return {R:12,melt:1.6,up:[f6('{n}','W/2','H/2+24',156,{al:'c'})],top:[f5('{wd}','W/2',42,29,c,{al:'c',w:'W-50'})]};
 if(sh==='strip')return {R:12,up:[f6('{n}',S_(48),'H/2+3',196),...drip([330,48,11],[356,78,6])],top:[f5('{wd}',E_(54),'H/2-28',46,c,{al:'e',w:'W-440'}),f4('{mon} {year}',E_(54),'H/2+30',36,c,{al:'e',w:'W-440'})]};
 if(sh==='square')return {R:18,up:[f6('{n}','W/2','H/2+8',300,{al:'c'}),...drip([50,118,12],[34,146,6],['W-48','H-116',11])],top:[f5('{wd}','W/2',58,40,c,{al:'c',w:'W-80'}),f4('{mon}','W/2','H-50',37,c,{al:'c',w:'W-80'})]};
 if(sh==='tall')return {R:16,...both_(dried(c,26,'W-52','H-396',28,26),{up:[f6('{n}','W/2',262,350,{al:'c',w:'W-50'})],top:[f5('{wd}','W/2',72,46,c,{al:'c',w:'W-70'}),f4('{mon} {year}','W/2',452,38,c,{al:'c',w:'W-70'})]})};
 return {R:19,up:[f6('{n}',S_(50),'H/2+6',380,{w:'W*.46'}),...drip(['W*.5',70,13],['W*.5+30',44,7],['W*.51','H-64',10])],top:[f5('{wd}',E_(54),'H/2-44',92,c,{al:'e',w:'W*.4'}),f4('{mon} {year}',E_(58),'H/2+46',44,c,{al:'e',w:'W*.4'})]}},{look:'square',z:()=>[['day','התאריך','CALENDAR']]}),
/* ---------- the way of the sun: what is behind it is filled, and it runs on in drops ---------- */
pour('qsun','Meniscus',['wide','square','strip','tall'],(c,sh)=>{const p='clamp(sun,0,1)';
 if(sh==='strip'){const a=236,w='W-472',x=v=>S_(`${a}+(${w})*${v}`);return {R:10,melt:1,up:[I_('sun<1',[R_(SB(a,`max(16,(${w})*${p})`),'H/2-30',`max(16,(${w})*${p})`,16,8,MK),O_(x(p),'H/2-22',32,MK)]),F_(13,[I_(`(sun>=1)+(i/12>${p}+.09)>0`,[O_(x('(i/12)'),'H/2-22',10,MK)])])],top:[f5('{rise}',S_(118),'H/2-22',46,c,{al:'c'}),f4(hb()?'זריחה':'Sunrise',S_(118),'H/2+34',30,c,{al:'c'}),f5('{set}',E_(118),'H/2-22',46,c,{al:'c'}),f4(hb()?'שקיעה':'Sunset',E_(118),'H/2+34',30,c,{al:'c'}),f4('{light:left}','W/2','H/2+44',33,c,{al:'c',w})]}}
 const w=sh==='wide',t=sh==='tall',r=w?'min(W/2-210,H-170)':'(W/2-84)',y=w?'H-86':t?'H*.38':'H-134',at=v=>hb()?`(90-180*${v})`:`(-90+180*${v})`,X=v=>`W/2+${r}*sin(${at(v)})`,Y=v=>`${y}-${r}*cos(${at(v)})`,z=t?42:w?44:38,E=`W/2-${r}`,sw=w?22:18;
 return {R:12,melt:1.2,up:[I_('sun<1',[A_('W/2',y,r,...hb()?[at(p),90]:[-90,at(p)],MK,sw),O_(X(p),Y(p),w?46:38,MK)],[P_(MOON,'W/2',`${y}-${r}*${w?.68:.76}`,w?2.8:1.7,MK)]),F_(13,[I_(`(sun>=1)+(i/12>${p}+${w?.08:.1})>0`,[O_(X('(i/12)'),Y('(i/12)'),w?12:10,MK)])]),...t?[fT('W/2+8','H-216',158,{al:'c'})]:[]],top:[f5('{light:left}','W/2',`${y}-${w?40:30}`,w?42:32,c,{al:'c',w:`2*${r}-${w?150:100}`,lines:2,from:'end',lead:1.14}),
  f5('{rise}',S_(E),`${y}+${w?46:50}`,z,c,{al:'c'}),f5('{set}',E_(E),`${y}+${w?46:50}`,z,c,{al:'c'}),...w?[]:[f4(hb()?'זריחה':'Sunrise',S_(E),`${y}+98`,28,c,{al:'c'}),f4(hb()?'שקיעה':'Sunset',E_(E),`${y}+98`,28,c,{al:'c'})],...t?[f5('{cond}','W/2','H-118',38,c,{al:'c',w:'W-80'}),f4('{hilo}','W/2','H-66',33,c,{al:'c'})]:[]]}},{look:'wide',sky:1,z:()=>[['arc','דרך השמש','WEATHER']]}),
/* ---------- the battery ---------- */
pour('qbat','Droplet ring',['square','wide','strip','mini','tall'],(c,sh)=>{
 if(sh==='mini')return {R:9,melt:1.5,up:ringq('W/2','H/2',70,23),top:[f5('{=bat}','W/2','H/2+1',58,c,{al:'c'})]};
 if(sh==='strip')return {R:11,up:[f6('{bat}',S_(46),'H/2+2',154,{w:'W*.4'}),R_(SB('W*.5',`max(44,(W*.5-52)*bat/100)`),'H/2-22',`max(44,(W*.5-52)*bat/100)`,44,22,MK),F_(10,[I_('(i+.6)*10>bat+5',[O_(S_('W*.5+(W*.5-52)*(i+.6)/10'),'H/2','6+mod(i,2)*3',MK)])])]};
 if(sh==='square')return {R:14,up:ringq('W/2','H/2',148,46),top:[f5('{bat}','W/2','H/2-10',96,c,{al:'c',w:210}),f4('{power}','W/2','H/2+58',28,c,{al:'c',w:200})]};
 if(sh==='tall')return {R:14,up:[...ringq('W/2',246,152,48),f6('{bat}','W/2','H-330',176,{al:'c',w:'W-50'})],top:[f5('{power}','W/2','H-196',40,c,{al:'c',w:'W-80'}),f4('{free}','W/2','H-136',34,c,{al:'c',w:'W-80'})]};
 return {R:15,up:[...ringq(E_(214),'H/2',142,46),f6('{bat}',S_(48),'H/2-30',218,{w:'W-470'}),...drip(['W-452',70,9],['W-430','H-84',12],['W-456','H-58',6])],top:[f5('{power}',S_(56),'H-90',42,c,{w:'W-480'})]}},{look:'square',z:()=>[['bat','הסוללה','BATTERY_STATUS']]}),
...STOCK({p:'q',cast:pour,big:(t,x,y,z,o)=>f6(t,x,y,z*1.04,o),mid:f5,low:f4,f7:'fredoka6',f5:'fredoka5',open:qopen,corner:1,names:['Appointment','Overture','Framed','Company','Droplets','Beads','Residue','Seven drops','Tides']})
);
