// The tool "לחיצה" of the editor: what a touch opens in every place of a widget, and areas that the person draws on it (taps.js says how they are kept).
const TAPUI={most:8,
 get f(){return ED.face},
 // the area in hand
 get i(){return ED.tab==='taps'&&/^ar:/.test(ED.sel||'')?+ED.sel.slice(3):-1},get r(){return (this.f.ar||[])[this.i]},
 // how many units of the widget there are in a point of the screen
 get box(){return ED.live.el.closest('.it')||{offsetWidth:CANVAS.w,offsetHeight:CANVAS.h}},
 k(){return CANVAS.w/(this.box.offsetWidth*(+$('hold').style.getPropertyValue('--ss')||1))},
 // while places are chosen the widget is as large as the room between the buttons and the panel lets it be
 fit(y,k){const b=this.box,half=Math.min(y-APP.under,innerHeight-parseFloat(document.documentElement.style.getPropertyValue('--ph'))-y)-12;return Math.max(1,Math.min(1.7,(innerWidth-56)/(b.offsetWidth*k),2*half/(b.offsetHeight*k)))},
 // no smaller than a finger
 get least(){return {w:Math.min(.5,92/CANVAS.w),h:Math.min(.5,92/CANVAS.h)}},
 pick(k){if(ED.sel===k)return;ED.sel=k;NATIVE.tick();ED.over();ED.pane()},
 change(f){ED.home();f(this.f);ED.over();ED.commit();ED.pane(true)},
 full(){if((this.f.ar||[]).length<this.most)return false;toast(`בווידג׳ט אחד יש מקום ל־${this.most} אזורים`);return true},
 // where a new one hides the least
 room(){const w=.42,h=.5,L=[...ZONES.areas(this.f),...ZONES.btns(this.f)].map(z=>[z.x/CANVAS.w,z.y/CANVAS.h,z.w/CANVAS.w,z.h/CANVAS.h]);let b=null;for(const y of [.25,0,.5])for(const x of [.29,.58,0]){const q=L.reduce((s,[X,Y,W,H])=>s+Math.max(0,Math.min(x+w,X+W)-Math.max(x,X))*Math.max(0,Math.min(y+h,Y+H)-Math.max(y,Y)),0);if(!b||q<b.q-1e-6)b={q,x,y}}return {x:b.x,y:b.y,w,h}},
 add(r){if(this.full())return false;this.f.ar=[...this.f.ar||[],r||this.room()];ED.sel='ar:'+(this.f.ar.length-1);return true},
 fresh(){ED.home();if(!this.add())return;NATIVE.tick('pop');ED.over();ED.commit();ED.pane()},
 del(){const i=this.i;if(i<0)return;NATIVE.tick('pop');ED.sel=null;this.change(f=>{f.ar=f.ar.filter((_,j)=>j!==i);if(!f.ar.length)delete f.ar})},
 // what an area opens, small, in its middle
 sign(a,x,y,r){if(a.startsWith('app:')){const q=(ZONES.apps||[]).find(q=>q.p===a.slice(4).split('|')[0]),i=uid();return q&&q.i?`<clipPath id="${i}"><rect x="${F2(x-r)}" y="${F2(y-r)}" width="${F2(2*r)}" height="${F2(2*r)}" rx="${F2(r*.5)}"/></clipPath><image href="${q.i}" x="${F2(x-r)}" y="${F2(y-r)}" width="${F2(2*r)}" height="${F2(2*r)}" clip-path="url(#${i})"/>`:`<circle class="zsb" cx="${F2(x)}" cy="${F2(y)}" r="${F2(r)}"/><text class="zst" x="${F2(x)}" y="${F2(y+r*.4)}" font-size="${F2(r*1.1)}">${esc(ZONES.name(a).slice(0,1))}</text>`}
  const i=a&&(a==='EDIT'?'pen':actOf(a)[1]),d=!a?'<path d="M12 6v12M6 12h12" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>':i?ZONES.glyph(i):'<path d="M6 18L18 6" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>';
  return `<circle class="zsb" cx="${F2(x)}" cy="${F2(y)}" r="${F2(r)}"/><svg class="zsi" x="${F2(x-r*.62)}" y="${F2(y-r*.62)}" width="${F2(r*1.24)}" height="${F2(r*1.24)}" viewBox="0 0 24 24">${d}</svg>`},
 // the places of the design are only outlined; the areas of the person are filled, and the one in hand has corners to pull
 over(){ED.home();const k=this.k(),now=ED.sel,box=(z,c,r,p)=>`<rect class="zoner ${c}" x="${F2(z.x+p)}" y="${F2(z.y+p)}" width="${F2(Math.max(1,z.w-2*p))}" height="${F2(Math.max(1,z.h-2*p))}" rx="${F2(Math.min(r,z.w/2,z.h/2))}" stroke-width="${F2(k*(c.includes('area')?2:1.500))}"/>`;
  return ZONES.every(this.f).map(z=>{const on=now===z.k;if(!z.area)return box(z,(z.btn?'btn':'own')+(on?' on':''),z.btn?22*k:z.part?Math.min(z.w,z.h)/2:18*k,(z.btn?1:4)*k);
   const r=Math.min(17*k,z.w*.3,z.h*.3),far=on&&Math.min(z.w,z.h)<70*k;return box(z,'area'+(on?' on':''),13*k,k)+(far?'':this.sign(z.a,z.x+z.w/2,z.y+z.h/2,r))}).join('')
   +(this.r?(z=>[[z.x,z.y],[z.x+z.w,z.y],[z.x,z.y+z.h],[z.x+z.w,z.y+z.h]].map(([x,y])=>`<circle class="zonec" cx="${F2(x)}" cy="${F2(y)}" r="${F2(7.500*k)}" stroke-width="${F2(2*k)}"/>`).join(''))(ZONES.areas(this.f)[this.i]):'')},
 // an edge is drawn to the edges and the middles around it
 snap(f,i){const L=ZONES.every(f).filter(z=>z.k!=='ar:'+i),W=CANVAS.w,H=CANVAS.h,u=v=>[...new Set(v.map(q=>+q.toFixed(4)))];return {x:u([0,.5,1,...L.flatMap(z=>[z.x/W,(z.x+z.w)/W])]),y:u([0,.5,1,...L.flatMap(z=>[z.y/H,(z.y+z.h)/H])])}}
};
PANES.taps=f=>{ED.home();const all=f.go&&f.go.all,l=ZONES.list(f),B=ZONES.btns(f),A=ZONES.areas(f),row=(k,n,a,say)=>`<button class="card zone" data-zone="${esc(k)}">${ZONES.icon(a||'NONE')}<span><b>${esc(n)}</b><small>${esc(say||ZONES.name(a))}</small></span>${ic('chev')}</button>`,r=TAPUI.r;
 if(r)return `<div class="phead"><b>אזור ${TAPUI.i+1}</b><button class="ib danger" data-ar="del" aria-label="מחיקת האזור">${ic('trash')}</button><button class="ib" data-ar="done" aria-label="סיום">${ic('check')}</button></div>
  ${r.a?row('ar:'+TAPUI.i,ZONES.name(r.a),r.a,'נגיעה באזור הזה'):`<button class="cta wide" data-zone="ar:${TAPUI.i}">מה נגיעה כאן תעשה?</button>`}<p class="hint">גרירה מזיזה את האזור, והפינות משנות את הגודל.</p>`;
 const rest=l.length===1&&!all?(A.length||B.length?'שאר הווידג׳ט':l[0].n):'כל הווידג׳ט',alone=!A.length&&!B.length;
 return `<button class="cta wide" data-ar="add" data-new="s:areas">אזור נגיעה חדש</button><p class="hint">אפשר גם לצייר אותו: גוררים אצבע על הווידג׳ט. לכל אזור בוחרים אפליקציה או פעולה.</p>`
  +(A.length?`<h2>האזורים שלך</h2>${A.map(z=>row(z.k,z.a?ZONES.name(z.a):'עוד לא נבחר',z.a,'אזור '+(+z.k.slice(3)+1))).join('')}`:'')
  +(B.length?`<h2>הכפתורים של הנגן</h2>${B.map(z=>row(z.k,z.n,z.a,z.a===z.d?'עובד מהמסך, בלי לפתוח כלום':0)).join('')}`:'')
  +(alone?'<h2>מה כבר נפתח בנגיעה</h2>':'<h2>בכל מקום אחר</h2>')
  +(l.length>1?`<button class="tog" data-one="1" ${press(all)}><span>אותו דבר לכל הווידג׳ט<small>פותח אפליקציה אחת</small></span><i></i></button>`:'')+(all||l.length===1?row('all',rest,all||l[0].a):l.map(z=>row(z.k,z.n,z.a)).join(''))};
const OPENS={async pick(k){const f=ED.face,l=ZONES.list(f),z=k==='all'?(l.length===1&&!(f.go&&f.go.all)?l[0]:'all'):ZONES.every(f).find(z=>z.k===k);if(!z)return;const now=z==='all'?f.go.all:z.a,own=z.d||(l.length===1?l[0].d:''),tile=(a,n)=>`<button class="tile act" data-act="${esc(a)}" ${press(a===now)}>${ZONES.icon(a)}<span>${esc(n)}</span></button>`;ED.sel=k;ED.over();
  const smart=[...new Set([...BY[f.d].pics?['NEXT','VIEW']:[],...own&&!PLAYS[own]&&!/^EVENT/.test(own)?[own]:[],'ALARM','CALENDAR',...f.d==='w-next'?['EVENT','PLACE']:[z.d&&z.d.startsWith('EVENT:')?z.d:'EVENT'],'WEATHER','MUSIC_PLAYER','PHONE','MESSAGE','BATTERY_STATUS','STORAGE','SETTINGS','EDIT','NONE'])],play=()=>`<h2>הנגן</h2><div class="g3 acts">${Object.keys(PLAYS).map(a=>tile(a,ZONES.name(a))).join('')}</div>`,song=BY[f.d].song;
  SHEET.open(`<h1>${esc(z==='all'?'כל הווידג׳ט':z.area?'מה נגיעה כאן תעשה?':z.n)}</h1><div><label class="find2"><input id="o-q" type="search" placeholder="חיפוש אפליקציה" autocomplete="off"></label><div class="g4 acts" id="o-f" hidden></div></div><div id="o-a">${song?play()+'<h2>מוזיקה ומדיה</h2><div class="g4 acts" id="o-m"></div><h2>לפתוח</h2>':''}<div class="g4 acts">${smart.map(a=>tile(a,ZONES.name(a))).join('')}</div><h2>פעולות מהירות</h2><div class="g4 acts">${Object.keys(KEYS).filter(KEY.there).map(v=>tile('KEY:'+v,KEY.name(v,1))).join('')}</div>${song?'':play()}<h2>האפליקציות שלך</h2><div class="g4 acts" id="o-l"></div></div>`,true);
  $('sheetc').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;ED.home();ZONES.set(f,z,b.dataset.act);NATIVE.tick('pop');SHEET.close()};
  if(!KEY.asked)KEY.ask();const done=()=>{$('sheetc').onclick=null;if(!z.area)ED.sel=null;ED.over();ED.commit();ED.pane(true)};SHEET.done=done;const apps=await ZONES.load();if(!SHEET.on||!$('o-l'))return;const put=l=>l.map(x=>tile(`app:${x.p}|${x.n}`,x.n)).join('');$('o-l').innerHTML=put(apps);if($('o-m')){const l=apps.filter(x=>x.k==='media');$('o-m').innerHTML=put(l);if(!l.length)$('o-m').previousElementSibling.remove()}
  // what is written looks for an app, and everything else steps aside
  $('o-q').oninput=()=>{const q=$('o-q').value.trim().toLowerCase();$('o-f').hidden=!q;$('o-a').hidden=!!q;if(q)$('o-f').innerHTML=put(apps.filter(x=>x.n.toLowerCase().includes(q)))||'<p class="hint">לא נמצאה אפליקציה בשם הזה</p>'}}};
$('pane').addEventListener('click',e=>{const b=e.target.closest('[data-ar]');if(!b)return;const w=b.dataset.ar;if(w==='add')TAPUI.fresh();else if(w==='del')TAPUI.del();else TAPUI.pick(null)});
// One finger on the widget: on a corner it pulls it, on an area it moves it, anywhere else it draws a new one. A touch without moving chooses.
(()=>{const e=$('deck');let d=null;const can=()=>ED.on&&ED.tab==='taps'&&!ED.live.asleep;
 e.addEventListener('pointerdown',ev=>{if(!can())return;ev.stopPropagation();if(d)return;ED.home();const [x,y]=ED.live.point(ev),k=TAPUI.k(),W=CANVAS.w,H=CANVAS.h;if(x<-24*k||y<-24*k||x>W+24*k||y>H+24*k)return;d={id:ev.pointerId,x,y,cx:ev.clientX,cy:ev.clientY,key:''};try{e.setPointerCapture(ev.pointerId)}catch(q){}
  const r=TAPUI.r;if(r){let b=null;for(const c of [[0,0],[1,0],[0,1],[1,1]]){const q=Math.hypot(x-(r.x+c[0]*r.w)*W,y-(r.y+c[1]*r.h)*H);if(q<24*k&&(!b||q<b.q))b={q,c}}if(b){d.how='size';d.i=TAPUI.i;d.c=b.c;d.r={...r};return}}
  const l=ZONES.areas(ED.face),z=l.filter(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h),q=z.find(z=>z.k===ED.sel)||z.pop();if(q){d.how='move';d.i=+q.k.slice(3);d.r={...q.area}}else d.how='draw'},true);
 e.addEventListener('pointermove',ev=>{if(!d||ev.pointerId!==d.id)return;ev.stopPropagation();ED.home();const [x,y]=ED.live.point(ev),W=CANVAS.w,H=CANVAS.h,f=ED.face,m=TAPUI.least,near=7*TAPUI.k(),cl=(v,a,b)=>Math.min(b,Math.max(a,v));
  if(!d.mv){if(Math.hypot(ev.clientX-d.cx,ev.clientY-d.cy)<8)return;if(d.how==='draw'){if(TAPUI.full()){d.how='';return}const X=cl(d.x/W,0,1),Y=cl(d.y/H,0,1);TAPUI.add({x:X,y:Y,w:0,h:0});d.i=f.ar.length-1;d.p=[X,Y];d.old=true;ED.pane()}else if(d.how){if(ED.sel!=='ar:'+d.i){ED.sel='ar:'+d.i;ED.pane()}}d.mv=true;d.s=TAPUI.snap(f,d.i)}
  if(!d.how)return;const r=f.ar[d.i];let g='',key='';const to=(v,l,n)=>{const b=l.reduce((b,q)=>Math.abs(q-v)<Math.abs(b-v)?q:b);return Math.abs(b-v)*n<near?b:null},see=(v,ax)=>{if(v===null)return;key+=ax+v.toFixed(3);g+=ax==='x'?`<path class="gd" d="M${F2(v*W)} 0V${H}"/>`:`<path class="gd" d="M0 ${F2(v*H)}H${W}"/>`};
  if(d.how==='move'){const go=(ax,v,s,n)=>{v=cl(v,0,1-s);let b=null;for(const o of [0,s,s/2]){const t=to(v+o,d.s[ax],n);if(t!==null&&(o!==s/2||t===.5)&&(!b||Math.abs(t-o-v)<Math.abs(b.v-v)))b={v:t-o,t}}if(b&&b.v>=-1e-4&&b.v<=1-s+1e-4){see(b.t,ax);return cl(b.v,0,1-s)}return v};r.x=go('x',d.r.x+(x-d.x)/W,r.w,W);r.y=go('y',d.r.y+(y-d.y)/H,r.h,H)}
  else{const end=(ax,v,n)=>{v=cl(v,0,1);const t=to(v,d.s[ax],n);see(t,ax);return t===null?v:t},span=(a,b,least,from)=>{let s=b-a;if(Math.abs(s)<least)s=(s<0||!s&&from<0?-1:1)*least;let q=a+s;if(q<0||q>1){q=cl(q,0,1);if(Math.abs(q-a)<least)a=cl(q+(s<0?least:-least),0,1)}return [Math.min(a,q),Math.abs(q-a)]};
   const X=end('x',d.how==='draw'?x/W:d.r.x+d.c[0]*d.r.w+(x-d.x)/W,W),Y=end('y',d.how==='draw'?y/H:d.r.y+d.c[1]*d.r.h+(y-d.y)/H,H),a=d.how==='draw'?d.p:[d.r.x+(1-d.c[0])*d.r.w,d.r.y+(1-d.c[1])*d.r.h];[r.x,r.w]=span(a[0],X,m.w,d.c?d.c[0]*2-1:1);[r.y,r.h]=span(a[1],Y,m.h,d.c?d.c[1]*2-1:1)}
  if(key&&key!==d.key)NATIVE.tick();d.key=key;ED.over(g)},true);
 const up=ev=>{if(!d||ev.pointerId!==d.id)return;ev.stopPropagation();const q=d;d=null;ED.home();const f=ED.face;
  if(q.mv){for(const k of 'xywh')f.ar[q.i][k]=+f.ar[q.i][k].toFixed(4);ED.over();if(q.how==='draw'&&ev.type!=='pointercancel'){NATIVE.tick('pop');OPENS.pick('ar:'+q.i)}else ED.commit();return}
  if(ev.type==='pointercancel')return;const z=q.how==='size'?ZONES.areas(f)[q.i]:ZONES.at(f,q.x,q.y);if(!z){if(ED.sel)TAPUI.pick(null);return}if(z.area&&ED.sel!==z.k){TAPUI.pick(z.k);return}NATIVE.tick();OPENS.pick(z.k)};
 e.addEventListener('pointerup',up,true);e.addEventListener('pointercancel',up,true)})();
