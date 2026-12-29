// One landscape behind the whole home screen: every widget of this family is a window, and shows the part of it that lies where the widget stands.
// The landscape is measured in the width of a screen, 412 across. A widget knows sx, sy (the point of the landscape at its corner) and sz (how many
// of its own units one unit of the landscape takes). In the studio each design looks out of a place that suits it, and so it does on the phone until
// the first touch, which tells it where it really stands (widget/Vista.kt). aln is 0 until then.
const VISTA={aln:1,q:[20,62,372],get u(){return CANVAS.w/this.q[2]},
 // at: {shape: [x, y]} for one design
 set(at){const s=shapeOf();this.q=[...at[s]||[20,62],{square:179,tall:179,mini:83,round:179}[s]||372]},tree(at){this.set(at);const [x,y,w]=this.q;return {x,y,w}}};
Object.assign(EXV,{sx:()=>VISTA.q[0],sy:()=>VISTA.q[1],sz:()=>VISTA.u,aln:()=>VISTA.aln});

/* ---------- the four hours of the landscape ---------- */
// deep: what darkens it under words · glow: whatever is lit · dim: whatever waits to be lit · sun [x, y, r], sunc: its colour from the top down
const HOURS={
 night:{sky:['#060a22','#0e1a45','#23407c','#4169a8'],stars:1,sun:[300,142,23],sunc:['#f6efd8','#c3c6d8'],halo:'#b8c8ff',h:['#2f4c8c','#1f3569','#13214b'],mist:'#6f92cc',tree:'#0a1331',water:['#3f62a0','#1f3770','#0f1c45','#080f2b'],fore:'#050a20',deep:'#050a20',glow:'#ffe9b0',dim:'#5a76b0',ink:'#f1f4ff'},
 dawn:{sky:['#4a5b9e','#a888bd','#f0a9a8','#ffd9b0'],stars:0,sun:[262,268,30],sunc:['#ffe2a6','#ff9d8c'],halo:'#ffe3bd',h:['#9a81ab','#6b6795','#474d7c'],mist:'#ffd7c4',tree:'#2c3560',water:['#f0b4ab','#a685ab','#56588c','#323a6b'],fore:'#1d2549',deep:'#2a2c58',glow:'#ffe6b8',dim:'#b294b8',ink:'#fffaf2'},
 day:{sky:['#1a5cad','#2f7fcb','#5da7e2','#a5d4f1'],stars:0,sun:[96,128,27],sunc:['#fff0b0','#ffd45e'],halo:'#fff3c2',h:['#4d93a8','#2f7680','#1d5a5c'],mist:'#cdeaf5',tree:'#0f4241',water:['#7cc0e4','#3787bd','#1d5e97','#123f70'],fore:'#0a302f',deep:'#0c3352',glow:'#ffe27a',dim:'#6fb0c9',ink:'#ffffff'},
 dusk:{sky:['#33296b','#a8497e','#f98d62','#ffcb84'],stars:.55,sun:[118,292,50],sunc:['#ffd785','#ff7f58'],halo:'#ffd9a0',h:['#bb587e','#7a3d77','#472f6b'],mist:'#ff9f78',tree:'#231d4c',water:['#f2906f','#a5527e','#33316e','#1b2152'],fore:'#0e1238',deep:'#1a1645',glow:'#ffdf9c',dim:'#c9789a',ink:'#fff6e4'}};
// 0 night, 1 dawn, 2 day, 3 dusk
const PARTD='mod((now>=rise-45)+(now>=rise+80)+(now>=set-80)+(now>=set+45),4)',byHour=f=>I_(PARTD+'==0',f(HOURS.night),[I_(PARTD+'==1',f(HOURS.dawn),[I_(PARTD+'==2',f(HOURS.day),f(HOURS.dusk))])]);
const VP=[['By the hour',{by:1}],['Dawn',HOURS.dawn],['Day',HOURS.day],['Dusk',HOURS.dusk],['Night',HOURS.night]].map(([n,c])=>[n,{k:n.toLowerCase(),ink:'#fff8ea',bg:(c.by?HOURS.day:c).sky[1],...c}]);
// how low the crest of each ridge stands at x
const CREST=[x=>`(316-46*sin((${x}-130)*0.82)-7*sin(${x}*3.3+20))`,x=>`(371-26*sin((${x}-190)*0.95)-5*sin(${x}*3.9))`,x=>`(430+9*sin(${x}*1.5+40)-3*sin(${x}*5.2))`,()=>'497',x=>`(706+11*sin(${x}*1.4+200))`];
const RIDGE=(k,f,to=900)=>({k:'vl',n:'44',px:'i*10-9',py:CREST[k]('(i*10-9)'),to:String(to),f});
const PINES=(()=>{let a='',b='';for(let i=0;i<50;i++){const x=i*8.6-6,h=10+25*Math.abs(Math.sin(i*1.3)*Math.cos(i*.41+.3)),w=4+h*.1;a+=`M${F2(x-w)} 516L${F2(x)} ${F2(516-h)}L${F2(x+w)} 516Z`;b+=`M${F2(x-w)} 515L${F2(x)} ${F2(515+h*.6)}L${F2(x+w)} 515Z`}return [a,b]})();
const REEDS=(()=>{let s='',h='';for(const [x,y] of [[26,50],[37,72],[49,44],[60,60],[355,46],[368,78],[380,56],[392,88]]){const q=x<200?4:-4;s+=`M${x} 716q${q*.8} ${-y/2} ${q} ${-y}`;h+=`M${x+q} ${716-y-3}v-13`}return [s,h]})();
const inScene=l=>G_('-sx*sz','-sy*sz',l,{z:'sz'});
// The layers of the landscape from the sky to the reeds. what: something that stands inside it, {x, y, w, z, l}: the middle and the size of a line of large
// digits, in the units of the widget. It goes behind every ridge that hides no more than its feet, and in front of the rest
const scape=(p,what,still)=>{const [a,b,r]=p.sun,L=[
  [R_(0,0,412,900,0,{l:[0,0,0,420],c:p.sky.map((c,i)=>[[0,.36,.68,.92][i],c])}),...p.stars?[F_(34,[O_('mod(i*97+31,412)','30+mod(i*61,190)','0.7+mod(i*7,5)*0.22','#ffffff',{a:`${p.stars}*(0.35+mod(i*13,7)*0.09)`})])]:[],
   ...[[3.1,.1],[2.1,.13],[1.45,.18]].map(([k,o])=>O_(a,b,F2(r*k),p.halo,{a:o})),O_(a,b,r,{l:[0,b-r,0,b+r],c:p.sunc.map((c,i)=>[i,c])})],
  [RIDGE(0,{l:[0,268,0,440],c:[[0,p.h[0]],[1,mix(p.h[0],p.mist,.35)]]})],
  [RIDGE(1,{l:[0,340,0,470],c:[[0,p.h[1]],[1,mix(p.h[1],p.mist,.22)]]})],
  [RIDGE(2,p.h[2])],
  [R_(0,512,412,400,0,{l:[0,512,0,730],c:p.water.map((c,i)=>[[0,.2,.62,1][i],c])}),P_(PINES[1],0,0,1,p.tree,{a:.28}),
   ...still?[]:[F_(13,[R_(`${a}-(34-i*1.1+mod(i,3)*9)*${F2(r/50*.5+.5)}`,'520+i*i*1.35',`(68-i*2.2+mod(i,3)*18)*${F2(r/50*.5+.5)}`,'2.4+i*0.2',1.4,p.sunc[0],{a:'0.8-i*0.045'})])],P_(PINES[0],0,0,1,p.tree),R_(0,514,412,2,0,p.tree)],
  [RIDGE(4,p.fore,2400),P_(REEDS[0],0,0,1,null,{s:p.fore,sw:2.4}),P_(REEDS[1],0,0,1,null,{s:p.fore,sw:5})]];
 if(!what)return [inScene(L.flat())];
 const {x,y,w,z,l}=what,X=`(sx+(${x})/sz)`,hid=CREST.map(f=>`(min(${f(`(${X}-(${w})/sz*0.4)`)},min(${f(X)},${f(`(${X}+(${w})/sz*0.4)`)}))<sy+((${y})+(${z})*0.15)/sz)`);
 return L.flatMap((g,k)=>[inScene(g),I_([...k?[hid[k-1]]:[],...hid.slice(k).map(h=>`(1-${h})`)].join('*')||'1',l)])};
// a design: x(c, shape) gives {sunk, still, shade, top}. still: no light of the sun on the water. shade: [side, how far] where words need a darker ground under them; top: what lies over everything
const view=(id,n,shapes,at,x,o={})=>fam(id,n,shapes,VP,(C,sh,q)=>{const pick=k=>C.by?{q:PARTD+'==0',a:HOURS.night[k],b:{q:PARTD+'==1',a:HOURS.dawn[k],b:{q:PARTD+'==2',a:HOURS.day[k],b:HOURS.dusk[k]}}}:C[k],c={ink:C.ink,glow:pick('glow'),dim:pick('dim'),deep:pick('deep')},r=x(c,sh,q);
 const one=p=>{const d=(a)=>p.deep+Math.round(a*255).toString(16).padStart(2,'0'),S=(r.shade||[]).map(([side,far,a=.62])=>side==='b'?R_(0,`H-(${far})`,'W',far,0,{l:[0,`H-(${far})`,0,'H'],c:[[0,d(0)],[.55,d(a*.72)],[1,d(a)]]}):side==='t'?R_(0,0,'W',far,0,{l:[0,0,0,far],c:[[0,d(a)],[.45,d(a*.72)],[1,d(0)]]}):R_(side===(hb()?'s':'e')?`W-(${far})`:0,0,far,'H',0,{l:side===(hb()?'s':'e')?[`W-(${far})`,0,'W',0]:[far,0,0,0],c:[[0,d(0)],[.55,d(a*.72)],[1,d(a)]]}));return [...scape(p,r.sunk,r.still),...S]};
 return [...C.by?[byHour(one)]:one(C),...r.top||[],
  // until it knows where it stands it says how to tell it
  I_('aln==0',[R_(0,0,'W','H',0,(C.by?HOURS.night:C).deep,{a:.55}),...(w=>[R_(`W/2-${w}/2`,'H/2-42',w,84,42,'#ffffff'),T_(sh==='mini'?hb()?'נגיעה ליישור':'Tap to align':hb()?'נגיעה אחת מיישרת לנוף':'One tap fits the view','W/2','H/2',34,'rubik6','#1b2145',{al:'c',w:w-40})])({mini:194,square:416,tall:416}[sh]||480)])]},{fam:'view',view:at,rn:{ink:'כתב'},...o});
// large digits in the landscape: t the words, x and y their middle
const sunk=(t,x,y,z,w,c,o={})=>({x,y,w,z,l:[T_(t,x,y,z,'flex7',c.ink,{al:'c',w,...o})]});
const BIRD='M-20 5Q-11 -9 -1 1.500Q0 2.500 1 1.500Q11 -9 20 5Q10 -2.500 0 8Q-10 -2.500 -20 5Z',big_=(t,x,y,z,c,o)=>T_(t,x,y,z,'outfit2',c.ink,o),say_=(t,x,y,z,c,o={})=>T_(t,x,y,z,'rubik6',c.ink,{...o}),num_=(t,x,y,z,c,o)=>T_(t,x,y,z,'outfit4',c.ink,o);
FAMS.push(
/* ---------- the hour, behind the mountains ---------- */
view('vclk','First Light',['wide','square','strip','mini','tall','big'],{wide:[20,176],square:[213,190],strip:[20,232],mini:[116,252],tall:[20,150],big:[20,130]},(c,sh)=>{
 if(sh==='mini')return {sunk:sunk('{time}','W/2','H/2-14',74,'W-28',c)};
 if(sh==='strip')return {sunk:sunk('{time}',S_('W*.5'),'H/2-6',150,'W-300',c),shade:[['b',90,.4]],top:[say_('{wd}',S_(44),'H-44',30,c,{w:200}),num_('{dm}',E_(44),'H-44',28,c,{al:'e',w:220})]};
 if(sh==='square')return {sunk:sunk('{time}','W/2','H/2-58',164,'W-50',c),shade:[['b',170,.5]],top:[say_('{wd}, {dm}',S_(36),'H-52',30,c,{w:'W-72'})]};
 if(sh==='tall')return {sunk:{x:'W/2',y:300,w:300,z:250,l:[T_('{h2d}','W/2',150,250,'flex7',c.ink,{al:'c'}),T_('{m2d}','W/2',340,250,'flex7',c.ink,{al:'c'})]},shade:[['b',220,.55]],top:[say_('{wd}',S_(38),'H-104',40,c,{w:'W-76'}),num_('{dm}',S_(38),'H-54',32,c,{w:'W-76'})]};
 if(sh==='big')return {sunk:sunk('{time}','W/2',300,360,'W-80',c),shade:[['b',260,.55]],top:[say_('{wd}',S_(60),'H-124',52,c,{w:'W-400'}),num_('{dm}',S_(60),'H-64',38,c),num_('{temp}',E_(60),'H-90',84,c,{al:'e'})]};
 return {sunk:sunk('{time}','W/2',176,262,'W-90',c),shade:[['b',170,.5]],top:[say_('{wd}, {dm}',S_(48),'H-54',34,c,{w:'W-330'}),num_('{temp}',E_(48),'H-54',40,c,{al:'e'})]}},{sky:1,z:()=>[['time','השעון','ALARM']]}),
/* ---------- the weather, and the light that is left ---------- */
view('vwx','Golden Hour',['wide','square','strip','mini','tall','big'],{wide:[20,150],square:[20,206],strip:[20,232],mini:[212,232],tall:[20,62],big:[20,62]},(c,sh)=>{
 if(sh==='mini')return {shade:[['b',210,.5]],top:[big_('{temp}','W/2+6','H/2+6',96,c,{al:'c'})]};
 if(sh==='strip')return {shade:[['s','W*.62',.5]],top:[big_('{temp}',S_(44),'H/2+2',130,c),say_('{cond}',S_(292),'H/2-26',34,c,{w:'W*.4'}),num_('{hilo}',S_(292),'H/2+26',30,c)]};
 if(sh==='square')return {shade:[['b',290,.62]],top:[big_('{temp}',S_(32),'H-150',150,c),say_('{light}',S_(36),'H-52',27,c,{w:'W-72'})]};
 const temp=(y,z)=>big_('{temp}',S_(40),y,z,c);
 if(sh==='wide')return {shade:[['s','W*.66',.42],['b',130,.35]],top:[temp(120,196),say_('{cond}',S_(48),'H-140',36,c,{w:'W*.6'}),say_('{light}',S_(48),'H-56',31,c,{w:'W*.6'}),num_('{hilo}',E_(48),64,32,c,{al:'e'})]};
 if(sh==='tall')return {shade:[['t',330,.35],['b',240,.6]],top:[temp(120,170),say_('{cond}',S_(42),232,36,c,{w:'W-80'}),num_('{hilo}',S_(42),282,31,c),say_('{light}',S_(42),'H-60',29,c,{w:'W-84'})]};
 return {shade:[['t',360,.32],['b',330,.62]],top:[temp(160,250),say_('{cond}',S_(52),320,46,c,{w:'W-110'}),F_(6,[num_('{ht:i*2}',S_('W/6*(i+.5)'),'H-128',42,c,{al:'c'}),num_('{hh:i*2}',S_('W/6*(i+.5)'),'H-74',30,{ink:c.ink},{al:'c',a:.8})]),say_('{light}',S_(52),'H-222',36,c,{w:'W-110'})]}},{sky:1,z:()=>[['sky','השמיים','WEATHER']]}),
/* ---------- the day, behind the mountains ---------- */
view('vday','Ridge',['wide','square','strip','mini','tall','big'],{wide:[20,212],square:[20,236],strip:[20,300],mini:[300,262],tall:[213,190],big:[20,150]},(c,sh)=>{
 if(sh==='mini')return {sunk:sunk('{n}','W/2','H/2-8',138,'W-30',c)};
 if(sh==='strip')return {sunk:sunk('{n}',S_(150),'H/2-4',176,240,c),shade:[['e','W*.6',.45]],top:[say_('{wd}',E_(48),'H/2-26',42,c,{al:'e',w:'W-400'}),say_('{mon}',E_(48),'H/2+30',34,{ink:c.ink},{al:'e',w:'W-400'})]};
 if(sh==='square')return {sunk:sunk('{n}','W/2','H/2-44',290,'W-60',c),shade:[['b',170,.55]],top:[say_('{wd}, {mon}',S_(36),'H-50',31,c,{w:'W-72'})]};
 if(sh==='tall')return {sunk:sunk('{n}','W/2',250,330,'W-40',c),shade:[['b',260,.55]],top:[say_('{wd}',S_(38),'H-110',44,c,{w:'W-76'}),say_('{mon}',S_(38),'H-54',36,c,{w:'W-76'})]};
 if(sh==='big')return {sunk:sunk('{n}','W/2',330,560,'W-100',c),shade:[['b',260,.55]],top:[say_('{wd}',S_(60),'H-124',56,c,{w:'W-120'}),say_('{mon}',S_(60),'H-62',42,c,{w:'W-120'})]};
 return {sunk:sunk('{n}',S_(230),188,330,380,c),shade:[['e','W*.58',.5]],top:[say_('{wd}',E_(52),'H/2-34',58,c,{al:'e',w:'W-520'}),say_('{mon}',E_(52),'H/2+38',44,c,{al:'e',w:'W-520'})]}},{z:()=>[['day','התאריך','CALENDAR']]}),
/* ---------- the next event, down in the valley ---------- */
view('vev','Valley',['wide','square','strip','tall','big'],{wide:[20,300],square:[213,262],strip:[20,352],tall:[213,250],big:[20,250]},(c,sh)=>{
 const none=(z,y)=>I_('ev(0)==0',[say_('{et:0}',S_(44),y,z,c,{w:'W-88'})]);
 if(sh==='strip')return {shade:[['s','W*.8',.55]],top:[I_('ev(0)',[say_('{et:0}',S_(46),'H/2-28',42,c,{w:'W-92',lines:1,least:.75}),num_('{ed:0} {eh:0}',S_(46),'H/2+32',33,c)]),none(40,'H/2')]};
 if(sh==='big'||sh==='tall'){const n=sh==='big'?4:3,h=sh==='big'?138:150,x=sh==='big'?56:36;return {shade:[['b',`${n*h+120}`,.72]],top:[F_(n,[I_('ev(i)',[say_('{et:i}',S_(x),`H-${n*h+30}+i*${h}+30`,sh==='big'?42:33,c,{w:`W-${2*x}`,lines:1,least:.8}),num_('{ed:i} {eh:i}',S_(x),`H-${n*h+30}+i*${h}+${sh==='big'?82:76}`,sh==='big'?32:28,c,{a:.86})])]),none(38,'H-80')]}}
 if(sh==='square')return {shade:[['b',300,.68]],top:[I_('ev(0)',[say_('{et:0}',S_(36),'H-112',40,c,{w:'W-72',lines:3,least:.7,from:'end',lead:1.14}),num_('{ed:0} {eh:0}',S_(36),'H-50',31,c,{w:'W-72'})]),none(36,'H-60')]};
 return {shade:[['s','W*.86',.6]],top:[I_('ev(0)',[say_('{ev:in}',S_(48),74,31,{ink:c.glow},{w:'W-96'}),say_('{et:0}',S_(48),'H/2+18',56,c,{w:'W-200',lines:2,least:.7,from:'mid',lead:1.12}),num_('{ed:0} {eh:0}',S_(48),'H-62',38,c)]),none(48,'H/2')]}},{cal:1,z:()=>[['ev','האירוע','EVENT']]}),
/* ---------- the battery: how much of the light lies on the water ---------- */
view('vbat','Still Water',['wide','square','strip','mini','tall','big'],{wide:[20,520],square:[213,536],strip:[20,536],mini:[300,548],tall:[213,500],big:[20,478]},(c,sh)=>{
 // the lit stripes grow from the bottom
 const col=(x,y,h,w,n)=>[F_(n,[R_(`${x}-(${w})*(0.34+0.66*(0.5+0.5*sin(i*67+20)))/2`,`${y}+(${h})*(i+.5)/${n}-(${h})/${n}*.17`,`(${w})*(0.34+0.66*(0.5+0.5*sin(i*67+20)))`,`(${h})/${n}*.34`,`(${h})/${n}*.17`,{q:`i>=${n}*(1-bat/100)-.5`,a:c.glow,b:c.dim},{a:`pick(i>=${n}*(1-bat/100)-.5,1,.42)`})])];
 if(sh==='mini')return {still:1,shade:[['b',210,.3]],top:[...col('W/2',18,64,150,3),big_('{=bat}','W/2','H/2+34',98,c,{al:'c'})]};
 if(sh==='strip')return {still:1,shade:[['s','W*.6',.4]],top:[big_('{bat}',S_(46),'H/2+2',126,c),say_('{power}',S_(372),'H/2+4',32,c,{w:'W-800'}),...col(E_(210),24,'H-48',320,7)]};
 if(sh==='square')return {still:1,shade:[['b',220,.45]],top:[...col('W/2',36,190,320,7),big_('{bat}',S_(34),'H-128',118,c),say_('{power}',S_(38),'H-48',28,c,{w:'W-76'})]};
 if(sh==='tall')return {still:1,shade:[['b',280,.5]],top:[...col('W/2',60,'H-380',330,12),big_('{bat}',S_(36),'H-152',140,c),say_('{power}',S_(40),'H-58',33,c,{w:'W-80'})]};
 if(sh==='big')return {still:1,shade:[['b',300,.5]],top:[...col('W/2',70,'H-360',640,12),big_('{bat}',S_(52),'H-170',190,c),say_('{power}',S_(58),'H-62',40,c,{w:'W-116'})]};
 return {still:1,shade:[['s','W*.55',.42]],top:[big_('{bat}',S_(44),'H/2-30',180,c),say_('{power}',S_(50),'H-88',36,c,{w:'W*.42'}),...col(E_(240),46,'H-92',370,9)]}},{z:()=>[['bat','הסוללה','BATTERY_STATUS']]}),
/* ---------- the week, as birds over the water ---------- */
view('vwk','Flock',['wide','square','strip','tall','big'],{wide:[20,62],square:[213,62],strip:[20,62],tall:[213,62],big:[20,62]},(c,sh)=>{
 // the first of the week to its last day, today larger and lit
 const birds=(x0,w,y,amp,z,t)=>F_(7,[P_(BIRD,S_(`${x0}+(${w})/7*(i+.5)`),`${y}+${amp}*sin(i*52-40)`,`pick(i==dow,${z*1.45},${z})`,{q:'i==dow',a:c.glow,b:c.ink},{a:'pick(i==dow,1,.72)'}),say_('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),`${y}+${amp}*sin(i*52-40)+${t}`,sh==='square'?27:32,{ink:{q:'i==dow',a:c.glow,b:c.ink}},{al:'c'})]);
 if(sh==='strip')return {top:[birds(40,'W-80','H/2-26',12,1.15,56)]};
 if(sh==='square')return {shade:[['b',170,.5]],top:[birds(24,'W-48',170,30,.95,46),say_('{wd}, {n}',S_(36),'H-50',33,c,{w:'W-72'})]};
 if(sh==='tall')return {shade:[['b',260,.55]],top:[F_(7,[P_(BIRD,S_('W*(.3+.42*(.5+.5*sin(i*74)))'),'80+i*(H-330)/7',`pick(i==dow,2,1.3)`,{q:'i==dow',a:c.glow,b:c.ink},{a:'pick(i==dow,1,.72)'}),say_('{lt:i}',S_('W*(.3+.42*(.5+.5*sin(i*74)))+66'),'84+i*(H-330)/7',33,{ink:{q:'i==dow',a:c.glow,b:c.ink}},{al:'c'})]),say_('{wd}',S_(38),'H-106',44,c,{w:'W-76'}),say_('{dm}',S_(38),'H-52',32,c,{w:'W-76'})]};
 if(sh==='big')return {shade:[['b',260,.55]],top:[birds(50,'W-100',250,60,1.7,70),say_('{wd}',S_(56),'H-124',56,c,{w:'W-112'}),say_('{dm}',S_(56),'H-60',40,c,{w:'W-112'})]};
 return {shade:[['b',170,.45]],top:[birds(50,'W-100',140,28,1.5,62),say_('{wd}, {dm}',S_(50),'H-56',38,c,{w:'W-100'})]}},{z:()=>[['week','השבוע','CALENDAR']]}),
/* ---------- the song: the pines are lit as it goes on ---------- */
view('vmus','Tree Line',['wide','square','strip','mini','tall','big'],{wide:[20,349],square:[20,398],strip:[20,435],mini:[20,441],tall:[20,226],big:[20,220]},(c,sh)=>{
 const pines=(x,w,y,h,n)=>F_(n,[P_('M-5 0L0 -26L5 0Z',`${x}+(${w})/${n}*(i+.5)`,`clamp((514-sy)*sz,${y}-16,${y}+16)`,`(${h})/26*(0.45+0.55*abs(sin(i*74)*cos(i*23+17)))`,{q:`i<mat*${n}`,a:c.glow,b:c.dim},{a:`pick(i<mat*${n},1,.6)`})]),
  btn=(x,y,z,g)=>[...skipB(`${x}-${g}`,y,z*.8,c.ink,1),...playN(x,y,z*1.2,c.ink),...skipB(`${x}+${g}`,y,z*.8,c.ink)],T=(x,y,z,w,o)=>T_('{mt}',x,y,z,'rubik6',c.ink,{w,lines:1,least:.75,...o}),B=(x,y,z,w,o)=>T_('{ma}',x,y,z,'rubik6',c.ink,{w,lines:1,least:.75,a:.82,...o});
 if(sh==='mini')return {still:1,shade:[['b',210,.35]],top:[pines(20,'W-40','H-26',52,9),...playN('W/2','H/2-26',2.5,c.ink,100)]};
 if(sh==='strip')return {still:1,shade:[['b',210,.5]],top:[T(S_(48),56,42,'W-400'),B(S_(48),104,30,'W-400'),pines(40,'W-80','H-18',48,40),...playN(PX(),82,2.4,c.ink,56),...skipB(NX(),82,1.9,c.ink)]};
 if(sh==='square')return {still:1,shade:[['b','H',.55]],top:[T(S_(36),66,42,'W-72'),B(S_(36),116,30,'W-72'),pines(28,'W-56','H-158',74,19),...btn('W/2','H-76',2.3,122)]};
 if(sh==='tall')return {still:1,shade:[['b','H*.7',.6]],top:[T(S_(38),'H-440',46,'W-76',{lines:2,from:'end',lead:1.1}),B(S_(38),'H-376',32,'W-76'),pines(28,'W-56','H-196',110,19),...btn('W/2','H-98',2.5,126)]};
 if(sh==='big')return {still:1,shade:[['b','H*.7',.6]],top:[T(S_(56),'H-430',64,'W-112',{lines:2,from:'end',lead:1.08}),B(S_(56),'H-360',40,'W-112'),pines(50,'W-100','H-190',120,40),...btn('W/2','H-96',3,170)]};
 return {still:1,shade:[['b','H',.55]],top:[T(S_(50),70,50,'W-420'),B(S_(50),126,34,'W-420'),...btn(E_(190),96,2.3,104),pines(44,'W-88','H-40',128,40)]}},{song:1,z:()=>[['song','הנגן','SONG']]})
);
