// Music: what plays on the phone now, whichever app plays it. The phone tells the name of the song, who plays it, its cover and how far it went
// (widget/Music.kt), and here a sample song stands in its place.
// a design says which sample shows it best: o.song, counted from 1
// Values: mst 0 nobody let Rega see the player, 1 nothing was played yet, 2 there is a song · mpl it plays now · mat how much of it has passed, 0 to 1 · mco it has a cover
// Words: {mt} its name · {ma} who plays it · {ml} how long it is
// The cover is an ink like a photograph: {pic:0,song:1,x,y,w,h}. And so are its colours: {tone:[lightness, strength, which hue, opacity]}, lightness 0 to 1,
// the first hue the eye meets or the second one. What is written in tones can be read on any cover, for only the hue is the cover's.
const SONGS=[
 {t:['לילה בחוף','Night by the Sea'],a:['נועה והים','Noa and the Sea'],l:214,at:.62,p:{i:'a1'},h:[-.424,.437],c:.95},
 {t:['פריחה','Soft Petals'],a:['שלושה צבעים','Three Colours'],l:187,at:.36,p:{i:'a2'},h:[.495,-.391],c:1},
 {t:['השעה הכחולה','Before the Light'],a:['קו הירח','Moonline'],l:252,at:.48,p:{i:'a3'},h:[-1.725,-.825],c:1},
 {t:['קו ועיגול','Line and Circle'],a:['רביעיית הנייר','Paper Quartet'],l:165,at:.7,p:{i:'a4'},h:[.626,1.526],c:1},
 {t:['אחרי הגשם','After the Rain'],a:['יער צפוני','Northern Wood'],l:238,at:.3,p:{i:'a5'},h:[2.761,3.661],c:.77}];
for(const s of SONGS)Object.assign(s.p,{w:600,h:600,x:.5,y:.5});
const SONG={q:0,st:2,pl:1,co:1,get s(){return SONGS[this.q]||SONGS[0]},get cover(){return this.s.p},
 // what a cover brings: [two hues], and how much of a colour there is in it
 look(im){const r=PIC.hues(im);return r.grey?{h:[1.35,1.35],c:.12}:{h:[+r.h.toFixed(3),+r.h2.toFixed(3)],c:+Math.min(1,.5+r.C*3.4).toFixed(2)}},
 tone([L,C,k=0,a=1]){const s=this.st<2?SONGS[0]:this.s,c=PIC.hex(L,C*s.c,s.h[k]);return a<1?c+Math.round(a*255).toString(16).padStart(2,'0'):c},
 text(k,h){const L=h?0:1,s=this.s;return k==='mt'?[['הנגן לא מחובר','Player not connected'],['שקט עכשיו','Quiet now'],s.t][this.st][L]:k==='ma'?[['נגיעה כאן מחברת','Tap to connect'],['נגיעה פותחת את הנגן','Tap to open the player'],s.a][this.st][L]:this.st<2?'':(l=>(l<3600?'':(l/3600|0)+':')+(l<3600?l/60|0:String(l/60%60|0).padStart(2,'0'))+':'+String(l%60).padStart(2,'0'))(s.l)}};
Object.assign(EXV,{mst:()=>SONG.st,mpl:()=>SONG.st<2?0:SONG.pl,mat:()=>SONG.st<2?0:SONG.s.at,mco:()=>SONG.st<2?0:SONG.co});
// a place for a touch, of which nothing is seen: PLAY, NEXT, PREV
NODE.vm=()=>'';

/* ---------- what every one of them is made of ---------- */
const tn=(L,C,k=0,a=1)=>({tone:[L,C,k,a]}),MU=(x,y,w,h)=>({pic:0,song:1,x,y,w,h}),V_=(t,x,y,w,h)=>({k:'vm',t,x,y,w,h});
// the same colour, lighter to look through
const thin_=(c,a)=>c.tone?{tone:[...c.tone.slice(0,3),a]}:c+Math.round(a*255).toString(16).padStart(2,'0');
const NOTE='M0 -9V1.550A4 4 0 1 0 2 5V-5H6V-9Z';
// the colours of a cover on its deep side and on its pale side, and two grounds that never change. on: what is written on the accent
const DEEP={bg:tn(.25,.055),ink:tn(.965,.012),mute:tn(.79,.045),line:tn(.4,.06),a:tn(.82,.13),b:tn(.8,.14,1),on:tn(.22,.05)},PALE={bg:tn(.945,.025),ink:tn(.24,.05),mute:tn(.5,.055),line:tn(.86,.045),a:tn(.56,.17),b:tn(.64,.16,1),on:'#ffffff'};
const MP=[['Cover',DEEP],['Daylight',PALE],['Black',{bg:'#0b0b0d',ink:'#ffffff',a:tn(.8,.14),b:tn(.8,.14,1),on:'#0b0b0d'}],['White',{bg:'#ffffff',ink:'#14151a',a:tn(.58,.18),b:tn(.66,.16,1),on:'#ffffff'}]];
const own=C=>C.mute?C:{...C,mute:mix(C.bg,C.ink,.62),line:mix(C.bg,C.ink,.15),on:C.on||(lumOf(C.a)>140?'#101114':'#ffffff')};
const song=(id,n,sh,first,x,o={})=>fam(id,n,sh,o.pals||MP,(C,s,q)=>x(o.raw?C:own(C),s,q),{rn:{bg:'רקע',ink:'כתב',a:'הדגשה'},z:()=>[['song','הנגן','SONG']],song:first,...o});
// signs, about 22 across
const playS=(x,y,z,f)=>G_(x,y,[I_('mpl',[R_(-9.5,-11,7,22,3,f),R_(2.5,-11,7,22,3,f)],[P_('M-6 -9L9.500 0L-6 9Z',0,0,1,f,{s:f,sw:4})])],{z}),skipS=(x,y,z,f,back)=>G_(x,y,[P_('M-8 -7L3 0L-8 7Z',0,0,1,f,{s:f,sw:3.6}),R_(6.5,-9,3.8,18,1.9,f)],{z,rot:back?180:0});
// t: half the side of the place that takes the touch
const playB=(x,y,r,f,ink,t=r*1.2)=>[O_(x,y,r,f),playS(x,y,r/27,ink),V_('PLAY',`${x}-${t}`,`${y}-${t}`,2*t,2*t)],playN=(x,y,z,ink,t=60)=>[playS(x,y,z,ink),V_('PLAY',`${x}-${t}`,`${y}-${t}`,2*t,2*t)],skipB=(x,y,z,f,back,t=50)=>[skipS(x,y,z,f,back),V_(back?'PREV':'NEXT',`${x}-${t}`,`${y}-${t}`,2*t,2*t)];
// back, play, on: they run from left to right in every language, and so does the line of what has passed
// at the end of a strip there is room for two
const PX=()=>hb()?96:'W-204',NX=()=>hb()?204:'W-80';
const row3=(x,y,gap,r,c)=>[...skipB(`${x}-${gap}`,y,r/24,c.ink,1),...playB(x,y,r,c.a,c.on),...skipB(`${x}+${gap}`,y,r/24,c.ink)],passed=(x,y,w,h,c)=>[R_(x,y,w,h,h/2,c.line),R_(x,y,`max(${h},(${w})*mat)`,h,h/2,c.a)];
// the cover in a frame or in a circle, and a note where there is none
const noted=(x,y,z,c)=>G_(x,y,[P_(NOTE,1,0,1,c.mute)],{z}),cov=(x,y,w,h,r,c)=>I_('mco',[R_(x,y,w,h,r,MU(x,y,w,h))],[R_(x,y,w,h,r,c.line),noted(`${x}+(${w})/2`,`${y}+(${h})/2`,`min(${w},${h})/46`,c)]),
 covO=(x,y,r,c)=>I_('mco',[O_(x,y,r,MU(`${x}-(${r})`,`${y}-(${r})`,`2*(${r})`,`2*(${r})`))],[O_(x,y,r,c.line),noted(x,y,`(${r})/26`,c)]);
const name_=(x,y,z,c,w,o={})=>T_('{mt}',x,y,z,'geist6',c.ink,{fh:'heebo7',w,lines:1,least:.8,...o}),by_=(x,y,z,c,w,o={})=>T_('{ma}',x,y,z,'geist5',c.mute,{fh:'heebo5',w,lines:1,least:.8,...o});
// the ground rises over the picture, softly: from nothing at one end of the line to all of it at the other
const rise_=(x,y,w,h,line,c,most=1)=>R_(x,y,w,h,0,{l:line,c:[[0,thin_(c,0)],[.3,thin_(c,.26*most)],[.6,thin_(c,.72*most)],[.82,thin_(c,.94*most)],[1,thin_(c,most)]]});
const CPM=[['Cover',PALE],...CP];

/* ---------- a cover that melts into its own colour ---------- */
FAMS.push(
song('mful','Melt',['wide','square','strip','mini','tall','big'],1,(c,sh)=>{const g=R_(0,0,'W','H',0,c.bg),pic=(x,y,w,h)=>I_('mco',[R_(x,y,w,h,0,MU(x,y,w,h))],[R_(x,y,w,h,0,c.line),noted(`${x}+(${w})/2`,`${y}+(${h})*.42`,`min(${w},${h})/60`,c)]);
 if(sh==='mini')return [R_(0,0,'W','H',0,c.line),I_('mco',[R_(0,0,'W','H',0,MU(0,0,'W','H'))]),R_(0,0,'W','H',0,thin_(c.bg,.34)),A_('W/2','H/2',58,0,'360*mat',c.a,8),O_('W/2','H/2',58,null,{s:thin_(c.ink,.28),sw:8}),...playN('W/2','H/2',2.5,c.ink,100)];
 if(sh==='wide'){const s='min(H*1.16,W*.58)',x=`${s}+10`,w=`W-${s}-54`;return [g,pic(SB(0,s),0,s,'H'),rise_(SB(0,s+'+2'),0,s+'+2','H',[S_(s+'*.36'),0,S_(s),0],c.bg),name_(S_(x),'H/2-72',50,c,w,{lines:2,from:'end',lead:1.06}),by_(S_(x),'H/2-16',33,c,w),...passed(SB(x,w),'H/2+34',w,9,c),...row3(S_(`${x}+(${w})/2`),'H/2+128',104,48,c)]}
 if(sh==='strip'){const s='(H*1.5)',x=`${s}+4`,w=`W-${s}-290`;return [g,pic(SB(0,s),0,s,'H'),rise_(SB(0,s+'+2'),0,s+'+2','H',[S_(s+'*.3'),0,S_(s),0],c.bg),name_(S_(x),'H/2-40',42,c,w),by_(S_(x),'H/2+10',31,c,w),...passed(SB(x,w),'H/2+48',w,8,c),...playB(PX(),'H/2',50,c.a,c.on,54),...skipB(NX(),'H/2',2,c.ink)]}
 const low=(from)=>[rise_(0,from,'W',`H-(${from})+1`,[0,from,0,'H-60'],c.bg)];
 if(sh==='square')return [g,pic(0,0,'W','H*.86'),...low('H*.24'),name_(S_(36),'H-122',44,c,'W-192',{lines:2,from:'end',lead:1.04}),by_(S_(36),'H-74',30,c,'W-192'),...playB(E_(84),'H-104',48,c.a,c.on),...passed(36,'H-36','W-72',7,c)];
 if(sh==='tall')return [g,pic(0,0,'W','min(H*.64,W*1.3)'),rise_(0,'H*.24','W','H*.42',[0,'H*.24',0,'min(H*.64,W*1.3)'],c.bg),name_('W/2','H-296',52,c,'W-72',{lines:2,from:'end',lead:1.04,al:'c'}),by_('W/2','H-240',34,c,'W-72',{al:'c'}),...passed(40,'H-194','W-80',9,c),...row3('W/2','H-102',122,56,c)];
 return [g,pic(0,0,'W','H*.82'),rise_(0,'H*.34','W','H*.5',[0,'H*.34',0,'H*.82'],c.bg),name_(S_(50),'H-206',68,c,'W-500',{lines:2,from:'end',lead:1.04}),by_(S_(50),'H-136',42,c,'W-500'),...passed(50,'H-70','W-100',10,c),...row3(E_(224),'H-176',132,64,c)]},{fam:'song',look:'wide'}),

/* ---------- clean: one card ---------- */
song('cmus','Player',['wide','square','strip','mini','tall','big'],5,(c,sh)=>{const g=R_(0,0,'W','H',0,c.bg);
 if(sh==='mini')return [g,O_('W/2','H/2',82,null,{s:c.line,sw:9}),A_('W/2','H/2',82,0,'360*mat',c.a,9),O_('W/2','H/2',66,c.line),I_('mco',[O_('W/2','H/2',66,MU('W/2-66','H/2-66',132,132))]),O_('W/2','H/2',34,c.bg),...playN('W/2','H/2',1.35,c.ink,100)];
 if(sh==='wide'){const s='min(H-80,W*.42)',x=`40+${s}+36`,w=`W-${s}-120`;return [g,cov(SB(40,s),`(H-${s})/2`,s,s,44,c),name_(S_(x),'H/2-62',50,c,w,{lines:2,from:'end',lead:1.06}),by_(S_(x),'H/2-8',34,c,w),...passed(SB(x,w),'H/2+38',w,10,c),...row3(S_(`${x}+(${w})/2`),'H/2+122',112,50,c)]}
 if(sh==='strip'){const s='(H-56)',x=`28+${s}+30`,w=`W-${s}-340`;return [g,cov(SB(28,s),28,s,s,38,c),name_(S_(x),'H/2-40',42,c,w),by_(S_(x),'H/2+10',31,c,w),...passed(SB(x,w),'H/2+48',w,8,c),...playB(PX(),'H/2',50,c.a,c.on,54),...skipB(NX(),'H/2',2,c.ink)]}
 if(sh==='square')return [g,cov(SB(36,'min(200,H*.5)'),36,'min(200,H*.5)','min(200,H*.5)',38,c),...playB(E_(88),88,50,c.a,c.on),...skipB(E_(88),186,1.9,c.ink),name_(S_(38),'H-128',44,c,'W-76'),by_(S_(38),'H-78',32,c,'W-76'),...passed(38,'H-42','W-76',8,c)];
 if(sh==='tall'){const s='min(W-68,H*.44)';return [g,cov(`(W-${s})/2`,34,s,s,50,c),name_(S_(38),`${s}+34+(H-${s}-34)*.17`,50,c,'W-76'),by_(S_(38),`${s}+34+(H-${s}-34)*.17+56`,35,c,'W-76'),...passed(38,'H-206','W-76',10,c),...row3('W/2','H-108',124,58,c)]}
 const s='(H*.5)',x=`48+${s}+40`,w=`W-${s}-136`;return [g,cov(SB(48,s),48,s,s,58,c),name_(S_(x),`48+${s}/2-6`,60,c,w,{lines:3,from:'end',lead:1.08}),by_(S_(x),`48+${s}/2+58`,40,c,w,{lines:2,lead:1.1}),T_('{ml}','W-50','H-250',34,'geist5',c.mute,{al:hb()?'s':'e'}),...passed(48,'H-216','W-96',12,c),...row3('W/2','H-112',164,70,c)]},{fam:'clean',pals:CPM,look:'wide'}),

/* ---------- a record half out of its sleeve ---------- */
song('mvin','Record',['wide','square','strip','mini','tall','big'],4,(c,sh)=>{const g=R_(0,0,'W','H',0,c.bg),
 // it turns as the song goes on
 rec=(x,y,R)=>G_(x,y,[O_(0,0,100,'#121214'),F_(6,[O_(0,0,'94-i*9.4',null,{s:'#ffffff14',sw:1.3})]),...[34,214].map(r=>G_(0,0,[P_(wedge(96,13),0,0,1,'#ffffff17')],{rot:r})),O_(0,0,38,'#121214'),G_(0,0,[covO(0,0,36,c)],{rot:'mat*720'}),O_(0,0,4.6,c.bg)],{z:`(${R})/100`});
 if(sh==='mini')return [g,rec('W/2','H/2','min(W,H)/2-12'),O_('W/2','H/2',36,'#00000066'),...playN('W/2','H/2',1.6,'#ffffff',100)];
 if(sh==='wide'){const s='min(H-112,W*.36)',y=`(H-${s})/2`,x=`48+${s}*1.45+30`,w=`W-${s}*1.45-122`;return [g,rec(S_(`48+${s}`),'H/2',`${s}*.455`),cov(SB(48,s),y,s,s,26,c),name_(S_(x),'H/2-46',48,c,w,{lines:2,from:'end',lead:1.06}),by_(S_(x),'H/2+8',33,c,w),...skipB(S_(`${x}+(${w})/2`)+'-104','H/2+104',2,c.ink,1),...playB(S_(`${x}+(${w})/2`),'H/2+104',46,c.a,c.on),...skipB(S_(`${x}+(${w})/2`)+'+104','H/2+104',2,c.ink)]}
 if(sh==='strip'){const s='(H-60)',x=`30+${s}*1.45+24`,w=`W-${s}*1.45-334`;return [g,rec(S_(`30+${s}`),'H/2',`${s}*.455`),cov(SB(30,s),30,s,s,18,c),name_(S_(x),'H/2-24',42,c,w),by_(S_(x),'H/2+29',31,c,w),...playB(PX(),'H/2',50,c.a,c.on,54),...skipB(NX(),'H/2',2,c.ink)]}
 if(sh==='square'){const s='min(W*.5,H*.5)';return [g,rec(S_(`36+${s}`),`36+${s}/2`,`${s}*.455`),cov(SB(36,s),36,s,s,20,c),name_(S_(38),'H-116',44,c,'W-184',{lines:2,from:'mid',lead:1.04}),by_(S_(38),'H-48',31,c,'W-184'),...playB(E_(84),'H-84',48,c.a,c.on)]}
 if(sh==='tall'){const s='min(W-96,H*.38)';return [g,rec('W/2',`44+${s}`,`${s}*.455`),cov(`(W-${s})/2`,44,s,s,26,c),name_('W/2',`${s}*1.455+44+(H-${s}*1.455-44-170)*.34`,48,c,'W-72',{al:'c'}),by_('W/2',`${s}*1.455+44+(H-${s}*1.455-44-170)*.34+54`,34,c,'W-72',{al:'c'}),...row3('W/2','H-96',122,54,c)]}
 const R='min(W*.31,H*.29)';return [g,rec('W/2',`40+${R}`,R),name_('W/2','H-262',60,c,'W-120',{al:'c'}),by_('W/2','H-200',40,c,'W-120',{al:'c'}),...row3('W/2','H-96',156,62,c)]},{fam:'song',look:'wide'}),

/* ---------- a cover in its own light ---------- */
song('mglo','Halo',['square','wide','strip','mini','tall','big'],3,(c,sh)=>{const dark=c.bg.tone?c.bg.tone[0]<.5:lumOf(c.bg)<128,L=dark?.6:.84,A=dark?.95:.9,glow=(x,y,r,k)=>R_(0,0,'W','H',0,{r:[x,y,r],c:[[0,tn(L,.2,k,A)],[.45,tn(L,.2,k,A*.42)],[1,tn(L,.2,k,0)]]}),
 g=[R_(0,0,'W','H',0,c.bg),glow(E_('W*.12'),'H*.04','max(W,H)*.78',1),glow(S_('W*.14'),'H*.72','max(W,H)*.86',0)],k={...c,line:thin_(c.ink,.24),a:c.ink,mute:thin_(c.ink,.82)},
 ring=(x,y,r,sw)=>[covO(x,y,r,c),O_(x,y,`(${r})+${sw*2.1}`,null,{s:k.line,sw}),A_(x,y,`(${r})+${sw*2.1}`,0,'360*mat',c.ink,sw)],mid=(x,y,z,t)=>[O_(x,y,z*24,thin_(c.bg,.72)),...playN(x,y,z,c.ink,t)];
 if(sh==='mini')return [...g,...ring('W/2','H/2','min(W,H)/2-34',7),...mid('W/2','H/2',1.5,100)];
 if(sh==='square')return [...g,...ring('W/2','H*.38','H*.24',9),...mid('W/2','H*.38',1.8,100),name_('W/2','H-92',42,k,'W-72',{al:'c'}),by_('W/2','H-44',30,k,'W-72',{al:'c'})];
 const three=(x,y,gap,z)=>[...skipB(`${x}-${gap}`,y,z*.86,c.ink,1),...playN(x,y,z*1.24,c.ink),...skipB(`${x}+${gap}`,y,z*.86,c.ink)];
 if(sh==='wide'){const r='min(H*.34,W*.18)',x=`64+2*${r}+52`,w=`W-2*${r}-164`;return [...g,...ring(S_(`64+${r}`),'H/2',r,11),name_(S_(x),'H/2-46',52,k,w,{lines:2,from:'end',lead:1.06}),by_(S_(x),'H/2+12',34,k,w),...three(S_(`${x}+min(170,(${w})/2)`),'H/2+110',120,2.4)]}
 if(sh==='strip'){const r='(H/2-46)',x=`40+2*${r}+44`,w=`W-2*${r}-346`;return [...g,...ring(S_(`42+${r}`),'H/2',r,8),name_(S_(x),'H/2-24',42,k,w),by_(S_(x),'H/2+29',31,k,w),...playN(PX(),'H/2',2.5,c.ink,56),...skipB(NX(),'H/2',2,c.ink)]}
 if(sh==='tall'){const r='min(W*.34,H*.19)';return [...g,...ring('W/2',`${r}+76`,r,11),name_('W/2',`${r}*2+110+(H-${r}*2-110)*.3`,52,k,'W-72',{al:'c',lines:2,from:'end',lead:1.06}),by_('W/2',`${r}*2+110+(H-${r}*2-110)*.3+58`,35,k,'W-72',{al:'c'}),...three('W/2','H-112',128,2.6)]}
 const r='min(W*.24,H*.235)';return [...g,...ring('W/2',`${r}+82`,r,14),name_('W/2','H-278',62,k,'W-120',{al:'c'}),by_('W/2','H-212',42,k,'W-120',{al:'c'}),...three('W/2','H-100',160,2.9)]},{fam:'song',look:'square'}),

/* ---------- shapes ---------- */
song('smus','Flower',['wide','square','strip','mini','tall','big'],2,(c0,sh)=>{const hue=!!c0.bg.tone,c=hue?{...c0,k:c0.ink}:{...SPC(c0),k:SPC(c0).on(c0.bg)},onb=hue?'#ffffff':c.on(c.b),flower=(x,y,R)=>I_('mco',[P_(CUTS_.flower(R),x,y,1,MU(`${x}-${R}`,`${y}-${R}`,2*R,2*R))],[P_(CUTS_.flower(R),x,y,1,c.a),G_(x,y,[P_(NOTE,1,0,1,c.ink)],{z:R/24})]),
 btn=(x,y,R)=>[FL(8,R,.085,x,y,c.b),playS(x,y,R/29,onb),V_('PLAY',`${x}-${R*1.1}`,`${y}-${R*1.1}`,R*2.2,R*2.2)],nxt=(x,y,R,f,i)=>[O_(x,y,R,f),...skipB(x,y,R/24,i,0,R*1.1)],
 // a wave as long as the place, and the part of it that has passed
 wave=(x,y,w,f,back)=>{const d=waves(0,1400,0,8,56);return [G_(x,y,[P_(d,0,0,1,null,{s:back,sw:9})],{clip:R_(-5,-24,`(${w})+10`,48,5,null)}),G_(x,y,[P_(d,0,0,1,null,{s:f,sw:9})],{clip:R_(-5,-24,`max(10,(${w})*mat+5)`,48,5,null)})]};
 const T=(x,y,z,w,o)=>name_(x,y,z,{ink:c.k},w,o),B=(x,y,z,w,o)=>by_(x,y,z,{mute:c.k},w,{a:.72,...o});
 if(sh==='mini')return [flower('W/2','H/2',100),O_('W/2','H/2',40,c.b),...playN('W/2','H/2',1.6,onb,100)];
 if(sh==='strip'){const w='W-554';return [R_(6,16,'W-12','H-32',89,c.bg),flower(S_(104),'H/2',86),T(S_(212),'H/2-38',42,w),B(S_(212),'H/2+10',30,w),...wave(SB(212,w),'H/2+50',w,c.b,thin_(c.k,.22)),...btn(hb()?100:'W-206','H/2',62),...nxt(hb()?212:'W-90','H/2',40,c.a,c.ink)]}
 if(sh==='wide'){const x='420',w='W-478';return [R_(SB('160','W-168'),30,'W-168','H-60',120,c.bg),flower(S_(208),'H/2',200),T(S_(x),'H/2-68',52,w,{lines:2,from:'end',lead:1.06}),B(S_(x),'H/2-14',34,w),...wave(SB(x,w),'H/2+34',w,c.b,thin_(c.k,.22)),...btn(S_(`${x}+(${w})/2`),'H/2+116',62),...nxt(S_(`${x}+(${w})/2`)+'+116','H/2+116',38,c.a,c.ink),...[O_(S_(`${x}+(${w})/2`)+'-116','H/2+116',38,c.a),...skipB(S_(`${x}+(${w})/2`)+'-116','H/2+116',1.6,c.ink,1,42)]]}
 if(sh==='square')return [flower('W/2','H/2-26',194),pill('W/2','H-76','W-28',118,-4,c.bg,[T(hb()?'W/2-48':'48-W/2',-20,40,'W-190'),B(hb()?'W/2-48':'48-W/2',24,28,'W-190')]),...btn(E_(78),'H-88',64)];
 if(sh==='tall')return [R_(8,'H*.3','W-16','H*.7-8',96,c.bg),flower('W/2',220,212),T('W/2',`(H+440)/2-116`,50,'W-90',{al:'c',lines:2,from:'mid',lead:1.05}),B('W/2',`(H+440)/2-44`,34,'W-90',{al:'c'}),...wave(56,'H-218','W-112',c.b,thin_(c.k,.22)),...btn('W/2','H-116',76),...nxt('W/2+132','H-116',44,c.a,c.ink),O_('W/2-132','H-116',44,c.a),...skipB('W/2-132','H-116',1.8,c.ink,1,48)];
 return [flower('W/2','H*.33',290),pill('W/2','H*.65','W-80',190,-3,c.bg,[T(0,-34,62,'W-190',{al:'c'}),B(0,38,40,'W-190',{al:'c'})]),...btn('W/2','H-104',96),...nxt('W/2+184','H-104',62,c.a,c.ink),O_('W/2-184','H-104',62,c.a),...skipB('W/2-184','H-104',2.5,c.ink,1,66)]},
 {fam:'shapes',bare:1,raw:1,look:'square',pals:[['Cover',{bg:tn(.9,.06),ink:tn(.27,.07),a:tn(.84,.13,1),b:tn(.62,.2),c:tn(.95,.03)}],...SP]}),

/* ---------- poster ---------- */
song('pmus','Headline',['wide','square','strip','mini','tall','big'],4,(c0,sh)=>{const hue=!!c0.bg.tone,c=hue?{...c0,on:()=>c0.ink}:PO(c0),k=c.on(c.bg),pic=(x,y,w,h)=>I_('mco',[R_(x,y,w,h,0,MU(x,y,w,h))],[R_(x,y,w,h,0,c.b),G_(`${x}+(${w})/2`,`${y}+(${h})/2`,[P_(NOTE,1,0,1,c.on(c.b))],{z:`min(${w},${h})/40`})]),
 // the band is filled as the song goes on
 band=(x,y,w,h)=>[B_(x,y,w,h,c.a),B_(x,y,`(${w})*mat`,h,c.c)],who=(x,y,w,h,o={})=>W_('{ma}',x,y,w,h,c.on(c.a),{lo:.9,hi:1.9,...o}),rnd=(x,y,r)=>playB(x,y,r,c.ink,hue?c.c:lumOf(c.ink)>128?'#0a0a12':'#ffffff');
 if(sh==='mini')return [B_(0,0,'W','H',c.a),B_(0,'H*(1-mat)','W','H*mat+1',c.c),...playN('W/2','H/2',4.6,c.on(c.a),100)];
 if(sh==='strip'){const tw=hb()?'W-H-280':'W-H-326';return [B_(0,0,'W','H',c.bg),pic(SB(0,'H'),0,'H','H'),W_('{mt}',SB('H+30',tw),28,tw,'H-116',k,{lines:2,gap:8,hi:2.2}),...band(SB('H','W-H'),'H-62','W-H',62),who(SB('H+30',tw),'H-50',tw,38),...rnd(hb()?100:'W-216','H/2',62),...skipB(hb()?214:'W-84','H/2-26',2,k,0,48)]}
 if(sh==='square')return [B_(0,0,'W','H',c.bg),pic(EB(0,'W*.36'),0,'W*.36','H-112'),W_('{mt}',SB(30,'W*.64-56'),30,'W*.64-56','H-172',k,{lines:3,gap:10}),...band(0,'H-112','W',112),who(SB(30,'W-176'),'H-86','W-176',60),...rnd(E_(76),'H-112',58)];
 if(sh==='wide'){const p='min(H*.88,W*.46)',r=`(W-${p})`,x=SB(`${p}+34`,`${r}-68`),m=S_(`${p}+${r}/2`);return [B_(0,0,'W','H',c.bg),pic(SB(0,p),0,p,'H'),W_('{mt}',x,30,`${r}-68`,'H-228',k,{lines:3,gap:12}),W_('{ma}',x,'H-172',`${r}-68`,40,k,{lo:.9,hi:1.9}),...band(SB(p,r),'H-112',r,112),...skipB(`${m}-128`,'H-56',2.3,c.on(c.a),1),...rnd(m,'H-56',46),...skipB(`${m}+128`,'H-56',2.3,c.on(c.a))]}
 if(sh==='tall')return [B_(0,0,'W','H',c.bg),pic(0,0,'W','H*.42'),W_('{mt}',32,'H*.42+34','W-64','H*.58-292',k,{lines:3,gap:12}),W_('{ma}',32,'H-226','W-64',48,k,{lo:.9,hi:1.9}),...band(0,'H-150','W',150),...skipB('W/2-128','H-75',2.6,c.on(c.a),1),...rnd('W/2','H-75',56),...skipB('W/2+128','H-75',2.6,c.on(c.a))];
 return [B_(0,0,'W','H',c.bg),pic(SB(0,'W*.5'),0,'W*.5','H*.46'),...band(SB('W*.5','W*.5'),0,'W*.5','H*.46'),...rnd(S_('W*.75'),'H*.23-30',96),...skipB(S_('W*.75')+'-80','H*.23+128',3,c.on(c.a),1),...skipB(S_('W*.75')+'+80','H*.23+128',3,c.on(c.a)),W_('{mt}',40,'H*.46+38','W-80','H*.54-172',k,{lines:3,gap:16}),W_('{ma}',40,'H-108','W-80',68,k,{lo:.9,hi:1.9})]},
 {fam:'poster',raw:1,look:'wide',rn:{bg:'רקע 1',a:'רקע 2',b:'רקע 3',c:'רקע 4',ink:'כתב'},pals:[['Cover',{bg:tn(.72,.17),ink:tn(.2,.05),a:tn(.9,.09,1),b:tn(.62,.17,1),c:tn(.8,.15,1)}],...PP]}),

/* ---------- dots ---------- */
song('dmus','Halftone',['wide','square','strip','mini','tall','big'],1,(c0,sh)=>{const hue=!!c0.bg.tone,c=hue?c0:{...c0,off:mix(c0.bg,c0.ink,.2),mute:mix(c0.bg,c0.ink,.62)},neg=hue||lumOf(c.bg)<128?{}:{neg:1},g=R_(0,0,'W','H',0,c.bg),
 half=(x,y,w,h,n)=>I_('mco',[{k:'vh',song:1,pic:0,x,y,w,h,n,c:c.ink,...neg}],[noted(`${x}+(${w})/2`,`${y}+(${h})/2`,`min(${w},${h})/40`,{mute:c.off})]),
 line=(x,y,w,n,r)=>F_(n,[O_(`${x}+(${w})*(i+.5)/${n}`,y,`pick(i<mat*${n},${r},${F2(r*.42)})`,{q:`i<mat*${n}`,a:c.a,b:c.mute})]),t=(x,y,z,w,o={})=>D_('{mt}',x,y,z,c.ink,{w,lines:1,least:.8,...o}),b=(x,y,z,w,o={})=>T_('{ma}',x,y,z,'rubik6',c.mute,{w,lines:1,least:.8,...o}),
 three=(x,y,gap,z)=>[...skipB(`${x}-${gap}`,y,z*.86,c.ink,1),...playN(x,y,z*1.3,c.a),...skipB(`${x}+${gap}`,y,z*.86,c.ink)];
 if(sh==='mini')return [g,I_('mco',[half('W/2-86','H/2-86',172,172,15)]),O_('W/2','H/2',42,c.bg),...playN('W/2','H/2',1.8,c.a,100)];
 if(sh==='strip'){const w='W-H-316';return [g,half(SB(24,'H-48'),24,'H-48','H-48',18),t(S_('H+10'),'H/2-36',46,w),b(S_('H+10'),'H/2+14',30,w),line(SB('H+10',w),'H/2+58',w,18,6.5),...playN(PX(),'H/2',2.7,c.a,56),...skipB(NX(),'H/2',2,c.ink)]}
 if(sh==='square')return [g,half(SB(34,'min(H-196,W*.62)'),34,'min(H-196,W*.62)','min(H-196,W*.62)',24),...playN(E_(78),86,2.6,c.a,58),...skipB(E_(78),196,2,c.ink),t(S_(36),'H-122',46,'W-72'),b(S_(36),'H-74',30,'W-72'),line(32,'H-36','W-64',22,6)];
 if(sh==='wide'){const s='min(H-80,W*.42)',x=`40+${s}+38`,w=`W-${s}-122`;return [g,half(SB(40,s),`(H-${s})/2`,s,s,32),t(S_(x),'H/2-66',56,w,{lines:2,from:'end',lead:1.02}),b(S_(x),'H/2-8',34,w),line(SB(x,w),'H/2+48',w,24,7),...three(S_(`${x}+(${w})/2`),'H/2+124',118,2.3)]}
 if(sh==='tall'){const s='min(W-68,H*.44)';return [g,half(`(W-${s})/2`,34,s,s,32),t(S_(36),`${s}+34+(H-${s}-34)*.2`,56,'W-72'),b(S_(36),`${s}+34+(H-${s}-34)*.2+58`,34,'W-72'),line(32,'H-196','W-64',22,7),...three('W/2','H-100',124,2.7)]}
 const s='(H*.54)';return [g,half(SB(48,s),48,s,s,40),D_('{ml}',E_(48),48+40,72,c.mute,{al:'e'}),t(S_(48),'H-306',78,'W-96'),b(S_(50),'H-226',44,'W-96'),line(44,'H-160','W-88',36,8),...three('W/2','H-82',160,2.9)]},
 {fam:'dots',raw:1,look:'square',pals:[['Cover',{bg:tn(.2,.04),ink:tn(.93,.03),a:tn(.78,.16,1),off:tn(.38,.05),mute:tn(.72,.05)}],...DP]})
);
