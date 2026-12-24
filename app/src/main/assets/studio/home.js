// Widgets born for the phone: the sky, the moon, the day, the month. Each is a list of nodes with live values in them.
// This file draws the nodes as SVG for the studio; widget/Scene.kt draws the very same nodes on the home screen.
// These designs carry their own language: Hebrew unless asked otherwise.
let HL='he';const hb=()=>HL==='he';
const HF={frank9:fn('Frank Ruhl Libre',900),frank5:fn('Frank Five',500),heebo3:fn('Heebo Three',300),heebo5:fn('Heebo',500),heebo7:fn('Heebo',700),karantina7:fn('Karantina',700),rubik6:fn('Rubik Six',600),outfit2:fn('Outfit Two',200),outfit4:fn('Outfit Four',400),heebo9:fn('Heebo Nine',900),rubik9:fn('Rubik',900),abril:fn('Abril Fatface',400),bagel:fn('Bagel Fat One',400),dela:fn('Dela Gothic One',400),anton:fn('Anton',400),monoton:fn('Monoton',400),climate:fn('Climate Crisis',400),unbounded9:fn('Unbounded',900)};

/* ---------- the values of the shop window ---------- */
const HNOW={rise:6*60+24,set:18*60+17,temp:24,hi:28,lo:18,rain:10,uv:6,wx:1,moon:10,press:1017,
 hours:[24,25,26,28,28,27,26,24,22,21,20,20,19,19,18,18,18,19,20,22,23,25,26,27,27],codes:[1,1,0,0,0,1,1,2,2,2,1,1,0,0,0,0,0,0,1,1,1,1,0,0,0],
 days:[[28,18,1],[27,18,0],[29,19,0],[31,21,0],[26,19,2],[22,16,3],[23,15,1]]};
const HDAYS={he:['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'],en:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']},HMON={he:HEM,en:['January','February','March','April','May','June','July','August','September','October','November','December']};
const HCOND={he:['בהיר','מעונן חלקית','מעונן','גשום'],en:['Clear','Partly cloudy','Cloudy','Rain']};
// how much light the ink catches from the top of a cell to its bottom: the lower leaf starts in shadow
const FLAPINK=[[0,1],[.5,.93],[.5,.6],[.6,.88],[1,1]];
const yearLen=D=>new Date(D.getFullYear(),1,29).getMonth()===1?366:365,yearDay=D=>Math.round((Date.UTC(D.getFullYear(),D.getMonth(),D.getDate())-Date.UTC(D.getFullYear(),0,1))/864e5)+1;
const HMOON={he:['מולד הירח','סהר גדל','רבע ראשון','ירח מתמלא','ירח מלא','ירח מתמעט','רבע אחרון','סהר דק'],en:['New moon','Young crescent','First quarter','Growing moon','Full moon','Waning moon','Last quarter','Thin crescent']};
const moonName=a=>a<1||a>27?0:a<6.5?1:a<7.5?2:a<13.5?3:a<14.5?4:a<20.5?5:a<21.5?6:7;
const hAt=()=>HR*60+ +MM,two=n=>String(n).padStart(2,'0'),clockOf=m=>`${Math.floor(m/60)%24}:${two(m%60)}`;
// Where the day is: 0 sunrise, 1 sunset, 2 the next sunrise.
const dayAt=(m=hAt(),r=HNOW.rise,s=HNOW.set)=>m>=r&&m<s?(m-r)/(s-r):1+((m-s+1440)%1440)/(1440-s+r);
const homeVal=k=>{if(k.startsWith('wxh:')){const i=+k.slice(4),p=dayAt((HR*60+i*60)%1440);return p>=1&&HNOW.codes[i]<2?4:HNOW.codes[i]}const D=DAY0;return {h1:+HH[0],h2:+HH[1],m1:+MM[0],m2:+MM[1],wx:HNOW.wx,moon:HNOW.moon,dark:dayAt()>=1?1:0,dow:D.getDay(),dom:D.getDate()}[k]};
// 'lin:<value>:<from>:<degrees for one>:<at most>' - the angle of a pointer
const homeAng=k=>{const [,n,z,d,m]=k.split(':'),v={press:HNOW.press,pressb:HNOW.press-3,battery:DATA.battery.v}[n];return Math.max(-m,Math.min(+m,(v-z)*d))};
const homeText=(k,h=hb())=>{const L=h?'he':'en',D=DAY0,i=+k.split(':')[1],full=((14-HNOW.moon+28)%28)*29.53/28;switch(k.split(':')[0]){
 // eight letters of a board, as they stand from left to right
 case 'board':return i===0?HH+MM:h?String(D.getDate()).padStart(2)+' '+[...HDAYS.he[D.getDay()].padEnd(5)].reverse().join(''):HDAYS.en[D.getDay()].slice(0,3).toUpperCase()+'   '+String(D.getDate()).padStart(2);
 case 'time':return `${+HH}:${MM}`;case 'temp':return HNOW.temp+'°';case 'cond':return HCOND[L][HNOW.wx];case 'hilo':return h?`${HNOW.hi}° · ${HNOW.lo}°`:`${HNOW.hi}° · ${HNOW.lo}°`;
 case 'hr':return `${(HR+i)%24}:00`;case 'ht':return HNOW.hours[i]+'°';case 'rise':return clockOf(HNOW.rise);case 'set':return clockOf(HNOW.set);
 case 'wd':return HDAYS[L][D.getDay()];case 'mon':return HMON[L][D.getMonth()];case 'n':return ''+D.getDate();case 'dm':return h?`${D.getDate()} ב${HMON.he[D.getMonth()]}`:`${D.getDate()} ${HMON.en[D.getMonth()]}`;
 case 'moonname':return HMOON[L][moonName(HNOW.moon)];case 'moonpct':return Math.round((1-Math.cos(HNOW.moon/28*2*Math.PI))*50)+'%'+(h?' מואר':' lit');
 case 'moonfull':{const d=Math.round(full);return h?(d<1?'ירח מלא הלילה':d===1?'ירח מלא מחר':`ירח מלא בעוד ${d} ימים`):(d<1?'Full tonight':d===1?'Full tomorrow':`Full in ${d} days`)}
 case 'bat':return DATA.battery.v+'%';case 'batname':return h?'סוללה':'Battery';
 case 'year':return ''+D.getFullYear();case 'left':{const n=yearLen(D)-yearDay(D);return h?(n<1?'היום האחרון בשנה':n===1?'עוד יום אחד':`עוד ${n} ימים`):(n<1?'The last day':n===1?'1 day left':`${n} days left`)}
 // the next thing in the calendar, as a sample
 case 'ev':return {title:h?'ארוחת ערב אצל ההורים':'Dinner with my parents',time:'19:30',when:h?'היום 19:30':'Today 19:30',place:h?'חיפה':'Haifa',in:h?'בעוד 9 שעות':'In 9 hours'}[k.slice(3)];
 }return TOK[k]?tokText(k):'--'};

/* ---------- the sky through the day ---------- */
// moment, four colours from the top down, the light on the clouds, stars, the ground
const SKY=[[-.10,'#0d1638','#2a2f66','#6b4a7e','#c9736b','#8a769c',.4,'#1d1a3a','#0a0a1c'],[0,'#27407e','#7c6fa6','#f0967a','#ffcf8f','#ffc2a0',0,'#4a3558','#1d1730'],[.08,'#3a72bb','#7fa6d6','#eccbb0','#ffe3b8','#ffecd8',0,'#3f5a78','#1d3046'],
 [.24,'#1b66c9','#4591e2','#86bdf2','#c6e1f7','#ffffff',0,'#2c6596','#12335a'],[.55,'#155fbf','#3a8ae2','#7ab7f3','#bcdef9','#ffffff',0,'#2a6294','#113158'],[.78,'#2270c6','#5a9be0','#a9cdee','#f2e3c4','#fff6e6',0,'#38648c','#183350'],
 [.92,'#3a62ac','#8c8fc0','#f2b184','#ffd58a','#ffd9ae',0,'#5c4a66','#2a2038'],[1,'#2b3a7c','#8a5a92','#ee7a5f','#ffb35c','#ff9e7a',0,'#47294e','#1a1024'],[1.07,'#171f52','#4a3a7c','#a9557c','#e8896a','#a86a8a',.35,'#251a3e','#0c0a1a'],
 [1.17,'#0a1030','#161c4c','#2f2c62','#4f3f72','#43446e',.85,'#120f2c','#070612'],[1.3,'#050814','#0a1230','#15204a','#22305c','#2e3860',1,'#0c1126','#04060f'],[1.78,'#050814','#0a1230','#15204a','#22305c','#2e3860',1,'#0c1126','#04060f']];
// the same day through other eyes: each look repaints the whole table of skies
const lum=c=>[1,3,5].reduce((t,i,j)=>t+parseInt(c.slice(i,i+2),16)*[.3,.59,.11][j],0)/255,ramp=(l,t)=>{const i=Math.min(l.length-2,Math.floor(t*(l.length-1)));return mix(l[i],l[i+1],t*(l.length-1)-i)};
const LOOKS={film:c=>mix(mix(c,ramp(['#1b1712','#a08f78','#f3e6cf'],lum(c)),.5),'#d9a066',.1),noir:c=>ramp(['#050505','#3a3a3c','#8e8e92','#e9e9ea'],lum(c)),rose:c=>mix(ramp(['#14061f','#5a1f63','#d8568c','#ffb79c','#fff1e2'],lum(c)),c,.12)};
let SKN=SKY;const lookSky=k=>{SKN=k?(LOOKS[k].t=LOOKS[k].t||SKY.map(r=>r.map(v=>typeof v==='string'?LOOKS[k](v):v))):SKY;return SKN};
const skyAt=(p,wx)=>{if(p>1.78)p-=2;let i=SKN.length-1;while(i>0&&p<SKN[i][0])i--;const A=SKN[i],B=SKN[i+1]||A.map((v,j)=>j?SKN[0][j]:1.9),t=Math.min(1,Math.max(0,(p-A[0])/((B[0]-A[0])||1))),q=A.map((v,j)=>typeof v==='string'?mix(v,B[j],t):v+(B[j]-v)*t);
 // bad weather takes the colour out of the sky
 const g=[0,0,.68,.9][wx]||0;if(g){const l=c=>{const y=lumOf(c)*(wx===3?.62:.82);return '#'+[y*.93,y,y*1.08].map(v=>Math.round(Math.min(255,v)).toString(16).padStart(2,'0')).join('')};for(const j of [1,2,3,4,7,8])q[j]=mix(q[j],l(q[j]),g);q[5]=mix(q[5],'#000000',wx===3?.42:.2);q[6]=0}return q};
const STARS=(()=>{let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;return Array.from({length:90},()=>[+r().toFixed(4),+(r()*.78).toFixed(4),+(.5+r()*r()*1.5).toFixed(2),+(.3+r()*.7).toFixed(2)])})();
const inDark=()=>{const p=dayAt();return p>=1.05&&p<=1.92};
const fcol=(c,a)=>`fill="${c}"${a<1?` fill-opacity="${F2(a)}"`:''}`;

/* ---------- drawing the nodes ---------- */
const NODE={
 g:n=>g(n.x,n.y,drawNodes(n.kids)),
 sky(n){const p=dayAt(),q=skyAt(p,HNOW.wx),W=CANVAS.w,H=CANVAS.h,[u,d]=lin([[q[1],0],[q[2],.36],[q[3],.72],[q[4],1]]);let s=d+`<rect width="${W}" height="${H}" fill="${u}"/>`;
  if(q[6]>.02)s+=STARS.map(([x,y,r,a])=>`<circle cx="${F2(x*W)}" cy="${F2(y*H)}" r="${r}" fill="#fff" fill-opacity="${F2(a*q[6])}"/>`).join('');
  if(p<1&&HNOW.wx<2){const [x0,x1,yh,am,r]=n.sun,x=x0+(x1-x0)*p,y=yh-Math.sin(p*Math.PI)*am,low=1-Math.min(1,Math.sin(p*Math.PI)*1.6),c=mix('#fff7dc','#ffb45a',low),[g1,e]=rad([['#ffffff',0,.95],[c,.12,.75],[c,.36,.22],[c,1,0]]);s+=e+`<circle cx="${F2(x)}" cy="${F2(y)}" r="${r*6}" fill="${g1}"/><circle cx="${F2(x)}" cy="${F2(y)}" r="${r}" fill="${mix('#fffdf2','#ffd9a0',low)}"/>`}
  return s},
 // a photographed pointer, seen in the light that falls on its own direction
 hand(n){const a=homeAng(n.turn);return `<g transform="translate(${n.x+3} ${n.y+6}) rotate(${F2(a)})">${lcell(n.h.src+'-s.webp',n.h.sbox,1,0)}</g><g transform="translate(${n.x} ${n.y}) rotate(${F2(a)})">${luxHand(n.h,a,0)}</g>`},
 // letters printed on the leaves of a board. The slit is laid over them again from the picture of the empty board
 flap(n){const s=homeText(n.key,n.he),W=CANVAS.w,H=CANVAS.h,f=HF[n.fam];return n.cells.map(([x,y,w,h],i)=>{const c=s[i];if(!c||c===' ')return '';const u=uid(),q=h*n.slit;return `<linearGradient id="${u}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y}" y2="${y+h}">${FLAPINK.map(([o,k])=>`<stop offset="${o}" stop-color="${mix('#000000',n.c,k)}"/>`).join('')}</linearGradient><text x="${F2(x+w/2)}" y="${F2(y+h/2+n.z*h*met(f).k)}" font-size="${F2(n.z*h)}" fill="url(#${u})" text-anchor="middle" font-family="${f.ff}" font-weight="${f.w}">${c}</text><svg x="${x}" y="${F2(y+h/2-q)}" width="${w}" height="${F2(2*q)}" viewBox="${x} ${F2(y+h/2-q)} ${w} ${F2(2*q)}"><image href="${n.src}" width="${W}" height="${H}" preserveAspectRatio="none"/></svg>`}).join('')},
 // a title over a few lines: as large as it can be without breaking a word
 para(n){const s=homeText(n.key,n.he),f=HF[n.fam],W=t=>wid(t,f);let z=n.z,L;for(;;z*=.94){L=[''];for(const w of s.split(' ')){const t=L[L.length-1]?L[L.length-1]+' '+w:w;if(W(t)*z<=n.w||!L[L.length-1])L[L.length-1]=t;else L.push(w)}if(z<n.z*.45||L.length<=n.lines&&L.length*z*n.lead<=n.h&&L.every(t=>W(t)*z<=n.w))break}
  const x=n.al==='END'?n.x+n.w:n.x;return L.slice(0,n.lines).map((t,i)=>`<text x="${F2(x)}" y="${F2(n.y+z*n.lead*(i+.5)+z*met(f).k)}" font-size="${F2(z)}" fill="${n.c}" text-anchor="${n.al==='END'?'end':'start'}" direction="ltr" font-family="${f.ff}" font-weight="${f.w}" style="unicode-bidi:plaintext">${t.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`).join('')},
 // every day of the year: a row for each month, or one long run
 dots(n){const D=DAY0,Y=D.getFullYear(),now=yearDay(D),N=yearLen(D),cols=n.months?31:n.cols,rows=n.months?12:Math.ceil(N/cols),pw=n.w/cols,ph=n.h/rows,r=Math.min(pw,ph)*n.r;let s='',k=0;
  for(let d=1;d<=N;d++){const t=new Date(Y,0,d),row=n.months?t.getMonth():(d-1)/cols|0,col=n.months?t.getDate()-1:(d-1)%cols,q=d===now?r*n.big:r,x=n.x+((n.he?cols-1-col:col)+.5)*pw,y=n.y+(row+.5)*ph;s+=`<rect x="${F2(x-q)}" y="${F2(y-q)}" width="${F2(2*q)}" height="${F2(2*q)}" rx="${F2(q*n.q)}" fill="${d===now?n.on:d<now?n.c:n.mute}"/>`}return s},
 // the phone draws the Earth of this very minute; here it is the one of the sample's morning
 globe(n){const i=uid(),t=n.tone;return (t?`<filter id="${i}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="${t.map((v,j)=>j%5===4?v/255:v).join(' ')}"/></filter>`:'')+`<image href="home/earth-${n.see}.webp" width="${CANVAS.w}" height="${CANVAS.h}" preserveAspectRatio="none"${t?` filter="url(#${i})"`:''}/>`},
 hill(n){const q=skyAt(dayAt(),HNOW.wx),L=HNOW.hours.slice(0,n.n+1),lo=Math.min(...L),hi=Math.max(...L),W=CANVAS.w,H=CANVAS.h,P=L.map((v,i)=>[(n.rtl?1-i/n.n:i/n.n)*W,hi>lo?n.y1+(n.y0-n.y1)*(v-lo)/(hi-lo):(n.y0+n.y1)/2]);if(n.rtl)P.reverse();
  let s=`M${F2(P[0][0])} ${F2(P[0][1])}`;for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],e=P[Math.min(P.length-1,i+2)],k=1/6;s+=`C${F2(b[0]+(c[0]-a[0])*k)} ${F2(b[1]+(c[1]-a[1])*k)} ${F2(c[0]-(e[0]-b[0])*k)} ${F2(c[1]-(e[1]-b[1])*k)} ${F2(c[0])} ${F2(c[1])}`}
  const [u,d]=lin([[q[7],0],[q[8],1]],0,n.y0,0,H,'gradientUnits="userSpaceOnUse"');return d+`<path d="${s}L${W} ${H}L0 ${H}Z" fill="${u}" fill-opacity="${n.a}"/><path d="${s}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4"/>`},
 img(n){const t=n.tint==='sky'?skyAt(dayAt(),HNOW.wx)[5]:n.tint,i=uid(),f=t?`<filter id="${i}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="${[1,3,5].map((j,r)=>[0,1,2].map(c=>c===r?F2(parseInt(t.slice(j,j+2),16)/255):0).join(' ')+' 0 0').join(' ')} 0 0 0 1 0"/></filter>`:'';return f+`<image href="${n.src}" ${n.flip?`transform="translate(${F2(2*n.x+n.w)} 0) scale(-1 1)" `:''}x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" preserveAspectRatio="none"${f?` filter="url(#${i})"`:''}${n.a<1?` opacity="${n.a}"`:''}${n.blend?' style="mix-blend-mode:screen"':''}/>`},
 pic:n=>g(n.x||0,n.y||0,n.s()),
 sw(n){const c=n.cases.find(c=>c[0]===homeVal(n.key));return c?drawNodes(c[1]):''},
 if:n=>drawNodes(n.in.includes(n.key==='dark'?+inDark():homeVal(n.key))?n.kids:n.other||[]),
 tx(n){const s=homeText(n.key,n.he),f=HF[n.fam],w=wid(s,f,n.ls||0)*n.z,z=w>n.w?n.z*n.w/w:n.z,x=n.al==='START'?n.x:n.al==='END'?n.x+n.w:n.x+n.w/2+(n.ls||0)*z/2;return `<text x="${F2(x)}" y="${F2(n.y+n.h/2+z*met(f).k)}" font-size="${F2(z)}" fill="${n.c}" text-anchor="${n.al==='START'?'start':n.al==='END'?'end':'middle'}" direction="ltr" font-family="${f.ff}" font-weight="${f.w}" style="unicode-bidi:plaintext;letter-spacing:${n.ls||0}em${n.sh?';filter:drop-shadow(0 1.500px 5px #00000066)':''}">${s}</text>`},
 // a word stretched to fill its box
 fit(n){const s=homeText(n.key,n.he),f=HF[n.fam],b=inkOf(s,f),k=n.h/b.h,kx=Math.min(n.w/b.w,k*n.max);return `<text transform="translate(${F2(n.x+n.w/2-(b.x+b.w/2)*kx)} ${F2(n.y+n.h-(b.y+b.h)*k)}) scale(${kx.toFixed(4)} ${k.toFixed(4)})" font-size="100" fill="${n.c}" direction="ltr" font-family="${f.ff}" font-weight="${f.w}" style="unicode-bidi:plaintext">${s}</text>`},
 month(n){const f=HF[n.fam],D=DAY0,today=D.getDate(),first=new Date(D.getFullYear(),D.getMonth(),1).getDay(),len=new Date(D.getFullYear(),D.getMonth()+1,0).getDate(),rows=Math.ceil((first+len)/7),cw=n.w/7,rh=(n.h-n.top)/Math.max(5,rows),X=c=>n.x+(n.he?6-c:c)*cw+cw/2,one=(s,x,y,z,c)=>`<text x="${F2(x)}" y="${F2(y+z*met(f).k)}" font-size="${F2(z)}" fill="${c}" text-anchor="middle" font-family="${f.ff}" font-weight="${f.w}">${s}</text>`;
  const L=n.he?['א','ב','ג','ד','ה','ו','ש']:['S','M','T','W','T','F','S'];let s=L.map((t,i)=>one(t,X(i),n.y+n.top*.36,n.z*.82,n.mute)).join('');
  for(let d=1;d<=len;d++){const i=first+d-1,x=X(i%7),y=n.y+n.top+rh*(Math.floor(i/7)+.5);if(d===today)s+=`<circle cx="${F2(x)}" cy="${F2(y)}" r="${F2(Math.min(cw,rh)*n.r)}" fill="${n.mark}"/>`;s+=one(d,x,y,n.z,d===today?n.on:d<today?n.past:i%7===6?n.rest:n.c)}return s},
 week(n){const L=HNOW.days,lo=Math.min(...L.map(d=>d[1])),hi=Math.max(...L.map(d=>d[0])),cw=n.w/7,f=HF[n.fam],Y=v=>n.y+n.h-(v-lo)/Math.max(1,hi-lo)*n.h,ini=n.he?['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],one=(s,x,y,z,c)=>`<text x="${F2(x)}" y="${F2(y+z*met(f).k)}" font-size="${z}" fill="${c}" text-anchor="middle" font-family="${f.ff}" font-weight="${f.w}">${s}</text>`;
  return L.map(([a,b],i)=>{const x=n.x+(n.he?6-i:i)*cw+cw/2,w=n.bar,y0=Y(a)-w/2,y1=Y(b)+w/2,[u,d]=lin([[heat(a),0],[heat(b),1]],0,y0,0,y1,'gradientUnits="userSpaceOnUse"');return d+`<rect x="${F2(x-w/2)}" y="${F2(y0)}" width="${w}" height="${F2(y1-y0)}" rx="${w/2}" fill="${u}"/>`+one(a+'°',x,y0+w/2,n.z,n.on)+(y1-y0>w*1.7?one(b+'°',x,y1-w/2,n.z*.86,n.on):'')+one(ini[(DAY0.getDay()+i)%7],x,n.dy,n.z*.92,i?n.mute:n.c)}).join('')}
};
const drawNodes=l=>l.map(n=>NODE[n.k](n)).join('');
// how warm a day is, as a colour
const HEAT=[[-5,'#5b6cff'],[5,'#3aa0ff'],[13,'#35c9c0'],[19,'#8fd14f'],[24,'#ffd23f'],[29,'#ff9330'],[35,'#ff4d3d'],[42,'#d11f5b']];
const heat=t=>{let i=0;while(i<HEAT.length-2&&t>HEAT[i+1][0])i++;const [a,c]=HEAT[i],[b,d]=HEAT[i+1];return mix(c,d,Math.min(1,Math.max(0,(t-a)/(b-a))))};
// the painted box of a word at size 100
const INKS_={};const inkOf=(s,f)=>{const k=s+f.ff+f.w;if(INKS_[k])return INKS_[k];MCV=MCV||document.createElement('canvas').getContext('2d');MCV.font=`${f.w} 100px ${f.ff}`;const m=MCV.measureText(s);return INKS_[k]={x:-m.actualBoundingBoxLeft,w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,y:-m.actualBoundingBoxAscent,h:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent}};

/* ---------- the designs ---------- */
const HX=(x,w)=>hb()?CANVAS.w-x-w:x,tx=(key,x,y,w,h,z,fam,c,o={})=>({k:'tx',key,x:HX(x,w),y:y-h/2,w,h,z,fam,c,al:hb()?'END':'START',he:hb(),...o}),mid={al:'CENTER'};
const moons=(x,y,d,o={})=>({k:'sw',key:'moon',cases:Array.from({length:28},(_,i)=>[i,[{k:'img',src:`home/m${two(i)}.webp`,x:x-d/2,y:y-d/2,w:d,h:d,...o}]])});
const cloudsAt=(x,y,w,h)=>({k:'sw',key:'wx',cases:[[1,'few',1],[2,'cloud',.8],[3,'rain',.9]].map(([v,n,a])=>[v,[{k:'img',src:`home/${n}.webp`,x:HX(x,w),y,w,h,a,tint:'sky',flip:hb()},...v===3?[drizzle()]:[]]])});
const drizzle=()=>({k:'pic',s:()=>{let s=11,d='';const R=()=>(s=(s*48271)%2147483647)/2147483647;for(let i=0;i<150;i++){const x=R()*(CANVAS.w+80)-40,y=R()*CANVAS.h,l=14+R()*26;d+=`M${F2(x)} ${F2(y)}l${F2(-l*.26)} ${F2(l)}`}return `<path d="${d}" stroke="#dfeaf5" stroke-opacity=".34" stroke-width="1.500" stroke-linecap="round" fill="none"/>`}});
const paper=(c,o=.05)=>({k:'pic',s:()=>{const i=uid();return `<rect width="${CANVAS.w}" height="${CANVAS.h}" fill="${c}"/><filter id="${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${o*4} ${-o*1.4}"/></filter><rect width="${CANVAS.w}" height="${CANVAS.h}" filter="url(#${i})"/>`}});
const starry=(C,n=70)=>({k:'pic',s:()=>{const [u,d]=rad([[C.bg2,0],[C.bg,1]],'cx=".62" cy=".45" r=".8"');return d+`<rect width="${CANVAS.w}" height="${CANVAS.h}" fill="${u}"/>`+STARS.slice(0,n).map(([x,y,r,a])=>`<circle cx="${F2(x*CANVAS.w)}" cy="${F2(y/.78*CANVAS.h)}" r="${F2(r*.8)}" fill="${C.ink}" fill-opacity="${F2(a*.7)}"/>`).join('')}});
// opt: what else can be chosen, as [key, title, [[value, name]…]]; the first value is the one it comes with. sky: shows the weather
const LANGS=['lang','שפה',[['he','עברית'],['en','English']]];
const home=(id,n,shapes,p,x,o={})=>{const opt=[...o.opt||[],LANGS],set=C=>{const c={...Object.fromEntries(opt.map(q=>[q[0],q[2][0][0]])),...C.o};HL=c.lang;return c};
 return {id:'w-'+id,n,g:'home',shapes,p,opt,sky:o.sky,cal:o.cal,flat:o.flat,x:C=>[{t:'home',n:()=>x(C,set(C)),s:()=>drawNodes(x(C,set(C)))}]}};
const tap=launch=>({k:'g',x:0,y:0,w:CANVAS.w,h:CANVAS.h,kids:[],launch});
const DIGITS=['font','ספרות',[['frank9','קלאסי'],['abril','מודעה'],['anton','גבוה'],['dela','כבד'],['bagel','בלון'],['unbounded9','רחב'],['climate','קרח'],['monoton','ניאון'],['outfit2','דק']]];
// digits of a font at a real height, no wider than their box
const big=(key,x,y,w,h,fam,c,o={})=>{const z=h/met(HF[fam]).h;return {...tx(key,x,y,w,z*1.5,z,fam,c),al:'CENTER',...o}};
const BARO=[{n:'Brass',c:{bg:'#f3ecda',ink:'#1d1a16',a:'#d9a441',b:'#8c2f1f'},i:0,h:[{src:'home/baro0p',turn:'press',dirs:24,box:[-18.14,-72.56,18.14,183.42],sbox:[-34.27,-88.69,34.27,199.55]},{src:'home/baro0b',turn:'pressb',dirs:24,box:[-13.125,-43.125,13.125,151.875],sbox:[-28.125,-58.125,28.125,166.875]}]},{n:'Marine',c:{bg:'#0c1a2b',ink:'#eef1f2',a:'#c9ccd0',b:'#f0b04a'},i:1,h:[{src:'home/baro1p',turn:'press',dirs:24,box:[-18.14,-72.56,18.14,183.42],sbox:[-34.27,-88.69,34.27,199.55]},{src:'home/baro1b',turn:'pressb',dirs:24,box:[-13.125,-43.125,13.125,151.875],sbox:[-28.125,-58.125,28.125,166.875]}]},{n:'Racing',c:{bg:'#0f3527',ink:'#f3ead2',a:'#d98a5c',b:'#e7a06f'},i:2,h:[{src:'home/baro2p',turn:'press',dirs:24,box:[-18.14,-72.56,18.14,183.42],sbox:[-34.27,-88.69,34.27,199.55]},{src:'home/baro2b',turn:'pressb',dirs:24,box:[-13.125,-43.125,13.125,151.875],sbox:[-28.125,-58.125,28.125,166.875]}]}];
const VU={w:{x:450,y:560,a:44,box:[-10,-10,10,418.5],sbox:[-24,-24,24,432.5]},s:{x:225,y:376,a:40,box:[-10,-10,10,225.6],sbox:[-24,-24,24,239.6]}};
const HOMES=[
home('sky','Horizon',['wide','square'],[['Sky',{bg:'#1b66c9',ink:'#ffffff',a:'#ffd58a',b:'#86bdf2'}],['Film',{bg:'#6f8191',ink:'#fff4e0',a:'#ffd9a0',b:'#c9bda6',look:'film'}],['Noir',{bg:'#58585b',ink:'#ffffff',a:'#e9e9ea',b:'#aaaaad',look:'noir'}],['Rose',{bg:'#a83f78',ink:'#fff3ea',a:'#ffc6a6',b:'#f58fa0',look:'rose'}]],(C,o)=>{const W=CANVAS.w,cols=WIDE?6:4,step=+o.step,cw=(W-(WIDE?70:44))/cols;
 return [{k:'sky',keys:lookSky(C.look),rtl:hb(),sun:(([a,b,...c])=>hb()?[W-b,W-a,...c]:[a,b,...c])(WIDE?[500,850,290,205,26]:[262,426,262,150,20])},{k:'if',key:'dark',in:[1],kids:[moons(hb()?(WIDE?170:82):(WIDE?730:368),WIDE?112:84,WIDE?120:84)]},
 ...WIDE?[cloudsAt(-120,-66,1080,530)]:[cloudsAt(-506,60,960,471)],{k:'hill',rtl:hb(),n:(cols-1)*step+1,y0:WIDE?268:280,y1:WIDE?322:330,a:.9},
 tx('temp',WIDE?46:28,WIDE?116:100,WIDE?430:320,WIDE?230:170,WIDE?200:158,'outfit2',C.ink,{sh:1,ls:-.04}),tx('cond',WIDE?58:36,WIDE?224:196,WIDE?380:300,50,WIDE?38:30,'heebo5',C.ink,{sh:1}),
 ...Array.from({length:cols},(_,i)=>{const x=(WIDE?35:22)+i*cw;return [tx(`ht:${i*step}`,x,WIDE?360:366,cw,44,WIDE?38:30,'outfit4',C.ink,{...mid,x:HX(x,cw)}),tx(`hr:${i*step}`,x,WIDE?402:404,cw,30,WIDE?23:20,'heebo5','#ffffffb3',{...mid,x:HX(x,cw)})]}).flat(),tap('WEATHER')]},{sky:1,flat:1,opt:[['step','הקו מראה',[['2','חצי יממה'],['1','שעות קרובות'],['4','יממה']]]]}),
home('earth','Earth',['round','wide','square'],[['Blue',{bg:'#02040a',ink:'#ffffff',a:'#5aa2ff',b:'#1b4f9c'}],['Noir',{bg:'#050505',ink:'#ffffff',a:'#d8d8d8',b:'#777777',tone:[.36,.70,.14,0,0,.36,.70,.14,0,0,.36,.70,.14,0,0,0,0,0,1,0]}],['Copper',{bg:'#0a0503',ink:'#ffe3c4',a:'#ff9a52',b:'#8a4a22',tone:[.44,.84,.18,0,4,.24,.50,.12,0,0,.13,.27,.08,0,0,0,0,0,1,0]}],['Jade',{bg:'#020806',ink:'#dcfff0',a:'#43d9a3',b:'#14614a',tone:[.12,.24,.10,0,0,.34,.68,.30,0,2,.24,.50,.24,0,0,0,0,0,1,0]}]],(C,o)=>{
 const off=o.text==='off',G=(see,cx,cy,r,south)=>({k:'globe',see,cx,cy,r,south,day:'home/earth.webp',night:'home/lights.webp',...(C.tone?{tone:C.tone}:{})});
 if(CANVAS.round)return [G('r',225,225,223,9),tap('ALARM')];
 if(WIDE)return off?[G('wo',450,520,460,40),tap('ALARM')]:[G('w',450,640,480,45),tx('time',150,92,600,140,128,'outfit2',C.ink,{...mid,sh:1}),tap('ALARM')];
 return off?[G('so',225,225,192,9),tap('ALARM')]:[G('s',225,500,330,45),tx('time',30,100,390,130,112,'outfit2',C.ink,{...mid,sh:1}),tap('ALARM')]},{flat:1,opt:[['text','כיתוב',[['on','שעה'],['off','כדור הארץ בלבד']]]]}),
home('board','Terminal',['wide','square'],[['Terminal',{bg:'#8d9096',ink:'#f3f1ea',a:'#17181a',b:'#4b4d52',i:0}],['Gate',{bg:'#4a4c52',ink:'#ffc629',a:'#17181a',b:'#2b2c30',i:1}],['Studio',{bg:'#d9d6cf',ink:'#17181a',a:'#efece4',b:'#a9a69f',i:2}],['Lounge',{bg:'#d9b98c',ink:'#f4e6c4',a:'#173a30',b:'#8a6a3e',i:3}]],C=>{
 const src=`home/flap${C.i}${WIDE?'w':'s'}.webp`,B={k:'img',src,x:0,y:0,w:CANVAS.w,h:CANVAS.h,a:1},F=(key,cells,z)=>({k:'flap',key,src,cells,z,slit:.016,fam:'heebo7',c:C.ink,he:hb()}),row=(x,y,w,h,g,n)=>Array.from({length:n},(_,i)=>[x+i*(w+g),y,w,h]);
 return WIDE?[B,F('board:0',[...row(38,32,178,236,8,2),...row(498,32,178,236,8,2)],.98),F('board:1',row(38,292,96,116,8,8),.86),{...tap('ALARM'),h:280},{...tap('CALENDAR'),y:280,h:160}]
 :[B,F('board:0',[...row(30,30,190,190,10,2),...row(30,230,190,190,10,2)],1.04),tap('ALARM')]},{flat:1}),
home('baro','Barometer',['round'],BARO.map(b=>[b.n,{...b.c,i:b.i}]),C=>[{k:'img',src:`home/baro${C.i}-${HL}.webp`,x:0,y:0,w:450,h:450,a:1},...[...BARO[C.i].h].reverse().map(h=>({k:'hand',x:225,y:225,h,turn:`lin:${h.turn}:1010:2.7:135`})),tap('WEATHER')],{sky:1,flat:1}),
home('meter','Meter',['wide','square'],[['Studio',{bg:'#f0c878',ink:'#1c130a',a:'#c22a14',b:'#1a1b1d',i:0}],['Blue',{bg:'#1f7fc4',ink:'#eaf8ff',a:'#ff7a2e',b:'#101114',i:1}],['Emerald',{bg:'#1d8a63',ink:'#effff6',a:'#ffb03a',b:'#17181a',i:2}]],(C,o)=>{
 const M=VU[WIDE?'w':'s'],src=`home/meter${C.i}${WIDE?'w':'s'}`,full=s=>({k:'img',src:s+'.webp',x:0,y:0,w:CANVAS.w,h:CANVAS.h,a:1});
 return [full(src),...o.num==='off'?[]:WIDE?[tx('bat',300,262,300,80,66,'outfit4',C.ink,mid)]:[tx('bat',125,272,200,54,44,'outfit4',C.ink,mid)],{k:'hand',x:M.x,y:M.y,h:{src:src+'n',dirs:1,box:M.box,sbox:M.sbox},turn:`lin:battery:50:${M.a/50}:${M.a}`},full(src+'f'),tap('BATTERY_STATUS')]},{flat:1,opt:[['num','מספר',[['on','עם'],['off','בלי']]]]}),
home('nixie','Nixie',['wide'],[['Walnut',{bg:'#1a0f09',ink:'#ff8a3a',a:'#ff7a26',b:'#6b4128',i:0}],['Piano',{bg:'#101114',ink:'#ff8a3a',a:'#ff7a26',b:'#26282d',i:1}],['Brass',{bg:'#0d1a15',ink:'#ff8a3a',a:'#ff7a26',b:'#c79a4a',i:2}]],C=>{
 // the light of every tube is added to the picture of the dark shelf
 const lit=(k,x)=>({k:'img',src:`home/nixie${C.i}${k}.webp`,x,y:0,w:400,h:440,blend:'SCREEN'});
 return [{k:'img',src:`home/nixie${C.i}.webp`,x:0,y:0,w:900,h:440},lit('c',250),...[['h1',-80],['h2',110],['m1',390],['m2',580]].map(([key,x])=>({k:'sw',key,cases:Array.from({length:10},(_,i)=>[i,[lit('-'+i,x)]])})),tap('ALARM')]},{flat:1}),
home('next','Next',['wide','square'],[['Tomato',{bg:'#e5402a',ink:'#fff3e2',a:'#ffc9a3',b:'#fff3e2'}],['Chalk',{bg:'#efece4',ink:'#17171a',a:'#d5361f',b:'#6d6a63'}],['Moss',{bg:'#1d3a2c',ink:'#f1ecd9',a:'#c4e37a',b:'#a9bba8'}],['Lilac',{bg:'#c9bdf2',ink:'#1d1440',a:'#4b2bd1',b:'#1d1440'}]],C=>
 WIDE?[paper(C.bg,.03),tx('ev:in',48,66,520,54,40,'heebo7',C.a),{k:'para',key:'ev:title',x:46,y:100,w:808,h:216,z:112,lines:2,lead:.98,fam:'frank9',c:C.ink,al:hb()?'END':'START',he:hb()},tx('ev:when',48,376,420,60,46,'heebo7',C.ink),tx('ev:place',500,376,352,60,40,'heebo5',C.b,{al:hb()?'START':'END'}),tap('EVENT')]
 :[paper(C.bg,.03),tx('ev:in',34,54,380,44,30,'heebo7',C.a),{k:'para',key:'ev:title',x:33,y:86,w:384,h:252,z:86,lines:3,lead:.98,fam:'frank9',c:C.ink,al:hb()?'END':'START',he:hb()},tx('ev:when',34,394,380,54,38,'heebo7',C.ink),tap('EVENT')],{cal:1}),
home('year','Year',['wide','square'],[['Ink',{bg:'#121316',ink:'#f2f2f2',a:'#ff5a2c',b:'#f2f2f2'}],['Paper',{bg:'#efe9dc',ink:'#1c1b19',a:'#e23b22',b:'#1c1b19'}],['Cobalt',{bg:'#1636c9',ink:'#ffffff',a:'#ffd62e',b:'#ffffff'}],['Rose',{bg:'#f7c6cf',ink:'#7a1230',a:'#e5133f',b:'#7a1230'}]],(C,o)=>{const D={k:'dots',c:C.ink,mute:mix(C.bg,C.ink,.2),on:C.a,q:o.dot==='sq'?.3:1,he:hb()};
 return WIDE?[{k:'pic',s:()=>`<rect width="900" height="440" fill="${C.bg}"/>`},{...D,x:36,y:30,w:828,h:312,months:1,r:.36,big:1.55},tx('year',48,392,240,60,48,'outfit4',C.ink),tx('left',400,392,452,60,42,'heebo5',C.b,{al:hb()?'START':'END'}),tap('CALENDAR')]
 :[{k:'pic',s:()=>`<rect width="450" height="450" fill="${C.bg}"/>`},{...D,x:30,y:30,w:390,h:334,cols:20,r:.36,big:1.55},tx('year',36,403,140,44,34,'outfit4',C.ink),tx('left',170,403,244,44,29,'heebo5',C.b,{al:hb()?'START':'END'}),tap('CALENDAR')]},{opt:[['dot','צורה',[['round','עיגולים'],['sq','ריבועים']]]]}),
home('luna','Luna',['round','square','wide'],[['Silver',{bg:'#04050a',bg2:'#10141f',ink:'#f1f2f6',a:'#c9ccd6',b:'#8d93a3'}],['Harvest',{bg:'#0b0503',bg2:'#23110a',ink:'#ffe9cf',a:'#ffb877',b:'#b98a63',tint:'#ffc48a'}],['Frost',{bg:'#020812',bg2:'#0a1d36',ink:'#e4f0ff',a:'#9cc8ff',b:'#7a96ba',tint:'#b4d4ff'}]],(C,o)=>{const t=C.tint?{tint:C.tint}:{};if(o.text==='off'&&!CANVAS.round)return [starry(C),WIDE?moons(450,372,760,t):moons(225,225,392,t)];
 if(CANVAS.round)return [{k:'pic',s:()=>`<rect width="450" height="450" fill="${C.bg}"/>`},moons(225,225,454,t)];
 if(!WIDE)return [starry(C),moons(hb()?192:258,250,520,t),{k:'pic',s:()=>{const [u,d]=lin([[C.bg,0],[C.bg+'00',1]]);return d+`<rect width="450" height="190" fill="${u}"/>`}},tx('moonname',36,58,378,60,46,'frank5',C.ink,{sh:1}),tx('moonfull',37,103,378,40,25,'heebo5',C.a,{sh:1})];
 return [starry(C),moons(hb()?186:714,220,590,t),{k:'pic',s:()=>{const [u,d]=lin([[C.bg,0],[C.bg+'e0',.34],[C.bg+'00',.62]],hb()?1:0,0,hb()?0:1,0);return d+`<rect width="900" height="440" fill="${u}"/>`}},tx('moonpct',56,112,400,44,30,'heebo5',C.b),tx('moonname',54,206,420,110,86,'frank5',C.ink),tx('moonfull',56,310,420,50,34,'heebo5',C.a)]},{opt:[['text','כיתוב',[['on','עם'],['off','ירח בלבד']]]]}),
home('folio','Folio',['square','wide'],[['Tomato',{bg:'#f3e9d8',ink:'#d93a1e',a:'#1d1a17',b:'#d93a1e'}],['Ink',{bg:'#141414',ink:'#f4efe6',a:'#e0b060',b:'#f4efe6'}],['Cobalt',{bg:'#f6c9d0',ink:'#1b3fd1',a:'#1b3fd1',b:'#16246b'}],['Forest',{bg:'#12382b',ink:'#f5d98b',a:'#f3efe2',b:'#e98a5b'}]],(C,o)=>
 WIDE?[paper(C.bg),big('n',34,220,430,o.font==='frank9'?330:300,o.font,C.ink,o.font==='frank9'?{ls:-.05}:{}),tx('wd',486,176,366,150,122,'frank9',C.a),tx('mon',488,286,366,70,56,'frank5',C.a),tap('CALENDAR')]
 :[paper(C.bg),big('n',o.font==='frank9'?14:28,208,o.font==='frank9'?422:394,262,o.font,C.ink,o.font==='frank9'?{ls:-.05}:{}),tx('wd',34,404,260,40,33,'frank9',C.a),tx('mon',156,404,260,40,33,'frank5',C.a,{al:hb()?'START':'END'}),tap('CALENDAR')],{opt:[DIGITS]}),
home('headline','Headline',['wide','square'],[['Signal',{bg:'#ff4a1c',ink:'#1a0a05',a:'#1a0a05'}],['Lemon',{bg:'#ffe234',ink:'#15150f',a:'#15150f'}],['Paper',{bg:'#ecebe6',ink:'#111111',a:'#e2362b'}],['Night',{bg:'#0e0f13',ink:'#c9ff3d',a:'#f2f2f2'}]],(C,o)=>
 WIDE?[paper(C.bg,.035),{k:'fit',key:'wd',x:40,y:42,w:820,h:270,fam:o.font,c:C.ink,he:hb(),max:1.5},tx('dm',44,376,812,70,o.font==='karantina7'?64:46,o.font,C.a),tap('CALENDAR')]
 :[paper(C.bg,.035),{k:'fit',key:'wd',x:32,y:34,w:386,h:266,fam:o.font,c:C.ink,he:hb(),max:1.4},tx('dm',36,376,380,70,o.font==='karantina7'?60:40,o.font,C.a),tap('CALENDAR')],{opt:[['font','אותיות',[['karantina7','גבוה'],['frank9','קלאסי'],['heebo9','כבד'],['rubik9','עגול']]]]}),
home('month','Calendar',['square','wide'],[['Bone',{bg:'#f1eee7',ink:'#1b1b1b',a:'#e4452a',b:'#1b1b1b',on:'#ffffff'}],['Slate',{bg:'#15181d',ink:'#eef0f3',a:'#ffb52e',b:'#eef0f3',on:'#15181d'}],['Plum',{bg:'#2b1130',ink:'#ffe3ef',a:'#ff6fa8',b:'#ffe3ef',on:'#2b1130'}],['Mint',{bg:'#cfeadb',ink:'#0e3a2c',a:'#0e3a2c',b:'#0e3a2c',on:'#cfeadb'}]],(C,o)=>{const m={k:'month',fam:'rubik6',c:C.ink,mute:mix(C.bg,C.ink,.5),past:mix(C.bg,C.ink,.34),rest:mix(C.bg,C.ink,.72),mark:C.a,on:C.on,he:hb()};
 return WIDE?[paper(C.bg,.03),big('n',44,176,308,200,o.font,C.a,o.font==='frank9'?{ls:-.05}:{}),tx('wd',44,364,308,60,48,'frank9',C.ink,{...mid,x:HX(40,316)}),{...m,x:HX(388,464),y:36,w:464,h:372,top:52,z:29,r:.56},tap('CALENDAR')]
 :[paper(C.bg,.03),tx('mon',34,54,260,54,42,'frank9',C.ink),{...m,x:26,y:92,w:398,h:330,top:42,z:25,r:.56},tap('CALENDAR')]},{opt:[[...DIGITS,'wide']]}),
home('week','Seven',['wide'],[['Ink',{bg:'#111318',ink:'#ffffff',a:'#ffd23f',b:'#ff9330'}],['Chalk',{bg:'#f2f1ed',ink:'#16171a',a:'#ffd23f',b:'#ff9330'}],['Dusk',{bg:'#241a3d',ink:'#ffffff',a:'#ffd23f',b:'#ff9330'}]],C=>[{k:'pic',s:()=>`<rect width="900" height="440" fill="${C.bg}"/>`},{k:'week',x:30,y:78,w:840,h:226,bar:82,dy:394,z:29,fam:'rubik6',c:C.ink,mute:mix(C.bg,C.ink,.55),on:'#14151a',he:hb()},tap('WEATHER')],{sky:1})
];
