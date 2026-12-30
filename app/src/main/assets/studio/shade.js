// Shade: a smooth wall in the sun. What matters stands out of the wall, in the wall's own colour, and is read by its shadow. The sun is where it is now:
// long warm shadows in the morning and towards the evening, short ones at noon, and moonlight at night (matter.js, Matter.kt). Small words are painted on.
// A design gives up: what stands out, and top: what is painted, on the wall (ink) or on something that stands out (on)
const HP=[['Clay',{bg:'#d98f6c',ink:'#34130f',a:'#7c3a3a'}],['Lime',{bg:'#ece9e4',ink:'#2b2936',a:'#78809a'}],['Sage',{bg:'#b9c4a9',ink:'#1b281e',a:'#4c5f55'}],['Slate',{bg:'#93a7c2',ink:'#111b30',a:'#3b4a72'}]];
const cast=(id,n,shapes,x,o={})=>fam(id,n,shapes,HP,(C,sh,q)=>{const ink={q:'dark',a:'#f4f1ff',b:C.ink},c={wall:C.bg,ink,on:C.ink,a:C.a,lit:[C.a,'#ffffff'],lamp:'#fff3cf',mute:ink,line:{q:'dark',a:'#f4f1ff33',b:C.ink+'2e'}},{up,top=[],far=1}=x(c,sh,q);return [{k:'vx',m:'shade',c:[C.bg,C.a],v:[far],kids:up},...top]},{fam:'shade',rn:{bg:'קיר',a:'צל',ink:'כתב'},...o});
const sopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:mix(C.bg,'#ffffff',.35),c:C.ink}]});
const u9=(t,x,y,z,o)=>T_(t,x,y,z,'heebo9',MK,{ls:-.02,...o}),h7=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo7',c.ink,o),h5=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo5',c.ink,{a:.86,...o});
// the weather as a thing: what lies behind keeps a gap from what lies before it
const wxup=(x,y,z,q='ic(0)')=>{const C=(d,x,y,s)=>[P_(d,x,y,s*1.27,MK,{cut:1}),P_(d,x,y,s,MK)];return G_(x,y,[I_(q+'==0',[O_(0,0,12,MK),F_(8,[G_(0,0,[R_(-1.9,-22.5,3.8,6.4,1.9,MK)],{rot:'i*45'})])]),I_(q+'==4',[P_(MOON,-1,0,1.15,MK)]),I_(q+'==1',[O_(9,-9,11,MK),...C(CLOUD,-2,5,.95)]),I_(q+'==2',[P_(CLOUD,8,-7,.72,MK),...C(CLOUD,-3,5,.98)]),I_(q+'==3',[P_(CLOUD,1,-6,1,MK),F_(3,[R_('i*10-11',11,4.2,9.5,2.1,MK)])])],{z})};
// ten posts that rise with the battery; those that ran out are stubs
const posts=(x0,w,y,h,r=8)=>F_(10,[I_('i<round(bat/10)',[R_(SB(`${x0}+(${w})/10*(i+.19)`,`(${w})/10*.62`),`${y}-(${h})*(.24+.76*i/9)`,`(${w})/10*.62`,`(${h})*(.24+.76*i/9)`,r,MK)],[R_(SB(`${x0}+(${w})/10*(i+.19)`,`(${w})/10*.62`),`${y}-(${h})*.12`,`(${w})/10*.62`,`(${h})*.12`,r,MK)])]);
// the coming hours as posts: how warm is how high
const gnomons=(c,n,step,x0,w,y,h,z=30)=>{const x=S_(`${x0}+(${w})/${n}*(i+.5)`),v=`(${h})*(.2+.8*${NRM(`t(i*${step})`,(n-1)*step+1)})`,b=`min(46,(${w})/${n}*.5)`;return {up:[F_(n,[R_(`${x}-${b}/2`,`${y}-${v}`,b,v,10,MK)])],top:[F_(n,[h7(`{ht:i*${step}}`,x,`${y}-${v}-${z*.86}`,z,c,{al:'c'}),h5(`{hh:i*${step}}`,x,`${y}+${z*.95}`,z*.88,c,{al:'c'})])]}};
// the month as studs: today a large one with its number, what is behind us hardly there
const studs=(c,x0,w,top,bot,R,z=R*1.02)=>({up:[F_('mlen',[O_(S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),`(${top}+${R*1.5}+(H-(${bot})-(${top})-${R*1.5})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`,`pick(i+1==dom,${R},pick(i+1<dom,${F2(R*.2)},${F2(R*.42)}))`,MK)])],
 top:[F_(7,[h5('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),top,Math.max(25,z*.86),c,{al:'c'})]),F_('mlen',[I_('i+1==dom',[T_('{=i+1}',S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),`(${top}+${R*1.5}+(H-(${bot})-(${top})-${R*1.5})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`,z,'heebo7',c.on,{al:'c'})])])]});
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
...STOCK({p:'h',cast,big:u9,mid:h7,low:h5,f7:'heebo7',f5:'heebo5',open:sopen,names:['Plaque','Hearth','Gallery','Medallions','Tiles','Pushers','Ledger','Calendar stones','Meridians']})
);
