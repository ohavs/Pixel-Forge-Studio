// The dots family: everything is said in a grid of dots. A dot that has something to say grows, a quiet one stays a speck.
const DP=[['Paper',{bg:'#e4e6ea',ink:'#0c0d10',a:'#2447ff'}],['Coal',{bg:'#101114',ink:'#eef0f3',a:'#ff5a2a'}],['Mint',{bg:'#bfe9d2',ink:'#0c2a1c',a:'#e5341f'}],['Plum',{bg:'#2a1440',ink:'#ffdff2',a:'#c6ff4a'}]];
const dotted=(id,n,sh,x,o={})=>fam(id,n,sh,DP,(C,s,q)=>{const c={...C,off:mix(C.bg,C.ink,.2),mute:mix(C.bg,C.ink,.62)};return [R_(0,0,'W','H',0,c.bg),...x(c,s,q)]},{fam:'dots',...o});
const D_=(t,x,y,z,c,o={})=>T_(t,x,y,z,'doto',c,{fh:'rubik6',...o});
// a field of dots as one path: at says for a place whether it belongs. A stroke with round ends turns every point into a dot
const field=(w,h,step,at,s,sw,o)=>{let d='';for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(at(i,j))d+=`M${F2(i*step)} ${F2(j*step)}h.01`;return P_(d||'M0 0',0,0,1,null,{s,sw,...o})};
// the five skies on a grid of 15 x 14, every one as [the accent dots, the dots of the ink]
const SKYDOTS=(()=>{const H=Math.hypot,on=(m,x,y)=>(i,j)=>(m[j-y]||'')[i-x]==='#',CL=['.....####....','....######...','..#########..','.###########.','#############','#############','.###########.'],MN=['....###','..####','.####','.###','####','####','#####','######......#','.########.###','.###########','..#########','....#####'];
 const sun=(x,y,r,R)=>(i,j)=>H(i-x,j-y)<r||(H(i-x,j-y)>R&&H(i-x,j-y)<R+1.5&&(i===x||j===y||Math.abs(i-x)===Math.abs(j-y))),none=()=>0,big=on(CL,1,4),low=on(CL,2,6),up=on(CL,1,1),half=sun(4,4,2.5,3.5);
 return [[sun(7,6,3.3,5),none],[(i,j)=>half(i,j)&&![-1,0,1].some(a=>[-1,0,1].some(b=>low(i+a,j+b))),low],[none,big],[(i,j)=>j>8&&j<13&&(i+j*2)%4===2&&i>2&&i<13,up],[(i,j)=>(i===10&&j===3)||(i===13&&j===6)||(i===12&&j===0),on(MN,1,1)]]})();
const skyDots=(c,x,y,step,big,w=15,h=14,ox=0,oy=0)=>G_(x,y,[field(w,h,step,()=>1,c.off,step*.24),...SKYDOTS.map(([a,b],k)=>I_('ic(0)=='+k,[field(w,h,step,(i,j)=>a(i-ox,j-oy),c.a,step*big),field(w,h,step,(i,j)=>b(i-ox,j-oy),c.ink,step*big)]))]);
// a grid is read from the side where reading begins. lit: the part of the moon in the light, on a row of half width h
const SX=x=>S_(x),lit=(n,h)=>`pick(moon<14,i-${n}>cos(moon*360/28)*${F2(h)},i-${n}<0-cos(moon*360/28)*${F2(h)})`;
FAMS.push(
dotted('dwx','Pixel sky',['wide','square','strip','mini','tall','big'],(c,sh)=>{
 if(sh==='mini')return [skyDots(c,'W/2-84','H/2-78',12,.8)];
 if(sh==='strip')return [D_('{temp}',S_(48),'H/2+2',118,c.ink,{w:236}),T_('{cond}',S_(300),'H/2-24',36,'rubik6',c.ink,{w:'W-590'}),T_('{hilo}',S_(300),'H/2+27',33,'rubik6',c.mute),skyDots(c,EB(46,182),'H/2-84.5',13,.8)];
 if(sh==='square')return [skyDots(c,EB(38,238),38,17,.8),D_('{temp}',S_(38),'H-120',112,c.ink),T_('{cond}',S_(42),'H-46',32,'rubik6',c.mute,{w:'W-84'})];
 if(sh==='wide')return [skyDots(c,EB(50,364),'H/2-169',26,.8),D_('{temp}',S_(46),'H/2-36',196,c.ink),T_('{cond}',S_(52),'H/2+92',42,'rubik6',c.ink,{w:'W-500'}),T_('{hilo}',S_(52),'H/2+148',36,'rubik6',c.mute)];
 if(sh==='tall')return [skyDots(c,'W/2-182',54,26,.8),D_('{temp}',S_(38),520,184,c.ink,{w:'W-76'}),T_('{cond}',S_(44),634,42,'rubik6',c.ink,{w:'W-88'}),F_(4,[T_('{hh:i*3+3}',S_('44+(W-88)/4*(i+.5)'),'H-128',30,'rubik6',c.mute,{al:'c'}),T_('{ht:i*3+3}',S_('46+(W-88)/4*(i+.5)'),'H-78',42,'rubik6',c.ink,{al:'c'})])];
 const u='(W-120)/19';return [skyDots(c,'W/2-388',56,43.1,.8,19,13,2,-1),R_(0,'H-292','W',292,0,c.bg),D_('{temp}',S_(48),'H-178',220,c.ink),T_('{cond}',E_(50),'H-208',46,'rubik6',c.ink,{al:'e',w:'W-540'}),T_('{hilo}',E_(50),'H-146',42,'rubik6',c.mute,{al:'e'}),T_('{wind}',E_(50),'H-88',36,'rubik6',c.mute,{al:'e'})]},{sky:1,look:'wide',z:()=>[['now','מזג האוויר','WEATHER']]}),
dotted('dbat','Hundred',['square','wide','strip','mini'],(c,sh)=>{const f={q:'(bat<=20)*(chg==0)',a:c.a,b:c.ink},dot=(x,y,r,s,v='bat')=>O_(x,y,`pick(i<${v},${r},${s})`,{q:`i<${v}`,a:f,b:c.off});
 if(sh==='mini')return [F_(25,[dot(SX('W/2-68+34*mod(i,5)'),'H/2+68-34*floor(i/5)',13.5,4,'bat/4')])];
 if(sh==='square')return [F_(100,[dot(SX('50+(W-100)/9*mod(i,10)'),'H-50-(H-100)/9*floor(i/10)',15,4.6)])];
 if(sh==='wide')return [D_('{=bat}',S_(46),'H/2-28',212,f),T_('{power}',S_(52),'H-88',38,'rubik6',c.mute,{w:310}),F_(100,[dot(SX('430+(W-486)/9*mod(i,10)'),'H-54-(H-108)/9*floor(i/10)',14.6,4.4)])];
 return [D_('{=bat}%',S_(48),'H/2+2',108,f),F_(75,[dot(SX('330+(W-382)/14*floor(i/5)'),'H/2+60-30*mod(i,5)',11.6,3.6,'bat*.75')])]},{look:'square',z:()=>[['bat','הסוללה','BATTERY_STATUS']]}),
dotted('dclk','Sixty',['square','wide','strip','mini','tall'],(c,sh)=>{const f=(v)=>({q:v,a:c.a,b:c.ink}),ring=(x,y,r,k)=>F_(60,[G_(x,y,[O_(0,-r,`pick(i<=mn,${9.5*k},pick(mod(i,5)==0,${6*k},${3.4*k}))`,{q:'i<=mn',a:c.a,b:{q:'mod(i,5)==0',a:c.ink,b:c.mute}})],{rot:'i*6'})]);
 if(sh==='mini')return [ring('W/2','H/2',82,.56),D_('{h2d}','W/2','H/2-27',58,c.ink,{al:'c'}),D_('{m2d}','W/2','H/2+29',58,c.ink,{al:'c'})];
 if(sh==='square')return [ring('W/2','H/2',180,1),D_('{h2d}','W/2','H/2-64',144,c.ink,{al:'c'}),D_('{m2d}','W/2','H/2+66',144,c.ink,{al:'c'})];
 const dot=(x,y,r,s)=>O_(x,y,`pick(i<=mn,${r},${s})`,{q:'i<=mn',a:c.a,b:c.off});
 if(sh==='wide')return [D_('{time}','W/2','H/2-52',292,c.ink,{al:'c',w:'W-84'}),F_(60,[dot(SX('56+(W-112)/29*mod(i,30)'),'H-88+36*floor(i/30)',11,4.2)])];
 if(sh==='strip')return [D_('{time}',S_(46),'H/2+2',138,c.ink),F_(60,[dot(SX('530+(W-584)/14*mod(i,15)'),'H/2-45+30*floor(i/15)',11,3.8)])];
 return [D_('{h2d}','W/2','H*.17',240,c.ink,{al:'c',w:'W-60'}),D_('{m2d}','W/2','H*.42',240,c.ink,{al:'c',w:'W-60'}),F_(60,[dot(SX('56+(W-112)/9*mod(i,10)'),'H*.62+(H*.38-56)/5*floor(i/10)',14,4.8)])]},{look:'strip',z:()=>[['time','השעה','ALARM']]}),
dotted('dmon','Dot month',['square','wide','tall'],(c,sh)=>{const at=(x0,w,top,bot,R)=>[F_(7,[T_('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),top,R*1.5,'rubik6',c.mute,{al:'c'})]),F_('mlen',[O_(S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),`${top}+${R*1.4}+(H-${bot}-${top}-${R*1.4})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5)`,`pick(i+1==dom,${R},pick(i+1<dom,${R*.62},${R*.27}))`,{q:'i+1==dom',a:c.a,b:c.ink})])];
 if(sh==='square')return [T_('{wd}',S_(42),68,42,'rubik6',c.ink,{w:'W-190'}),D_('{n}',E_(38),68,92,c.a,{al:'e'}),...at(26,'W-52',138,24,21)];
 if(sh==='wide')return [D_('{n}',S_(42),'H/2-36',236,c.a),T_('{wd}',S_(50),'H-108',44,'rubik6',c.ink,{w:300}),T_('{mon} {year}',S_(50),'H-56',34,'rubik6',c.mute,{w:300}),...at(400,'W-440',62,34,25)];
 return [D_('{n}',S_(36),142,236,c.a),T_('{wd}',S_(44),292,48,'rubik6',c.ink,{w:'W-88'}),T_('{mon} {year}',S_(44),350,36,'rubik6',c.mute,{w:'W-88'}),...at(26,'W-52',444,40,23)]},{look:'wide',z:()=>[['month','החודש','CALENDAR']]}),
dotted('dhr','Equaliser',['wide','strip','big'],(c,sh)=>{const wide=sh==='wide',rows=sh==='strip'?5:sh==='wide'?8:14,n=12,x0=sh==='strip'?300:56,top=sh==='strip'?34:sh==='wide'?128:270,bot=sh==='strip'?34:78,sy=`(H-${top}-${bot})/${rows-1}`,v=`(1+${rows-1}*${NRM('t(j)',n)})`,r=sh==='strip'?11:sh==='wide'?13:18;
 return [...sh==='strip'?[D_('{temp}',S_(46),'H/2+2',118,c.ink)]:sh==='wide'?[D_('{temp}',S_(46),68,104,c.ink),T_('{cond}',E_(48),68,38,'rubik6',c.mute,{al:'e',w:'W-380'})]:[D_('{temp}',S_(46),130,210,c.ink),T_('{cond}',E_(48),100,46,'rubik6',c.ink,{al:'e',w:'W-500'}),T_('{hilo}',E_(48),160,42,'rubik6',c.mute,{al:'e'})],
  F_(n,[F_(rows,[O_(S_(`${x0}+(W-${x0+56})/${n-1}*j`),`H-${bot}-${sy}*i`,`pick(i<${v},${r},${F2(r*.3)})`,{q:`i<${v}`,a:{q:'j==0',a:c.a,b:c.ink},b:c.off})]),...sh==='strip'?[]:[I_('mod(j,2)==0',[T_('{hh:j}',S_(`${x0}+(W-${x0+56})/${n-1}*j`),'H-36',sh==='big'?36:28,'rubik6',c.mute,{al:'c'})])]],'j')]},{sky:1,look:'strip',z:()=>[['hours','השעות','WEATHER']]}),
dotted('dnext','Countdown',['wide','square','strip'],(c,sh)=>{const n=sh==='square'?20:sh==='wide'?48:24,k=sh==='square'?10:24,x=SX(`${sh==='strip'?52:50}+(W-${sh==='strip'?104:100})/${k-1}*mod(i,${k})`),r=sh==='square'?12:sh==='wide'?11.5:11,v=`till/${sh==='wide'?30:60}`;
 // a dot for every hour that is left, on the wide one for every half
 const row=y=>I_('till>0',[F_(n,[O_(x,`${y}+${sh==='wide'?38:36}*floor(i/${k})`,`pick(i<${v},${r},${F2(r*.36)})`,{q:`i<${v}`,a:c.a,b:c.off})])]);
 if(sh==='strip')return [T_('{ev:title}',S_(46),66,46,'rubik6',c.ink,{w:'W-330',lines:1,least:.8}),D_('{ev:time}',E_(46),68,60,c.ink,{al:'e',w:220}),row('H-52')];
 if(sh==='square')return [T_('{ev:title}',S_(42),70,46,'rubik6',c.ink,{w:'W-84',lines:3,lead:1.12}),D_('{ev:time}',S_(40),'H-134',92,c.ink,{w:'W-80'}),row('H-76')];
 return [T_('{ev:title}',S_(46),84,62,'rubik6',c.ink,{w:'W-92',lines:2,lead:1.12}),D_('{ev:time}',S_(46),'H-158',112,c.ink,{w:'W/2-60'}),T_('{ev:in}',E_(48),'H-150',44,'rubik6',c.a,{al:'e',w:'W/2-70'}),row('H-84')]},{cal:1,look:'square',z:()=>[['ev','האירוע הבא','EVENT']]}),
dotted('dmoon','Dot moon',['square','mini','wide'],(q,sh)=>{const day=lumOf(q.bg)>lumOf(q.ink),c=day?{...q,bg:q.ink,ink:q.bg,mute:mix(q.ink,q.bg,.45),a:lumOf(q.a)<110?mix(q.a,'#ffffff',.45):q.a}:q;const m=15,R=m/2,step=sh==='mini'?12.4:sh==='wide'?26:26,big=step*.42,sm=step*.13,rows=F0(m,j=>{const y=j-(m-1)/2,h=Math.sqrt(Math.max(0,R*R-y*y)),n=Math.floor(h);return F_(2*n+1,[O_(`(i-${n})*${step}`,F2(y*step),`pick(LIT,${F2(big)},${F2(sm)})`.replace('LIT',lit(n,h)),{q:lit(n,h),a:c.ink,b:c.mute})])});
 if(sh==='wide')return [R_(0,0,'W','H',0,c.bg),G_(EB('H/2+6',0),'H/2',rows),T_('{moonname}',S_(48),'H/2-50',60,'rubik6',c.ink,{w:'W-500',lines:2,from:'mid',lead:1.1}),T_('{moonpct}',S_(48),'H-86',44,'rubik6',c.a)];return [R_(0,0,'W','H',0,c.bg),G_('W/2','H/2',rows)]},{sky:1,look:'square',z:()=>[['moon','הירח','EDIT']]})
);
