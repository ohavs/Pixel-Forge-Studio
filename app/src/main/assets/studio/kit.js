// Parts kit: one set of components, many skins.
// Every part is drawn at (0,0) and takes all its looks from the skin, so any mix stays in one language.
const RAD=Math.PI/180, F2=n=>+n.toFixed(2);
const pt=(r,a)=>[F2(r*Math.sin(a*RAD)),F2(-r*Math.cos(a*RAD))];
let UID=0; const uid=()=>'k'+(++UID);
const KIT={lang:'en'};
const DATA={
 battery:{v:78,m:100,t:'78',u:'%',i:'battery',en:'BATTERY',he:'סוללה',src:'live'},
 steps:{v:7482,m:10000,t:'7,482',s:'7.4K',i:'steps',en:'STEPS',he:'צעדים',src:'live'},
 heart:{v:72,m:180,t:'72',i:'heart',en:'BPM',he:'דופק',src:'live'},
 weather:{v:24,m:40,t:'24°',i:'partly',en:'WEATHER',he:'מזג אוויר',src:'live'},
 rain:{v:20,m:100,t:'20',u:'%',i:'drop',en:'RAIN',he:'גשם',src:'live'},
 uv:{v:4,m:11,t:'4',i:'sun',en:'UV',he:'קרינה',src:'live'},
 moon:{v:14,m:28,t:'98%',i:'moon',en:'MOON',he:'ירח',src:'live'},
 bell:{v:3,m:10,t:'3',i:'bell',en:'ALERTS',he:'התראות',src:'live'},
 sunset:{v:62,m:100,t:'16:40',i:'sunset',en:'SUNSET',he:'שקיעה',src:'slot'},
 event:{v:50,m:100,t:'14:30',i:'calendar',en:'EVENT',he:'פגישה',l:'Design review',lh:'פגישת עיצוב',src:'slot'},
 alarm:{v:30,m:100,t:'07:00',i:'alarm',en:'ALARM',he:'שעון מעורר',src:'slot'},
 world:{v:40,m:100,t:'03:08',i:'globe',en:'NYC',he:'ניו יורק',src:'slot'},
 kcal:{v:412,m:600,t:'412',i:'flame',en:'KCAL',he:'קלוריות',src:'slot'},
 sleep:{v:82,m:100,t:'82',i:'bed',en:'SLEEP',he:'שינה',src:'slot'},
 stairs:{v:8,m:10,t:'8',i:'stairs',en:'FLOORS',he:'קומות',src:'slot'},
 music:{t:'',i:'music',en:'MUSIC',he:'מוזיקה',src:'btn'},phone:{t:'',i:'phone',en:'CALL',he:'חיוג',src:'btn'},
 message:{t:'',i:'message',en:'CHAT',he:'הודעות',src:'btn'},flash:{t:'',i:'flash',en:'LIGHT',he:'פנס',src:'btn'},
 run:{t:'',i:'run',en:'WORKOUT',he:'אימון',src:'btn'},wallet:{t:'',i:'wallet',en:'WALLET',he:'ארנק',src:'btn'},
 timer:{t:'',i:'timer',en:'TIMER',he:'טיימר',src:'btn'},spark:{t:'',i:'spark',en:'ASSIST',he:'עוזר',src:'btn'},map:{t:'',i:'map',en:'MAPS',he:'מפות',src:'btn'}
};
const pc=d=>Math.min(1,(DATA[d].v||0)/(DATA[d].m||1));
const he=()=>KIT.lang==='he';
const nm=d=>he()?DATA[d].he:DATA[d].en;
const HED=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'],HEM=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],END=['SUN','MON','TUE','WED','THU','FRI','SAT'],ENM=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
// Previews always show the same day, like the ten past ten of a shop window.
const DAY0=new Date(2026,9,10);
const DATE=()=>{const d=DAY0;return he()?{d:'יום '+HED[d.getDay()],ms:HEM[d.getMonth()],n:String(d.getDate()),i:d.getDay(),w:HED.map(x=>x[0])}:{d:END[d.getDay()],ms:ENM[d.getMonth()],n:String(d.getDate()),i:d.getDay(),w:['S','M','T','W','T','F','S']}};
let HH='10',MM='08',SS='36',AH=304.3,AM=51.6,AS=216;
const setTime=(h,m,x)=>{HH=String(h).padStart(2,'0');MM=String(m).padStart(2,'0');SS=String(x).padStart(2,'0');AS=x*6;AM=m*6+x/10;AH=(h%12)*30+m/2};
// A letter is measured only when its own font is there. What was taken from the stand-in font is used once and never kept: kept, it left a watch stretched until the app was closed.
const TYPE={on:false,miss:new Set(),gone:new Set(),late:false,has(f){if(this.on)return true;const k=`${f.w||400} 20px ${f.ff.split(',')[0]}`;try{if(this.gone.has(k)||document.fonts.check(k,'0'))return true}catch(e){return true}this.miss.add(k);this.late=true;return false},
 // every font of the studio; what was drawn before they came is drawn again
 all(){return this.p=this.p||document.fonts.ready.then(()=>Promise.allSettled([...document.fonts].map(f=>f.load()))).then(()=>{this.on=true;if(this.late&&this.again)this.again()})},
 // the fonts a drawing still waits for: null when it can be shown as it is
 wait(draw){if(this.on)return null;const was=this.late;this.miss.clear();draw();this.late=was;return this.miss.size?Promise.race([this.all(),Promise.allSettled([...this.miss].map(k=>document.fonts.load(k,'0').finally(()=>this.gone.add(k))))]):null}};
// Real digit height and centre of each font, so every typeface sits optically centred.
const MET={};let MCV;
const met=f=>{const key=f.ff+'|'+f.w;if(MET[key])return MET[key];MCV=MCV||document.createElement('canvas').getContext('2d');MCV.font=`${f.w} 200px ${f.ff}`;const m=MCV.measureText('8');const r={h:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/200,k:(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/400};return TYPE.has(f)?MET[key]=r:r};

/* ---------- primitives ---------- */
let g=(x,y,s,o='')=>`<g transform="translate(${F2(x)} ${F2(y)})"${o}>${s}</g>`;
const rot=(a,s)=>`<g transform="rotate(${F2(a)})">${s}</g>`;
const circ=(r,f,o='')=>`<circle r="${r}" fill="${f}" ${o}/>`;
const rrect=(w,h,r,f,o='')=>`<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`;
const line=(x,y,X,Y,w,c,o='')=>`<path d="M${F2(x)} ${F2(y)}L${F2(X)} ${F2(Y)}" stroke="${c}" stroke-width="${w}" fill="none" ${o}/>`;
const arcD=(r,a,b)=>{const p=pt(r,a),q=pt(r,b);return `M${p}A${r} ${r} 0 ${Math.abs(b-a)>180?1:0} ${b>a?1:0} ${q}`};
const arc=(r,a,b,w,c,cap='round',o='')=>Math.abs(b-a)>=359.9?circ(r,'none',`stroke="${c}" stroke-width="${w}" ${o}`):`<path d="${arcD(r,a,b)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" ${o}/>`;
const ticks=(n,r1,r2,w,c,ok=()=>1,a=0,b=360)=>{let d='';for(let i=0;i<n;i++)if(ok(i)){const t=a+(b-a)*i/(b-a>=360?n:n-1);d+=`M${pt(r1,t)}L${pt(r2,t)}`}return `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`};
const T=(s,x,y,z,c,f,o={})=>`<text x="${F2(x)}" y="${F2(y+z*(o.k||f.k||(/[\u0590-\u05ff]/.test(s)?.3:met(f).k)))}" font-size="${z}" fill="${c}" text-anchor="${o.a||'middle'}" font-family="${f.ff}" font-weight="${o.w||f.w}" ${he()&&!o.num?'direction="rtl"':''} style="${f.st||''};letter-spacing:${o.ls??f.ls??0}em;${o.st||''}" ${o.x||''}>${s}</text>`;
const curve=(s,r,a,z,c,f,flip,o={})=>{const i=uid(),R=flip?r+z*.36:r-z*.36;return `<path id="${i}" d="${flip?arcD(R,a+80,a-80):arcD(R,a-80,a+80)}" fill="none"/><text font-size="${z}" fill="${c}" text-anchor="middle" font-family="${f.ff}" font-weight="${o.w||f.w}" style="${f.st||''};letter-spacing:${o.ls??.04}em"><textPath href="#${i}" startOffset="50%">${s}</textPath></text>`};
const ico=(fam,n,x,y,z,c)=>{const [b,w]=ICONS[fam][n];return `<g transform="translate(${F2(x-z/2)} ${F2(y-z/2)}) scale(${F2(z/w*1000)/1000})" fill="${c}" color="${c}">${b}</g>`};
const shape=(n,z,f,o='')=>`<path d="${SHAPES[n]}" transform="translate(${-z/2} ${-z/2}) scale(${z})" fill="${f}" ${o}/>`;
const lin=(stops,x1=0,y1=0,x2=0,y2=1,o='')=>{const i=uid();return [`url(#${i})`,`<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${o}>${stops.map((s,j)=>`<stop offset="${Array.isArray(s)?s[1]:j/(stops.length-1)}" stop-color="${Array.isArray(s)?s[0]:s}"/>`).join('')}</linearGradient>`]};
const rad=(stops,o='')=>{const i=uid();return [`url(#${i})`,`<radialGradient id="${i}" ${o}>${stops.map((s,j)=>`<stop offset="${Array.isArray(s)?s[1]:j/(stops.length-1)}" stop-color="${Array.isArray(s)?s[0]:s}" ${Array.isArray(s)&&s[2]!=null?`stop-opacity="${s[2]}"`:''}/>`).join('')}</radialGradient>`]};
const poly=(p,f,o='')=>`<path d="M${p.map(q=>q.map(F2)).join('L')}Z" fill="${f}" ${o}/>`;
const mix=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=h(a),B=h(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};

/* ---------- meters: progress along an arc ---------- */
const METER={
 solid:(r,a,b,p,w,C)=>arc(r,a,b,w,C.tr)+(p>.01?arc(r,a,a+(b-a)*p,w,C.fill||C.a):''),
 ticks:(r,a,b,p,w,C)=>{const n=Math.round(Math.abs(b-a)*r/360/1.25),k=Math.round(p*(n-1)),m=a+(b-a)*p;return ticks(n,r-w*.6,r+w*.6,2.4,C.tr,i=>i>k,a,b)+ticks(n,r-w*.6,r+w*.6,2.4,C.a,i=>i<=k,a,b)+arc(r,m-.01,m+.01,1,C.ink)+line(...pt(r-w,m),...pt(r+w,m),4.5,C.ink)},
 seg:(r,a,b,p,w,C)=>{const n=Math.max(8,Math.round(Math.abs(b-a)*r/360/2.6)),k=Math.round(p*n),s=(b-a)/n,q=Math.sign(s)*1.1*46/r;let o='';for(let i=0;i<n;i++)o+=arc(r,a+s*i+q,a+s*(i+1)-q,w,i<k?C.a:C.tr,'butt');return o},
 dots:(r,a,b,p,w,C)=>{const n=Math.round(Math.abs(b-a)*r/360/(w*.24)),k=Math.round(p*(n-1));let o='';for(let i=0;i<n;i++){const q=pt(r,a+(b-a)*i/(n-1));o+=`<circle cx="${q[0]}" cy="${q[1]}" r="${F2(i===k?w*.52:w*.36)}" fill="${i===k?C.b:i<k?C.ink:C.tr}"/>`}return o},
 thin:(r,a,b,p,w,C)=>{const q=pt(r,a+(b-a)*p);return arc(r,a,b,1.6,C.tr)+arc(r,a,a+(b-a)*p,2.6,C.ink)+`<circle cx="${q[0]}" cy="${q[1]}" r="${F2(w*.7)}" fill="${C.a}"/>`},
 wave:(r,a,b,p,w,C)=>{const e=a+(b-a)*p,amp=w*.36,L=Math.max(6,Math.round(Math.abs(e-a)*r/360/3.1));let d='';const N=L*10;for(let i=0;i<=N;i++){const q=pt(r+amp*Math.sin(i/N*L*Math.PI*2),a+(e-a)*i/N);d+=(i?'L':'M')+q}const gp=Math.sign(b-a)*w*1.7/r/RAD;return ((b-(e+gp))*Math.sign(b-a)>4?arc(r,e+gp,b,w*.75,C.tr):'')+`<path d="${d}" fill="none" stroke="${C.a}" stroke-width="${F2(w*.75)}" stroke-linecap="round" stroke-linejoin="round"/>`},
 needle:(r,a,b,p,w,C)=>ticks(Math.round(Math.abs(b-a)/9)+1,r-w*.5,r+w*.5,1.3,C.mut,()=>1,a,b)+rot(a+(b-a)*p,poly([[-2.4,8],[2.4,8],[.8,-r+w*.4],[-.8,-r+w*.4]],C.a)+circ(4.6,C.a)+circ(1.8,C.bg)),
 redline:(r,a,b,p,w,C)=>{const z=a+(b-a)*.8;return arc(r,a,z-2,w*.5,C.tr,'butt')+arc(r,z,b,w*.5,'#ff2d2d','butt')+ticks(11,r-w*1.5,r-w*.5,2,C.ink,()=>1,a,b)+rot(a+(b-a)*p,poly([[-3.4,12],[3.4,12],[1,-r+w],[-1,-r+w]],C.a)+circ(6.5,C.a)+circ(2.6,C.bg))}
};
const BAR={
 solid:(w,p,h,C)=>rrect(w,h,h/2,C.tr)+`<rect x="${-w/2}" y="${-h/2}" width="${F2(Math.max(h,w*p))}" height="${h}" rx="${h/2}" fill="${C.fill||C.a}"/>`,
 ticks:(w,p,h,C)=>{const n=Math.round(w/5.2);let a='',b='';for(let i=0;i<=n;i++){const x=F2(-w/2+w*i/n);(i/n<=p?a+=`M${x} ${-h/2}V${h/2}`:b+=`M${x} ${-h/2}V${h/2}`)}return `<path d="${b}" stroke="${C.tr}" stroke-width="2.4"/><path d="${a}" stroke="${C.a}" stroke-width="2.4"/>`},
 seg:(w,p,h,C)=>{const n=Math.round(w/11),s=w/n;let o='';for(let i=0;i<n;i++)o+=`<rect x="${F2(-w/2+s*i+1)}" y="${-h/2}" width="${F2(s-2.4)}" height="${h}" fill="${i/n<p?C.a:C.tr}"/>`;return o},
 dots:(w,p,h,C)=>{const n=Math.round(w/(h*1.02)),s=(w-h)/(n-1),k=Math.round(p*(n-1));let o='';for(let i=0;i<n;i++)o+=`<circle cx="${F2(-w/2+h/2+s*i)}" r="${F2(i===k?h*.46:h*.34)}" fill="${i===k?C.b:i<k?C.ink:C.tr}"/>`;return o},
 thin:(w,p,h,C)=>line(-w/2,0,w/2,0,1.6,C.tr)+line(-w/2,0,-w/2+w*p,0,2.6,C.ink)+`<circle cx="${F2(-w/2+w*p)}" r="${h*.55}" fill="${C.a}"/>`,
 wave:(w,p,h,C)=>{const e=-w/2+w*p,L=Math.max(3,Math.round(w*p/20)),N=L*10;let d='';for(let i=0;i<=N;i++)d+=(i?'L':'M')+F2(-w/2+w*p*i/N)+' '+F2(Math.sin(i/N*L*Math.PI*2)*h*.36);return line(Math.min(w/2,e+h*1.4),0,w/2,0,h*.62,C.tr,'stroke-linecap="round"')+`<path d="${d}" fill="none" stroke="${C.a}" stroke-width="${h*.62}" stroke-linecap="round" stroke-linejoin="round"/>`}
};
BAR.needle=BAR.thin; BAR.redline=BAR.seg;

/* ---------- hands ---------- */
const HANDS={
 lume(C){const h=(l,w)=>poly([[-w*.32,18],[w*.32,18],[w*.32,-24],[w*.5,-34],[w*.5,-l+w*.7],[0,-l],[-w*.5,-l+w*.7],[-w*.5,-34],[-w*.32,-24]],C.hand||'#e9ecec',`stroke="#0008" stroke-width="1"`)+poly([[-w*.24,-40],[w*.24,-40],[w*.24,-l+w*.85],[0,-l+w*.35],[-w*.24,-l+w*.85]],C.lume||C.a);
  return [h(108,24),h(168,20),line(0,34,0,-182,2.6,C.b)+`<circle cy="-128" r="8" fill="${C.b}"/><circle cy="-128" r="4" fill="${C.lume||C.a}"/>`,circ(11,C.hand||'#e9ecec')+circ(6,C.b)]},
 leaf(C){const h=(l,w)=>{const [u,d]=lin([[C.m1,0],[C.m1,.5],[C.m2,.5],[C.m2,1]],0,0,1,0);return d+`<path d="M0 24C${w*.35} 6 ${w*.2} -10 ${w*.5} ${-l*.42}C${w*.55} ${-l*.6} ${w*.12} ${-l*.9} 0 ${-l}C${-w*.12} ${-l*.9} ${-w*.55} ${-l*.6} ${-w*.5} ${-l*.42}C${-w*.2} -10 ${-w*.35} 6 0 24Z" fill="${u}"/>`};
  return [h(106,17),h(160,14),line(0,44,0,-170,1.5,C.b)+`<circle cy="30" r="6" fill="none" stroke="${C.b}" stroke-width="2"/>`,circ(7,C.m2)+circ(3.4,C.b)]},
 dauphine(C){const h=(l,w)=>poly([[0,22],[w/2,0],[0,-l]],C.m1)+poly([[0,22],[-w/2,0],[0,-l]],C.m2);return [h(104,22),h(158,18),line(0,42,0,-168,1.5,C.b)+circ(0,'none'),circ(5,C.b)]},
 baton(C){return [rrectHand(98,15,C.ink),rrectHand(152,15,C.ink),line(0,30,0,-172,3,C.a,'stroke-linecap="round"'),circ(9,C.a)]},
 pill(C){const h=(l,w,c)=>line(0,0,0,-28,6,c)+`<rect x="${-w/2}" y="${-l}" width="${w}" height="${l-26}" rx="${w/2}" fill="${c}"/>`;return [h(104,20,C.ink),h(160,20,C.ink),line(0,24,0,-176,3.4,C.a,'stroke-linecap="round"'),circ(9,C.ink)+circ(5,C.a)]},
 slim(C){return [line(0,0,0,-100,9,C.ink),line(0,0,0,-166,5,C.ink),line(0,36,0,-178,1.8,C.a),circ(7,C.a)]},
 bloom(C){return [line(0,0,0,-74,34,C.ink,'stroke-linecap="round"'),line(0,0,0,-128,34,C.a,'stroke-linecap="round"'),`<g transform="translate(0 -168)">${circ(9,C.b)}</g>`,circ(0,'none')]}
};
const rrectHand=(l,w,c)=>`<rect x="${-w/2}" y="${-l}" width="${w}" height="${l+w/2}" rx="${w/2}" fill="${c}"/>`;
const hands=(st,C,sh=1)=>{const [h,m,s,c]=HANDS[st](C);const sd=x=>sh?`<g filter="url(#soft)">${x}</g>`:x;return sd(rot(AH,h))+sd(rot(AM,m))+`<g class="sec" transform="rotate(${AS})">${s}</g>`+c};

/* ---------- skins ---------- */
const PAN={
 round:r=>(w,h,C)=>rrect(w,h,Math.min(r,h/2),C.sf),
 cut:(w,h,C)=>{const c=12,x=w/2,y=h/2;return poly([[-x+c,-y],[x,-y],[x,y-c],[x-c,y],[-x,y],[-x,-y+c]],C.sf,`stroke="${C.tr}" stroke-width="1.5"`)},
 lcd:(w,h,C)=>rrect(w,h,9,C.sf,`stroke="${C.ink}" stroke-width="2.2"`),
 slant:(w,h,C)=>{const s=h*.22;return poly([[-w/2+s,-h/2],[w/2,-h/2],[w/2-s,h/2],[-w/2,h/2]],C.sf,`stroke="${C.tr}" stroke-width="1.5"`)},
 glass:(w,h,C)=>{const r=Math.min(30,h/2),[u,d]=lin(['#ffffffb0','#ffffff18','#ffffff10','#ffffff70'],0,0,.6,1);return d+rrect(w,h,r,C.sf)+rrect(w-1.6,h-1.6,r-.8,'none',`stroke="${u}" stroke-width="1.6"`)},
 frame:(w,h,C)=>{const [u,d]=lin([C.m1,C.m2]);return d+rrect(w,h,5,u)+rrect(w-6,h-6,3,C.sf)}
};
const BLOOM_SHAPE={battery:'Cookie9Sided',steps:'Clover4Leaf',heart:'SoftBurst',weather:'Sunny',event:'Cookie6Sided',alarm:'Cookie12Sided',music:'Flower',bell:'Cookie4Sided',run:'Gem',flash:'Pentagon',phone:'Clover8Leaf',message:'Ghostish',timer:'Cookie7Sided',spark:'Puffy',uv:'VerySunny'};
const metal=(a,b,c)=>lin([a,b,c,b,a],0,0,1,1);
const SKINS={
ridge:{name:'Ridge',he:'רכס',tag:'מכשור שטח',meter:'ticks',icon:'s',num:{ff:"'Saira Semi Condensed',Heebo,sans-serif",w:700},lab:{ff:"'Saira Semi Condensed',Heebo,sans-serif",w:600,ls:.04},
 pals:[['Signal',{bg:'#0b0d0c',sf:'#151917',tr:'#39403c',ink:'#f3f5f1',mut:'#98a39c',a:'#ff6a13',b:'#ff6a13',on:'#120700',lume:'#e6f3d2'}],['Moss',{bg:'#0c0f0a',sf:'#171c12',tr:'#3b4430',ink:'#eef2e2',mut:'#9ba788',a:'#b6d43a',b:'#ff7a1a',on:'#141a02',lume:'#d8f26a'}],['Glacier',{bg:'#080d11',sf:'#111a20',tr:'#2d3c46',ink:'#eef6fa',mut:'#8ba0ad',a:'#59c9ff',b:'#ff5a3c',on:'#00131d',lume:'#c9efff'}],['Dune',{bg:'#e3d8c3',sf:'#d5c8ae',tr:'#ad9f83',ink:'#1b1711',mut:'#6f644f',a:'#d1430b',b:'#d1430b',on:'#fff3e6',lume:'#fff8ea',hand:'#2a241b'}],['Night',{bg:'#050000',sf:'#160202',tr:'#4a0c0c',ink:'#ff4b3a',mut:'#a02a20',a:'#ff2a1a',b:'#ff2a1a',on:'#180000',lume:'#ff6a5a',hand:'#5a1410'}]],
 disc:(r,C)=>circ(r,C.sf,`stroke="${C.tr}" stroke-width="1.5"`)+ticks(4,r-5,r+1,2.4,C.mut),panel:PAN.cut},
segment:{name:'Segment',he:'סגמנט',tag:'LCD רטרו',meter:'seg',icon:'x',num:{ff:"DSEG,'Saira Semi Condensed',Heebo,sans-serif",w:700},lab:{ff:"'Saira Semi Condensed',Heebo,sans-serif",w:700,ls:.05},ghost:1,
 pals:[['Classic',{bg:'#c3cdbd',sf:'#c3cdbd',tr:'#aab4a4',ink:'#171c17',mut:'#4d574b',a:'#171c17',b:'#171c17',on:'#c3cdbd',cs:'#1a1c1e',ct:'#e8e8e2',cx:'#f0522b'}],['Amber',{bg:'#f79a1c',sf:'#f79a1c',tr:'#d97f0a',ink:'#241200',mut:'#6a3a00',a:'#241200',b:'#241200',on:'#f79a1c',cs:'#171310',ct:'#f4e6d2',cx:'#f79a1c'}],['Lagoon',{bg:'#7ed6d3',sf:'#7ed6d3',tr:'#63bbb8',ink:'#062826',mut:'#1f5c59',a:'#062826',b:'#062826',on:'#7ed6d3',cs:'#0e1b20',ct:'#e4f6f6',cx:'#ffd23f'}],['Negative',{bg:'#0d1113',sf:'#0d1113',tr:'#1d2528',ink:'#dfeef0',mut:'#87999d',a:'#dfeef0',b:'#ff4a3d',on:'#0d1113',cs:'#050607',ct:'#b9c4c6',cx:'#ff4a3d'}],['Lime',{bg:'#c9f24b',sf:'#c9f24b',tr:'#abd22f',ink:'#131a02',mut:'#435409',a:'#131a02',b:'#131a02',on:'#c9f24b',cs:'#e9ebe6',ct:'#1b1e18',cx:'#1b1e18'}]],
 disc:(r,C)=>circ(r,C.sf,`stroke="${C.ink}" stroke-width="2.2"`),panel:PAN.lcd},
matrix:{name:'Matrix',he:'מטריקס',tag:'מטריצת נקודות',meter:'dots',icon:'x',num:{ff:"Doto,Rubik,sans-serif",w:900,st:"font-variation-settings:'ROND' 100"},lab:{ff:"'Geist Mono',Rubik,monospace",w:500,ls:.02},
 pals:[['Mono',{bg:'#000000',sf:'#191919',tr:'#3a3a3a',ink:'#ffffff',mut:'#9a9a9a',a:'#ffffff',b:'#ff2b2b',on:'#000000'}],['Paper',{bg:'#f1f1ee',sf:'#ffffff',tr:'#cfcfca',ink:'#0c0c0c',mut:'#6f6f6b',a:'#0c0c0c',b:'#e5201b',on:'#ffffff'}],['Phosphor',{bg:'#020602',sf:'#0b170c',tr:'#1d3a20',ink:'#7dff8a',mut:'#3f9b49',a:'#7dff8a',b:'#eaffec',on:'#031004'}],['Yellow',{bg:'#ffd60a',sf:'#0d0d0d',tr:'#6b5b08',ink:'#0d0d0d',mut:'#5c4d00',a:'#0d0d0d',b:'#e5201b',on:'#ffd60a',inv:1}],['Violet',{bg:'#07040f',sf:'#17112a',tr:'#372c5c',ink:'#e6deff',mut:'#9688c4',a:'#e6deff',b:'#ff4f8b',on:'#0c0718'}]],
 disc:(r,C)=>circ(r,C.sf),panel:(w,h,C)=>rrect(w,h,Math.min(30,h/2),C.sf)},
bloom:{name:'Bloom',he:'בלום',tag:'צורות אקספרסיביות',meter:'wave',icon:'r',num:{ff:"'Google Sans Flex',Rubik,sans-serif",w:800,st:"font-variation-settings:'ROND' 100"},lab:{ff:"'Google Sans Flex',Rubik,sans-serif",w:700,st:"font-variation-settings:'ROND' 100"},
 pals:[['Lilac',{bg:'#120d1c',sf:'#3b2f59',tr:'#53467a',ink:'#efe6ff',mut:'#bdaee0',a:'#c9b0ff',b:'#ffb3d1',on:'#24123f',t2:'#ffb3d1',t3:'#b9f0c8'}],['Coral',{bg:'#1d0d09',sf:'#5a2b20',tr:'#7a4335',ink:'#ffe9e1',mut:'#e0b0a0',a:'#ff9b7d',b:'#ffd66b',on:'#3a1006',t2:'#ffd66b',t3:'#ffc4e0'}],['Mint',{bg:'#07150f',sf:'#1f4a37',tr:'#33664f',ink:'#dffbec',mut:'#9fcfb6',a:'#8ff0bd',b:'#ffe27a',on:'#04251a',t2:'#b7e3ff',t3:'#ffe27a'}],['Sky',{bg:'#dcebff',sf:'#b6d3fb',tr:'#8fb7ee',ink:'#0c2347',mut:'#44638f',a:'#2f6fe4',b:'#ff7d5c',on:'#ffffff',t2:'#ffc9b8',t3:'#c4efd2'}],['Butter',{bg:'#fff0c2',sf:'#ffdd86',tr:'#eec25a',ink:'#3a2600',mut:'#7f6120',a:'#e0592a',b:'#4b7f52',on:'#fff6e0',t2:'#ffc2a6',t3:'#cfe3a8'}]],
 disc:(r,C,d)=>shape(BLOOM_SHAPE[d]||'Cookie9Sided',r*2.14,C.sf),panel:PAN.round(40)},
stack:{name:'Stack',he:'ערימה',tag:'ספרות ענק',meter:'solid',icon:'r',num:{ff:"Anybody,Rubik,sans-serif",w:900,st:"font-stretch:115%"},lab:{ff:"Anybody,Rubik,sans-serif",w:800,st:"font-stretch:100%",ls:.02},
 pals:[['Sunset',{bg:'#000000',sf:'#1a1116',tr:'#33242c',ink:'#fff3ee',mut:'#b79ca6',a:'#ff7a59',b:'#ffd166',on:'#200500',g:['#ffd166','#ff6b5a','#d23c9b']}],['Aurora',{bg:'#000000',sf:'#0d1a1b',tr:'#1d3335',ink:'#eafffb',mut:'#8fb7b3',a:'#4ff0c3',b:'#7fa8ff',on:'#00201a',g:['#7dffb8','#33d3e6','#6f7bff']}],['Candy',{bg:'#ff5fa2',sf:'#ff86ba',tr:'#ffa9cf',ink:'#3a0020',mut:'#8c1a52',a:'#3a0020',b:'#fff27a',on:'#ffd6e8',g:['#fff8d6','#fff27a','#ffe14d']}],['Volt',{bg:'#000000',sf:'#161a08',tr:'#2e3512',ink:'#f6ffd9',mut:'#a5b17a',a:'#d4ff2a',b:'#ffffff',on:'#141a00',g:['#e8ff7a','#d4ff2a','#a8e600']}],['Mono',{bg:'#000000',sf:'#171717',tr:'#333333',ink:'#ffffff',mut:'#a0a0a0',a:'#ffffff',b:'#ffffff',on:'#000000',g:['#ffffff','#e6e6e6','#9c9c9c']}]],
 disc:(r,C)=>circ(r,C.sf),panel:PAN.round(28)},
blocks:{name:'Blocks',he:'קוביות',tag:'כרטיסים מודולריים',meter:'solid',icon:'f',num:{ff:"Geist,Heebo,sans-serif",w:600,ls:-.03},lab:{ff:"Geist,Heebo,sans-serif",w:500},tint:{battery:'#5ce08a',steps:'#ffd02e',heart:'#ff5470',weather:'#59b8ff',event:'#ff9340',sunset:'#ffab4a',alarm:'#ffab2e',kcal:'#ff6a3d',rain:'#46c8f5',uv:'#f7d046',music:'#ff4f79',run:'#a8f03c',message:'#4fdc78',phone:'#4fdc78',flash:'#ffffff',wallet:'#8fa3ff',timer:'#ffab2e',spark:'#c79bff',map:'#59b8ff',bell:'#ff5470',world:'#8fd0ff',moon:'#d7dcf2',sleep:'#9b8cff',stairs:'#6fe3d0'},
 pals:[['Night',{bg:'#000000',sf:'#1b1c20',tr:'#35373e',ink:'#ffffff',mut:'#9a9da7',a:'#ffffff',b:'#ff5470',on:'#000000'}],['Day',{bg:'#e9ebf0',sf:'#ffffff',tr:'#dfe2e9',ink:'#101216',mut:'#6d717c',a:'#101216',b:'#ff3b5c',on:'#ffffff',dk:1}],['Navy',{bg:'#081427',sf:'#132746',tr:'#254066',ink:'#eef4ff',mut:'#93a9ca',a:'#eef4ff',b:'#ff9340',on:'#081427'}],['One tone',{bg:'#000000',sf:'#1d1610',tr:'#43331f',ink:'#ffedd6',mut:'#b89a76',a:'#ffb454',b:'#ffb454',on:'#1f1200',one:1}],['Sage',{bg:'#0d1410',sf:'#1d2a22',tr:'#36493d',ink:'#e8f4ea',mut:'#9db3a3',a:'#a7e0b5',b:'#a7e0b5',on:'#08160c',one:1}]],
 disc:(r,C)=>circ(r,C.sf),panel:PAN.round(28)},
atelier:{name:'Atelier',he:'אטלייה',tag:'שענות קלאסית',meter:'needle',icon:'l',num:{ff:"Marcellus,'Frank Ruhl Libre',serif",w:400},lab:{ff:"Jost,Heebo,sans-serif",w:500,ls:.06},
 pals:[['Midnight',{bg:'#0f2545',bg2:'#04070f',sf:'#0b1a31',tr:'#33507c',ink:'#eef3fb',mut:'#a9bad4',a:'#eef3fb',b:'#d8b06a',on:'#0b1a31',m1:'#ffffff',m2:'#a3afc0'}],['Forest',{bg:'#12402e',bg2:'#03110b',sf:'#0c2c1f',tr:'#33634d',ink:'#f6eed9',mut:'#b9c4a6',a:'#eacb87',b:'#eacb87',on:'#0c2c1f',m1:'#f7e3b1',m2:'#b98d43'}],['Salmon',{bg:'#eeb898',bg2:'#c17f60',sf:'#dfa283',tr:'#b17354',ink:'#26150d',mut:'#6d4330',a:'#26150d',b:'#26415f',on:'#f6d5c2',m1:'#4b3226',m2:'#1e120c'}],['Ivory',{bg:'#f7f2e6',bg2:'#ddd3bd',sf:'#efe8d8',tr:'#c4b89e',ink:'#1d2a3f',mut:'#6c6f78',a:'#1d3f7a',b:'#a8322a',on:'#f7f2e6',m1:'#2c4a86',m2:'#142a55'}],['Noir rose',{bg:'#2a2426',bg2:'#070606',sf:'#1a1617',tr:'#574348',ink:'#f8e7e0',mut:'#bda39c',a:'#e8b09a',b:'#e8b09a',on:'#1a1617',m1:'#fbd3c2',m2:'#b07560'}]],
 disc:(r,C)=>{const [u,d]=metal(C.m1,C.m2,C.m1),[v,e]=rad([mix(C.sf,C.bg,.6),C.sf]);return d+e+circ(r,u)+circ(r-2.2,v)+[.82,.7,.58,.46,.34].map(k=>circ(F2(r*k),'none',`stroke="${C.tr}" stroke-width=".7" opacity=".7"`)).join('')},panel:PAN.frame},
meridian:{name:'Meridian',he:'מרידיאן',tag:'מינימליזם גיאומטרי',meter:'thin',icon:'l',num:{ff:"Jost,Heebo,sans-serif",w:500},lab:{ff:"Jost,Heebo,sans-serif",w:500,ls:.03},
 pals:[['Paper',{bg:'#f4f1ea',sf:'#e7e2d6',tr:'#c9c2b2',ink:'#161513',mut:'#77716480'.slice(0,7),a:'#e5391f',b:'#e5391f',on:'#fff6f2',c1:'#e5391f',c2:'#f2b632',c3:'#1f4fa3'}],['Ink',{bg:'#0d0d0e',sf:'#1c1c1e',tr:'#404043',ink:'#f4f2ed',mut:'#9b9994',a:'#ff5a36',b:'#ff5a36',on:'#180400',c1:'#ff5a36',c2:'#f4f2ed',c3:'#5a7dff'}],['Terra',{bg:'#b9492c',sf:'#a53d22',tr:'#d6785c',ink:'#ffeedd',mut:'#f0bda5',a:'#ffd27a',b:'#ffd27a',on:'#4a1505',c1:'#ffd27a',c2:'#7c2612',c3:'#ffeedd'}],['Cobalt',{bg:'#1e3fd0',sf:'#1834b1',tr:'#5672ea',ink:'#ffffff',mut:'#b9c6ff',a:'#ffe24a',b:'#ffe24a',on:'#0a1a66',c1:'#ffe24a',c2:'#0e2486',c3:'#ff8fb5'}],['Olive',{bg:'#5b6236',sf:'#4d542c',tr:'#878e5e',ink:'#fbf7e6',mut:'#ced2ab',a:'#ffb1c8',b:'#ffb1c8',on:'#3a1020',c1:'#ffb1c8',c2:'#343a1b',c3:'#fbf7e6'}]],
 disc:(r,C)=>circ(r,C.sf),panel:PAN.round(6)},
glass:{name:'Glass',he:'זכוכית',tag:'שקיפות ועומק',meter:'solid',icon:'r',num:{ff:"'Red Hat Display',Rubik,sans-serif",w:600,ls:-.02},lab:{ff:"'Red Hat Display',Rubik,sans-serif",w:700},
 pals:[['Dusk',{bg:'#3a2a78',sf:'#ffffff2b',tr:'#ffffff38',ink:'#ffffff',mut:'#ffffffc4',a:'#ffffff',b:'#ffd7a8',on:'#3a2a78',ms:['#ff8f6b','#d14c9d','#3b2f9e','#16124a']}],['Lagoon',{bg:'#0b5a78',sf:'#ffffff2b',tr:'#ffffff38',ink:'#ffffff',mut:'#ffffffc8',a:'#ffffff',b:'#c8ffe9',on:'#074258',ms:['#7ff0d0','#1fa3c4','#0f5f9c','#062b52']}],['Ember',{bg:'#8c1f14',sf:'#ffffff2b',tr:'#ffffff38',ink:'#ffffff',mut:'#ffffffc8',a:'#ffffff',b:'#ffe49a',on:'#6b1409',ms:['#ffc45a','#f4632d','#b3203a','#3d0a22']}],['Meadow',{bg:'#2f7a4a',sf:'#ffffff2e',tr:'#ffffff3a',ink:'#ffffff',mut:'#ffffffcc',a:'#ffffff',b:'#fff3a0',on:'#185232',ms:['#e4f27a','#5fc46b','#1b8a72','#0a3d3a']}],['Smoke',{bg:'#24272c',sf:'#ffffff1f',tr:'#ffffff2e',ink:'#ffffff',mut:'#ffffffb8',a:'#ffffff',b:'#ffb38a',on:'#1a1c20',ms:['#8b95a3','#4a525e','#262b33','#0c0e11']}]],
 disc:(r,C)=>PAN.glass(r*2,r*2,C).replace(/rx="[\d.]+"/g,`rx="${r}"`),panel:PAN.glass},
velocity:{name:'Velocity',he:'ולוסיטי',tag:'ספורט כרונו',meter:'redline',icon:'s',num:{ff:"Saira,Heebo,sans-serif",w:800,st:"font-stretch:112%;font-style:italic"},lab:{ff:"Saira,Heebo,sans-serif",w:700,st:"font-stretch:100%;font-style:italic",ls:.02},
 pals:[['Volt',{bg:'#0b0d10',sf:'#15181d',tr:'#3a4048',ink:'#f4f7fa',mut:'#98a2ad',a:'#d8ff1f',b:'#ff3b2f',on:'#141a00',lume:'#d8ff1f',m1:'#6d7681',m2:'#23282e'}],['Racing',{bg:'#120506',sf:'#1f0b0d',tr:'#53262a',ink:'#fff2f0',mut:'#c39a99',a:'#ff3427',b:'#ffffff',on:'#1c0200',lume:'#ffe9e4',m1:'#8a5a5a',m2:'#2c1213'}],['Marine',{bg:'#06142c',sf:'#0c2042',tr:'#2a4a7c',ink:'#f0f6ff',mut:'#93abce',a:'#ffc31f',b:'#ff5a2a',on:'#1f1400',lume:'#fff0bd',m1:'#6885b1',m2:'#16305a'}],['Papaya',{bg:'#ff7a1a',sf:'#1a1410',tr:'#5e3b22',ink:'#160c05',mut:'#6b2d00',a:'#160c05',b:'#ffffff',on:'#ff7a1a',lume:'#ffffff',m1:'#3a2415',m2:'#0f0905',hand:'#160c05',inv:1}],['Mint',{bg:'#0a1212',sf:'#132020',tr:'#2f4a49',ink:'#effbf9',mut:'#93b3b0',a:'#3dffc5',b:'#ff4f7b',on:'#00201a',lume:'#b9ffe9',m1:'#5e8380',m2:'#182b2a'}]],
 disc:(r,C)=>{const [u,d]=metal(C.m1,C.m2,C.m1);return d+circ(r,u)+circ(r-3,C.inv?'#1a1410':C.sf)},panel:PAN.slant}
};

