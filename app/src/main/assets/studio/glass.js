// Glass: panes of frosted glass, and behind them the blurred wallpaper of the phone. A widget may not read the picture itself, but any app may ask
// for its three colours, so behind the glass lie large soft lights in those colours. They are measured on the screen like the landscape (view.js):
// two panes side by side show two parts of one light. A touch on a pane tells it where it stands on the way to what it opens, and nothing asks for it.
// h, c: hue and strength of each of the three colours. light: the wallpaper is so bright that the phone writes on it in dark
const GLASS={on:false,h:[-.02,1,5.06],c:[1,1,1],light:0,set(w){if(w&&w.h){this.h=w.h;this.c=w.c}if(w)this.light=+!!w.light},
 tone([L,C,k=0,a=1]){const c=PIC.hex(L,C*this.c[k],this.h[k]);return a<1?c+Math.round(a*255).toString(16).padStart(2,'0'):c}};
// a colour written as a tone takes the hue of the wallpaper on glass, and of the cover in the music
const toneOf=t=>GLASS.on?GLASS.tone(t):SONG.tone(t);
EXV.wlt=()=>GLASS.light;
// l: the colour behind everything, and the six lights
const GP=[['Wallpaper',{bg:'#7a3cff',ink:'#ffffff',l:[tn(.42,.13,2),tn(.64,.19,0),tn(.63,.14,1),tn(.5,.19,2),tn(.58,.13,1),tn(.58,.18,0),tn(.44,.17,2)]}],
 ['Clear',{bg:'#00000000',ink:'#ffffff',clear:1}],
 ['Aurora',{bg:'#7a3cff',ink:'#ffffff',l:['#2a2f9f','#ee4f95','#e67830','#7a3cff','#00a5c4','#f04668','#2a3bff']}],
 ['Lagoon',{bg:'#0f6fa8',ink:'#ffffff',l:['#0c4f86','#12a79c','#2f7bff','#0b8fb0','#3fb58c','#1c5fd0','#0a3f78']}],
 ['Smoke',{bg:'#262a36',ink:'#ffffff',l:['#1a1d26','#4a5068','#5c4c66','#2f3e50','#4d5060','#3b3550','#20242f']}],
 ['Milk',{bg:'#e6ebf5',ink:'#1a2033',l:['#dfe6f3','#ffd3e0','#ffe6c4','#dcd2ff','#c4ecf5','#ffd6d2','#cfdcff']}]];
const LIGHTS=[[60,120,250],[380,220,250],[200,430,250],[30,640,250],[380,690,270],[210,890,220]];
const glass=(id,n,shapes,x,o={})=>{const at={wide:[20,62],strip:[20,470],square:[213,262],mini:[213,262],tall:[20,262],big:[20,250],...o.at},h=fam(id,n,shapes,GP,(C,sh,q)=>{
 const r=SHAPE_[sh]?SHAPE_[sh][2]:76,two=C.clear&&C.ink==='#ffffff',ia=a=>{const t=Math.round(a*255).toString(16).padStart(2,'0'),k=a<1?t:'';return two?{q:'wlt',a:'#10131c'+k,b:'#ffffff'+k}:C.ink+k},c={ink:ia(1),on:two?{q:'wlt',a:'#ffffff',b:'#343a52'}:lumOf(C.ink)<128?'#ffffff':C.l[0].tone?tn(.34,.12,2):mix(C.l[0],'#000000',.25),mute:ia(.8),line:ia(.22),faint:ia(.12),ia,each:f=>two?{q:'wlt',a:f('#10131c'),b:f('#ffffff')}:f(C.ink)};
 const edge=(a,b,m,z)=>({l:[0,0,'W','H'],c:[[0,'#ffffff'+a],[.35,'#ffffff'+b],[.7,'#ffffff'+m],[1,'#ffffff'+z]]});
 return [C.clear?I_('wlt',[R_(0,0,'W','H',0,'#ffffff24')],[R_(0,0,'W','H',0,'#0a0e1e2e')]):inScene([R_(-60,-60,560,3000,0,C.l[0]),...LIGHTS.map(([x,y,r],i)=>R_(x-r,y-r,2*r,2*r,0,{r:[x,y,r],c:[[0,1],[.2,.9],[.4,.64],[.6,.34],[.8,.1],[1,0]].map(([o,a])=>[o,thin_(C.l[i+1],a)])}))]),
  R_(0,0,'W','H',0,edge('52','24','1a','33')),R_(9,9,'W-18','H-18',r-9,null,{s:'#ffffff12',sw:14}),R_(2,2,'W-4','H-4',r-2,null,{s:edge('f2','30','1a','bf'),sw:4}),...x(c,sh,q)]},
 {fam:'glass',view:at,glass:1,rn:{ink:'כתב'},...o});if(o.pics){h.pics=1;h.first=o.first||0}return h};
// thin digits, and light words beside them
const gn=(t,x,y,z,c,o)=>T_(t,x,y,z,'outfit2',c.ink,o),gw=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo3',c.ink,o),gs=(t,x,y,z,c,o)=>T_(t,x,y,z,'outfit4',c.ink,o);
FAMS.push(
/* ---------- the time ---------- */
glass('gclk','Pane',['square','wide','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return [gn('{h2d}','W/2','H/2-38',88,c,{al:'c'}),gn('{m2d}','W/2','H/2+42',88,c,{al:'c'})];
 if(sh==='strip')return [gn('{time}',S_(52),'H/2+2',150,c,{w:'W*.5'}),gw('{wd}',E_(54),'H/2-26',38,c,{al:'e',w:'W*.36'}),gw('{dm}',E_(54),'H/2+28',33,c,{al:'e',w:'W*.36',a:.85})];
 if(sh==='square')return [gn('{h2d}','W/2','H/2-88',210,c,{al:'c'}),gn('{m2d}','W/2','H/2+96',210,c,{al:'c'})];
 if(sh==='tall')return [gn('{h2d}','W/2','H*.24',300,c,{al:'c',w:'W-70'}),gn('{m2d}','W/2','H*.24+262',300,c,{al:'c',w:'W-70'}),gw('{wd}','W/2','H-140',46,c,{al:'c',w:'W-80'}),gw('{dm}','W/2','H-80',36,c,{al:'c',w:'W-80',a:.85})];
 if(sh==='big')return [gn('{time}','W/2','H/2-90',360,c,{al:'c',w:'W-110'}),gw('{wd}','W/2','H/2+146',60,c,{al:'c',w:'W-140'}),R_('W/2-60','H/2+212',120,4,2,c.line),gw('{dm}','W/2','H/2+276',46,c,{al:'c',w:'W-140',a:.85})];
 return [gn('{time}','W/2','H/2-38',290,c,{al:'c',w:'W-110'}),gw('{wd}, {dm}','W/2','H-72',38,c,{al:'c',w:'W-140'})]},{look:'square',z:()=>[['time','השעון','ALARM']]}),
/* ---------- the weather: the hours ahead as one thread of light ---------- */
glass('gwx','Thread',['wide','square','strip','mini','tall','big'],(c,sh)=>{const V=NRM('t(i*2)',11),V0=NRM('t(0)',11),
  thread=(m,y,h,sw,n=6)=>[{k:'vl',n:String(n),px:S_(`${m}+(W-${2*m})/${n-1}*i`),py:`${y}-(${h})*${V}`,f:null,s:c.each(k=>({l:[S_(m),0,E_(m),0],c:[[0,k],[.5,k+'cc'],[1,k+'50']]})),sw},O_(S_(m),`${y}-(${h})*${V0}`,sw*3.6,c.ia(.3)),O_(S_(m),`${y}-(${h})*${V0}`,sw*1.9,c.ink)],
  sg=(x,y,z)=>sign(x,y,z,'ic(0)',{sun:c.ink,moon:c.ink,cloud:c.ink,back:c.ink,rain:c.ink});
 if(sh==='mini')return [gn('{temp}','W/2+8','H/2-14',104,c,{al:'c'}),gw('{cond}','W/2','H-46',26,c,{al:'c',w:'W-44',least:.8})];
 if(sh==='strip')return [gn('{temp}',S_(48),'H/2+4',140,c),gw('{cond}',S_(300),'H/2-26',37,c,{w:'W-480'}),gs('{hilo}',S_(300),'H/2+28',32,c,{a:.85}),sg(E_(100),'H/2',2.7)];
 if(sh==='square')return [gn('{temp}',S_(34),100,136,c),gw('{cond}',S_(38),196,34,c,{w:'W-76'}),...thread(52,'H-92',80,6,5),F_(3,[gs('{hh:i*4}',S_('52+(W-104)/2*i'),'H-42',26,c,{al:'c',a:.85})])];
 if(sh==='tall')return [gn('{temp}',S_(36),116,170,c),gw('{cond}',S_(42),228,38,c,{w:'W-84'}),gs('{hilo}',S_(42),282,33,c,{a:.85}),F_(6,[gs('{hh:i*2}',S_(68),'366+i*(H-420)/6+18',32,c,{al:'c',a:.85}),R_(SB(124,'W-248'),'366+i*(H-420)/6+16','W-248',4,2,c.line),O_(S_(`134+(W-268)*${V}`),'366+i*(H-420)/6+18',10,c.ink),gs('{ht:i*2}',E_(66),'366+i*(H-420)/6+18',34,c,{al:'c'})])];
 if(sh==='big')return [gn('{temp}',S_(50),150,240,c),gw('{cond}',E_(56),118,46,c,{al:'e',w:'W*.42'}),gs('{hilo}',E_(56),184,40,c,{al:'e',a:.85}),...thread(90,'H-390',140,8),F_(6,[gs('{ht:i*2}',S_('90+(W-180)/5*i'),`H-440-140*${V}`,36,c,{al:'c'}),gs('{hh:i*2}',S_('90+(W-180)/5*i'),'H-324',30,c,{al:'c',a:.8})]),R_(56,'H-274','W-112',3,1.5,c.line),F_(7,[gw('{dl:i}',S_('90+(W-180)/6*i'),'H-216',34,c,{al:'c',a:.85}),gs('{dh:i}',S_('90+(W-180)/6*i'),'H-154',40,c,{al:'c'}),gs('{dw:i}',S_('90+(W-180)/6*i'),'H-96',34,c,{al:'c',a:.7})])];
 return [gn('{temp}',S_(44),102,186,c),gw('{cond}',E_(50),74,38,c,{al:'e',w:'W*.44'}),gs('{hilo}',E_(50),128,34,c,{al:'e',a:.85}),...thread(80,'H-108',92,7),F_(6,[gs('{hh:i*2}',S_('80+(W-160)/5*i'),'H-48',29,c,{al:'c',a:.85})])]},{look:'wide',sky:1,z:()=>[['sky','מזג האוויר','WEATHER']]}),
/* ---------- the battery ---------- */
glass('gbat','Rim',['square','wide','strip','mini','tall'],(c,sh)=>{const ring=(x,y,r,w)=>[A_(x,y,r,0,360,c.line,w),A_(x,y,r,0,'max(1,bat*3.6)',c.ink,w)];
 if(sh==='mini')return [...ring('W/2','H/2',78,10),gn('{=bat}','W/2','H/2+3',76,c,{al:'c',w:112})];
 if(sh==='strip')return [R_(SB(16,'max(H-32,(W-32)*bat/100)'),16,'max(H-32,(W-32)*bat/100)','H-32',62,c.ia(.2)),gn('{bat}',S_(54),'H/2+3',124,c),gw('{power}',E_(56),'H/2+3',38,c,{al:'e',w:'W-440'})];
 if(sh==='square')return [...ring('W/2','H/2','min(W,H)*.39',15),gn('{=bat}','W/2','H/2-12',150,c,{al:'c'}),gw('{power}','W/2','H/2+88',28,c,{al:'c',w:210})];
 if(sh==='tall')return [...ring('W/2',236,172,15),gn('{=bat}','W/2',238,150,c,{al:'c'}),gw('{power}','W/2','H-330',42,c,{al:'c',w:'W-80'}),R_(50,'H-262','W-100',3,1.5,c.line),gs('{free}','W/2','H-194',36,c,{al:'c',fh:'heebo3',w:'W-80',a:.85}),gw('{wd}','W/2','H-122',36,c,{al:'c',w:'W-80',a:.85}),gw('{dm}','W/2','H-68',32,c,{al:'c',w:'W-80',a:.7})];
 const r='min(H*.37,W*.182)';return [...ring(E_(`${r}+70`),'H/2',r,15),gn('{bat}',S_(48),'H/2-34',190,c,{w:`W-2*${r}-160`}),gw('{power}',S_(56),'H/2+116',40,c,{w:`W-2*${r}-160`})]},{look:'square',z:()=>[['bat','הסוללה','BATTERY_STATUS']]}),
/* ---------- the day ---------- */
glass('gday','Leaf',['square','wide','strip','mini','tall'],(c,sh)=>{
 if(sh==='mini')return [gw('{wd}','W/2',46,28,c,{al:'c',w:'W-60'}),gn('{n}','W/2','H/2+28',122,c,{al:'c'})];
 if(sh==='strip')return [gn('{n}',S_(52),'H/2+4',160,c),gw('{wd}',E_(56),'H/2-28',42,c,{al:'e',w:'W-380'}),gw('{mon} {year}',E_(56),'H/2+30',34,c,{al:'e',w:'W-380',a:.85})];
 if(sh==='square')return [gw('{wd}','W/2',68,38,c,{al:'c',w:'W-80'}),gn('{n}','W/2','H/2+8',250,c,{al:'c'}),gw('{mon}','W/2','H-62',36,c,{al:'c',w:'W-80',a:.85})];
 if(sh==='tall')return [gw('{wd}','W/2',90,48,c,{al:'c',w:'W-70'}),gn('{n}','W/2','H*.33',320,c,{al:'c',w:'W-50'}),gw('{mon} {year}','W/2','H*.33+200',42,c,{al:'c',w:'W-70',a:.9}),R_(50,'H-262','W-100',3,1.5,c.line),I_('ev(0)',[gw('{et:0}','W/2','H-160',36,c,{al:'c',w:'W-76',lines:2,least:.75,from:'mid',lead:1.2}),gs('{eh:0}','W/2','H-72',32,c,{al:'c',w:'W-76',a:.85})],[gw('{et:0}','W/2','H-150',36,c,{al:'c',w:'W-76'})])];
 return [gn('{n}',S_(54),'H/2+8',330,c,{w:'W*.42'}),gw('{wd}',E_(58),'H/2-44',60,c,{al:'e',w:'W*.44'}),gw('{mon} {year}',E_(58),'H/2+36',42,c,{al:'e',w:'W*.44',a:.85})]},{look:'square',cal:['tall'],z:()=>[['day','התאריך','CALENDAR']]}),
/* ---------- what is next ---------- */
glass('gev','Etched',['wide','square','strip','tall','big'],(c,sh)=>{const none=(z,x,y='H/2')=>I_('ev(0)==0',[gw('{et:0}',S_(x),y,z,c,{w:`W-${2*x}`})]);
 if(sh==='strip')return [I_('ev(0)',[R_(SB(48,8),48,8,'H-96',4,c.ink),gw('{et:0}',S_(84),'H/2-26',46,c,{w:'W-140',lines:1,least:.75}),gs('{ed:0} {eh:0}',S_(84),'H/2+34',34,c,{fh:'heebo3',w:'W-140',a:.85})]),none(42,52)];
 if(sh==='square')return [I_('ev(0)',[gw('{ed:0}',S_(40),66,32,c,{w:'W-80',a:.85}),gw('{et:0}',S_(40),'H/2-6',52,c,{w:'W-80',lines:3,least:.62,from:'mid',lead:1.16}),gs('{eh:0}',S_(40),'H-62',44,c,{fh:'heebo3',w:'W-80'})]),none(38,40)];
 if(sh==='wide')return [I_('ev(0)',[gw('{ev:in}',S_(52),74,34,c,{w:'W*.5',a:.85}),gw('{et:0}',S_(52),'H/2-6',66,c,{w:'W-104',lines:2,least:.62,from:'mid',lead:1.14}),gs('{ed:0} {eh:0}',S_(52),'H-66',42,c,{fh:'heebo3',w:'W-104'})]),none(52,52)];
 const n=sh==='big'?4:4,h=sh==='big'?'(H-60)/4':'(H-44)/4',m=sh==='big'?30:22,p=sh==='big'?44:28;return [F_(n,[I_('ev(i)',[R_(m,`${m}+i*(${h})+6`,`W-${2*m}`,`${h}-12`,sh==='big'?54:52,c.faint),gw('{et:i}',S_(m+p),`${m}+i*(${h})+(${h})*.${sh==='big'?36:34}`,sh==='big'?46:36,c,{w:`W-${2*(m+p)}`,lines:sh==='big'?1:2,least:.72,from:'mid',lead:1.12}),gs('{ed:i} {eh:i}',S_(m+p),`${m}+i*(${h})+(${h})*.${sh==='big'?70:74}`,sh==='big'?34:29,c,{fh:'heebo3',w:`W-${2*(m+p)}`,a:.85})])]),none(42,m+p)]},{look:'wide',cal:1,z:()=>[['ev','האירוע','EVENT']]}),
/* ---------- the music ---------- */
glass('gmus','Lens',['strip','wide','square','mini','tall','big'],(c,sh)=>{const T=(x,y,z,w,o)=>T_('{mt}',x,y,z,'outfit4',c.ink,{fh:'heebo5',w,lines:1,least:.8,...o}),B=(x,y,z,w,o)=>T_('{ma}',x,y,z,'outfit4',c.ink,{fh:'heebo3',w,lines:1,least:.8,a:.85,...o}),disc=(x,y,r)=>[cov(`${x}-${r}`,`${y}-${r}`,2*r,2*r,r,c),A_(x,y,r+12,0,360,c.line,6),A_(x,y,r+12,0,'max(1,360*mat)',c.ink,6)],
  btn=(x,y,g,z)=>[...skipB(`${x}-${g}`,y,z*.8,c.ink,1),...playN(x,y,z*1.2,c.ink),...skipB(`${x}+${g}`,y,z*.8,c.ink)];
 if(sh==='mini')return [...disc('W/2','H/2',76),O_('W/2','H/2',36,'#00000059'),...playN('W/2','H/2',1.5,'#ffffff',100)];
 if(sh==='strip')return [...disc(S_('H/2'),'H/2',68),T(S_('H+6'),'H/2-26',42,'W-H-290'),B(S_('H+6'),'H/2+26',33,'W-H-290'),...playN(PX(),'H/2',2.4,c.ink,60),...skipB(NX(),'H/2',1.9,c.ink)];
 if(sh==='square')return [...disc('W/2','H*.31',98),T('W/2','H-168',40,'W-70',{al:'c'}),B('W/2','H-120',30,'W-70',{al:'c'}),...btn('W/2','H-56',118,1.9)];
 if(sh==='tall')return [...disc('W/2',220,160),T('W/2','H-340',48,'W-76',{al:'c',lines:2,from:'end',lead:1.1}),B('W/2','H-276',34,'W-76',{al:'c'}),R_(44,'H-212','W-88',5,2.5,c.line),R_(44,'H-212','max(5,(W-88)*mat)',5,2.5,c.ink),...btn('W/2','H-110',126,2.5)];
 if(sh==='big')return [...disc('W/2','H*.32',220),T('W/2','H-290',66,'W-130',{al:'c'}),B('W/2','H-218',42,'W-130',{al:'c'}),...btn('W/2','H-108',170,3)];
 const q='min(H,W*.49)',w=`W-${q}-80`;return [...disc(S_(`${q}/2+4`),'H/2',146),T(S_(`${q}+34`),'H/2-84',52,w),B(S_(`${q}+34`),'H/2-22',36,w),...btn(S_(`${q}+(W-${q})/2-4`),'H/2+88',134,2.5)]},{look:'strip',song:1,z:()=>[['song','הנגן','SONG']]}),
/* ---------- a photograph under glass ---------- */
glass('gpho','Slide',['square','wide','tall','mini','big'],(c,sh)=>{const m={mini:16,big:40}[sh]||26,r=SHAPE_[sh][2]-m*.8;return [R_(m,m,`W-${2*m}`,`H-${2*m}`,r,PH(0,m,m,`W-${2*m}`,`H-${2*m}`)),R_(m+1,m+1,`W-${2*m+2}`,`H-${2*m+2}`,r-1,null,{s:'#ffffff59',sw:2.5}),
 R_(m,m,`W-${2*m}`,'H*.4',r,{l:[0,m,0,'H*.4'],c:[[0,'#ffffff2e'],[1,'#ffffff00']]})]},{look:'square',pics:1,first:2,z:()=>[['pic','התמונה','NEXT']]})
);
