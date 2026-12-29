// Writes the node tree of export.js as Watch Face Format 4.
// The tree counts in units of the design (450 across); the file counts in pixels of the watch (480), so that every picture lands on whole pixels and none is stretched.
const WFF=(()=>{
const G=480/450,px=v=>Math.round(v*G);
let HX='[HOUR_0_23]';const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),n1=v=>+(+v).toFixed(2);
const ANGLE={H:'([HOUR_0_11] * 30 + [MINUTE] * 0.5)',M:'([MINUTE] * 6 + [SECOND] * 0.1)',S:'([SECOND_MILLISECOND] * 6)',D:'(([HOUR_0_23] + [MINUTE] / 60) * 15)',d:'(([HOUR_0_23] + [MINUTE] / 60) * -15)',Q:'((([MINUTE] % 30) + [SECOND] / 60) * 12)',N:'([MONTH] * 30)',T:'([DAY] * 360 / 31)',W:'(([DAY_OF_WEEK] - 1) * 360 / 7)',B:'([BATTERY_PERCENT] * 1.2 - 60)',P:'(126 - [BATTERY_PERCENT] * 0.72)',R:'([MINUTE] * -6)',G:'([DAY] * 6 - 96)',K:'((([HOUR_0_23] + [MINUTE] / 60) * 15 + 180) % 360)'};
// The stopwatch of the watch app (Chrono.kt) as a number: while it runs, the second of the day it began; standing still, the seconds it counted, and then its greatest value is above a day.
// The stopwatch, in hundredths of a second: over 50, a hundred and the moment of the day it began; under zero, what it counted; 0, never pressed
const CR='[REFERENCE.stopwatch]',COUNT=`(${CR} > 50 ? (([HOUR_0_23] * 3600 + [MINUTE] * 60 + [SECOND_MILLISECOND] - (${CR} - 100) / 100 + 86400) % 86400) : ((0 - ${CR}) / 100))`,CHRONO={X:' * 6',Y:' * 0.2',Z:' / 120'};
// minutes that a zone is ahead of Greenwich, with every change of its clock in the years to come
const zone=z=>PLACE.jumps(z).reduce((s,[t,o],i)=>i?`([MINUTES_SINCE_EPOCH] >= ${t} ? ${o} : ${s})`:String(o),'');
const spin=k=>{const r=+k.slice(1),t=Number.isInteger(r*60/360)?'[SECOND_MILLISECOND]':Math.abs(r*10-Math.round(r*10))<1e-6?'([MINUTE] * 60 + [SECOND_MILLISECOND])':'([HOUR_0_11] * 3600 + [MINUTE] * 60 + [SECOND_MILLISECOND])';return `((${t} * ${r}) % 360${r<0?' + 360':''})`};
const turnOf=k=>{if(CHRONO[k])return `((${COUNT}${CHRONO[k]}) % 360)`;
 if(k[1]==='@'){const m=`(([HOUR_0_23] * 60 + [MINUTE] - [TIMEZONE_OFFSET_MINUTES_DST] + ${zone(k.slice(2))} + 4320) % 1440)`;return k[0]==='d'?`((1440 - ${m}) * 0.25)`:`(${m} * 0.25)`}
 if(k[0]==='g')return spin(k);if(k[0]==='o')return `(${+k.slice(1)} * sin([SECOND_MILLISECOND] * 3.14159265))`;return ANGLE[k]};
const angle=k=>k[0]==='-'?`0 - ${turnOf(k[1])}`:turnOf(k);
// The sun over a place, as PLACE.sun has it: [the middle of its day, half of its length], both in degrees of a 24 hour dial
const SUN=p=>{const B='(0.0172142 * ([DAY_OF_YEAR] - 81))',d='(0 - 0.39779 * cos(0.0172028 * ([DAY_OF_YEAR] + 9.5) + 0.0334 * sin(0.0172028 * ([DAY_OF_YEAR] - 2.5))))',f=p.a*Math.PI/180,E=`(9.87 * sin(2 * ${B}) - 7.53 * cos(${B}) - 1.5 * sin(${B}))`,n=v=>+v.toFixed(5);
 return [`((720 - ${n(p.o*4)} - ${E} + [TIMEZONE_OFFSET_MINUTES_DST]) * 0.25)`,`(acos(clamp((-0.01454 - ${n(Math.sin(f))} * ${d}) / (${n(Math.cos(f))} * sqrt(1 - ${d} * ${d})), -1, 1)) * 57.29578)`]};
const PCT={battery:'[BATTERY_PERCENT] / 100',steps:'[STEP_COUNT] / ([STEP_GOAL] > 0 ? [STEP_GOAL] : 10000)',heart:'[HEART_RATE] / 180',rain:'[WEATHER.CHANCE_OF_PRECIPITATION] / 100',uv:'[WEATHER.UV_INDEX] / 11',weather:'[WEATHER.TEMPERATURE] / 40',moon:'[MOON_PHASE_POSITION] / 28',bell:'[UNREAD_NOTIFICATION_COUNT] / 10',sec:'[SECOND] / 60',
 slot:'([COMPLICATION.RANGED_VALUE_VALUE] - [COMPLICATION.RANGED_VALUE_MIN]) / ([COMPLICATION.RANGED_VALUE_MAX] - [COMPLICATION.RANGED_VALUE_MIN])'};
const val=k=>{if(k.startsWith('ang:')){const [,w,n]=k.split(':');return `(floor((${turnOf(w)} + ${180/n}) / ${360/n}) % ${n})`}if(k.startsWith('pct:')){const [,d,n]=k.split(':');return `round(clamp(${PCT[d]||'0'}, 0, 1) * ${n})`}
 return {h1:`floor(${HX} / 10)`,h2:`(${HX} % 10)`,m1:'floor([MINUTE] / 10)',m2:'([MINUTE] % 10)',h12:'[HOUR_1_12]',h0:'[HOUR_0_11]',hh:HX,mm:'[MINUTE]',dow:'([DAY_OF_WEEK] - 1)',dom:'[DAY]',mon:'[MONTH]',leap:'([YEAR] % 4)',night:'(([HOUR_0_23] < 6 || [HOUR_0_23] >= 18) ? 1 : 0)',moon:'[MOON_PHASE_POSITION]',
  wx:'(([WEATHER.CONDITION] == 1 || [WEATHER.CONDITION] == 8) ? 0 : (([WEATHER.CONDITION] == 14 || [WEATHER.CONDITION] == 0) ? 1 : (([WEATHER.CONDITION] == 2 || [WEATHER.CONDITION] == 3 || [WEATHER.CONDITION] == 13 || [WEATHER.CONDITION] == 15) ? 2 : 3)))'}[k]};
// value picked by a digit: only the ones that differ from the usual are spelled out
const pick=(key,w)=>{const cnt={};w=w.map(px);w.forEach(x=>cnt[x]=(cnt[x]||0)+1);const base=+Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];let s=String(base);w.forEach((x,i)=>{if(x!==base)s=`(${val(key)} == ${i} ? ${x} : ${s})`});return s};
const slide=dx=>dx.map(([k,w])=>pick(k,w)).join(' + ');
const vis=n=>{const f=n.fade?` duration="${n.fade}" startOffset="0" interpolation="EASE_IN_OUT"`:'';return n.vis==='act'?`<Variant mode="AMBIENT" target="alpha" value="0"${f}/>`:n.vis==='amb'?`<Variant mode="AMBIENT" target="alpha" value="255"${f}/>`:''};
const alpha=n=>n.vis==='amb'||n.a0===0?' alpha="0"':'';
const variant=(v,n)=>{const d=Math.min(v.dur,.99-v.off),c=v.c; // a sum above one makes the watch forget the beginning
 return `<Variant mode="AMBIENT" target="${v.t}" value="${n1(v.to!==undefined?v.to:v.t==='x'?(n.x+v.by)*G:v.t==='y'?(n.y+v.by)*G:v.by)}" duration="${n1(d)}" startOffset="${n1(v.off)}" interpolation="CUBIC_BEZIER" controls="${c.map(n1).join(' ')}"/>`};
// a way laid out in curves (glide.js), as one sum over the clock w: the right curve is found by halving
const n5=v=>+(+v).toFixed(5),sum=(l,k=1,z=0,rest=0)=>{const W='[REFERENCE.w]',one=([a,b,c])=>{const [p,q,r,s]=c.map(x=>n5(x*k)),u=`((${W} - ${Math.round(a*10)/10}) / ${Math.round((b-a)*10)/10})`;return !q&&!r&&!s?String(n5(p+z)):`(${n5(p+z)} + ${u} * (${q} + ${u} * (${r} + ${u} * ${s})))`},
 go=(i,j)=>{if(i===j)return one(l[i]);const m=(i+j)>>1;return `(${W} < ${Math.round(l[m][1]*10)/10} ? ${go(i,m)} : ${go(m+1,j)})`};
 // the clock runs as long as the longest way on the face: one that ends sooner goes to its place, and does not follow its last curve any further
 return `(${W} < ${Math.round(l[l.length-1][1]*10)/10} ? ${go(0,l.length-1)} : ${n5(rest*k+z)})`};
const GLT={x:'x',y:'y',r:'angle',sx:'scaleX',sy:'scaleY',o:'alpha'},glide=(g,n)=>g.gate?`<Transform target="alpha" value="${esc(`[REFERENCE.w] < ${g.ms} ? ${g.gate==='way'?'255 : 0':'0 : 255'}`)}"/>`:Object.entries(g.w).map(([k,l])=>{const R=GLIDE.REST[k];return `<Transform target="${GLT[k]}" value="${esc(k==='x'||k==='y'?sum(l,G,px(n[k]),R)+(k==='x'&&n.dx?` + ${slide(n.dx)}`:''):k==='o'?`clamp(${sum(l,255,0,R)}, 0, 255)`:sum(l,1,0,R))}"/>`}).join('');
const pivot=g=>` pivotX="${+g.px.toFixed(4)}" pivotY="${+g.py.toFixed(4)}"`;
const tilt=g=>`<Gyro${g.x?` x="${n1(g.x*G)} * clamp([ACCELEROMETER_ANGLE_X], -40, 40) / 40"`:''}${g.y?` y="${n1(g.y*G)} * clamp([ACCELEROMETER_ANGLE_Y], -40, 40) / 40"`:''}${g.alpha?` alpha="255 * clamp(${g.alpha[2]===1?'':g.alpha[2]+' * '}[ACCELEROMETER_ANGLE_X] ${g.alpha[0]<0?'+ '+-g.alpha[0]:'- '+g.alpha[0]}, 0, ${g.alpha[1]-g.alpha[0]}) / ${g.alpha[1]-g.alpha[0]}"`:''}${g.angle?` angle="${g.angle} * clamp([ACCELEROMETER_ANGLE_X], -40, 40) / 40"`:''}/>`;
let ID=0;const box=n=>`x="${px(n.x)}" y="${px(n.y)}" width="${Math.max(1,px(n.w))}" height="${Math.max(1,px(n.h))}"`;
const END=['SUN','MON','TUE','WED','THU','FRI','SAT'].join(''),ENM=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'].join('');
const three=(s,i)=>`subText("${s}", ${i} * 3 - 3, ${i} * 3)`;
const day=h=>h?['יום %s',HED.reduceRight((s,x,i)=>s?`([DAY_OF_WEEK] == ${i+1} ? "${x}" : ${s})`:`"${x}"`,'')]:['%s',three(END,'[DAY_OF_WEEK]')];
const month=h=>h?HEM.reduceRight((s,x,i)=>s?`([MONTH] == ${i+1} ? "${x}" : ${s})`:`"${x}"`,''):three(ENM,'[MONTH]');
const wea=e=>`([WEATHER.IS_AVAILABLE] ? numberFormat("#0", ${e}) : "--")`,some=(e,f='#0')=>`(${e} > 0 ? numberFormat("${f}", ${e}) : "--")`;
const MOON='round((1 - cos([MOON_PHASE_POSITION] * 0.2244)) * 50)';
// text with its live values: [template, expressions]
const words=(k,h)=>{const d=day(h);return {battery:['%s%%',['[BATTERY_PERCENT]']],batteryn:['%s',['[BATTERY_PERCENT]']],steps:['%s',['numberFormat("#,##0", [STEP_COUNT])']],stepsk:['%s',['([STEP_COUNT] < 1000 ? numberFormat("#0", [STEP_COUNT]) : numberFormat("#0.0", floor([STEP_COUNT] / 100) / 10))']],stepsn:['%s',['[STEP_COUNT]']],heart:['%s',[some('[HEART_RATE]')]],
 weather:['%s°',[wea('[WEATHER.TEMPERATURE]')]],weathern:['%s',[wea('[WEATHER.TEMPERATURE]')]],whi:['%s°',[wea('[WEATHER.TEMPERATURE_HIGH]')]],wlo:['%s°',[wea('[WEATHER.TEMPERATURE_LOW]')]],rain:['%s%%',[wea('[WEATHER.CHANCE_OF_PRECIPITATION]')]],rainn:['%s',[wea('[WEATHER.CHANCE_OF_PRECIPITATION]')]],uv:['%s',[wea('[WEATHER.UV_INDEX]')]],
 bell:['%s',['[UNREAD_NOTIFICATION_COUNT]']],moon:['%s%%',[MOON]],moonn:['%s',[MOON]],sec:['%s',['[SECOND_Z]']],d:[d[0],[d[1]]],n:['%s',['[DAY]']],line:[d[0]+' %s %s',[d[1],'[DAY]',month(h)]]}[k]};
const tmpl=([t,p])=>`<Template>${esc(t)}${p.map(e=>`<Parameter expression="${esc(e)}"/>`).join('')}</Template>`;
const font=(n,s)=>`<Font family="${n.fam}" size="${n1(n.z*G)}" color="${hexA(n.c)}"${n.ls?` letterSpacing="${n1(n.ls)}"`:''}>${s}</Font>`;
const hexA=c=>c.length===7?'#FF'+c.slice(1).toUpperCase():c.toUpperCase();
const cond=(key,cases,one)=>{const pairs=cases.filter(([,l])=>l.length);if(!pairs.length)return '';
 if(pairs.length>12){const tens={};pairs.forEach(c=>(tens[c[0]/10|0]=tens[c[0]/10|0]||[]).push(c));const t=Object.entries(tens);return test(t.map(([d])=>`floor(${val(key)} / 10) == ${d}`),t.map(([,c])=>test(c.map(([v])=>`${val(key)} == ${v}`),c.map(([,l])=>l.map(one).join('')))))}
 return test(pairs.map(([v])=>`${val(key)} == ${v}`),pairs.map(([,l])=>l.map(one).join('')))};
const test=(ex,bodies,other)=>`<Condition><Expressions>${ex.map((e,i)=>`<Expression name="e${i}"><![CDATA[${e}]]></Expression>`).join('')}</Expressions>${bodies.map((b,i)=>`<Compare expression="e${i}">${b}</Compare>`).join('')}${other?`<Default>${other}</Default>`:''}</Condition>`;
const node=(n,cx)=>{const one=q=>node(q,cx);
 if(n.k==='img'||n.k==='an'){const at=`${box(n)}${alpha(n)}${n.blend?` blendMode="${n.blend}"`:''}${n.gl?pivot(n.gl):''}`,in0=(n.gl?glide(n.gl,n):'')+(n.dx&&!(n.gl&&n.gl.w.x)?`<Transform target="x" value="${esc(`${px(n.x)} + ${slide(n.dx)}`)}"/>`:'')+vis(n)+(n.vr||[]).map(v=>variant(v,n)).join('');
  if(n.k==='img')return `<PartImage ${at}>${n.gy?tilt(n.gy):''}${in0}<Image resource="${n.r}"/></PartImage>`;const e=n.rest==='hide'?'HIDE':'FIRST_FRAME';
  return `<PartAnimatedImage ${at}>${in0}<AnimationController play="${n.play==='wake'?'ON_VISIBLE':'TAP'}" beforePlaying="${e}" afterPlaying="${e}"/><AnimatedImage resource="${n.r}" format="WEBP"/></PartAnimatedImage>`}
 if(n.k==='sw')return cond(n.key,n.cases,one);
 if(n.k==='if')return test([n.in.map(v=>`${val(n.key)} == ${v}`).join(' || ')],[n.kids.map(one).join('')],n.other.map(one).join(''));
 if(n.k==='g'){if(n.dx&&n.gy){const {gy,...r}=n;return node({k:'g',x:n.x,y:n.y,w:n.w,h:n.h,gy,kids:[{...r,x:0,y:0}]},cx)}
  // a group is stretched first and turned after, just as a pose is meant, and nothing that leaves its box is cut
  if(n.gl)return `<Group name="g${++ID}" ${box(n)}${n.gl.gate?'':pivot(n.gl)}>${glide(n.gl,n)}${n.kids.map(one).join('')}</Group>`;
  let s='';if(n.gy)s+=tilt(n.gy);if(n.when)s+=`<Transform target="alpha" value="${esc(n.when==='still'?`${CR} < 0 ? 255 : 0`:`${CR} == 0 ? 0 : 255`)}"/>`;if(n.launch)s+=`<Launch target="${n.launch}"/>`;if(n.rot)s+=`<Transform target="angle" value="${esc(angle(n.rot))}"/>`;if(n.dx)s+=`<Transform target="x" value="${esc(`${px(n.x)} + ${slide(n.dx)}`)}"/>`;
  if(n.sun){const t='((([HOUR_0_23] + [MINUTE] / 60) + 18) % 12) / 12';s+=`<Transform target="x" value="${esc(`${px(n.x)} + ${n1(n.sun*G)} * (300 * (${t}) - 150)`)}"/><Transform target="y" value="${esc(`${px(n.y)} - ${n1(n.sun*G)} * (40 + 110 * sin(3.14159 * (${t})))`)}"/>`}
  s+=vis(n)+(n.vr||[]).map(v=>variant(v,n)).join('');
  return `<Group name="g${++ID}" ${box(n)}${alpha(n)}${n.rot||n.vr||n.gy?' pivotX="0.5" pivotY="0.5"':''}>${s}${n.launch?`<PartDraw x="0" y="0" width="${px(n.w)}" height="${px(n.h)}"><Rectangle x="0" y="0" width="${px(n.w)}" height="${px(n.h)}"><Fill color="#01000000"/></Rectangle></PartDraw>`:''}${n.kids.map(one).join('')}</Group>`}
 if(n.k==='disc'){const X=n.x*G,Y=n.y*G,R=n.r*G,x=Math.floor(X-R),y=Math.floor(Y-R),w=Math.ceil(R*2)+2;const c=n.c.length===9?'#'+n.c.slice(7).toUpperCase()+n.c.slice(1,7):hexA(n.c);return `<PartDraw x="${x}" y="${y}" width="${w}" height="${w}"${alpha(n)}>${vis(n)}<Ellipse x="${n1(X-R-x)}" y="${n1(Y-R-y)}" width="${n1(R*2)}" height="${n1(R*2)}"><Fill color="${c}"/></Ellipse></PartDraw>`}
 if(n.k==='fan'){const R=Math.ceil(n.r*G),x=px(n.x)-R,y=px(n.y)-R,sp='((([MINUTE] * 6 + [SECOND] * 0.1) - ([HOUR_0_11] * 30 + [MINUTE] * 0.5) + 720) % 360)';let s='';
  for(let i=0;i<n.n;i++)s+=`<PartDraw x="0" y="0" width="${2*R}" height="${2*R}"><Arc centerX="${R}" centerY="${R}" width="${R}" height="${R}" startAngle="0" endAngle="1" direction="CLOCKWISE"><Stroke color="${hexA(mix(n.a,n.b,i/(n.n-1)))}" thickness="${R}" cap="BUTT"/><Transform target="startAngle" value="${esc(`${sp} * ${n1(i/n.n)}`)}"/><Transform target="endAngle" value="${esc(`${sp} * ${(Math.min(1,(i+1.6)/n.n)).toFixed(4)}`)}"/></Arc></PartDraw>`;
  return `<Group name="g${++ID}" x="${x}" y="${y}" width="${2*R}" height="${2*R}" pivotX="0.5" pivotY="0.5"${alpha(n)}><Transform target="angle" value="${esc(ANGLE.H)}"/>${vis(n)}${s}</Group>`}
 if(n.k==='tx'){let t;if(n.key.includes(':')){const e=(cx&&cx.two&&n.key.startsWith('slot:'))?'[COMPLICATION.TITLE]':'[COMPLICATION.TEXT]';t=cx&&cx.dots?'···':tmpl(['%s',[e]])}else t=tmpl(words(n.key,n.he));
  return `<PartText ${box(n)}${alpha(n)}>${vis(n)}<Text align="${n.al}" ellipsis="TRUE" maxLines="1"${n.fit?' isAutoSize="TRUE"':''}>${font(n,t)}</Text></PartText>`}
 if(n.k==='curve')return `<PartText x="0" y="0" width="480" height="480"${alpha(n)}>${vis(n)}<TextCircular centerX="240" centerY="240" width="${n1(n.r*2*G)}" height="${n1(n.r*2*G)}" startAngle="-80" endAngle="80" direction="CLOCKWISE" align="CENTER">${font(n,tmpl(words('line',n.he)))}</TextCircular></PartText>`;
 if(n.k==='icon')return cx&&(cx.dots||cx.type==='LONG_TEXT'&&!cx.icon)?'':`<PartImage ${box(n)}${alpha(n)} tintColor="${hexA(n.c)}">${vis(n)}<Image resource="${cx&&cx.type==='SMALL_IMAGE'?'[COMPLICATION.SMALL_IMAGE]':'[COMPLICATION.MONOCHROMATIC_IMAGE]'}"/></PartImage>`.replace(cx&&cx.type==='SMALL_IMAGE'?/ tintColor="[^"]+"/:/$^/,'');
 if(n.k==='dim')return `<PartDraw x="0" y="0" width="480" height="480" alpha="0"><Variant mode="AMBIENT" target="alpha" value="${Math.round(n.a*255)}"/><Rectangle x="0" y="0" width="480" height="480"><Fill color="#FF000000"/></Rectangle></PartDraw>`;
 if(n.k==='sr'){const [noon,half]=SUN(n.at),R=n.r*G,W=n.w*G,S=Math.ceil(R+W/2)+2,x=Math.round(n.x*G)-S,y=Math.round(n.y*G)-S,arc=(c,g)=>{const h=`clamp(${half} + ${g*15}, 0, 179.9)`;return `<Arc centerX="${S}" centerY="${S}" width="${n1(R*2)}" height="${n1(R*2)}" startAngle="0" endAngle="180" direction="CLOCKWISE"><Stroke color="${hexA(c)}" thickness="${n1(W)}" cap="BUTT"/><Transform target="startAngle" value="${esc(`180 + ${noon} - ${h}`)}"/><Transform target="endAngle" value="${esc(`180 + ${noon} + ${h}`)}"/></Arc>`},full=n.c.length>1;
  return `<PartDraw x="${x}" y="${y}" width="${2*S}" height="${2*S}"${alpha(n)}${full?' blendMode="MULTIPLY"':''}>${vis(n)}${full?`<Arc centerX="${S}" centerY="${S}" width="${n1(R*2)}" height="${n1(R*2)}" startAngle="0" endAngle="360" direction="CLOCKWISE"><Stroke color="${hexA(n.c[0])}" thickness="${n1(W)}" cap="BUTT"/></Arc>`:''}${full?n.c.slice(1).map((c,i,l)=>arc(c,i<l.length-1?SUNG[i]:0)).join(''):arc(n.c[0],0)}</PartDraw>`}
 if(n.k==='chrono')return chrono(n);
 if(n.k==='slot')return slot(n);
 return ''};
const PROV={event:['NEXT_EVENT','LONG_TEXT'],sunset:['SUNRISE_SUNSET','SHORT_TEXT'],world:['WORLD_CLOCK','SHORT_TEXT'],any:['EMPTY','EMPTY'],app:['APP_SHORTCUT','MONOCHROMATIC_IMAGE']};
const slot=n=>{const kids=JSON.stringify(n.kids),two=kids.includes('"title:'),meter=kids.includes('pct:slot'),btn=n.form==='btn',types=btn?['MONOCHROMATIC_IMAGE','SMALL_IMAGE']:two?['LONG_TEXT','SHORT_TEXT']:meter?['RANGED_VALUE','SHORT_TEXT']:['SHORT_TEXT','RANGED_VALUE'];
 let [pv,pt]=PROV[n.data]||PROV.any;if(!types.includes(pt)&&pt!=='EMPTY')pt=types.includes('SHORT_TEXT')?'SHORT_TEXT':types[0];
 const body=t=>n.kids.filter(q=>t==='RANGED_VALUE'||!(q.k==='sw'&&q.key.startsWith('pct:slot'))||t==='EMPTY').map(q=>node(t==='EMPTY'&&q.k==='sw'?{k:'x'}:t!=='RANGED_VALUE'&&q.k==='sw'?{k:'x'}:q,{type:t,two:two&&t!=='EMPTY',dots:t==='EMPTY',icon:n.form!=='text'})).join('');
 const blank='<Group name="none" x="0" y="0" width="1" height="1"/>',w=px(n.w),h=px(n.h);
 return `<ComplicationSlot ${box(n)} slotId="${n.id}" name="slot${n.id}" displayName="slot${n.id}" supportedTypes="${types.join(' ')} EMPTY" isCustomizable="TRUE"><DefaultProviderPolicy defaultSystemProvider="${pv}" defaultSystemProviderType="${pt}"/>${n.round?`<BoundingOval x="0" y="0" width="${w}" height="${h}"/>`:`<BoundingRoundBox x="0" y="0" width="${w}" height="${h}" cornerRadius="${Math.min(26,h/2)}"/>`}${types.map(t=>`<Complication type="${t}">${body(t)||blank}</Complication>`).join('')}<Complication type="EMPTY">${body('EMPTY')||blank}</Complication>${n.hide?'<Variant mode="AMBIENT" target="alpha" value="0"/>':''}</ComplicationSlot>`};
// The pushers of a stopwatch. The watch cuts whatever a place draws to the part of it that answers a finger, so the hands stand outside, as any hand:
// the first pusher only keeps the number on a hidden part, and they read it there. Without the watch app there is no number, and they rest at noon.
const APP='com.ohav.pixelforge/com.ohav.pixelforge.wear.';
const chrono=n=>{const r=px(n.r),go=n.act==='go',v='[COMPLICATION.RANGED_VALUE_VALUE]',kept=`<Group name="stopwatch" x="0" y="0" width="2" height="2"><Transform target="x" value="${esc(`[COMPLICATION.RANGED_VALUE_MAX] > 90000 ? (0 - ${v} * 100) : (${v} * 100 + 100)`)}"/><Reference name="stopwatch" source="x" defaultValue="0"/></Group>`,blank='<Group name="none" x="0" y="0" width="1" height="1"/>';
 return `<ComplicationSlot x="${px(n.x)-r}" y="${px(n.y)-r}" width="${2*r}" height="${2*r}" slotId="${n.id}" name="chrono${n.id}" displayName="slot1" supportedTypes="RANGED_VALUE EMPTY" isCustomizable="FALSE"><DefaultProviderPolicy primaryProvider="${APP}${go?'ChronoService':'ChronoZeroService'}" primaryProviderType="RANGED_VALUE" defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY"/><BoundingOval x="0" y="0" width="${2*r}" height="${2*r}"/><Complication type="RANGED_VALUE">${go?kept:blank}</Complication><Complication type="EMPTY">${blank}</Complication></ComplicationSlot>`};
// A sleeping face that goes dark after some minutes. The format has no clock for it, so a hidden part remembers: while the watch is awake its place
// is the minute of the day, and asleep it keeps its own last place. A black sheet lies over everything once the minutes since then have passed.
const hidden=(name,inner)=>`<Group name="${name}" x="0" y="0" width="2" height="2">${inner}<Reference name="${name}" source="x" defaultValue="0"/></Group>`;
const dark=(m,own)=>{const now='([HOUR_0_23] * 60 + [MINUTE])';return (own?ASLEEP:'')+hidden('awake',`<Transform target="x" value="${esc(`[REFERENCE.asleep] < 25 ? ${now} : [REFERENCE.awake]`)}"/>`)
 +`<PartDraw x="0" y="0" width="480" height="480"><Transform target="alpha" value="${esc(`([REFERENCE.asleep] >= 25 && ((${now} - [REFERENCE.awake] + 1440) % 1440) >= ${m}) ? 255 : 0`)}"/><Rectangle x="0" y="0" width="480" height="480"><Fill color="#FF000000"/></Rectangle></PartDraw>`};
// The clock of the digits that move by themselves, in thousandths of a second since the wake: a hidden part that slides while the watch is awake and
// slides back asleep, where nobody reads it. (Measured: it starts at every wake, however short the sleep. A clock that counts the wakes does not.)
const ASLEEP=hidden('asleep','<Variant mode="AMBIENT" target="x" value="50" duration="0.1" startOffset="0"/>');
const clock=ms=>ASLEEP+hidden('run',`<Transform target="x" value="${esc(`[REFERENCE.asleep] < 25 ? ${ms} : 0`)}"><Animation duration="${ms/1000}" fps="60" interpolation="LINEAR"/></Transform>`)
 +hidden('w',`<Transform target="x" value="${esc(`[REFERENCE.asleep] >= 25 ? ${ms} : [REFERENCE.run]`)}"/>`);
// o.rest: after how many minutes asleep the screen goes dark
const xml=(e,o={})=>{ID=0;HX=o.h24===false?'[HOUR_1_12]':'[HOUR_0_23]';return `<?xml version="1.0" encoding="utf-8"?>\n<WatchFace width="480" height="480" clipShape="CIRCLE"><Metadata key="CLOCK_TYPE" value="${e.digital?'DIGITAL':'ANALOG'}"/><Metadata key="PREVIEW_TIME" value="10:08:36"/><Scene backgroundColor="${hexA(e.back)}">${e.amb!==e.back?`<Variant mode="AMBIENT" target="backgroundColor" value="${hexA(e.amb)}"/>`:''}${e.glide?clock(e.glide):''}${e.nodes.map(n=>node(n)).join('\n')}${o.rest?dark(o.rest,!e.glide):''}</Scene></WatchFace>`};
return {xml};
})();
