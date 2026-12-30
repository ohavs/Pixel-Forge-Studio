// Bloom: petals of coloured glass paper, one over the other, and the colour is made where they meet. The flower is what is told: a petal opens with every hour,
// with every month, with every tenth of the battery, with every day a habit was kept. Drawn in ordinary shapes, no matter needed.
const BP=[['Coral',{bg:'#ffffff',ink:'#3b0f2b',a:'#ff5a4d',b:'#ff8a3c',c:'#ffb938',d:'#ff6f91',e:'#e8489a',f:'#78aaeb'}],['Hyacinth',{bg:'#ffffff',ink:'#101c4a',a:'#3f7bff',b:'#23b5e8',c:'#38d6c0',d:'#6f8cff',e:'#8a5cf0',f:'#9fb4d8'}],['Night garden',{bg:'#141026',ink:'#fbeaf0',a:'#ff4f7a',b:'#ff8a4c',c:'#e0489e',d:'#7a4cff',e:'#3e7bff',f:'#4a6ab0'}]];
const HUB='#000001',CLD='#000002',BRW='#000003',WAY='#000004',LEAF='M-50 -50H6C32 -50 50 -32 50 -6V50H-6C-32 50 -50 32 -50 6Z',petalD=q=>`M0 0C${F2(-q*125)} -25 ${F2(-q*115)} -85 0 -100C${F2(q*115)} -85 ${F2(q*125)} -25 0 0Z`;
// a flower before its colours are known. open: how many of its petals are, fat: how wide a petal is, at: the ways they point, if not all round, soft: how much of the colour
const fl_=(x,y,r,n,open,o={})=>({fl:[x,y,r,n,open,o]}),pt_=(x,y,l,of,o={})=>({pt:[x,y,l,of,o]}),hub_=(x,y,r)=>O_(x,y,r,HUB);
const bloomer=C=>{const dark=lumOf(C.bg)<110,mode=dark?'screen':'multiply',pet=[C.a,C.b,C.c,C.d,C.e,C.a],core=dark?mix(C.e,C.bg,.6):mix(C.e,C.ink,.6),tip=mix(C.b,'#ffffff',.75),hex=v=>Math.round(v*255).toString(16).padStart(2,'0'),
 glass=(q,l,k=1)=>({l:[0,0,0,-100],c:[[0,mix(q,core,.25)+hex(l[0]*k)],[.55,q+hex(l[1]*k)],[1,mix(q,tip,.45)+hex(l[2]*k)]]}),ON=[.9,.72,.62],OFF=[.1,.1,.14],by=(n,g)=>{let v=g(pet[Math.floor((n-1)/n*6)%6]);for(let i=n-2;i>=0;i--)v={q:`i==${i}`,a:g(pet[Math.floor(i/n*6)%6]),b:v};return v},
 flower=(x,y,r,n,open,{fat=.36,at,soft=1}={})=>{const d=petalD(fat),one=(i,l,k)=>G_(x,y,[P_(d,0,0,1,glass(pet[Math.floor(i/n*6)%6],l,l===ON?soft:1),{mode})],{rot:at?at[i]:F2(i*360/n),z:`(${r})*${k/100}`});return Array.from({length:n},(_,i)=>open===undefined?one(i,ON,1):I_(`${i}<${open}`,[one(i,ON,1)],[one(i,OFF,.72)]))},
 fill=(n,k)=>n===MK?k:n===HUB?C.bg:n===CLD?C.f+'9e':n===BRW?by(4,q=>q+(dark?'4d':'30')):n,
 paint=l=>l.flatMap(n=>n.fl?flower(...n.fl):n.pt?[(([x,y,l,of,o])=>G_(x,y,[P_(petalD(o.fat||.2),0,0,1,typeof of==='number'?by(of,q=>glass(q,ON)):glass(C[of],ON),{mode})],{z:`(${l})/100`,...o.rot?{rot:o.rot}:{}}))(n.pt)]:n.leaf?[P_(LEAF,...n.leaf,{q:'mod(i,3)==0',a:C.a+'b8',b:{q:'mod(i,3)==1',a:C.b+'b8',b:C.e+'b8'}},{mode})]:[{...n,...n.f?{f:fill(n.f,C.a)}:{},...n.c?{c:fill(n.c,C.ink)}:{},...n.s?{s:n.s===WAY?C.a:fill(n.s,C.ink)}:{},...n.f===CLD?{mode}:{},...n.kids?{kids:paint(n.kids)}:{},...n.other?{other:paint(n.other)}:{}}]);return paint};
const bb=(t,x,y,z,o)=>T_(t,x,y,z,'outfit3',MK,{ls:-.03,...o}),b7=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik5',c.ink,o),b5=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik5',c.ink,{a:.72,...o});
const BHR='mod(hr+11,12)+1',bend_=(r,open,n=12)=>[fl_(E_(r+9),'H/2',r,n,open)],mid_=(x,y,r,n,open,h,t,z)=>[fl_(x,y,r,n,open),hub_(x,y,h),bb(t,x,`${y}+1`,z,{al:'c',fam:'outfit4',ls:0})];
// what is a flower by itself, and stands beside its words or over them
const BLM={
 fclk:(c,sh)=>sh==='mini'?{up:[fl_('W/2','H/2',101,12,BHR),hub_('W/2','H/2',60),bb('{time}','W/2','H/2+1',43,{al:'c',fam:'outfit4',ls:0})]}
  :sh==='strip'?{up:[...bend_(98,BHR),bb('{time}',S_(46),'H/2+2',146,{w:'W*.38'})],top:[b7('{wd}',S_('W*.44'),'H/2-24',40,c,{w:'W*.56-260'}),b5('{dm}',S_('W*.44'),'H/2+30',33,c,{w:'W*.56-260'})]}
  :sh==='square'?{up:[fl_('W/2',150,136,12,BHR),bb('{time}','W/2','H-100',120,{al:'c',w:'W-70'})],top:[b5('{wd}, {dm}','W/2','H-30',27,c,{al:'c',w:'W-90'})]}
  :sh==='tall'?{up:[fl_('W/2',242,206,12,BHR),bb('{time}','W/2','H-316',178,{al:'c',w:'W-60'})],top:[b7('{wd}','W/2','H-176',46,c,{al:'c',w:'W-80'}),b5('{dm}','W/2','H-116',37,c,{al:'c',w:'W-80'})]}
  :sh==='big'?{up:[fl_('W/2',300,270,12,BHR),bb('{time}','W/2','H-206',250,{al:'c',w:'W-110'})],top:[b7('{wd}, {dm}','W/2','H-70',46,c,{al:'c',w:'W-140'})]}
  :{up:[...bend_(198,BHR),bb('{time}',S_(58),'H/2-32',200,{w:'W-490'})],top:[b5('{wd}, {dm}',S_(66),'H/2+92',38,c,{w:'W-490'})]},
 fday:(c,sh,M)=>sh==='mini'?{up:mid_('W/2','H/2',101,12,'mon',54,'{n}',68)}
  :sh==='strip'?{up:[...bend_(98,'mon'),bb('{n}',S_(46),'H/2+2',168)],top:[b7('{wd}',S_(290),'H/2-26',44,c,{w:'W-510'}),b5('{mon} {year}',S_(290),'H/2+30',34,c,{w:'W-510'})]}
  :sh==='square'?{up:mid_('W/2','H/2-32',178,12,'mon',74,'{n}',92),top:[b7('{wd}, {mon}','W/2','H-38',33,c,{al:'c',w:'W-80'})]}
  :sh==='tall'?both_(M.month(c,26,'W-52','H-396',28,26),{up:mid_('W/2',198,176,12,'mon',76,'{n}',96),top:[b7('{wd}','W/2',420,42,c,{al:'c',w:'W-70'}),b5('{mon} {year}','W/2',470,33,c,{al:'c',w:'W-70'})]})
  :{up:[...bend_(198,'mon'),bb('{n}',S_(54),'H/2-58',250)],top:[b7('{wd}',S_(66),'H-122',46,c,{w:'W-490'}),b5('{mon} {year}',S_(66),'H-64',36,c,{w:'W-490'})]},
 fbat:(c,sh)=>{const n='bat/10';return sh==='mini'?{up:mid_('W/2','H/2',101,10,n,44,'{=bat}',46)}
  :sh==='strip'?{up:[...bend_(98,n,10),bb('{bat}',S_(46),'H/2+2',146,{w:'W*.36'})],top:[b7('{power}',S_('W*.42'),'H/2',38,c,{w:'W*.58-260',lines:2,from:'mid'})]}
  :sh==='square'?{up:mid_('W/2','H/2',202,10,n,64,'{=bat}',70)}
  :sh==='tall'?{up:[fl_('W/2',242,206,10,n),bb('{bat}','W/2','H-318',150,{al:'c',w:'W-60'})],top:[b7('{power}','W/2','H-196',40,c,{al:'c',w:'W-80'}),b5('{free}','W/2','H-136',34,c,{al:'c',w:'W-80'})]}
  :{up:[...bend_(198,n,10),bb('{bat}',S_(58),'H/2-32',200,{w:'W-490'})],top:[b7('{power}',S_(66),'H/2+92',40,c,{w:'W-490'})]}},
 // the nearer it is, the more of it is open
 fev:(c,sh)=>{const n='pick(ev(0),max(1,12-till/60),0)',has=l=>[I_('ev(0)',l,[b7('{et:0}',S_(sh==='wide'?62:46),'H/2',sh==='wide'?52:42,c,{w:`W-${{wide:490,strip:270}[sh]||92}`,lines:2,from:'mid'})])];
  return sh==='strip'?{up:[...bend_(98,n),I_('ev(0)',[bb('{eh:0}',S_(46),'H/2+2',118,{w:'W*.3'})])],top:has([b7('{et:0}',S_('W*.36'),'H/2-22',38,c,{w:'W*.64-250',lines:2,from:'mid',least:.7,lead:1.12}),b5('{ed:0}',S_('W*.36'),'H/2+50',31,c,{w:'W*.64-250'})])}
  :sh==='square'?{up:[fl_(E_(104),104,92,12,n),I_('ev(0)',[bb('{eh:0}',S_(36),'H/2+14',122,{w:'W-72'})])],top:has([b5('{ed:0}',S_(40),96,34,c,{w:'W-250'}),b7('{et:0}',S_(40),'H-82',40,c,{w:'W-80',lines:2,least:.62,from:'mid',lead:1.14})])}
  :sh==='wide'?{up:[...bend_(198,n),I_('ev(0)',[bb('{eh:0}',S_(58),130,176,{w:'W-490'})])],top:has([b5('{ed:0}',S_(66),246,36,c,{w:'W-490'}),b7('{et:0}',S_(66),'H-102',48,c,{w:'W-490',lines:2,least:.62,from:'mid',lead:1.14})])}:null},
 // two or three petals of paper laid over a picture
 fpho:(c,sh)=>{const m={mini:14,big:44}[sh]||28,r={mini:56,big:230}[sh]||124,s=`W-${2*m}`,t=`H-${2*m}`;return {up:[R_(m,m,s,t,{mini:26,big:52}[sh]||42,PH(0,m,m,s,t))],top:[fl_(E_(F2(m+r*.8)),`H-${F2(m+r*.8)}`,r,9)]}}
};
const bloomed=M=>(id,n,shapes,x,o={})=>fam(id,n,shapes,BP,(C,sh,q)=>{const paint=bloomer(C),c={wall:C.bg,ink:C.ink,on:C.ink,a:C.a,lit:[C.bg,C.ink],lamp:C.c,mute:C.ink,line:C.ink+'33',face:C.e+'38'},w=BLM[id]&&BLM[id](c,sh,M)||x(c,sh,q);
 return [R_(0,0,'W','H',0,{l:[0,0,'W','H'],c:[[0,C.bg],[1,lumOf(C.bg)<110?mix(C.bg,'#000000',.45):mix(C.bg,C.a,.1)]]}),...paint([...w.up,...w.top||[]])]},{fam:'bloom',rn:{bg:'קרקע',ink:'כתב',a:'עלה ראשון',b:'עלה שני',c:'עלה שלישי',d:'עלה רביעי',e:'עלה חמישי',f:'ענן'},...o});
const bopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:LEAF,f:C.b,c:lumOf(C.b)>130?'#2a0f1e':'#ffffff'}]});
FAMS.push(...(M=>[...FIRST(M),...STOCK(M)].map(f=>f))((M=>Object.assign(M,{cast:bloomed(M)}))({p:'f',big:bb,mid:b7,low:b5,f7:'rubik5',f5:'rubik5',open:bopen,k:.92,fz:.65,hin:.62,
 first:['Twelve petals','Garden sky','Days in flower','Bouquet','Tulip field','Flower of the year','Garden path','Ten petals'],names:['Opening','Corolla','Pressed petals','Posy','Leaves','Snapdragon','Buds','Seven petals','Far gardens'],
 wx:(x,y,Z,q='ic(0)',z=Z*.92)=>[I_(q+'==0',[fl_(x,y,27*z,16,undefined,{fat:.24})]),I_(q+'==4',[P_(MOON,`${x}-${F2(3*z)}`,`${y}+${F2(2*z)}`,F2(1.25*z),CLD),fl_(`${x}+${F2(9*z)}`,`${y}-${F2(9*z)}`,11*z,8,undefined,{fat:.4})]),I_(q+'==1',[fl_(`${x}+${F2(6*z)}`,`${y}-${F2(5*z)}`,21*z,16,undefined,{fat:.24}),P_(CLOUD,`${x}-${F2(7*z)}`,`${y}+${F2(9*z)}`,z,CLD)]),
  I_(q+'==2',[P_(CLOUD,`${x}+${F2(6*z)}`,`${y}-${F2(6*z)}`,F2(.9*z),CLD),P_(CLOUD,`${x}-${F2(4*z)}`,`${y}+${F2(4*z)}`,F2(1.15*z),CLD)]),I_(q+'==3',[P_(CLOUD,x,`${y}-${F2(8*z)}`,F2(1.15*z),CLD),...[-10,0,10].map((d,i)=>pt_(`${x}+${F2((d-2)*z)}`,`${y}+${F2((i===1?25:20)*z)}`,14*z,'dea'[i],{fat:.3,rot:12}))])],
 ring:(x,y,r,sw)=>[fl_(x,y,r+sw*.95,10,'bat/10'),hub_(x,y,F2(r*.5))],
 bars:(c,n,step,x0,w,y,h,r,z=30)=>{const x=S_(`${x0}+(${w})/${n}*(i+.5)`),l=`((${h})*${NRM(`t((i)*${step})`,(n-1)*step+1)}+${r})`;return {up:[F_(n,[pt_(x,y,l,n,{fat:.21})])],top:[F_(n,[T_(`{ht:i*${step}}`,x,`${y}-${l}-${F2(z*.8)}`,z,'rubik5',c.ink,{al:'c'}),T_(`{hh:i*${step}}`,x,`${y}+${F2(z)}`,z*.9,'rubik5',c.ink,{al:'c',a:.72})])]}},
 month:(c,x0,w,top,bot,z)=>{const X=S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),Y=`(${top}+${F2(z*1.5)}+(H-(${bot})-(${top})-${F2(z*1.5)})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`;return {up:[F_('mlen',[I_('i+1<dom',[fl_(X,Y,F2(z*.78),5,undefined,{fat:.5})]),I_('i+1==dom',[fl_(X,Y,F2(z*1.3),8,undefined,{fat:.4}),hub_(X,Y,F2(z*.76))])])],
  top:[F_(7,[T_('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),top,Math.max(25,z*.86),'rubik5',c.ink,{al:'c',a:.72})]),F_('mlen',[I_('i+1==dom',[T_('{=i+1}',X,Y,z*.92,'outfit4',c.ink,{al:'c'})]),I_('i+1>dom',[T_('{=i+1}',X,Y,z,'outfit4',c.ink,{al:'c'})])])]}},
 sun:(y,r,[a,b],X,Y,z,sw)=>[A_('W/2',y,r,a,b,WAY,7),fl_(X,Y,z*(z<40?1.3:1.6),12)],sol:(x,y,r)=>[fl_(x,y,r*1.6,12)],today:(x,y,r)=>[fl_(x,y,r*1.2,8,undefined,{fat:.4}),hub_(x,y,F2(r*.76))],
 pack:(c,x,y,z)=>{const X=`${x}+(${z})/2`,Y=`${y}+(${z})/2`;return {up:[fl_(X,Y,`(${z})*.54`,12)],top:[hub_(X,Y,`(${z})*.36`),covO(X,Y,`(${z})*.34`,{line:c.line,mute:c.on})]}},
 put:(k,x,y,r,l,i)=>({row:()=>l.map(n=>({...n,f:BRW})),btn:()=>[fl_(x,y,r*1.32,10),hub_(x,y,F2(r*.74))],disc:()=>[fl_(x,y,102,12)],ppl:()=>[fl_(x,y,`(${r})*1.1`,10),hub_(x,y,`(${r})*.75`)],tile:()=>[{leaf:[x,y,r/100]}],key:()=>[I_('lit(i)',[fl_(x,y,`(${r})*1.1`,8,undefined,{fat:.42})],[fl_(x,y,`(${r})*.98`,8,undefined,{fat:.42,soft:.42})]),hub_(x,y,`(${r})*.62`)],lit:()=>[],
  wait:()=>[fl_(x,`${y}+${r}`,r*2.1,3,undefined,{fat:.3,at:[-24,0,24]})],done:()=>[fl_(x,y,r*1.3,8,undefined,{fat:.4})],hab:()=>[fl_(x,y,r*1.07,7,`wk(${i})`,{fat:.42}),hub_(x,y,F2(r*.4))],zone:()=>[I_('zk(i)',[fl_(x,`${y}+${r}`,r*2.2,3,undefined,{fat:.3,at:[-24,0,24]})],[fl_(x,y,r*1.25,8,undefined,{fat:.4})])]}[k]||(()=>l))()
})));
