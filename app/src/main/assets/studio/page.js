// Pages: what a person writes into a widget: a list to tick off, habits, a day to wait for, a note.
// face.page: {v: when it last changed, n: its name,
//  l: [{i, t, d}] a list, d is the day a line was ticked; [{i, t, on: [days]}] habits. after: 'clear' (a ticked line is gone the next day) or 'daily' (open again every morning)
//  to, from, y: the day to wait for, the day the waiting began, 1 when it comes every year. t: the words of a note}
// Days are counted from 1.1.1970. The home screen changes a page too (widget/Page.kt), and the newer of the two always wins.
const dayNo=(D=DAY0)=>Math.round(Date.UTC(D.getFullYear(),D.getMonth(),D.getDate())/864e5),dayOf=n=>new Date(n*864e5);
// what stands in a page nobody wrote yet, in the studio only
const PSHOW={
 todo:(h,sh)=>{const [n,d]={square:[4,1],wide:[6,2],strip:[5,1],mini:[6,2],tall:[9,2],big:[7,2]}[sh]||[6,2];return {n:h?'היום':'Today',l:(h?['לקנות חלב וקפה','להתקשר לדנה','לשלוח את הטפסים','להזמין תור לרופא','לקפל כביסה','לסדר את המרפסת','להדפיס כרטיסים','לחדש ביטוח','לתקן את האופניים']:['Buy milk and coffee','Call Dana','Send the forms','Book the dentist','Fold the laundry','Tidy the balcony','Print the tickets','Renew insurance','Fix the bike']).slice(0,n).map((t,i)=>({i:'s'+i,t,...i>=n-d?{d:dayNo()}:{}}))}},
 habit:h=>({n:h?'הרגלים':'Habits',l:(h?['לשתות מים','להתאמן','לקרוא','לישון מוקדם','לכתוב יומן']:['Drink water','Work out','Read','Sleep early','Journal']).map((t,i)=>({i:'s'+i,t,on:Array.from({length:99},(_,b)=>b).filter(b=>[b%11!==8,b%6!==4,b&&b%5!==3,b&&b%4!==3,b%3===1][i]).map(b=>dayNo()-b)}))}),
 count:h=>({n:h?'חופשה ביוון':'Greece',to:dayNo()+24,from:dayNo()-41}),
 note:h=>({n:'',t:h?'מה שלא רושמים, שוכחים':'Write it down or let it go'})};
const PAGE={q:{},kind:'',
 // the page itself, or a sample while nobody wrote anything. In the editor a countdown without a day says what it will be on the home screen: to the new year
 get c(){const h=hb(),own=!this.blank(this.q)||this.kind==='count'&&typeof ED!=='undefined'&&ED.on,k=this.kind+h+own+shapeOf();if(this.mq===this.q&&this.mk===k)return this.mc;this.mq=this.q;this.mk=k;return this.mc=own?this.q||{}:{...PSHOW[this.kind](h,shapeOf()),...this.q}},
 blank:q=>!q||!(q.l||q.to!==undefined||q.t!==undefined),
 // a line that was ticked yesterday may be gone by now
 kept:q=>(q.l||[]).filter(x=>!(q.after==='clear'&&x.d<dayNo())),
 items(){const q=this.c,t=dayNo();if(this.kind==='habit')return (q.l||[]).map(x=>({...x,d:(x.on||[]).includes(t)}));
  const m=this.kept(q).map(x=>({...x,d:q.after==='daily'?x.d===t:x.d!==undefined}));return [...m.filter(x=>!x.d),...m.filter(x=>x.d)]},
 hit(i,b){const x=(this.c.l||[])[i];return +!!(x&&x.on&&x.on.includes(dayNo()-b))},
 run(i){let b=this.hit(i,0)?0:1,n=0;while(this.hit(i,b)){n++;b++}return n},
 week(i){let n=0;for(let b=0;b<7;b++)n+=this.hit(i,b);return n},
 // the same day in another year; the 29th of February moves to the 28th
 year(d,y){const D=dayOf(d);return Math.min(Date.UTC(y,D.getUTCMonth(),D.getUTCDate()),Date.UTC(y,D.getUTCMonth()+1,0))/864e5},
 // [from, to], of the turn that is on now
 span(){const q=this.c,t=dayNo(),Y=DAY0.getFullYear();if(q.to===undefined)return [this.year(0,Y),this.year(0,Y+1)];if(!q.y)return [Math.min(q.from??q.to-30,q.to-1),q.to];const a=this.year(q.to,Y);return a>=t?[this.year(q.to,Y-1),a]:[a,this.year(q.to,Y+1)]},
 left(){return this.span()[1]-dayNo()},
 // what it is called until somebody gives it a name
 plain(h,q){return {todo:h?'רשימה':'List',habit:h?'הרגלים':'Habits',count:q.to===undefined?(h?'שנה חדשה':'New year'):h?'היום הגדול':'The big day',note:h?'פתק':'Note'}[this.kind]},
 name(h){return this.c.n||this.plain(h,this.c)},
 // what the phone gets: the page, and the colours of the card that opens from the widget
 tree(f,o){const q=f.page||{};return {kind:o.kind,rtl:hb(),bg:o.bg,ink:o.ink,a:o.a,on:lumOf(o.a)>140?'#101014':'#ffffff',...q}},
 text(k,i,h){const n=this.kind==='count'?this.left():0,a=Math.abs(n);switch(k){
  case 'pg':return this.name(h);case 'pi':return (this.items()[i]||{}).t||'';case 'rn':return ''+this.run(i);
  case 'cd':return n?''+a:h?'היום':'Today';case 'cw':return n?(h?(a===1?'יום':'ימים')+(n<0?' עברו':''):(a===1?'day':'days')+(n<0?' ago':'')):'';
  case 'cs':return h?(n===0?'היום':n===1?'מחר':n===2?'מחרתיים':n>0?`עוד ${n} ימים`:n===-1?'אתמול':`לפני ${a} ימים`):n===0?'Today':n===1?'Tomorrow':n>0?`In ${n} days`:n===-1?'Yesterday':`${a} days ago`;
  case 'cdt':{const D=dayOf(this.span()[1]);return `${D.getUTCDate()} ${h?'ב':''}${HMON[h?'he':'en'][D.getUTCMonth()]}`}
  case 'nt':return this.c.t||'';
  case 'ph':return {todo:h?'נגיעה כאן מוסיפה את השורה הראשונה':'Tap to add the first line',habit:h?'נגיעה כאן מוסיפה הרגל':'Tap to add a habit',note:h?'נגיעה כאן פותחת פתק לכתיבה':'Tap to write a note'}[this.kind]||''}}};
Object.assign(EXV,{pn:()=>PAGE.items().length,pd:()=>PAGE.items().filter(x=>x.d).length,say:()=>+!!(PAGE.kind==='note'?PAGE.c.t:PAGE.kind==='count'||(PAGE.c.l||[]).length),left:()=>PAGE.left(),part:()=>{const [a,b]=PAGE.span();return Math.min(1,Math.max(0,(dayNo()-a)/(b-a)))}});
Object.assign(EXF,{dn:i=>+!!(PAGE.items()[i]||{}).d,hit:n=>PAGE.hit(Math.floor(n/100),n%100),run:i=>PAGE.run(i),wk:i=>PAGE.week(i)});
// where a touch ticks the line i. Nothing is seen of it. On every design the sign ticks, and the words open the page
NODE.vz=()=>'';
const Z_=(x,y,w,h,i='i')=>({k:'vz',x,y,w,h,i});
const TICKD='M-8 .500L-2.500 6L8 -6';
// a ring that waits, or a full one with a tick
const tick=(q,x,y,r,f,on,line)=>I_(q,[O_(x,y,r,f),P_(TICKD,x,y,r/16,null,{s:on,sw:3.4})],[O_(x,y,r-2,null,{s:line,sw:4})]);
const pageOf=(kind,o)=>({page:kind,z:()=>[['all','הכול',kind==='count'?'EDIT':'PAGE']],...o});
// an empty page says what a touch would do
const orHint=(c,l,o={})=>shapeOf()==='mini'?[I_('say',l,[O_('W/2','H/2',74,null,{s:c.line,sw:13}),P_('M0 -26V26M-26 0H26','W/2','H/2',1,null,{s:c.a,sw:11})])]:[I_('say',l,[T_('{ph}','W/2','H/2',o.z||40,o.fam||'geist6',o.c||c.ink,{fh:o.fh||'heebo7',al:'c',w:'W-90',lines:3,from:'mid',least:.5})])];
const quadOf=(c,f)=>petals(c).map((k,j)=>I_(`mod(i,4)==${j}`,f(k,c.on(k),j)));
FAMS.push(
clean('clist','List',['square','wide','strip','mini','tall','big'],(c,sh)=>{const ring=mix(c.bg,c.ink,.3),ink={q:'dn(i)',a:c.mute,b:c.ink};
 if(sh==='mini')return orHint(c,[I_('pn>pd',[O_('W/2','H/2',74,null,{s:c.line,sw:13}),A_('W/2','H/2',74,0,'360*pd/max(1,pn)',c.b,13),T_('{=pn-pd}','W/2','H/2+2',74,'geist6',c.ink,{al:'c'})],[O_('W/2','H/2',80,c.b),P_(TICKD,'W/2','H/2',4.4,null,{s:c.bg,sw:3.2})])]);
 // the first line that is still open; once ticked, the next one takes its place
 if(sh==='strip')return orHint(c,[I_('pn>pd',[O_(S_(104),'H/2',44,null,{s:ring,sw:6}),Z_(SB(0,210),0,210,'H',0),T_('{pi:0}',S_(178),'H/2',54,'geist6',c.ink,{fh:'heebo7',w:'W-330',lines:2,from:'mid',least:.7}),T_('{=pn-pd}',E_(88),'H/2+2',46,'geist6',c.mute,{al:'c'})],[O_(S_(104),'H/2',46,c.b),P_(TICKD,S_(104),'H/2',2.7,null,{s:c.bg,sw:3.4}),T_(hb()?'הכול בוצע':'All done',S_(178),'H/2',54,'geist6',c.ink,{fh:'heebo7'})])]);
 const y2='170+mod(i,3)*82',big=sh==='big',e=big?92:sh==='tall'?82:78,top=big?206:sh==='tall'?166:162;
 return orHint(c,[T_('{pg}',S_(46),big?88:72,big?60:46,'geist6',c.ink,{fh:'heebo7',w:'W-190'}),I_('pn>pd',[T_('{=pn-pd}',E_(big?84:72),big?90:74,big?52:42,'geist6',c.a,{al:'c'})],[O_(E_(72),72,27,c.b),P_(TICKD,E_(72),72,1.6,null,{s:c.bg,sw:3.4})]),
  sh==='wide'?F_('6',[I_('i<pn',(x=>[tick('dn(i)',S_(`66+W*.5*${x}`),y2,21,c.b,c.bg,ring),T_('{pi:i}',S_(`106+W*.5*${x}`),y2,37,'geist5',ink,{fh:'heebo5',w:'W*.5-134',lines:1,least:.84}),Z_(SB(`W*.5*${x}`,126),`${y2}-41`,126,82)])('floor(i/3)'))]):F_(`floor((H-${top-e/2+12})/${e})`,[I_('i<pn',[tick('dn(i)',S_(66),`${top}+i*${e}`,big?24:21,c.b,c.bg,ring),T_('{pi:i}',S_(big?116:106),`${top}+i*${e}`,big?42:37,'geist5',ink,{fh:'heebo5',w:`W-${big?160:146}`,lines:1,least:.84}),Z_(SB(0,big?150:130),`${top}+(i-.5)*${e}`,big?150:130,e)])])])},pageOf('todo',{look:'square'})),
shapes('slist','Stickers',['square','wide','strip','tall','big'],(c,sh)=>{const most={square:3,wide:3,strip:1,tall:6,big:6}[sh],n=`clamp(pn,1,${most})`,u=`((H-4)/${n})`,y=`(2+${u}*(i+.5))`,r=`min(${u}/2-5,84)`,s=`min(${u}*.27,46)`;
 return [I_('say',[F_(n,quadOf(c,(f,on,j)=>[R_(2,`2+${u}*i+4`,'W-4',`${u}-8`,r,f),Z_(SB(0,144),`2+${u}*i`,144,u),
  I_('dn(i)',[G_(S_(82),y,[P_(bloom(BLOOMS[j][0],46,BLOOMS[j][1],BLOOMS[j][2]),0,0,1,on),P_(TICKD,0,1,2.3,null,{s:f,sw:3.6})],{z:`${s}/46`})],[O_(S_(82),y,`${s}*.86`,null,{s:on,sw:6})]),
  T_('{pi:i}',S_(146),y,sh==='big'?54:46,'flex7',on,{fh:'rubik6',w:'W-186',lines:2,from:'mid',least:.62,a:'pick(dn(i),.5,1)'})]))],[R_(2,2,'W-4','H-4',84,c.a),T_('{ph}','W/2','H/2',42,'flex7',c.on(c.a),{fh:'rubik6',al:'c',w:'W-90',lines:3,from:'mid',least:.6})])]},pageOf('todo',{look:'wide'})),
poster('plist','Marker',['square','wide','strip','tall','big'],(c,sh)=>{const most={square:4,wide:3,strip:1,tall:6,big:5}[sh],n=`clamp(pn,1,${most})`,u=`(H/${n})`,F=[c.a,c.b,c.bg,c.c],p=sh==='strip'?26:20,s=`min(${u}-${2*p},${sh==='big'?108:92})`,y=`${u}*i+(${u}-${s})/2`,x=SB(`58+${s}`,`W-90-${s}`),say=k=>W_('{pi:i}',x,`${u}*i+${p}`,`W-90-${s}`,`${u}-${2*p}`,k),
  box=(k,f,on)=>[B_(SB(32,s),y,s,s,k),on?P_(TICKD,S_(`32+${s}/2`),`${u}*(i+.5)`,`${s}/26`,null,{s:f,sw:4.6,cap:'square'}):B_(SB(41,`${s}-18`),`${y}+9`,`${s}-18`,`${s}-18`,f)];
 return [B_(0,0,'W','H',c.a),I_('say',[F_(n,[...F.map((f,k)=>I_(`mod(i,4)==${k}`,[I_('dn(i)',[B_(0,`${u}*i`,'W',`${u}+1`,mix(f,c.ink,.78)),say(mix(f,c.ink,.34)),B_(x+'-10',`${u}*(i+.5)-5`,`W-70-${s}`,10,f),...box(f,mix(f,c.ink,.78),1)],[B_(0,`${u}*i`,'W',`${u}+1`,f),say(c.on(f)),...box(c.on(f),f)])])),Z_(SB(0,`${s}+46`),`${u}*i`,`${s}+46`,u)])],[W_('{ph}',34,34,'W-68','H-68',c.on(c.a),{lines:3,gap:14})])]},pageOf('todo',{look:'square'})),
clean('cnote','Note',['square','wide','strip','tall','big'],(c,sh)=>{const [z,n]={square:[60,5],wide:[72,4],strip:[54,2],tall:[62,10],big:[104,7]}[sh];return [R_(SB(36,9),40,9,'H-80',4.5,c.a),I_('say',[T_('{nt}',S_(74),'H/2',z,'geist6',c.ink,{fh:'heebo5',w:'W-116',lines:n,from:'mid',least:.46,lead:1.2})],[T_('{ph}',S_(74),'H/2',44,'geist5',c.mute,{fh:'heebo5',w:'W-116',lines:3,from:'mid',least:.6})])]},pageOf('note',{look:'square'})),
poster('pnote','Loud',['wide','square','strip','mini','tall','big'],(c,sh)=>{const p=sh==='mini'?20:sh==='strip'?28:36,L={square:4,wide:3,strip:1,mini:3,tall:6,big:5}[sh];return [B_(0,0,'W','H',c.b),W_(`{nt}`,p,p,`W-${2*p}`,`H-${2*p}`,c.on(c.b),{lines:L,gap:sh==='mini'?8:16}),I_('say==0',[W_('{ph}',p,p,`W-${2*p}`,`H-${2*p}`,c.on(c.b),{lines:Math.min(3,L),gap:14})])]},pageOf('note',{look:'wide'})),
shapes('snote','Thought',['square','wide','big'],(c,sh)=>{const R=sh==='big'?392:195,say=(x,y,w,z,n,k)=>[I_('say',[T_('{nt}',x,y,z,'flex8',k,{fh:'rubik6',al:'c',w,lines:n,from:'mid',least:.42,lead:1.14})],[T_('{ph}',x,y,z*.66,'flex8',k,{fh:'rubik6',al:'c',w,lines:3,from:'mid',least:.5})])];
 if(sh==='wide')return [R_(4,30,'W-8','H-60',160,c.a),FL(8,64,.08,S_(84),76,c.b),O_(S_(84),76,20,c.on(c.b)),...say('W/2','H/2+8','W-190',68,3,c.on(c.a))];
 return [FL(4,R,.13,'W/2','H/2',c.bg),...say('W/2','H/2',sh==='big'?560:300,sh==='big'?112:58,5,c.on(c.bg))]},pageOf('note',{look:'square'})),
clean('chab','Rings',['square','wide','strip','mini','big'],(c,sh)=>{const hue=[c.a,c.b,c.c,turnHue(c.a,46)],one=(i,x,y,r,sw,z,f)=>[O_(x,y,r,null,{s:c.line,sw}),A_(x,y,r,0,`360*wk(${i})/7`,f,sw),I_(`dn(${i})`,[O_(x,y,r-sw*1.15,f),P_(TICKD,x,y,(r-sw)/21,null,{s:c.bg,sw:3.6})],[T_(`{rn:${i}}`,x,`${y}+2`,z,'geist6',c.ink,{al:'c'})])],all=f=>hue.map((h,k)=>I_(`mod(i,4)==${k}`,f(h)));
 if(sh==='mini')return orHint(c,[...one(0,'W/2','H/2',74,14,70,c.a),Z_('W/2-88','H/2-88',176,176,0)]);
 const at=(cols,rows,y0,h,r,sw,z,name)=>{const n=cols*rows,m=rows===1?`clamp(pn,1,${cols})`:cols,x=S_(`(W-40)/${m}*(mod(i,${m})+.5)+20`),y=`(${y0}+(${h})/${rows}*(floor(i/${m})+.5))`;return F_(`min(pn,${n})`,[...all(f=>one('i',x,name?`${y}-${name*.72}`:y,r,sw,z,f)),...name?[T_('{pi:i}',x,`${y}+${r+sw/2+name*.1}`,name,'geist5',c.mute,{fh:'heebo5',al:'c',w:`(W-40)/${m}-14`,lines:1,least:.84})]:[],Z_(`${x}-${r+sw}`,`${y}-${(name||0)*.72+r+sw}`,2*(r+sw),2*(r+sw))])};
 if(sh==='strip')return orHint(c,[at(5,1,0,'H',66,13,58)]);
 if(sh==='wide')return orHint(c,[T_('{pg}',S_(46),66,42,'geist6',c.ink,{fh:'heebo7',w:'W-92'}),at(4,1,96,'H-104',84,16,74,32)]);
 if(sh==='square')return orHint(c,[at(2,2,14,'H-22',62,13,56,28)]);
 return orHint(c,[T_('{pg}',S_(56),86,58,'geist6',c.ink,{fh:'heebo7',w:'W-112'}),at(2,2,130,'H-140',124,24,110,42)])},pageOf('habit',{look:'wide'})),
shapes('shab','Garden',['wide','square','strip','tall','big'],(c,sh)=>{const most={square:2,wide:3,strip:1,tall:5,big:5}[sh],side=sh==='wide'||sh==='strip',n=`clamp(pn,1,${most})`,u=`((H-4)/${n})`,x0=side?`W*.36`:'28',w=side?`(W*.64-34)`:'(W-56)',cy=side?`(2+${u}*(i+.5))`:`(2+${u}*i+${u}*${sh==='big'?.7:.66})`,x=S_(`${x0}+${w}/7*(j+.5)`),r=`min(${w}/14*.94,${u}*${side?.36:sh==='big'?.2:.25})`;
 return [I_('say',[F_(n,quadOf(c,(f,on,k)=>[R_(2,`2+${u}*i+4`,'W-4',`${u}-8`,`min(${u}/2-5,72)`,f),T_('{pi:i}',S_(side?46:36),side?cy:`2+${u}*i+${u}*.26`,sh==='big'?46:40,'flex7',on,{fh:'rubik6',w:side?'W*.36-56':'W-190',lines:side?2:1,from:'mid',least:.7}),...side?[]:[T_('{rn:i}',E_(40),`2+${u}*i+${u}*.26`,sh==='big'?46:40,'flex8',on,{al:'e'})],
  F_(7,[I_('hit(i*100+6-j)',[P_(bloom(BLOOMS[k][0],46,BLOOMS[k][1],BLOOMS[k][2]),x,cy,`${r}/46`,on),O_(x,cy,`${r}*.26`,f)],[O_(x,cy,`pick(j==6,${r}*.72,${r}*.24)`,{q:'j==6',a:null,b:on},{s:{q:'j==6',a:on,b:null},sw:5,a:'pick(j==6,1,.35)'})])],'j'),Z_(SB(x0,side?`W-(${x0})`:w),side?`2+${u}*i`:`2+${u}*i+${u}*.42`,side?`W-(${x0})`:w,side?u:`${u}*.58`)]))],[R_(2,2,'W-4','H-4',84,c.a),T_('{ph}','W/2','H/2',42,'flex7',c.on(c.a),{fh:'rubik6',al:'c',w:'W-90',lines:3,from:'mid',least:.6})])]},pageOf('habit',{look:'wide'})),
dotted('dhab','Streak',['wide','square','strip','tall'],(c,sh)=>{const [cols,rows]={wide:[13,7],square:[9,5],strip:[12,3],tall:[9,10]}[sh],n=cols*rows,p=sh==='strip'?36:34,box=sh==='strip'?[`W*.42`,30,`W*.58-${p}`,'H-60']:sh==='wide'?['W*.34',p,`W*.66-${p}`,`H-${2*p}`]:[p,sh==='tall'?'H*.36':'H*.44',`W-${2*p}`,sh==='tall'?`H*.64-${p}`:`H*.56-${p}`],s=`min((${box[2]})/${cols},(${box[3]})/${rows})`;
 const X=S_(`${box[0]}+(${box[2]})/${cols}*(mod(j,${cols})+.5)`),Y=`${box[1]}+(${box[3]})/${rows}*(floor(j/${cols})+.5)`,grid=F_(n,[O_(X,Y,`${s}*pick(hit(${n-1}-j),.4,.13)`,{q:`hit(${n-1}-j)`,a:{q:`j==${n-1}`,a:c.a,b:c.ink},b:{q:`j==${n-1}`,a:c.a,b:c.off}})],'j');
 const num=(x,y,z,t)=>[D_('{rn:0}',x,y,z,c.ink,{w:sh==='wide'?'W*.3-30':'W*.5'}),T_('{pi:0}',x,t,sh==='strip'?34:36,'rubik6',c.mute,{w:sh==='wide'?'W*.34-50':sh==='strip'?'W*.42-60':'W-76',lines:sh==='wide'?2:1,least:.7})];
 return [...orHint(c,[grid,...sh==='strip'?num(S_(40),'H*.4',104,'H*.8'):sh==='wide'?num(S_(38),'H*.38',178,'H*.72'):num(S_(34),sh==='tall'?'H*.14':'H*.17',sh==='tall'?190:118,sh==='tall'?'H*.29':'H*.36'),Z_(SB(box[0],box[2]),box[1],box[2],box[3],0)],{fam:'rubik6',fh:'rubik6',z:36})]},pageOf('habit',{look:'wide'})),
clean('ccnt','Until',['square','wide','strip','mini'],(c,sh)=>{const ring=(x,y,r,sw,z)=>[O_(x,y,r,null,{s:c.line,sw}),A_(x,y,r,0,'360*max(part,.02)',c.a,sw),T_('{cd}',x,`${y}+3`,z,'geist6',c.ink,{fh:'heebo7',al:'c',w:`2*${r}-${sw*2+16}`})];
 if(sh==='mini')return ring('W/2','H/2',78,14,78);
 if(sh==='strip')return [...ring(S_(104),'H/2',70,14,62),T_('{pg}',S_(202),'H/2-24',44,'geist6',c.ink,{fh:'heebo7',w:'W-250'}),T_('{cs}',S_(202),'H/2+30',34,'geist5',c.mute,{fh:'heebo5',w:'W-250'})];
 if(sh==='wide')return [...ring(S_(212),'H/2',150,26,136),T_('{pg}',S_(420),'H/2-36',62,'geist6',c.ink,{fh:'heebo7',w:'W-466',lines:2,from:'end',least:.7}),T_('{cs}',S_(420),'H/2+36',42,'geist5',c.a,{fh:'heebo7',w:'W-466'}),T_('{cdt}',S_(420),'H/2+92',36,'geist5',c.mute,{fh:'heebo5',w:'W-466'})];
 return [...ring('W/2','H/2-52',122,22,104),T_('{pg}','W/2','H-86',42,'geist6',c.ink,{fh:'heebo7',al:'c',w:'W-70'}),T_('{cdt}','W/2','H-38',31,'geist5',c.mute,{fh:'heebo5',al:'c'})]},pageOf('count',{look:'square'})),
poster('pcnt','Days',['square','wide','strip','mini','tall','big'],(c,sh)=>{const a=c.on(c.b),b=c.on(c.a);
 if(sh==='mini')return [B_(0,0,'W','H',c.b),W_('{cd}',30,28,'W-60','H-56',a,{al:'c'})];
 if(sh==='strip')return [B_(0,0,'W','H',c.a),B_(SB(0,'W*.3'),0,'W*.3','H',c.b),W_('{cd}',SB(28,'W*.3-56'),28,'W*.3-56','H-56',a,{al:'c'}),W_('{pg}',SB('W*.3+30','W*.7-62'),32,'W*.7-62','H-64',b)];
 if(sh==='wide')return [B_(0,0,'W','H',c.a),B_(SB(0,'W*.46'),0,'W*.46','H',c.b),W_('{cd}',SB(34,'W*.46-68'),34,'W*.46-68','H-68',a,{al:'c'}),W_('{pg}',SB('W*.46+32','W*.54-66'),34,'W*.54-66','H*.68-50',b,{lines:2,gap:14}),T_('{cs}',S_('W*.46+36'),'H-62',54,'anton',b,{fh:'karantina7',w:'W*.54-70'})];
 const y=sh==='tall'?'H*.52':'H*.58';return [B_(0,0,'W','H',c.b),B_(0,y,'W',`H-${y}`,c.a),W_('{cd}',32,32,'W-64',`${y}-62`,a),W_('{pg}',32,`${y}+28`,'W-64',`H-${y}-${sh==='big'?150:98}`,b,{lines:sh==='square'?1:2,gap:14}),T_('{cs}',S_(34),`H-${sh==='big'?66:40}`,sh==='big'?72:44,'anton',b,{fh:'karantina7',w:'W-68'})]},pageOf('count',{look:'square'})),
shapes('scnt','Party',['square','wide','strip','mini'],(c,sh)=>{const n=(x,y,r,z)=>[FL(12,r*.955,.07,x,y,c.b),T_('{cd}',x,`${y}+3`,z,'flex8',c.on(c.b),{fh:'rubik9',al:'c',w:r*1.5})],tag=(t,x,y,w,h,rot,f,z)=>pill(x,y,w,h,rot,f,[T_(t,0,2,z,'flex7',c.on(f),{fh:'rubik6',al:'c',w:`(${w})-50`})]);
 if(sh==='mini')return n('W/2','H/2',102,92);
 if(sh==='strip')return [R_(SB(110,'W-114'),24,'W-114','H-48',81,c.a),...n(S_(108),'H/2',104,92),T_('{pg}',S_(240),'H/2-24',46,'flex8',c.on(c.a),{fh:'rubik6',w:'W-300'}),T_('{cs}',S_(240),'H/2+30',34,'flex7',c.on(c.a),{fh:'rubik6',w:'W-300'})];
 if(sh==='wide')return [FL(8,120,.08,E_(130),'H-126',c.c),...n(S_(214),'H/2',208,170),tag('{pg}',S_('(W+404)/2'),'H/2-62','W-440',118,-3,c.a,54),tag('{cs}',S_('(W+404)/2-20'),'H/2+72','W-540',96,2,c.bg,42)];
 return [...n('W/2','H/2-34',188,150),tag('{pg}','W/2','H-106','W-40',96,-3,c.a,42),tag('{cs}','W/2+34','H-32',250,60,2,c.bg,31)]},pageOf('count',{look:'square'})),
dotted('dcnt','Dots left',['wide','square','strip','big'],(c,sh)=>{const [cols,rows]={wide:[14,9],square:[11,6],strip:[14,3],big:[14,8]}[sh],n=cols*rows,p=sh==='big'?52:36,box=sh==='strip'?['W*.4',32,`W*.6-${p}`,'H-64']:sh==='wide'?['W*.38',p,`W*.62-${p}`,`H-${2*p}`]:[p,'H*.46',`W-${2*p}`,`H*.54-${p}`],s=`min((${box[2]})/${cols},(${box[3]})/${rows})`,gone=`floor(part*${n})`;
 return [F_(n,[O_(S_(`${box[0]}+(${box[2]})/${cols}*(mod(i,${cols})+.5)`),`${box[1]}+(${box[3]})/${rows}*(floor(i/${cols})+.5)`,`${s}*pick(i<${gone},.13,.38)`,{q:`i<${gone}`,a:c.off,b:{q:`i==${gone}`,a:c.a,b:c.ink}})]),
  ...sh==='strip'?[D_('{cd}',S_(40),'H*.4',104,c.ink,{w:'W*.36-20'}),T_('{pg}',S_(42),'H*.8',34,'rubik6',c.mute,{w:'W*.4-60'})]:sh==='wide'?[D_('{cd}',S_(38),'H*.36',176,c.ink,{w:'W*.36-40'}),T_('{pg}',S_(42),'H*.7',40,'rubik6',c.ink,{w:'W*.38-60',lines:2,least:.8}),T_('{cdt}',S_(42),'H-54',32,'rubik6',c.mute,{w:'W*.38-60'})]
  :[D_('{cd}',S_(p),'H*.18',sh==='big'?250:122,c.ink,{w:'W*.55'}),T_('{cw}',E_(p+4),'H*.19',sh==='big'?64:36,'rubik6',c.mute,{al:'e'}),T_('{pg}',S_(p+4),'H*.37',sh==='big'?60:36,'rubik6',c.ink,{w:`W-${2*p+8}`})]]},pageOf('count',{look:'wide'}))
);
