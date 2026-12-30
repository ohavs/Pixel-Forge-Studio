// Shade: a smooth wall in the sun. What matters stands out of the wall, in the wall's own colour, and is read by its shadow. The sun is where it is now:
// long warm shadows in the morning and towards the evening, short ones at noon, and moonlight at night (matter.js, Matter.kt). Small words are painted on.
// A design gives up: what stands out, and top: what is painted, on the wall (ink) or on something that stands out (on)
const HP=[['Clay',{bg:'#d98f6c',ink:'#34130f',a:'#7c3a3a'}],['Lime',{bg:'#ece9e4',ink:'#2b2936',a:'#78809a'}],['Sage',{bg:'#b9c4a9',ink:'#1b281e',a:'#4c5f55'}],['Slate',{bg:'#93a7c2',ink:'#111b30',a:'#3b4a72'}]];
const cast=(id,n,shapes,x,o={})=>fam(id,n,shapes,HP,(C,sh,q)=>{const ink={q:'dark',a:'#f4f1ff',b:C.ink},c={wall:C.bg,ink,on:C.ink,a:C.a,lamp:'#fff3cf',mute:ink,line:{q:'dark',a:'#f4f1ff33',b:C.ink+'2e'}},{up,top=[],far=1}=x(c,sh,q);return [{k:'vx',m:'shade',wall:C.bg,dark:C.a,far,kids:up},...top]},{fam:'shade',rn:{bg:'קיר',a:'צל',ink:'כתב'},...o});
const sopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:mix(C.bg,'#ffffff',.35),c:C.ink}]});
const MK='#000000',u9=(t,x,y,z,o)=>T_(t,x,y,z,'heebo9',MK,{ls:-.02,...o}),h7=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo7',c.ink,o),h5=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo5',c.ink,{a:.86,...o});
// the weather as a thing: what lies behind keeps a gap from what lies before it
const wxup=(x,y,z,q='ic(0)')=>{const C=(d,x,y,s)=>[P_(d,x,y,s*1.27,MK,{cut:1}),P_(d,x,y,s,MK)];return G_(x,y,[I_(q+'==0',[O_(0,0,12,MK),F_(8,[G_(0,0,[R_(-1.9,-22.5,3.8,6.4,1.9,MK)],{rot:'i*45'})])]),I_(q+'==4',[P_(MOON,-1,0,1.15,MK)]),I_(q+'==1',[O_(9,-9,11,MK),...C(CLOUD,-2,5,.95)]),I_(q+'==2',[P_(CLOUD,8,-7,.72,MK),...C(CLOUD,-3,5,.98)]),I_(q+'==3',[P_(CLOUD,1,-6,1,MK),F_(3,[R_('i*10-11',11,4.2,9.5,2.1,MK)])])],{z})};
// ten posts that rise with the battery; those that ran out are stubs
const posts=(x0,w,y,h,r=8)=>F_(10,[I_('i<round(bat/10)',[R_(SB(`${x0}+(${w})/10*(i+.19)`,`(${w})/10*.62`),`${y}-(${h})*(.24+.76*i/9)`,`(${w})/10*.62`,`(${h})*(.24+.76*i/9)`,r,MK)],[R_(SB(`${x0}+(${w})/10*(i+.19)`,`(${w})/10*.62`),`${y}-(${h})*.12`,`(${w})/10*.62`,`(${h})*.12`,r,MK)])]);
// the coming hours as posts: how warm is how high
const gnomons=(c,n,step,x0,w,y,h,z=30)=>{const x=S_(`${x0}+(${w})/${n}*(i+.5)`),v=`(${h})*(.2+.8*${NRM(`t(i*${step})`,(n-1)*step+1)})`,b=`min(46,(${w})/${n}*.5)`;return {up:[F_(n,[R_(`${x}-${b}/2`,`${y}-${v}`,b,v,10,MK)])],top:[F_(n,[h7(`{ht:i*${step}}`,x,`${y}-${v}-${z*.86}`,z,c,{al:'c'}),h5(`{hh:i*${step}}`,x,`${y}+${z*.95}`,z*.88,c,{al:'c'})])]}};
// the month as studs: today a large one with its number, what is behind us hardly there
const studs=(c,x0,w,top,bot,R,z=R*1.02)=>({up:[F_('mlen',[O_(S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),`(${top}+${R*1.5}+(H-(${bot})-(${top})-${R*1.5})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`,`pick(i+1==dom,${R},pick(i+1<dom,${F2(R*.2)},${F2(R*.42)}))`,MK)])],
 top:[F_(7,[h5('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),top,Math.max(25,z*.86),c,{al:'c'})]),F_('mlen',[I_('i+1==dom',[T_('{=i+1}',S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),`(${top}+${R*1.5}+(H-(${bot})-(${top})-${R*1.5})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`,z,'heebo7',c.on,{al:'c'})])])]});
const both_=(...l)=>({up:l.flatMap(q=>q.up||[]),top:l.flatMap(q=>q.top||[])});
FAMS.push(
/* ---------- the time ---------- */
cast('hclk','Sundial',['wide','square','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return {far:.45,up:[u9('{h2d}','W/2','H/2-42',104,{al:'c'}),u9('{m2d}','W/2','H/2+42',104,{al:'c'})]};
 if(sh==='strip')return {far:.55,up:[u9('{time}',S_(46),'H/2+2',172,{w:'W*.56'})],top:[h7('{wd}',E_(50),'H/2-26',42,c,{al:'e',w:'W*.32'}),h5('{dm}',E_(50),'H/2+28',35,c,{al:'e',w:'W*.32'})]};
 if(sh==='square')return {far:.8,up:[u9('{h2d}','W/2','H/2-92',228,{al:'c'}),u9('{m2d}','W/2','H/2+92',228,{al:'c'})]};
 if(sh==='tall')return {up:[u9('{h2d}','W/2','H*.25',318,{al:'c',w:'W-60'}),u9('{m2d}','W/2','H*.25+264',318,{al:'c',w:'W-60'})],top:[h7('{wd}','W/2','H-144',48,c,{al:'c',w:'W-80'}),h5('{dm}','W/2','H-84',38,c,{al:'c',w:'W-80'})]};
 if(sh==='big')return {far:1.2,up:[u9('{time}','W/2','H/2-70',372,{al:'c',w:'W-110'})],top:[h7('{wd}','W/2','H/2+182',62,c,{al:'c',w:'W-140'}),h5('{dm}','W/2','H/2+258',48,c,{al:'c',w:'W-140'})]};
 return {up:[u9('{time}','W/2','H/2-4',312,{al:'c',w:'W-110',ls:-.03})]}},{look:'wide',z:()=>[['time','השעון','ALARM']]}),
/* ---------- the time and the sky ---------- */
cast('htw','Forenoon',['wide','square','strip','tall','big'],(c,sh)=>{
 if(sh==='strip')return {far:.5,up:[u9('{time}',S_(44),'H/2+2',156,{w:'W*.5'}),wxup(E_(292),'H/2',2.7),u9('{temp}',E_(42),'H/2+2',108,{al:'e',w:180})]};
 if(sh==='square')return {far:.6,up:[u9('{time}','W/2',106,158,{al:'c',w:'W-64'}),wxup(S_(118),'H-140',3.5),u9('{temp}',E_(38),'H-152',116,{al:'e',w:204})],top:[h7('{cond}',E_(42),'H-58',31,c,{al:'e',w:'W-230'})]};
 if(sh==='tall')return {far:.8,up:[u9('{time}','W/2',136,168,{al:'c',w:'W-56'}),wxup('W/2','H*.49',5.8),u9('{temp}','W/2+10','H*.49+236',186,{al:'c'})],top:[h5('{wd}, {dm}','W/2',246,35,c,{al:'c',w:'W-70'}),h7('{cond}','W/2','H-104',42,c,{al:'c',w:'W-80'}),h5('{hilo}','W/2','H-54',34,c,{al:'c'})]};
 if(sh==='big')return {up:[u9('{time}','W/2',210,340,{al:'c',w:'W-110'}),wxup(S_(230),'H-258',6.8),u9('{temp}',E_(72),'H-292',220,{al:'e',w:410})],top:[h7('{wd}, {dm}','W/2',408,50,c,{al:'c',w:'W-140'}),h7('{cond}',E_(82),'H-142',48,c,{al:'e',w:400}),h5('{hilo}',E_(82),'H-82',40,c,{al:'e'})]};
 return {far:.8,up:[u9('{time}',S_(46),'H/2-34',222,{w:'W-400'}),wxup(E_(172),118,3.8),u9('{temp}',E_(164),'H-152',118,{al:'c',w:280})],top:[h7('{wd}, {dm}',S_(54),'H-82',40,c,{w:'W-410'}),h5('{cond}',E_(172),'H-54',31,c,{al:'c',w:270})]}},{look:'wide',sky:1,z:()=>[['time','השעה','ALARM'],['wx','מזג האוויר','WEATHER',...{wide:['W-340',0,340,'H'],strip:['W-380',0,380,'H'],square:[0,'H/2','W','H/2'],tall:[0,'H*.3','W','H*.7'],big:[0,460,'W','H-460']}[shapeOf()]||[]]]}),
/* ---------- the time and the month ---------- */
cast('htc','Studs',['wide','square','strip','tall','big'],(c,sh)=>{
 if(sh==='strip'){const q='i==mod(first+dom-1,7)';return {far:.45,up:[u9('{time}',S_(44),'H/2+2',148,{w:'W*.42'}),weekly('W*.48','W*.52-34',x=>[O_(x,'H/2+30',`pick(${q},33,pick(i<mod(first+dom-1,7),7,15))`,MK)])],top:[weekly('W*.48','W*.52-34',(x,Q,n)=>[h5('{lt:i}',x,'H/2-42',30,c,{al:'c'}),I_(Q,[T_(n,x,'H/2+30',34,'heebo7',c.on,{al:'c'})])])]}}
 if(sh==='square')return {far:.5,...both_(studs(c,26,'W-52',178,22,23),{up:[u9('{time}',S_(34),84,128,{w:'W*.6'})],top:[h7('{wd}',E_(38),66,31,c,{al:'e',w:'W*.23'}),h5('{mon}',E_(38),106,27,c,{al:'e',w:'W*.23'})]})};
 if(sh==='tall')return {far:.7,...both_(studs(c,26,'W-52','H-424',26,24),{up:[u9('{h2d}','W/2',124,218,{al:'c',w:'W-60'}),u9('{m2d}','W/2',304,218,{al:'c',w:'W-60'})],top:[h5('{wd}, {dm}','W/2','H-476',33,c,{al:'c',w:'W-70'})]})};
 if(sh==='big')return {far:.8,...both_(studs(c,46,'W-92',352,40,40),{up:[u9('{time}',S_(46),176,272,{w:'W*.63'})],top:[h7('{wd}',E_(58),138,50,c,{al:'e',w:'W*.27'}),h5('{mon}',E_(58),204,40,c,{al:'e',w:'W*.27'})]})};
 return {far:.7,...both_(studs(c,'W*.42','W*.58-40',52,24,27),{up:[u9('{h2d}',S_(56),'H/2-88',210,{w:'W*.34'}),u9('{m2d}',S_(56),'H/2+86',210,{w:'W*.34'})]})}},
 {look:'wide',...PZ([['time','השעה','ALARM'],['month','החודש','CALENDAR',{wide:['W*.42',0,'W*.58','H'],square:[0,140,'W','H-140'],strip:['W*.46',0,'W*.54','H'],tall:[0,'H-460','W',460],big:[0,310,'W','H-310']}]])}),
/* ---------- the day in one look ---------- */
cast('hall','Courtyard',['wide','square','strip','tall'],(c,sh)=>{
 if(sh==='strip')return {far:.45,up:[u9('{time}',S_(44),'H/2-20',128,{w:'W*.4'}),wxup(S_('W*.52'),'H/2',2.2),u9('{temp}',S_('W*.52+66'),'H/2+2',78,{w:118}),posts('W-214',174,'H-52',104,5)],top:[h5('{wd}, {dm}',S_(50),'H-44',31,c,{w:'W*.4'})]};
 if(sh==='square')return {far:.45,up:[u9('{time}',S_(34),84,138,{w:'W-68'}),wxup(S_(86),'H/2+38',2.5),u9('{temp}',S_(152),'H/2+42',84,{w:132}),posts(32,'W-64','H-34',84,5)],top:[h5('{wd}, {dm}',S_(38),178,31,c,{w:'W-76'}),h7('{bat}',E_(38),'H/2+42',42,c,{al:'e'})]};
 if(sh==='tall')return {far:.7,up:[u9('{h2d}','W/2',140,234,{al:'c',w:'W-60'}),u9('{m2d}','W/2',334,234,{al:'c',w:'W-60'}),wxup(S_(118),'H-316',3.5),u9('{temp}',E_(38),'H-312',116,{al:'e',w:210}),posts(34,'W-68','H-74',110,7)],top:[h7('{wd}, {dm}','W/2',464,34,c,{al:'c',w:'W-70'}),h5('{power}',S_(38),'H-40',28,c,{w:'W-150'}),h7('{bat}',E_(38),'H-40',29,c,{al:'e'})]};
 return {far:.65,up:[u9('{time}',S_(44),'H/2-44',212,{w:'W*.52'}),wxup(E_(276),104,3.2),u9('{temp}',E_(44),108,106,{al:'e',w:176}),posts('W-352',308,'H-94',126,7)],top:[h7('{wd}, {dm}',S_(52),'H-88',40,c,{w:'W*.5'}),h5('{power}',S_('W-344'),'H-52',30,c,{w:200}),h7('{bat}',E_(48),'H-52',32,c,{al:'e'})]}},
 {look:'wide',sky:1,...PZ([['time','השעה','ALARM'],['wx','מזג האוויר','WEATHER',{wide:['W-370',0,370,'H*.46'],square:[0,'H*.46','W','H*.3'],strip:['W*.48',0,'W*.24','H'],tall:[0,'H-410','W',200]}],['bat','הסוללה','BATTERY_STATUS',{wide:['W-370','H*.46',370,'H*.54'],square:[0,'H*.76','W','H*.24'],strip:['W*.73',0,'W*.27','H'],tall:[0,'H-210','W',210]}]])}),
/* ---------- the weather ---------- */
cast('hwx','Gnomon',['square','wide','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return {far:.4,up:[wxup('W/2',74,2.1),u9('{temp}','W/2+5','H-48',72,{al:'c'})]};
 if(sh==='strip')return {far:.5,up:[wxup(S_(112),'H/2',3),u9('{temp}',S_(212),'H/2+2',142,{w:250})],top:[h7('{cond}',E_(48),'H/2-25',40,c,{al:'e',w:'W-530'}),h5('{hilo}',E_(48),'H/2+28',34,c,{al:'e'})]};
 if(sh==='square')return {far:.7,up:[wxup('W/2',150,5.4),u9('{temp}',S_(36),'H-84',122,{w:210})],top:[h7('{cond}',E_(38),'H-104',31,c,{al:'e',w:'W-270'}),h5('{hilo}',E_(38),'H-60',28,c,{al:'e'})]};
 if(sh==='tall')return {far:.55,...both_(gnomons(c,5,3,26,'W-52','H-78',150,31),{up:[wxup('W/2',170,5.6),u9('{temp}','W/2+10',384,176,{al:'c'})],top:[h7('{cond}','W/2',496,40,c,{al:'c',w:'W-80'}),h5('{hilo}','W/2',546,33,c,{al:'c'})]})};
 if(sh==='big')return {far:.62,...both_(gnomons(c,8,2,44,'W-88','H-92',220,37),{up:[wxup(S_(212),196,7),u9('{temp}',E_(64),158,236,{al:'e',w:420})],top:[h7('{cond}',E_(74),306,48,c,{al:'e',w:420}),h5('{hilo}',E_(74),366,40,c,{al:'e'})]})};
 return {far:.55,...both_(gnomons(c,6,2,'W*.42','W*.58-36','H-82',178,30),{up:[wxup(S_(178),122,4.2),u9('{temp}',S_(60),'H-146',144,{w:'W*.34'})],top:[h7('{cond}',S_(66),'H-46',32,c,{w:'W*.34'})]})}},{look:'square',sky:1,z:()=>[['sky','מזג האוויר','WEATHER']]}),
/* ---------- the date ---------- */
cast('hday','Milestone',['square','wide','strip','mini','tall'],(c,sh)=>{
 if(sh==='mini')return {far:.45,up:[u9('{n}','W/2','H/2+24',144,{al:'c'})],top:[h7('{wd}','W/2',42,29,c,{al:'c',w:'W-50'})]};
 if(sh==='strip')return {far:.5,up:[u9('{n}',S_(48),'H/2+3',184)],top:[h7('{wd}',E_(54),'H/2-28',46,c,{al:'e',w:'W-400'}),h5('{mon} {year}',E_(54),'H/2+30',36,c,{al:'e',w:'W-400'})]};
 if(sh==='square')return {far:.8,up:[u9('{n}','W/2','H/2+8',282,{al:'c'})],top:[h7('{wd}','W/2',62,40,c,{al:'c',w:'W-80'}),h5('{mon}','W/2','H-54',37,c,{al:'c',w:'W-80'})]};
 if(sh==='tall')return {far:.8,...both_(studs(c,26,'W-52','H-396',28,24),{up:[u9('{n}','W/2',262,330,{al:'c',w:'W-50'})],top:[h7('{wd}','W/2',72,46,c,{al:'c',w:'W-70'}),h5('{mon} {year}','W/2',452,38,c,{al:'c',w:'W-70'})]})};
 return {far:.8,up:[u9('{n}',S_(50),'H/2+6',360,{w:'W*.46'}),u9('{wd}',E_(54),'H/2-50',92,{al:'e',w:'W*.42',ls:-.01})],top:[h5('{mon} {year}',E_(58),'H/2+46',44,c,{al:'e',w:'W*.42'})]}},{look:'square',z:()=>[['day','התאריך','CALENDAR']]}),
/* ---------- what is next ---------- */
cast('hev','Plaque',['wide','square','strip','tall','big'],(c,sh)=>{const none=(z,x)=>I_('ev(0)==0',[h7('{et:0}','W/2','H/2',z,c,{al:'c',w:`W-${2*x}`})]);
 if(sh==='strip')return {far:.45,up:[I_('ev(0)',[u9('{eh:0}',S_(46),'H/2+2',118,{w:'W*.34',ls:-.01})])],top:[I_('ev(0)',[h7('{et:0}',S_('W*.41'),'H/2-26',44,c,{w:'W*.59-50',lines:1,least:.75}),h5('{ed:0}',S_('W*.41'),'H/2+34',34,c,{w:'W*.59-50'})]),none(44,50)]};
 if(sh==='square')return {far:.6,up:[I_('ev(0)',[u9('{eh:0}',S_(36),92,132,{w:'W-72',ls:-.01})])],top:[I_('ev(0)',[h5('{ed:0}',S_(40),182,33,c,{w:'W-80'}),h7('{et:0}',S_(40),'H-122',46,c,{w:'W-80',lines:3,least:.62,from:'mid',lead:1.14})]),none(40,40)]};
 if(sh==='wide')return {far:.75,up:[I_('ev(0)',[u9('{eh:0}',S_(48),132,190,{w:'W*.62',ls:-.01})])],top:[I_('ev(0)',[h7('{ed:0}',E_(54),104,42,c,{al:'e',w:'W*.26',lines:2,from:'mid',least:.7}),h7('{et:0}',S_(54),'H-118',58,c,{w:'W-108',lines:2,least:.62,from:'mid',lead:1.14})]),none(54,54)]};
 const b=sh==='big',n=4,h=b?'(H-52)/4':'(H-40)/4',m=b?34:24,p=b?42:26,y=`${b?26:20}+i*(${h})`;return {far:.42,up:[F_(n,[I_('ev(i)',[R_(m,`${y}+10`,`W-${2*m}`,`${h}-20`,b?40:36,MK)])])],top:[F_(n,[I_('ev(i)',[T_('{et:i}',S_(m+p),`${y}+(${h})*.${b?37:34}`,b?47:36,'heebo7',c.on,{w:`W-${2*(m+p)}`,lines:b?1:2,least:.72,from:'mid',lead:1.12}),T_('{ed:i} {eh:i}',S_(m+p),`${y}+(${h})*.${b?68:72}`,b?36:29,'heebo5',c.on,{w:`W-${2*(m+p)}`,a:.8})])]),none(42,50)]}},{look:'wide',cal:1,z:()=>[['ev','האירוע','EVENT']]}),
/* ---------- the way of the sun: pegs, and the sun among them ---------- */
cast('hsun','Analemma',['wide','square','strip','tall'],(c,sh)=>{const p='clamp(sun,0,1)';
 if(sh==='strip'){const a=236,w='W-472',x=`${a}+(${w})*`;return {far:.45,up:[F_(13,[I_('sun<1',[I_(`abs(i/12-${p})>.085`,[O_(S_(`${x}(i/12)`),'H/2-22',7,MK)])],[O_(S_(`${x}(i/12)`),'H/2-22',7,MK)])]),I_('sun<1',[O_(S_(`${x}${p}`),'H/2-22',32,MK)])],top:[h7('{rise}',S_(118),'H/2-22',46,c,{al:'c'}),h5(hb()?'זריחה':'Sunrise',S_(118),'H/2+34',30,c,{al:'c'}),h7('{set}',E_(118),'H/2-22',46,c,{al:'c'}),h5(hb()?'שקיעה':'Sunset',E_(118),'H/2+34',30,c,{al:'c'}),h5('{light:left}','W/2','H/2+44',33,c,{al:'c',w})]}}
 const w=sh==='wide',t=sh==='tall',r=w?'min(W/2-210,H-170)':'(W/2-84)',y=w?'H-86':t?'H*.38':'H-134',at=v=>hb()?`(90-180*${v})`:`(-90+180*${v})`,X=v=>`W/2+${r}*sin(${at(v)})`,Y=v=>`${y}-${r}*cos(${at(v)})`,z=t?42:w?44:38,E=`W/2-${r}`;
 const peg=[O_(X('(i/12)'),Y('(i/12)'),w?9:8,MK)];
 return {far:w?.7:.6,up:[F_(13,[I_('sun<1',[I_(`abs(i/12-${p})>${w?.066:.09}`,peg)],peg)]),I_('sun<1',[O_(X(p),Y(p),w?44:36,MK)],[P_(MOON,'W/2',`${y}-${r}*${w?.68:.76}`,w?2.8:1.7,MK)]),...t?[u9('{temp}','W/2+8','H-216',150,{al:'c'})]:[]],top:[h7('{light:left}','W/2',`${y}-${w?40:30}`,w?42:32,c,{al:'c',w:`2*${r}-${w?150:100}`,lines:2,from:'end',lead:1.14}),
  h7('{rise}',S_(E),`${y}+${w?46:50}`,z,c,{al:'c'}),h7('{set}',E_(E),`${y}+${w?46:50}`,z,c,{al:'c'}),...w?[]:[h5(hb()?'זריחה':'Sunrise',S_(E),`${y}+98`,28,c,{al:'c'}),h5(hb()?'שקיעה':'Sunset',E_(E),`${y}+98`,28,c,{al:'c'})],...t?[h7('{cond}','W/2','H-118',38,c,{al:'c',w:'W-80'}),h5('{hilo}','W/2','H-66',33,c,{al:'c'})]:[]]}},{look:'wide',sky:1,z:()=>[['arc','דרך השמש','WEATHER']]}),
/* ---------- the battery ---------- */
cast('hbat','Colonnade',['square','wide','strip','mini','tall'],(c,sh)=>{
 if(sh==='mini')return {far:.35,up:[posts(24,'W-48',112,78,4),u9('{bat}','W/2','H-54',62,{al:'c',w:'W-40'})]};
 if(sh==='strip')return {far:.5,up:[u9('{bat}',S_(46),'H/2+2',146,{w:'W*.4'}),posts('W*.5','W*.5-46','H-38',134,8)]};
 if(sh==='square')return {far:.6,up:[posts(38,'W-76','H-168',222,8),u9('{bat}',S_(38),'H-84',112,{w:236})],top:[h7('{power}',E_(40),'H-70',30,c,{al:'e',w:'W-300',lines:2,from:'end',least:.8})]};
 if(sh==='tall')return {far:.8,up:[u9('{bat}','W/2',130,190,{al:'c',w:'W-60'}),posts(36,'W-72','H-130',430,9)],top:[h7('{power}','W/2',244,40,c,{al:'c',w:'W-80'}),h5('{free}','W/2','H-66',36,c,{al:'c',w:'W-80'})]};
 return {far:.75,up:[u9('{bat}',S_(46),'H/2-30',222,{w:'W*.43'}),posts('W*.5','W*.5-48','H-58',306,10)],top:[h7('{power}',S_(54),'H-90',42,c,{w:'W*.42'})]}},{look:'square',z:()=>[['bat','הסוללה','BATTERY_STATUS']]}),
/* ---------- the music ---------- */
cast('hmus','Hearth',['strip','wide','square','mini','tall','big'],(c,sh)=>{const T=(x,y,z,w,o)=>h7('{mt}',x,y,z,c,{w,lines:1,least:.8,...o}),B=(x,y,z,w,o)=>h5('{ma}',x,y,z,c,{w,lines:1,least:.8,...o}),
  sleeve=(x,y,z,r)=>({up:[R_(x,y,z,z,r,MK)],top:[cov(`${x}+${7}`,`${y}+${7}`,`${z}-14`,`${z}-14`,r-6,{line:c.line,mute:c.on})]}),btn=(x,y,r,g)=>({up:[O_(x,y,r,MK)],top:[...playB(x,y,r,null,c.on).slice(1),...skipB(`${x}-${g}`,y,r/25,c.ink,1),...skipB(`${x}+${g}`,y,r/25,c.ink)]}),
  way=(y,m)=>({up:[O_(`${m}+(W-${2*m})*clamp(mat,0,1)`,y,13,MK)],top:[R_(m,`${y}-2`,`W-${2*m}`,4,2,c.line)]});
 if(sh==='mini')return {far:.45,up:[O_('W/2','H/2',80,MK)],top:[covO('W/2','H/2',72,{line:c.line,mute:c.on}),O_('W/2','H/2',36,'#00000059'),...playN('W/2','H/2',1.5,'#ffffff',100)]};
 if(sh==='strip')return {far:.4,...both_(sleeve(SB(28,'H-56'),28,'H-56',26),{up:[O_(PX(),'H/2',46,MK)],top:[T(S_('H+2'),'H/2-26',43,'W-H-300'),B(S_('H+2'),'H/2+28',34,'W-H-300'),...playN(PX(),'H/2',1.7,c.on,60),...skipB(NX(),'H/2',1.8,c.ink)]})};
 if(sh==='square')return {far:.5,...both_(sleeve('W/2-98',34,196,26),btn('W/2','H-62',42,118),{top:[T('W/2','H-182',40,'W-70',{al:'c'}),B('W/2','H-136',30,'W-70',{al:'c'})]})};
 if(sh==='tall')return {far:.7,...both_(sleeve('W/2-170',52,340,40),way('H-214',44),btn('W/2','H-110',56,136),{top:[T('W/2','H-370',47,'W-76',{al:'c',lines:2,from:'end',lead:1.1}),B('W/2','H-298',35,'W-76',{al:'c'})]})};
 if(sh==='big')return {far:.9,...both_(sleeve('W/2-220',60,440,46),btn('W/2','H-104',66,190),{top:[T('W/2','H-296',64,'W-130',{al:'c'}),B('W/2','H-224',42,'W-130',{al:'c'})]})};
 const q='min(H-88,W*.4)',w=`W-${q}-140`,m=`(${q}+88+(W-${q}-88-44)/2)`;return {far:.6,...both_(sleeve(SB(44,q),`H/2-${q}/2`,q,34),btn(S_(m),'H/2+88',52,140),{top:[T(S_(`${q}+88`),'H/2-94',52,w),B(S_(`${q}+88`),'H/2-30',37,w)]})}},{look:'strip',song:1,z:()=>[['song','הנגן','SONG']]}),
/* ---------- a photograph on the wall ---------- */
cast('hpho','Gallery',['square','wide','tall','mini','big'],(c,sh)=>{const m={mini:20,big:60}[sh]||40,b={mini:7,big:20}[sh]||14,s=`W-${2*m}`,t=`H-${2*m}`;return {far:sh==='mini'?.4:.7,up:[R_(m,m,s,t,sh==='mini'?16:18,MK)],top:[R_(m+b,m+b,`${s}-${2*b}`,`${t}-${2*b}`,sh==='mini'?10:6,PH(0,m+b,m+b,`${s}-${2*b}`,`${t}-${2*b}`))]}},{look:'square',pics:1,first:2,z:()=>[['pic','התמונה','NEXT']]}),
/* ---------- people, each on a stud ---------- */
cast('hppl','Medallions',['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const p=sh==='mini'?18:sh==='strip'?20:sh==='big'?34:24,box=[p,p,`W-${2*p}`,`H-${2*p}`],o={near:sh==='strip'?undefined:1.15},at=P=>face(c,P,{names:q.names!=='off'&&sh!=='mini',nz:sh==='strip'?28:sh==='big'?38:32,fam:'heebo5',fh:'heebo5'}),N=q.names==='off'?'9':undefined;
 return {far:.38,up:[crowd(sh,box,P=>{const {z,Y}=at(P);return flat(sh,N||P.N,[O_(beside(P,86),P.y,74,MK)],[O_(P.x,Y,`${z}*.47`,MK)])},(t,{x,y,cw,ch})=>[O_(x,y,`min(${cw},${ch})*.36`,MK)],o)],
  top:[crowd(sh,box,P=>{const {z,Y,name}=at(P);return flat(sh,N||P.N,[K_('i',beside(P,86),P.y,136,'face',c.on,{f:c.line,in:.46}),h7('{it:i}',beside(P,186),P.y,50,c,{w:`${P.cw}-210`,lines:2,from:'mid',least:.6})],[K_('i',P.x,Y,`${z}*.86`,'face',c.on,{f:c.line,in:.46}),...name])},(t,{x,y,cw,ch})=>[T_(t,x,y,`min(${cw},${ch})*.3`,'heebo7',c.on,{al:'c'})],o)]}},{opt:[NAMES],...kinds('people',sopen())}),
/* ---------- a folder: tiles that stand out of the wall ---------- */
cast('hfold','Tiles',['square','wide','strip','mini','tall','big'],(c,sh)=>{const name=(x,y,z)=>[h7('{fold}',S_(x),y,z,c,{w:'W-150'}),P_('M-7 -13L7 0L-7 13',E_(x+8),y,z/34,null,{s:c.ink,sw:3.6,rot:hb()?180:0})],G=(cols,rows,box,z,names)=>{const y=names?'-20':'';return {up:[places(sh,[cols,rows],box,(put,x,Y)=>[P_(SQUIRCLE,x,Y+y,z/100,MK)],(t,x,Y)=>[P_(SQUIRCLE,x,Y,z/100,MK)])],
  top:[places(sh,[cols,rows],box,(put,x,Y)=>[{...put(z*.52,'ink',c.on),y:Y+y},...names?[h5('{it:i}',x,`${Y}+${z*.5+8}`,28,c,{al:'c',w:'(W-60)/4-14'})]:[]],(t,x,Y)=>[T_(t,x,Y,z*.4,'heebo7',c.on,{al:'c'})])]}};
 if(sh==='mini')return {far:.3,...G(2,2,[22,22,'W-44','H-44'],70)};
 if(sh==='strip')return {far:.38,...G(6,1,[30,0,'W-60','H'],112)};
 if(sh==='square')return {far:.4,...both_(G(3,2,[24,102,'W-48','H-126'],106),{top:name(42,62,40)})};
 if(sh==='wide')return {far:.4,...both_(G(6,2,[30,106,'W-60','H-130'],112),{top:name(50,66,44)})};
 if(sh==='tall')return {far:.42,...both_(G(3,5,[24,120,'W-48','H-146'],108),{top:name(42,72,44)})};
 return {far:.42,...both_(G(4,4,[30,140,'W-60','H-160'],116,1),{top:name(54,88,58)})}},folder('square',sopen())),
/* ---------- the quick actions: buttons, and one that is on takes the colour of the shade ---------- */
cast('hkey','Pushers',['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const p=sh==='mini'?16:sh==='strip'?18:24,box=[p,p,`W-${2*p}`,`H-${2*p}`],o={near:sh==='strip'?undefined:1.15},names=q.names!=='off'&&sh!=='mini'&&sh!=='strip',at=P=>face(c,P,{names,nz:sh==='big'?37:30,fam:'heebo5',fh:'heebo5'});
 return {far:.38,up:[crowd(sh,box,P=>{const {z,Y}=at(P);return [O_(P.x,Y,`${z}*.46`,MK)]},(t,{x,y,cw,ch})=>[O_(x,y,`min(${cw},${ch})*.36`,MK)],o)],
  top:[crowd(sh,box,P=>{const {z,Y,name}=at(P);return [I_('lit(i)',[O_(P.x,Y,`${z}*.4`,c.a),K_('i',P.x,Y,`${z}*.42`,'ink','#ffffff')],[K_('i',P.x,Y,`${z}*.44`,'ink',c.on)]),...name]},(t,{x,y,cw,ch})=>[T_(t,x,y,`min(${cw},${ch})*.3`,'heebo7',c.on,{al:'c'})],o)]}},{opt:[TITLES],...kinds('keys',sopen())}),
/* ---------- the list: what waits stands out, and what is done lies flat ---------- */
cast('hlist','Ledger',['square','wide','strip','mini','tall','big'],(c,sh)=>{const hint=l=>orHint({...c,a:c.ink},l,{fam:'heebo7',fh:'heebo7'}),box=(x,y,r)=>R_(`${x}-${r}`,`${y}-${r}`,2*r,2*r,r*.62,MK),done=(x,y,r)=>[R_(`${x}-${r}+2`,`${y}-${r}+2`,2*r-4,2*r-4,r*.56,null,{s:c.line,sw:4}),P_(TICKD,x,y,r/13,null,{s:c.ink,sw:3.4})],line=(w,y,z)=>I_('dn(i)',[h5('{pi:i}',S_(w[0]),y,z,c,{w:w[1],lines:1,least:.84,a:.62})],[h7('{pi:i}',S_(w[0]),y,z,c,{w:w[1],lines:1,least:.84})]);
 if(sh==='mini')return {far:.42,up:[I_('say',[I_('pn>pd',[u9('{=pn-pd}','W/2','H/2+2',142,{al:'c'})],[P_(TICKD,'W/2','H/2',7,null,{s:MK,sw:4})])])],top:hint([])};
 if(sh==='strip')return {far:.42,up:[I_('say',[I_('pn>pd',[box(S_(104),'H/2',44),u9('{=pn-pd}',E_(92),'H/2+2',98,{al:'c'})],[P_(TICKD,S_(108),'H/2',5,null,{s:MK,sw:4})])])],top:hint([I_('pn>pd',[Z_(SB(0,210),0,210,'H',0),h7('{pi:0}',S_(178),'H/2',52,c,{w:'W-340',lines:2,from:'mid',least:.7})],[h7(hb()?'הכול בוצע':'All done',S_(196),'H/2',56,c)])])};
 const big=sh==='big',top=big?206:sh==='wide'?168:160,e=big?92:sh==='wide'?82:78,x=big?56:40,r=big?26:22,head={up:[I_('say',[u9('{=pn-pd}',E_(big?90:74),big?98:76,big?100:78,{al:'c'})])],top:[h7('{pg}',S_(x),big?94:74,big?62:46,c,{w:'W-210'})]};
 if(sh==='wide'){const y='168+mod(i,3)*82',X='floor(i/3)';return {far:.42,up:[...head.up,F_(6,[I_('i<pn',[I_('dn(i)',[],[box(S_(`66+W*.5*${X}`),y,r)])])])],top:hint([...head.top,F_(6,[I_('i<pn',[I_('dn(i)',done(S_(`66+W*.5*${X}`),y,r)),line([`108+W*.5*${X}`,'W*.5-142'],y,38),Z_(SB(`W*.5*${X}`,126),`${y}-41`,126,82)])])])}}
 const n=`floor((H-${top-e/2+12})/${e})`,X=S_(x+(big?28:24)),y=`${top}+i*${e}`;return {far:.42,up:[...head.up,F_(n,[I_('i<pn',[I_('dn(i)',[],[box(X,y,r)])])])],top:hint([...head.top,F_(n,[I_('i<pn',[I_('dn(i)',done(X,y,r)),line([x+(big?82:66),`W-${2*x+(big?88:70)}`],y,big?45:38),Z_(SB(0,x+(big?80:66)),`${top}+(i-.5)*${e}`,x+(big?80:66),e)])])])}},pageOf('todo',{look:'square'})),
/* ---------- the habits: seven studs round each, one for every day of the week that was kept ---------- */
cast('hhab','Calendar stones',['square','wide','strip','mini','big'],(c,sh)=>{const hint=l=>orHint({...c,a:c.ink},l,{fam:'heebo7',fh:'heebo7'}),one=(i,x,y,r,s,z)=>({up:[F_(7,[O_(`${x}+${r}*sin(k*360/7)`,`${y}-${r}*cos(k*360/7)`,`pick(k<wk(${i}),${s},${F2(s*.36)})`,MK)],'k'),I_(`dn(${i})`,[P_(TICKD,x,y,z/26,null,{s:MK,sw:4.4})],[u9(`{rn:${i}}`,x,`${y}+2`,z,{al:'c',w:r*1.3})])]});
 if(sh==='mini')return {far:.32,up:[I_('say',one(0,'W/2','H/2',74,15,84).up)],top:hint([Z_('W/2-88','H/2-88',176,176,0)])};
 const at=(cols,rows,y0,h,r,s,z,name)=>{const n=cols*rows,m=rows===1?`clamp(pn,1,${cols})`:cols,x=S_(`(W-40)/${m}*(mod(i,${m})+.5)+20`),y=`(${y0}+(${h})/${rows}*(floor(i/${m})+.5))`,Y=name?`${y}-${F2(name*.72)}`:y;return {up:[F_(`min(pn,${n})`,one('i',x,Y,r,s,z).up)],top:[F_(`min(pn,${n})`,[...name?[h5('{pi:i}',x,`${y}+${F2(r+s+name*.14)}`,name,c,{al:'c',w:`(W-40)/${m}-14`,lines:1,least:.84})]:[],Z_(`${x}-${r+s}`,`${y}-${(name||0)*.72+r+s}`,2*(r+s),2*(r+s))])]}};
 const put=(q,t,far)=>({far,up:[I_('say',q.up)],top:hint([...t,...q.top])});
 if(sh==='strip')return put(at(5,1,0,'H',57,12,66),[],.35);
 if(sh==='wide')return put(at(4,1,98,'H-108',74,15,86,34),[h7('{pg}',S_(50),66,44,c,{w:'W-100'})],.42);
 if(sh==='square')return put(at(2,2,12,'H-18',60,13,68,29),[],.35);
 return put(at(2,2,136,'H-146',122,25,140,44),[h7('{pg}',S_(58),90,60,c,{w:'W-116'})],.6)},pageOf('habit',{look:'wide'})),
/* ---------- the hours of other places ---------- */
cast('hzone','Meridians',['wide','square','strip','mini','tall','big'],(c,sh)=>{const nz=(t,x,y,z,o)=>N_(t,x,y,z,'heebo7',c.ink,o),sg=(x,y,r)=>I_('zk(i)',[P_(MOON,x,y,r/13,MK)],[O_(x,y,r*.86,MK)]);
 if(sh==='mini')return {far:.4,up:[F_(1,[u9('{zt:i}','W/2','H/2+4',84,{al:'c',w:'W-26'}),sg('W/2','H/2+66',17)])],top:[F_(1,[nz('{zc:i}','W/2','H/2-62',30,{al:'c',w:'W-36'})])]};
 if(sh==='strip'||sh==='wide'){const w=sh==='wide',N='min(zn,4)',U=`(W-60)/${N}`,x=S_(`30+${U}*(i+.5)`),k=`${U}-28`;return {far:w?.55:.4,up:[F_(N,w?[sg(x,94,30),u9('{zt:i}',x,'H/2+4',104,{al:'c',w:k})]:[u9('{zt:i}',x,'H/2+28',84,{al:'c',w:k})])],top:[F_(N,w?[nz('{zc:i}',x,'H-112',38,{al:'c',w:k}),h5('{ze:i}',x,'H-62',28,c,{al:'c',w:k})]:[nz('{zc:i}',x,'H/2-48',33,{al:'c',w:k})])]}}
 const [n,p,z]={square:[3,30,[36,26,84]],tall:[6,30,[39,28,88]],big:[6,50,[54,35,126]]}[sh],b=sh==='big',N=`min(zn,${n})`,h=`(H-${b?60:36})/${N}`,y=`${b?30:18}+${h}*(i+.5)`,T=b?350:206,x0=b?p+92:p+4;
 return {far:b?.55:.42,up:[F_(N,[u9('{zt:i}',E_(p),`${y}+2`,z[2],{al:'e',w:T}),...b?[sg(S_(p+34),y,30)]:[]])],top:[F_(N,[nz('{zc:i}',S_(x0),`${y}-${F2(z[0]*.52)}`,z[0],{w:`W-${x0+T+34}`}),h5(b?'{zg:i}':'{ze:i}',S_(x0),`${y}+${F2(z[0]*.66)}`,z[1],c,{w:`W-${x0+T+34}`})])]}},worldOf({fit:{mini:1,wide:4,strip:4,square:3,tall:6,big:6},look:'wide'}))
);
