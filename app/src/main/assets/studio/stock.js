// What every family made of a matter has alike: the designs whose places are set by what they hold, and not by the matter. A family gives its own way to
// make a design (cast), its letters, and what stands out of its ground; the rest of it, from the clock to the battery, it draws by itself.
// M: p the first letter of the names, names, cast(id, name, shapes, x, o), big: letters that stand out, mid and low: words painted on, f7 f5: their fonts,
// fh: the face of Hebrew, for a font that has none, open: how a folder looks when it opens, corner: how round the box of a list is
const MK='#000000',both_=(...l)=>({up:l.flatMap(q=>q.up||[]),top:l.flatMap(q=>q.top||[])});
const STOCK=M=>{const {p,names,cast,big:u9,mid:h7,low:h5,f7,f5,open,corner=.62,fh}=M,FH=fh?{fh}:{},HH=fh||f7;return [
/* ---------- what is next ---------- */
cast(p+'ev',names[0],['wide','square','strip','tall','big'],(c,sh)=>{const none=(z,x)=>I_('ev(0)==0',[h7('{et:0}','W/2','H/2',z,c,{al:'c',w:`W-${2*x}`})]);
 if(sh==='strip')return {far:.45,up:[I_('ev(0)',[u9('{eh:0}',S_(46),'H/2+2',118,{w:'W*.34',ls:-.01})])],top:[I_('ev(0)',[h7('{et:0}',S_('W*.41'),'H/2-26',44,c,{w:'W*.59-50',lines:1,least:.75}),h5('{ed:0}',S_('W*.41'),'H/2+34',34,c,{w:'W*.59-50'})]),none(44,50)]};
 if(sh==='square')return {far:.6,up:[I_('ev(0)',[u9('{eh:0}',S_(36),92,132,{w:'W-72',ls:-.01})])],top:[I_('ev(0)',[h5('{ed:0}',S_(40),182,33,c,{w:'W-80'}),h7('{et:0}',S_(40),'H-122',46,c,{w:'W-80',lines:3,least:.62,from:'mid',lead:1.14})]),none(40,40)]};
 if(sh==='wide')return {far:.75,up:[I_('ev(0)',[u9('{eh:0}',S_(48),132,190,{w:'W*.62',ls:-.01})])],top:[I_('ev(0)',[h7('{ed:0}',E_(54),104,42,c,{al:'e',w:'W*.26',lines:2,from:'mid',least:.7}),h7('{et:0}',S_(54),'H-118',58,c,{w:'W-108',lines:2,least:.62,from:'mid',lead:1.14})]),none(54,54)]};
 const b=sh==='big',n=4,h=b?'(H-52)/4':'(H-40)/4',m=b?34:24,p=b?42:26,y=`${b?26:20}+i*(${h})`;return {far:.42,up:[F_(n,[I_('ev(i)',[R_(m,`${y}+10`,`W-${2*m}`,`${h}-20`,b?40:36,MK)])])],top:[F_(n,[I_('ev(i)',[T_('{et:i}',S_(m+p),`${y}+(${h})*.${b?37:34}`,b?47:36,f7,c.on,{...FH,w:`W-${2*(m+p)}`,lines:b?1:2,least:.72,from:'mid',lead:1.12}),T_('{ed:i} {eh:i}',S_(m+p),`${y}+(${h})*.${b?68:72}`,b?36:29,f5,c.on,{...FH,w:`W-${2*(m+p)}`,a:.8})])]),none(42,50)]}},{look:'wide',cal:1,z:()=>[['ev','האירוע','EVENT']]}),
/* ---------- the music ---------- */
cast(p+'mus',names[1],['strip','wide','square','mini','tall','big'],(c,sh)=>{const T=(x,y,z,w,o)=>h7('{mt}',x,y,z,c,{w,lines:1,least:.8,...o}),B=(x,y,z,w,o)=>h5('{ma}',x,y,z,c,{w,lines:1,least:.8,...o}),
  sleeve=(x,y,z,r)=>({up:[R_(x,y,z,z,r,MK)],top:[cov(`${x}+${7}`,`${y}+${7}`,`${z}-14`,`${z}-14`,r-6,{line:c.line,mute:c.on})]}),btn=(x,y,r,g)=>({up:[O_(x,y,r,MK)],top:[...playB(x,y,r,null,c.on).slice(1),...skipB(`${x}-${g}`,y,r/25,c.ink,1),...skipB(`${x}+${g}`,y,r/25,c.ink)]}),
  way=(y,m)=>({up:[O_(`${m}+(W-${2*m})*clamp(mat,0,1)`,y,13,MK)],top:[R_(m,`${y}-2`,`W-${2*m}`,4,2,c.line)]});
 if(sh==='mini')return {far:.45,up:[O_('W/2','H/2',80,MK)],top:[covO('W/2','H/2',72,{line:c.line,mute:c.on}),O_('W/2','H/2',36,'#00000059'),...playN('W/2','H/2',1.5,'#ffffff',100)]};
 if(sh==='strip')return {far:.4,...both_(sleeve(SB(28,'H-56'),28,'H-56',26),{up:[O_(PX(),'H/2',46,MK)],top:[T(S_('H+2'),'H/2-26',43,'W-H-300'),B(S_('H+2'),'H/2+28',34,'W-H-300'),...playN(PX(),'H/2',1.7,c.on,60),...skipB(NX(),'H/2',1.8,c.ink)]})};
 if(sh==='square')return {far:.5,...both_(sleeve('W/2-98',34,196,26),btn('W/2','H-62',42,118),{top:[T('W/2','H-182',40,'W-70',{al:'c'}),B('W/2','H-136',30,'W-70',{al:'c'})]})};
 if(sh==='tall')return {far:.7,...both_(sleeve('W/2-170',52,340,40),way('H-214',44),btn('W/2','H-110',56,136),{top:[T('W/2','H-370',47,'W-76',{al:'c',lines:2,from:'end',lead:1.1}),B('W/2','H-298',35,'W-76',{al:'c'})]})};
 if(sh==='big')return {far:.9,...both_(sleeve('W/2-220',60,440,46),btn('W/2','H-104',66,190),{top:[T('W/2','H-296',64,'W-130',{al:'c'}),B('W/2','H-224',42,'W-130',{al:'c'})]})};
 const q='min(H-88,W*.4)',w=`W-${q}-140`,m=`(${q}+88+(W-${q}-88-44)/2)`;return {far:.6,...both_(sleeve(SB(44,q),`H/2-${q}/2`,q,34),btn(S_(m),'H/2+88',52,140),{top:[T(S_(`${q}+88`),'H/2-94',52,w),B(S_(`${q}+88`),'H/2-30',37,w)]})}},{look:'strip',song:1,z:()=>[['song','הנגן','SONG']]}),
/* ---------- a photograph on the wall ---------- */
cast(p+'pho',names[2],['square','wide','tall','mini','big'],(c,sh)=>{const m={mini:20,big:60}[sh]||40,b={mini:7,big:20}[sh]||14,s=`W-${2*m}`,t=`H-${2*m}`;return {far:sh==='mini'?.4:.7,up:[R_(m,m,s,t,sh==='mini'?16:18,MK)],top:[R_(m+b,m+b,`${s}-${2*b}`,`${t}-${2*b}`,sh==='mini'?10:6,PH(0,m+b,m+b,`${s}-${2*b}`,`${t}-${2*b}`))]}},{look:'square',pics:1,first:2,z:()=>[['pic','התמונה','NEXT']]}),
/* ---------- people, each on a stud ---------- */
cast(p+'ppl',names[3],['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const p=sh==='mini'?18:sh==='strip'?20:sh==='big'?34:24,box=[p,p,`W-${2*p}`,`H-${2*p}`],o={near:sh==='strip'?undefined:1.15},at=P=>face(c,P,{names:q.names!=='off'&&sh!=='mini',nz:sh==='strip'?28:sh==='big'?38:32,fam:f5,fh:fh||f5}),N=q.names==='off'?'9':undefined;
 return {far:.38,up:[crowd(sh,box,P=>{const {z,Y}=at(P);return flat(sh,N||P.N,[O_(beside(P,86),P.y,74,MK)],[O_(P.x,Y,`${z}*.47`,MK)])},(t,{x,y,cw,ch})=>[O_(x,y,`min(${cw},${ch})*.36`,MK)],o)],
  top:[crowd(sh,box,P=>{const {z,Y,name}=at(P);return flat(sh,N||P.N,[K_('i',beside(P,86),P.y,136,'face',c.on,{f:c.line,in:.46}),h7('{it:i}',beside(P,186),P.y,50,c,{w:`${P.cw}-210`,lines:2,from:'mid',least:.6})],[K_('i',P.x,Y,`${z}*.86`,'face',c.on,{f:c.line,in:.46}),...name])},(t,{x,y,cw,ch})=>[T_(t,x,y,`min(${cw},${ch})*.3`,f7,c.on,{al:'c',...FH})],o)]}},{opt:[NAMES],...kinds('people',open())}),
/* ---------- a folder: tiles that stand out of the wall ---------- */
cast(p+'fold',names[4],['square','wide','strip','mini','tall','big'],(c,sh)=>{const name=(x,y,z)=>[h7('{fold}',S_(x),y,z,c,{w:'W-150'}),P_('M-7 -13L7 0L-7 13',E_(x+8),y,z/34,null,{s:c.ink,sw:3.6,rot:hb()?180:0})],G=(cols,rows,box,z,names)=>{const y=names?'-20':'';return {up:[places(sh,[cols,rows],box,(put,x,Y)=>[P_(SQUIRCLE,x,Y+y,z/100,MK)],(t,x,Y)=>[P_(SQUIRCLE,x,Y,z/100,MK)])],
  top:[places(sh,[cols,rows],box,(put,x,Y)=>[{...put(z*.52,'ink',c.on),y:Y+y},...names?[h5('{it:i}',x,`${Y}+${z*.5+8}`,28,c,{al:'c',w:'(W-60)/4-14'})]:[]],(t,x,Y)=>[T_(t,x,Y,z*.4,f7,c.on,{al:'c',...FH})])]}};
 if(sh==='mini')return {far:.3,...G(2,2,[22,22,'W-44','H-44'],70)};
 if(sh==='strip')return {far:.38,...G(6,1,[30,0,'W-60','H'],112)};
 if(sh==='square')return {far:.4,...both_(G(3,2,[24,102,'W-48','H-126'],106),{top:name(42,62,40)})};
 if(sh==='wide')return {far:.4,...both_(G(6,2,[30,106,'W-60','H-130'],112),{top:name(50,66,44)})};
 if(sh==='tall')return {far:.42,...both_(G(3,5,[24,120,'W-48','H-146'],108),{top:name(42,72,44)})};
 return {far:.42,...both_(G(4,4,[30,140,'W-60','H-160'],116,1),{top:name(54,88,58)})}},folder('square',open())),
/* ---------- the quick actions: buttons, and one that is on takes the colour of the shade ---------- */
cast(p+'key',names[5],['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const p=sh==='mini'?16:sh==='strip'?18:24,box=[p,p,`W-${2*p}`,`H-${2*p}`],o={near:sh==='strip'?undefined:1.15},names=q.names!=='off'&&sh!=='mini'&&sh!=='strip',at=P=>face(c,P,{names,nz:sh==='big'?37:30,fam:f5,fh:fh||f5});
 return {far:.38,up:[crowd(sh,box,P=>{const {z,Y}=at(P);return [O_(P.x,Y,`${z}*.46`,MK)]},(t,{x,y,cw,ch})=>[O_(x,y,`min(${cw},${ch})*.36`,MK)],o)],
  top:[crowd(sh,box,P=>{const {z,Y,name}=at(P);return [I_('lit(i)',[O_(P.x,Y,`${z}*.4`,c.lit[0]),K_('i',P.x,Y,`${z}*.42`,'ink',c.lit[1])],[K_('i',P.x,Y,`${z}*.44`,'ink',c.on)]),...name]},(t,{x,y,cw,ch})=>[T_(t,x,y,`min(${cw},${ch})*.3`,f7,c.on,{al:'c',...FH})],o)]}},{opt:[TITLES],...kinds('keys',open())}),
/* ---------- the list: what waits stands out, and what is done lies flat ---------- */
cast(p+'list',names[6],['square','wide','strip','mini','tall','big'],(c,sh)=>{const hint=l=>orHint({...c,a:c.ink},l,{fam:f7,fh:HH}),box=(x,y,r)=>R_(`${x}-${r}`,`${y}-${r}`,2*r,2*r,r*corner,MK),done=(x,y,r)=>[R_(`${x}-${r}+2`,`${y}-${r}+2`,2*r-4,2*r-4,r*(corner-.06),null,{s:c.line,sw:4}),P_(TICKD,x,y,r/13,null,{s:c.ink,sw:3.4})],line=(w,y,z)=>I_('dn(i)',[h5('{pi:i}',S_(w[0]),y,z,c,{w:w[1],lines:1,least:.84,a:.62})],[h7('{pi:i}',S_(w[0]),y,z,c,{w:w[1],lines:1,least:.84})]);
 if(sh==='mini')return {far:.42,up:[I_('say',[I_('pn>pd',[u9('{=pn-pd}','W/2','H/2+2',142,{al:'c'})],[P_(TICKD,'W/2','H/2',7,null,{s:MK,sw:4})])])],top:hint([])};
 if(sh==='strip')return {far:.42,up:[I_('say',[I_('pn>pd',[box(S_(104),'H/2',44),u9('{=pn-pd}',E_(92),'H/2+2',98,{al:'c'})],[P_(TICKD,S_(108),'H/2',5,null,{s:MK,sw:4})])])],top:hint([I_('pn>pd',[Z_(SB(0,210),0,210,'H',0),h7('{pi:0}',S_(178),'H/2',52,c,{w:'W-340',lines:2,from:'mid',least:.7})],[h7(hb()?'הכול בוצע':'All done',S_(196),'H/2',56,c)])])};
 const big=sh==='big',top=big?206:sh==='wide'?168:160,e=big?92:sh==='wide'?82:78,x=big?56:40,r=big?26:22,head={up:[I_('say',[u9('{=pn-pd}',E_(big?90:74),big?98:76,big?100:78,{al:'c'})])],top:[h7('{pg}',S_(x),big?94:74,big?62:46,c,{w:'W-210'})]};
 if(sh==='wide'){const y='168+mod(i,3)*82',X='floor(i/3)';return {far:.42,up:[...head.up,F_(6,[I_('i<pn',[I_('dn(i)',[],[box(S_(`66+W*.5*${X}`),y,r)])])])],top:hint([...head.top,F_(6,[I_('i<pn',[I_('dn(i)',done(S_(`66+W*.5*${X}`),y,r)),line([`108+W*.5*${X}`,'W*.5-142'],y,38),Z_(SB(`W*.5*${X}`,126),`${y}-41`,126,82)])])])}}
 const n=`floor((H-${top-e/2+12})/${e})`,X=S_(x+(big?28:24)),y=`${top}+i*${e}`;return {far:.42,up:[...head.up,F_(n,[I_('i<pn',[I_('dn(i)',[],[box(X,y,r)])])])],top:hint([...head.top,F_(n,[I_('i<pn',[I_('dn(i)',done(X,y,r)),line([x+(big?82:66),`W-${2*x+(big?88:70)}`],y,big?45:38),Z_(SB(0,x+(big?80:66)),`${top}+(i-.5)*${e}`,x+(big?80:66),e)])])])}},pageOf('todo',{look:'square'})),
/* ---------- the habits: seven studs round each, one for every day of the week that was kept ---------- */
cast(p+'hab',names[7],['square','wide','strip','mini','big'],(c,sh)=>{const hint=l=>orHint({...c,a:c.ink},l,{fam:f7,fh:HH}),one=(i,x,y,r,s,z)=>({up:[F_(7,[O_(`${x}+${r}*sin(k*360/7)`,`${y}-${r}*cos(k*360/7)`,`pick(k<wk(${i}),${s},${F2(s*.36)})`,MK)],'k'),I_(`dn(${i})`,[P_(TICKD,x,y,z/26,null,{s:MK,sw:4.4})],[u9(`{rn:${i}}`,x,`${y}+2`,z,{al:'c',w:r*1.3})])]});
 if(sh==='mini')return {far:.32,up:[I_('say',one(0,'W/2','H/2',74,15,84).up)],top:hint([Z_('W/2-88','H/2-88',176,176,0)])};
 const at=(cols,rows,y0,h,r,s,z,name)=>{const n=cols*rows,m=rows===1?`clamp(pn,1,${cols})`:cols,x=S_(`(W-40)/${m}*(mod(i,${m})+.5)+20`),y=`(${y0}+(${h})/${rows}*(floor(i/${m})+.5))`,Y=name?`${y}-${F2(name*.72)}`:y;return {up:[F_(`min(pn,${n})`,one('i',x,Y,r,s,z).up)],top:[F_(`min(pn,${n})`,[...name?[h5('{pi:i}',x,`${y}+${F2(r+s+name*.14)}`,name,c,{al:'c',w:`(W-40)/${m}-14`,lines:1,least:.84})]:[],Z_(`${x}-${r+s}`,`${y}-${(name||0)*.72+r+s}`,2*(r+s),2*(r+s))])]}};
 const put=(q,t,far)=>({far,up:[I_('say',q.up)],top:hint([...t,...q.top])});
 if(sh==='strip')return put(at(5,1,0,'H',57,12,66),[],.35);
 if(sh==='wide')return put(at(4,1,98,'H-108',74,15,86,34),[h7('{pg}',S_(50),66,44,c,{w:'W-100'})],.42);
 if(sh==='square')return put(at(2,2,12,'H-18',60,13,68,29),[],.35);
 return put(at(2,2,136,'H-146',122,25,140,44),[h7('{pg}',S_(58),90,60,c,{w:'W-116'})],.6)},pageOf('habit',{look:'wide'})),
/* ---------- the hours of other places ---------- */
cast(p+'zone',names[8],['wide','square','strip','mini','tall','big'],(c,sh)=>{const nz=(t,x,y,z,o)=>N_(t,x,y,z,f7,c.ink,{...FH,...o}),sg=(x,y,r)=>I_('zk(i)',[P_(MOON,x,y,r/13,MK)],[O_(x,y,r*.86,MK)]);
 if(sh==='mini')return {far:.4,up:[F_(1,[u9('{zt:i}','W/2','H/2+4',84,{al:'c',w:'W-26'}),sg('W/2','H/2+66',17)])],top:[F_(1,[nz('{zc:i}','W/2','H/2-62',30,{al:'c',w:'W-36'})])]};
 if(sh==='strip'||sh==='wide'){const w=sh==='wide',N='min(zn,4)',U=`(W-60)/${N}`,x=S_(`30+${U}*(i+.5)`),k=`${U}-28`;return {far:w?.55:.4,up:[F_(N,w?[sg(x,94,30),u9('{zt:i}',x,'H/2+4',104,{al:'c',w:k})]:[u9('{zt:i}',x,'H/2+28',84,{al:'c',w:k})])],top:[F_(N,w?[nz('{zc:i}',x,'H-112',38,{al:'c',w:k}),h5('{ze:i}',x,'H-62',28,c,{al:'c',w:k})]:[nz('{zc:i}',x,'H/2-48',33,{al:'c',w:k})])]}}
 const [n,p,z]={square:[3,30,[36,26,84]],tall:[6,30,[39,28,88]],big:[6,50,[54,35,126]]}[sh],b=sh==='big',N=`min(zn,${n})`,h=`(H-${b?60:36})/${N}`,y=`${b?30:18}+${h}*(i+.5)`,T=b?350:206,x0=b?p+92:p+4;
 return {far:b?.55:.42,up:[F_(N,[u9('{zt:i}',E_(p),`${y}+2`,z[2],{al:'e',w:T}),...b?[sg(S_(p+34),y,30)]:[]])],top:[F_(N,[nz('{zc:i}',S_(x0),`${y}-${F2(z[0]*.52)}`,z[0],{w:`W-${x0+T+34}`}),h5(b?'{zg:i}':'{ze:i}',S_(x0),`${y}+${F2(z[0]*.66)}`,z[1],c,{w:`W-${x0+T+34}`})])]}},worldOf({fit:{mini:1,wide:4,strip:4,square:3,tall:6,big:6},look:'wide'}))
]};
// The eight that tell the hour, the sky, the date and the battery, for a family that does not lay them out in its own way.
// M, besides what STOCK takes: k: how large its digits are, wx: how it draws the weather, ring: the battery round a point, bars: the coming hours, month: the days,
// sun: what stands on the way of the sun and what is behind it, more: something of its own in a picture, by its name and shape, set: what the matter is told there
const FIRST=M=>{const {p,first:names,cast,big,mid:h7,low:h5,k=1,wx=wxs_,ring=rings_,bars=bars_,month=month_,sun=sunny_,more=()=>[],set=()=>({}),inr=1}=M,u=(t,x,y,z,o)=>big(t,x,y,Math.round(z*k),o),deg=(x,y,z,o)=>u('{temp}',x,y,z,o),
 one=(id,sh,o)=>({...o,up:[...o.up,...more(id,sh)],...set(id,sh)});return [
cast(p+'clk',names[0],['wide','square','strip','mini','tall','big'],(c,sh)=>one('clk',sh,
 sh==='mini'?{far:.5,up:[u('{h2d}','W/2','H/2-44',122,{al:'c'}),u('{m2d}','W/2','H/2+44',122,{al:'c'})]}
 :sh==='strip'?{far:.6,up:[u('{time}',S_(46),'H/2+2',182,{w:'W*.56'})],top:[h7('{wd}',E_(50),'H/2-26',42,c,{al:'e',w:'W*.3'}),h5('{dm}',E_(50),'H/2+28',35,c,{al:'e',w:'W*.3'})]}
 :sh==='square'?{up:[u('{h2d}','W/2','H/2-90',244,{al:'c',w:'W-60'}),u('{m2d}','W/2','H/2+90',244,{al:'c',w:'W-60'})]}
 :sh==='tall'?{up:[u('{h2d}','W/2','H*.25',340,{al:'c',w:'W-56'}),u('{m2d}','W/2','H*.25+256',340,{al:'c',w:'W-56'})],top:[h7('{wd}','W/2','H-140',48,c,{al:'c',w:'W-80'}),h5('{dm}','W/2','H-82',38,c,{al:'c',w:'W-80'})]}
 :sh==='big'?{up:[u('{time}','W/2','H/2-70',390,{al:'c',w:'W-110'})],top:[h7('{wd}','W/2','H/2+190',62,c,{al:'c',w:'W-140'}),h5('{dm}','W/2','H/2+266',48,c,{al:'c',w:'W-140'})]}
 :{up:[u('{time}','W/2','H/2',340,{al:'c',w:'W-110'})]}),{look:'wide',z:()=>[['time','השעון','ALARM']]}),
cast(p+'tw',names[1],['wide','square','strip','tall','big'],(c,sh)=>one('tw',sh,
 sh==='strip'?{far:.5,up:[u('{time}',S_(44),'H/2+2',164,{w:'W*.5'}),...wx(E_(300),'H/2',2.8),deg(E_(42),'H/2+2',112,{al:'e',w:180})]}
 :sh==='square'?{far:.6,up:[u('{time}','W/2',106,168,{al:'c',w:'W-60'}),...wx(S_(118),'H-136',3.5),deg(E_(38),'H-152',116,{al:'e',w:196})],top:[h7('{cond}',E_(42),'H-58',31,c,{al:'e',w:'W-250'})]}
 :sh==='tall'?{far:.7,up:[u('{time}','W/2',136,176,{al:'c',w:'W-56'}),...wx('W/2','H*.49',5.8),deg('W/2+10','H*.49+236',190,{al:'c'})],top:[h5('{wd}, {dm}','W/2',246,35,c,{al:'c',w:'W-70'}),h7('{cond}','W/2','H-104',42,c,{al:'c',w:'W-80'}),h5('{hilo}','W/2','H-54',34,c,{al:'c'})]}
 :sh==='big'?{up:[u('{time}','W/2',210,360,{al:'c',w:'W-110'}),...wx(S_(230),'H-250',6.8),deg(E_(72),'H-292',230,{al:'e',w:390})],top:[h7('{wd}, {dm}','W/2',416,50,c,{al:'c',w:'W-140'}),h7('{cond}',E_(82),'H-142',48,c,{al:'e',w:400}),h5('{hilo}',E_(82),'H-82',40,c,{al:'e'})]}
 :{far:.8,up:[u('{time}',S_(46),'H/2-34',236,{w:'W-410'}),...wx(E_(172),118,3.8),deg(E_(164),'H-148',124,{al:'c',w:270})],top:[h7('{wd}, {dm}',S_(54),'H-80',40,c,{w:'W-410'}),h5('{cond}',E_(172),'H-52',31,c,{al:'c',w:270})]}),{look:'wide',sky:1,z:()=>[['time','השעה','ALARM'],['wx','מזג האוויר','WEATHER',...{wide:['W-340',0,340,'H'],strip:['W-380',0,380,'H'],square:[0,'H/2','W','H/2'],tall:[0,'H*.3','W','H*.7'],big:[0,460,'W','H-460']}[shapeOf()]||[]]]}),
cast(p+'tc',names[2],['wide','square','strip','tall','big'],(c,sh)=>{const at='i==mod(first+dom-1,7)';return one('tc',sh,
 sh==='strip'?{far:.45,up:[u('{time}',S_(44),'H/2+2',156,{w:'W*.42'}),weekly('W*.48','W*.52-34',x=>[I_(at,[O_(x,'H/2+30',33,MK)])])],top:[weekly('W*.48','W*.52-34',(x,Q,n)=>[h5('{lt:i}',x,'H/2-42',30,c,{al:'c'}),I_(Q,[h7(n,x,'H/2+30',35,{...c,ink:c.on},{al:'c'})],[h7(n,x,'H/2+30',34,c,{al:'c',a:'pick(i<mod(first+dom-1,7),.5,1)'})])])]}
 :sh==='square'?{far:.45,...both_(month(c,26,'W-52',178,22,25),{up:[u('{time}',S_(34),84,138,{w:'W*.6'})],top:[h7('{wd}',E_(38),66,31,c,{al:'e',w:'W*.23'}),h5('{mon}',E_(38),106,27,c,{al:'e',w:'W*.23'})]})}
 :sh==='tall'?{far:.7,...both_(month(c,26,'W-52','H-424',26,26),{up:[u('{h2d}','W/2',128,232,{al:'c',w:'W-60'}),u('{m2d}','W/2',306,232,{al:'c',w:'W-60'})],top:[h5('{wd}, {dm}','W/2','H-476',33,c,{al:'c',w:'W-70'})]})}
 :sh==='big'?{...both_(month(c,46,'W-92',352,40,40),{up:[u('{time}',S_(46),176,286,{w:'W*.63'})],top:[h7('{wd}',E_(58),138,50,c,{al:'e',w:'W*.25'}),h5('{mon}',E_(58),204,40,c,{al:'e',w:'W*.25'})]})}
 :{far:.7,...both_(month(c,'W*.42','W*.58-40',52,24,29),{up:[u('{h2d}',S_(56),'H/2-88',224,{w:'W*.33'}),u('{m2d}',S_(56),'H/2+86',224,{w:'W*.33'})]})})},
 {look:'wide',...PZ([['time','השעה','ALARM'],['month','החודש','CALENDAR',{wide:['W*.42',0,'W*.58','H'],square:[0,140,'W','H-140'],strip:['W*.46',0,'W*.54','H'],tall:[0,'H-460','W',460],big:[0,310,'W','H-310']}]])}),
cast(p+'all',names[3],['wide','square','strip','tall'],(c,sh)=>{const rg=(x,y,r,sw,z)=>({up:ring(x,y,r,sw),top:[h7('{=bat}',x,`${y}+1`,z,c,{al:'c'})]});return one('all',sh,
 sh==='strip'?{far:.42,...both_({up:[u('{time}',S_(44),'H/2-20',136,{w:'W*.4'}),...wx(S_('W*.51'),'H/2',2.3),deg(S_('W*.51+80'),'H/2+2',86,{w:122})],top:[h5('{wd}, {dm}',S_(50),'H-42',31,c,{w:'W*.4'})]},rg(E_(108),'H/2',62,21,48))}
 :sh==='square'?{far:.45,...both_({up:[u('{time}',S_(34),84,146,{w:'W-68'}),...wx(S_(84),'H-150',2.5),deg(S_(44),'H-64',84,{w:190})],top:[h5('{wd}, {dm}',S_(38),180,31,c,{w:'W-76'})]},rg(E_(112),'H-112',70,23,52))}
 :sh==='tall'?{far:.7,...both_({up:[u('{h2d}','W/2',140,246,{al:'c',w:'W-60'}),u('{m2d}','W/2',330,246,{al:'c',w:'W-60'}),...wx(S_(118),'H-316',3.6),deg(E_(38),'H-312',118,{al:'e',w:206})],top:[h7('{wd}, {dm}','W/2',464,34,c,{al:'c',w:'W-70'}),h7('{power}',E_(40),'H-112',36,c,{al:'e',w:'W-260',lines:2,from:'mid'})]},rg(S_(122),'H-112',74,25,54))}
 :{far:.7,...both_({up:[u('{time}',S_(44),'H/2-44',226,{w:'W*.5'}),...wx(E_(300),106,3.1),deg(E_(44),110,104,{al:'e',w:172})],top:[h7('{wd}, {dm}',S_(52),'H-84',40,c,{w:'W*.5'}),h7('{power}',E_(48),'H-124',34,c,{al:'e',w:170,lines:3,from:'mid'})]},rg(E_(290),'H-122',72,25,54))})},
 {look:'wide',sky:1,...PZ([['time','השעה','ALARM'],['wx','מזג האוויר','WEATHER',{wide:['W-370',0,370,'H*.5'],square:[0,'H*.5','W*.62','H*.5'],strip:['W*.46',0,'W*.27','H'],tall:[0,'H-410','W',205]}],['bat','הסוללה','BATTERY_STATUS',{wide:['W-370','H*.5',370,'H*.5'],square:['W*.62','H*.5','W*.38','H*.5'],strip:['W*.75',0,'W*.25','H'],tall:[0,'H-205','W',205]}]])}),
cast(p+'wx',names[4],['square','wide','strip','mini','tall','big'],(c,sh)=>one('wx',sh,
 sh==='mini'?{far:.45,up:[...wx('W/2',74,2.3),deg('W/2+5','H-48',80,{al:'c'})]}
 :sh==='strip'?{far:.6,up:[...wx(S_(112),'H/2',3.1),deg(S_(212),'H/2+2',150,{w:240})],top:[h7('{cond}',E_(48),'H/2-25',40,c,{al:'e',w:'W-540'}),h5('{hilo}',E_(48),'H/2+28',34,c,{al:'e'})]}
 :sh==='square'?{far:.9,up:[...wx('W/2',150,5.6),deg(S_(36),'H-80',124,{w:196})],top:[h7('{cond}',E_(38),'H-102',31,c,{al:'e',w:'W-284'}),h5('{hilo}',E_(38),'H-58',28,c,{al:'e'})]}
 :sh==='tall'?{far:.8,...both_(bars(c,5,3,26,'W-52','H-90',150,30,31),{up:[...wx('W/2',160,5.6),deg('W/2+10',374,182,{al:'c'})],top:[h7('{cond}','W/2',490,40,c,{al:'c',w:'W-80'}),h5('{hilo}','W/2',540,33,c,{al:'c'})]})}
 :sh==='big'?{...both_(bars(c,8,2,44,'W-88','H-108',230,42,37),{up:[...wx(S_(212),190,7),deg(E_(64),158,240,{al:'e',w:410})],top:[h7('{cond}',E_(74),310,48,c,{al:'e',w:420}),h5('{hilo}',E_(74),370,40,c,{al:'e'})]})}
 :{far:.8,...both_(bars(c,6,2,'W*.42','W*.58-36','H-94',190,34,30),{up:[...wx(S_(178),122,4.3),deg(S_(60),'H-142',148,{w:'W*.33'})],top:[h7('{cond}',S_(66),'H-44',32,c,{w:'W*.34'})]})}),{look:'square',sky:1,z:()=>[['sky','מזג האוויר','WEATHER']]}),
cast(p+'day',names[5],['square','wide','strip','mini','tall'],(c,sh)=>one('day',sh,
 sh==='mini'?{far:.6,up:[u('{n}','W/2','H/2+24',152,{al:'c'})],top:[h7('{wd}','W/2',42,29,c,{al:'c',w:'W-50'})]}
 :sh==='strip'?{far:.7,up:[u('{n}',S_(48),'H/2+3',192)],top:[h7('{wd}',E_(54),'H/2-28',46,c,{al:'e',w:'W-440'}),h5('{mon} {year}',E_(54),'H/2+30',36,c,{al:'e',w:'W-440'})]}
 :sh==='square'?{up:[u('{n}','W/2','H/2+8',290,{al:'c',w:'W-70'})],top:[h7('{wd}','W/2',58,40,c,{al:'c',w:'W-80'}),h5('{mon}','W/2','H-50',37,c,{al:'c',w:'W-80'})]}
 :sh==='tall'?{far:.8,...both_(month(c,26,'W-52','H-396',28,26),{up:[u('{n}','W/2',262,340,{al:'c',w:'W-60'})],top:[h7('{wd}','W/2',72,46,c,{al:'c',w:'W-70'}),h5('{mon} {year}','W/2',452,38,c,{al:'c',w:'W-70'})]})}
 :{up:[u('{n}',S_(50),'H/2+6',370,{w:'W*.45'})],top:[h7('{wd}',E_(54),'H/2-44',90,c,{al:'e',w:'W*.4'}),h5('{mon} {year}',E_(58),'H/2+46',44,c,{al:'e',w:'W*.4'})]}),{look:'square',z:()=>[['day','התאריך','CALENDAR']]}),
cast(p+'sun',names[6],['wide','square','strip','tall'],(c,sh)=>{const v='clamp(sun,0,1)';
 if(sh==='strip'){const a=236,w='W-472',X=S_(`${a}+(${w})*${v}`),l=`max(18,(${w})*${v})`;return one('sun',sh,{far:.5,up:[I_('sun<1',[R_(SB(a,l),'H/2-31',l,18,9,MK),O_(X,'H/2-22',32,MK)],[P_(MOON,'W/2','H/2-24',2,MK)])],top:[R_(a,'H/2-24',w,4,2,c.line),h7('{rise}',S_(118),'H/2-22',46,c,{al:'c'}),h5(hb()?'זריחה':'Sunrise',S_(118),'H/2+34',30,c,{al:'c'}),h7('{set}',E_(118),'H/2-22',46,c,{al:'c'}),h5(hb()?'שקיעה':'Sunset',E_(118),'H/2+34',30,c,{al:'c'}),h5('{light:left}','W/2','H/2+44',33,c,{al:'c',w})]})}
 const w=sh==='wide',t=sh==='tall',r=w?'min(W/2-210,H-170)':'(W/2-84)',y=w?'H-86':t?'H*.38':'H-134',at=hb()?`(90-180*${v})`:`(-90+180*${v})`,X=`W/2+${r}*sin(${at})`,Y=`${y}-${r}*cos(${at})`,z=t?42:w?44:38,E=`W/2-${r}`,sw=w?26:21;
 return one('sun',sh,{far:.7,up:[I_('sun<1',sun(y,r,hb()?[at,90]:[-90,at],X,Y,w?46:38,sw),[P_(MOON,'W/2',`${y}-${r}*${w?.68:.76}`,w?2.8:1.7,MK)]),...t?[deg('W/2+8','H-216',154,{al:'c'})]:[]],top:[A_('W/2',y,r,-90,90,c.line,5),h7('{light:left}','W/2',`${y}-${w?40:30}`,w?42:32,c,{al:'c',w:`2*${r}-${w?150:100}`,lines:2,from:'end',lead:1.14}),
  h7('{rise}',S_(E),`${y}+${w?46:50}`,z,c,{al:'c'}),h7('{set}',E_(E),`${y}+${w?46:50}`,z,c,{al:'c'}),...w?[]:[h5(hb()?'זריחה':'Sunrise',S_(E),`${y}+98`,28,c,{al:'c'}),h5(hb()?'שקיעה':'Sunset',E_(E),`${y}+98`,28,c,{al:'c'})],...t?[h7('{cond}','W/2','H-118',38,c,{al:'c',w:'W-80'}),h5('{hilo}','W/2','H-66',33,c,{al:'c'})]:[]]})},{look:'wide',sky:1,z:()=>[['arc','דרך השמש','WEATHER']]}),
cast(p+'bat',names[7],['square','wide','strip','mini','tall'],(c,sh)=>{const mark=(x,y,r,z)=>({up:[...ring(x,y,r,sh==='mini'?23:46),...inr?[u('{=bat}',x,y,z,{al:'c'})]:[]],top:inr?[]:[h7('{=bat}',x,`${y}+1`,z*.86,c,{al:'c'})]});return one('bat',sh,
 sh==='mini'?{far:.45,up:ring('W/2','H/2',70,23),top:[h7('{=bat}','W/2','H/2+1',56,c,{al:'c'})]}
 :sh==='strip'?{far:.6,up:[u('{bat}',S_(46),'H/2+2',150,{w:'W*.4'}),R_(SB('W*.5','max(46,(W*.5-52)*bat/100)'),'H/2-23','max(46,(W*.5-52)*bat/100)',46,23,MK)],top:[R_(SB('W*.5','W*.5-52'),'H/2-3','W*.5-52',6,3,c.line)]}
 :sh==='square'?{far:.8,...both_(mark('W/2','H/2',148,132))}
 :sh==='tall'?{far:.8,...both_(mark('W/2',246,152,132),{up:[],top:[h7('{bat}','W/2','H-310',110,c,{al:'c',w:'W-60'}),h7('{power}','W/2','H-196',40,c,{al:'c',w:'W-80'}),h5('{free}','W/2','H-136',34,c,{al:'c',w:'W-80'})]})}
 :{far:.8,...both_({up:ring(E_(214),'H/2',142,46)},{up:[u('{bat}',S_(48),'H/2-30',210,{w:'W-480'})],top:[h7('{power}',S_(56),'H-90',42,c,{w:'W-480'})]})})},{look:'square',z:()=>[['bat','הסוללה','BATTERY_STATUS']]})
]};
// the plain way to each of them: solid shapes, and what is in them is up to the matter
const wxs_=(x,y,z,q='ic(0)')=>[G_(x,y,[I_(q+'==0',[O_(0,0,13,MK),F_(8,[G_(0,0,[R_(-1.7,-24,3.4,7,1.7,MK)],{rot:'i*45'})])]),I_(q+'==4',[P_(MOON,-1,0,1.2,MK)]),I_(q+'==1',[O_(9,-10,11,MK),P_(CLOUD,-2,5,1.24,MK,{cut:1}),P_(CLOUD,-2,5,.95,MK)]),I_(q+'==2',[P_(CLOUD,-1,0,1.1,MK)]),I_(q+'==3',[P_(CLOUD,1,-7,1,MK),F_(3,[G_('-9+i*10','15+mod(i,2)*2',[R_(-1.7,-4.5,3.4,9,1.7,MK)],{rot:18})])])],{z})];
const rings_=(x,y,r,sw)=>[A_(x,y,r,0,'3.6*max(bat,4)',MK,sw)];
const sunny_=(y,r,[a,b],X,Y,z,sw)=>[A_('W/2',y,r,a,b,MK,sw),O_(X,Y,z,MK)];
const bars_=(c,n,step,x0,w,y,h,r,z=30)=>{const at=i=>`(${h})*${NRM(`t((${i})*${step})`,(n-1)*step+1)}`,x=S_(`${x0}+(${w})/${n}*(i+.5)`),v=`${y}-${r}-${at('i')}`;return {up:[F_(n,[R_(`${x}-${r/2}`,v,r,`${y}-(${v})`,r/2,MK)])],top:[F_(n,[T_(`{ht:i*${step}}`,x,`${v}-${F2(z*.8)}`,z,'heebo7',c.ink,{al:'c'}),T_(`{hh:i*${step}}`,x,`${y}+${F2(z)}`,z*.9,'heebo5',c.ink,{al:'c',a:.78})])]}};
const month_=(c,x0,w,top,bot,z)=>{const X=S_(`${x0}+(${w})/7*(mod(first+i,7)+.5)`),Y=`(${top}+${F2(z*1.5)}+(H-(${bot})-(${top})-${F2(z*1.5)})/max(5,ceil((first+mlen)/7))*(floor((first+i)/7)+.5))`;return {up:[F_('mlen',[I_('i+1==dom',[O_(X,Y,z*1.02,MK)])])],
 top:[F_(7,[T_('{lt:i}',S_(`${x0}+(${w})/7*(i+.5)`),top,Math.max(25,z*.86),'heebo5',c.ink,{al:'c',a:.78})]),F_('mlen',[I_('i+1==dom',[T_('{=i+1}',X,Y,z*1.06,'heebo9',c.on,{al:'c'})],[T_('{=i+1}',X,Y,z,'heebo7',c.ink,{al:'c',a:'pick(i+1<dom,.55,1)'})])])]}};
