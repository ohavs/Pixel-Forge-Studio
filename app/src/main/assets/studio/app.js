// Home: two decks (watches, widgets), collections, settings, sending to the watch.
const SHAPES3=Object.fromEntries(['round',...Object.keys(SHAPE_)].map(k=>[k,canvasOf(k)]));
const HOME_T='10:08';
let BUST='';
const posterOf=(id,p,shape='round')=>BY[id].g==='lux'?`${BY[id].p[p][1].lx.dir}/p.webp`:`posters/${id}-${p}${shape==='round'?'':'-'+SHAPEC[shape]}.webp${BUST}`;
const accent=C=>{const c=[C.bg,...(C.ms||[]),...(C.g||[]),C.a,C.b,C.c,C.ink].filter(isHex).map(x=>[x,h2(x)]).map(([x,[h,s,l]])=>[x,s*(1-Math.abs(2*l-1))]).sort((a,b)=>b[1]-a[1]);return c[0]&&c[0][1]>.12?c[0][0]:C.bg};
const APP={tab:'watch',cur:null,
 // the categories of the open tab, each with its designs. What the person made and liked comes first.
 make(a,shape,sec){const w=this.tab==='watch';return {key:a.id+shape,id:a.id,sec,name:a.n,shape,canvas:SHAPES3[shape],a,get face(){const f=newFace(a.id);f.pal=S.pal[a.id]??(a.dp||0);if(shape!=='round')f.parts=[];else if(!w)forPhone(f);else EVERY.dress(f);return f},mark(){return w&&S.hands&&kindOf(a)==='h'?timeMark(this.face):''},get pal(){return S.pal[a.id]??(a.dp||0)},poster(){return posterOf(a.id,this.pal,!w&&shape==='round'&&(a.g==='info'||a.g==='hand')?'phone':shape)}}},
 rows(){if(this.tab==='shop')return WORKS.rows();const by=new Map(),put=(sec,it)=>{by.has(sec)||by.set(sec,[]);by.get(sec).push(it)};
  for(const r of S.recent)if(BY[r.d])put('recent',{key:'rec:'+r.d,sec:'recent',rec:r,name:r.name,shape:'round',canvas:SHAPES3.round,get face(){return BOOK.cur(r).face},get sub(){return BOOK.say(r)},poster:()=>BOOK.poster(BOOK.cur(r))});
  for(const l of S.like.watch){if(l.face)put('liked',{key:l.k,sec:'liked',name:l.name,sub:'העיצוב שלי',shape:'round',canvas:SHAPES3.round,face:l.face,poster:()=>l.th});else{const a=BY[l.k.replace(/round$/,'')];a&&put('liked',this.make(a,'round','liked'))}}
  for(const g1 of ['art','word','quiet','hand','info','lux'])ALL.filter(a=>a.g===g1).forEach(a=>put(a.mk||g1,this.make(a,'round',a.mk||g1)));
  return [...by].map(([k,l])=>catOf(k,l))},
 layout(){const W=innerWidth,H=innerHeight,px=v=>{const e=document.createElement('i');e.style.cssText=`position:fixed;height:${v}`;document.body.append(e);const h=e.offsetHeight;e.remove();return h},st=px('var(--st)'),sb=px('var(--sb)'),fl=NAV.way==='floors',wd=this.tab==='widget';
  const top=st+(wd?148:fl?106:78),bot=sb+98+194+8,room=H-top-bot,D=Math.round(Math.min(W*.72,room*.8,420));this.D=D;DECK.D=D;DECK.gap=Math.min(W*.715,D*1.02);
  const eh=Math.min(D*.9,(H-st-sb)*.33),ey=st+58+eh*.56;this.at={home:[top+room/2,1],wheel:[top+room/2-H*.045,.84],edit:[ey,(eh/D).toFixed(4)]};const wh=Math.min(D*1.12,W*.8,(H-st-sb)*.375),wy=st+66+wh*.56;this.at.work=[wy,(wh/D).toFixed(4)];document.documentElement.style.setProperty('--wph',H-(wy+wh*.55)+'px');const r=document.documentElement.style;r.setProperty('--D',D+'px');r.setProperty('--ph',H-(ey+eh*.6)+'px');
  const h=Math.min(300,room*.86);r.setProperty('--rh',h+'px');r.setProperty('--ry',top+room/2-h/2+'px');this.place()},
 place(){const [y,k]=this.at[document.body.dataset.work?'work':document.body.dataset.mode==='edit'?'edit':WHEEL.on?'wheel':'home'],s=$('hold').style;s.setProperty('--sy',y+'px');s.setProperty('--ss',k)},
 // opens a design by its key, in the category it was seen in when it is still there
 reload(key,k,fresh=true){const R=this.rows(),at=r=>R[r]?R[r].items.findIndex(x=>x.key===key):-1;let r=R.findIndex(c=>c.k===k),i=at(r);if(i<0){r=R.findIndex(c=>c.items.some(x=>x.key===key));i=at(r)}if(i<0){r=Math.max(0,R.findIndex(c=>c.k===k));i=0}DECK.load(R,r,i,fresh);NAV.mark()},
 // something joined or left a list: the watch in front stays where it is, and nothing changes under a moving finger
 stale:false,refresh(){if(this.tab==='widget')return;if(!DECK.still||ED.on||WRK.on||WHEEL.on){this.stale=true;return}this.stale=false;this.reload(this.cur&&this.cur.key,DECK.rows[DECK.row].k,false)},
 // goes to the first design that fits
 find(fn){for(const [r,c] of DECK.rows.entries()){const i=c.items.findIndex(fn);if(i>=0){DECK.fly(i,r);return true}}return false},
 // sideways the words cross the screen, between categories they rise with the watch
 swap(box,d,x,y){const old=box.querySelector(':scope>:not(.out)'),mv=k=>`translate(${x*k}px,${y*k}px)`;if(old){old.classList.add('out');old.style.transform=mv(-1);setTimeout(()=>old.remove(),300)}if(old&&(x||y)){d.style.cssText=`transform:${mv(1)};opacity:0;transition:none`;box.append(d);d.offsetWidth;d.style.cssText=''}else box.append(d)},
 // the name of the open category, as large as it fits
 head(c,dy){const t=$('title'),s=document.createElement('span');s.innerHTML=`<b${c.lx?' class="lx"':''}>${esc(c.n)}</b>${ic('chev')}`;this.swap(t,s,0,dy*36);const b=s.firstChild,w=t.clientWidth-26;if(b.offsetWidth>w)b.style.fontSize=Math.max(17,parseFloat(getComputedStyle(b).fontSize)*w/b.offsetWidth)+'px'},
 // the line under the name: its colours, unless they are called the same
 line(it){const n=it.a?it.a.p[it.pal][0]:it.sub||'';return n===it.name?'':n},
 near(it,dir,dy,turn){const c=DECK.rows[DECK.row];this.cur=it;if(this.tab==='widget')HALL.shapes();else{S.at[this.tab]=it.key;if(this.tab==='watch')S.row.watch=c.k;save()}document.body.classList.toggle('newone',!!it.isNew);$('b-edit').firstElementChild.textContent=it.isNew?'שעון חדש':'עריכה';
  if(turn){this.head(c,dy);NAV.mark()}
  const d=document.createElement('div');d.innerHTML=`<b>${esc(it.name)}</b><span>${esc(this.line(it))}</span>`;this.swap($('name'),d,dy?0:-dir*26,dy*26);this.dots(it);this.heart(it);it.face&&this.tint(it.face)},
 heart(it){const b=$('b-like'),own=it.mine||it.sec==='shop';b.hidden=!!own;b.setAttribute('aria-pressed',!own&&BOOK.liked(it))},
 dots(it){const a=it.a,e=$('dots'),rm=`<button class="ib danger" data-rm="1" aria-label="מחיקה">${ic('trash')}</button>`;
  if(it.rec){const l=BOOK.list(it.rec),on=BOOK.cur(it.rec);e.innerHTML=(l.length>1?l.map((v,i)=>`<button class="dot" data-ver="${v.k}" ${press(v===on)} aria-label="${v===it.rec.draft?'הטיוטה':`גרסה ${l.length-i}`}"><i style="background:center/100% 100% url('${BOOK.poster(v)}')"></i></button>`).join(''):'')+rm}
  else if(it.work)e.innerHTML=`<button class="ib" data-dup="1" aria-label="שכפול">${ic('copy')}</button><button class="ib" data-ren="1" aria-label="שם אחר">${ic('pen')}</button>${rm}`;
  else e.innerHTML=a?a.p.map((p,i)=>`<button class="dot" data-dot="${i}" ${press(i===it.pal)} aria-label="צבע ${p[0]}"><i style="background:${swatch(a,p[1])}"></i></button>`).join(''):it.mine?`<button class="ib" data-dup="1" aria-label="שכפול">${ic('copy')}</button>${it.mine.on?'':rm}`:'';
  e.scrollLeft=0},
 // the words under the watch and its picture, after a colour or a version was chosen
 same(it){$('name').querySelector('div:not(.out) span').textContent=this.line(it);DECK.repaint();this.heart(it);this.tint(it.face);if(DECK.still)DECK.show()},
 tint(f){const C=palOf(f),c=accent(C),g=$('glow').children,on=g[0].classList.contains('on')?0:1;if(this.tc===c)return;this.tc=c;g[on].style.setProperty('--c1',lumOf(c)>150?mix(c,'#000000',.45):mix(c,'#000000',.12));g[on].classList.add('on');g[1-on].classList.remove('on');
  const s=mix(isHex(C.bg)&&lumOf(C.bg)>150?mix(C.bg,'#000000',.12):c,'#000000',lumOf(c)>150?.2:.34);document.querySelectorAll('#case .strap').forEach(e=>e.setAttribute('fill',s))},
 turning:false,setTab(t){if(t===this.tab)return;const was=this.tab;WHEEL.close();this.tab=t;this.turning=true;NATIVE.tick();document.body.dataset.tab=t;document.querySelectorAll('#dock button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===t));sendLabel();FRESH.dots();const h=$('hold');const T=['watch','shop','widget'],way=Math.sign(T.indexOf(t)-T.indexOf(was))*30;h.animate([{opacity:1},{opacity:0,transform:getComputedStyle(h).transform+` translateX(${way}px)`}],{duration:150}).onfinish=()=>{if(this.tab!==t)return;this.turning=false;DECK.unlive();this.layout();DECK.vert=t==='watch'&&NAV.way==='floors';if(t==='widget')HALL.show();else if(t==='shop'){HALL.state(false);FRESH.see('s:work');this.reload(S.at.shop||'','shop')}else{HALL.state(false);this.reload(S.at.watch||'papercutround',S.row.watch)}h.animate([{opacity:0},{opacity:1}],{duration:320})}},
 // an edit is kept by itself: a watch as the one draft of its design, a widget as a widget of one's own
 async keep(item,f){if(item.work){await WORKS.put(item.work,f);this.reload('w:'+item.work.k,'shop');toast('נשמר בסדנה');return}if(this.tab==='watch'){const draft=await BOOK.edited(f);this.stale=false;this.reload('rec:'+f.d,'recent');if(draft)toast('נשמר ב״אחרונים״');return}
  let m=item.mine;if(m)m.face=f;else{m={key:'m'+Date.now().toString(36),name:item.name,shape:item.shape,face:f};S.wid.unshift(m)}m.th=await thumb(f,item.canvas);save();const y=HALL.one&&HALL.one.y;HALL.build();HALL.mine(m.key);HALL.one.y=y||0;m.on?WIDGET.refresh(m):toast('נשמר ב״הווידג׳טים שלי״')}
};
const swatch=(a,C)=>{const l=C.ms?`linear-gradient(150deg,${C.ms.slice(0,3).join(',')})`:null;if(l)return l;const x=[C.a,C.b,C.c,C.ink].filter(isHex).find(c=>Math.abs(lumOf(c)-lumOf(C.bg))>40)||C.ink;const second=a.id==='chrome'?C.ink:x;return `linear-gradient(135deg,${C.bg} 50%,${second} 50.5%)`};
const thumb=async(f,cv)=>{await TYPE.all();if(BY[f.d].fold)await FOLD.stir(f);const s=faceSVG(f,{canvas:cv}),k=360/cv.w,c=await RASTER.canvas(s,360,Math.round(cv.h*k));setCanvas(DECK.live.cv||WATCH);return c.toDataURL('image/webp',.86)};

/* ---------- wiring ---------- */
$('b-like').innerHTML=ic('heart');$('b-set').innerHTML=ic('gear');$('b-back').innerHTML=ic('back');$('b-back').onclick=()=>{NATIVE.tick();HALL.close()};$('e-back').innerHTML=ic('back');$('e-undo').innerHTML=ic('undo');$('e-redo').innerHTML=ic('redo');$('case').innerHTML=CASE();
const DK=$('dock').querySelectorAll('button');DK[0].innerHTML=ic('watch')+'שעונים';DK[1].innerHTML=ic('bench')+'סדנה';DK[2].innerHTML=ic('widget')+'ווידג׳טים';$('w-night').innerHTML=ic('moon');$('b-new').innerHTML=ic('plus');
const sendLabel=()=>{const w=APP.tab!=='widget',h=w?ic('watch')+'<span>לשעון</span>':ic('home')+'<span>למסך הבית</span>';const on=w&&SEND.txt;const live=!w&&ED.on&&ED.item.mine&&ED.item.mine.on;for(const b of [$('b-send'),$('e-send')]){b.innerHTML=on?(on[1]?'<i class="halt"></i>':'')+`<span>${on[0]}</span>`:live&&b.id==='e-send'?'<span>עדכון</span>':h;b.classList.toggle('going',!!on);on&&on[1]?b.setAttribute('aria-label','עצירת השליחה'):b.removeAttribute('aria-label')}};
const DECK=new Deck($('deck'),{D:300,gap:270,onNear:(...a)=>APP.near(...a),onSettle:()=>APP.stale&&APP.refresh()});DECK.vert=NAV.way==='floors';document.body.dataset.nav=NAV.way;
DECK.onTap=ev=>{const r=$('hold').getBoundingClientRect(),dx=ev.clientX-r.left,w=APP.D*.5;if(dx<-w)DECK.aim(DECK.to+1);else if(dx>w)DECK.aim(DECK.to-1);else if(DECK.items[DECK.to].isNew){NATIVE.tick('pop');WRK.start()}else if(DECK.live.el.isConnected)DECK.live.tapAt(ev)};
$('b-edit').onclick=()=>{const x=DECK.land();if(x.isNew){NATIVE.tick('pop');WRK.start();return}if(x.work&&x.face.d==='shop'){NATIVE.tick('pop');WRK.open(x.work);return}if(!DECK.live.el.isConnected)DECK.show(true,true);NATIVE.tick('pop');ED.open(DECK.items[DECK.to])};
$('e-back').onclick=()=>WRK.on?WRK.close():ED.close();$('e-undo').onclick=()=>(WRK.on?WRK:ED).go(-1);$('e-redo').onclick=()=>(WRK.on?WRK:ED).go(1);$('b-new').onclick=()=>{NATIVE.tick();DECK.land();WRK.start()};
$('b-like').onclick=()=>{const it=DECK.land(),undo=BOOK.like(it),b=$('b-like');NATIVE.tick('pop');b.animate([{transform:'scale(1)'},{transform:'scale(1.28)'},{transform:'scale(1)'}],{duration:340,easing:'cubic-bezier(.3,1.3,.5,1)'});APP.heart(it);if(APP.tab==='widget'){APP.heart(it);HALL.build();undo?toast('הוסר מ״אהבתי״',4500,['ביטול',()=>{undo();HALL.build();APP.heart(APP.cur)}]):toast('נוסף ל״אהבתי״');return}const c=DECK.rows[DECK.row],i=c.items.indexOf(it),next=c.k==='liked'&&undo&&(c.items[i+1]||c.items[i-1]);APP.reload((next||it).key,c.k,false);undo?toast('הוסר מ״אהבתי״',4500,['ביטול',()=>{undo();APP.reload(it.key,c.k,false)}]):toast('נוסף ל״אהבתי״')};
$('dock').onclick=e=>{const b=e.target.closest('button');b&&APP.setTab(b.dataset.tab)};
$('dots').onclick=e=>{const b=e.target.closest('button');if(!b)return;const it=APP.cur,mark=()=>$('dots').querySelectorAll('.dot').forEach(x=>x.setAttribute('aria-pressed',x===b));
 if(b.dataset.dot!==undefined){S.pal[it.id]=+b.dataset.dot;save();NATIVE.tick();mark();APP.same(it);return}
 if(b.dataset.ver){it.rec.on=b.dataset.ver;save();NATIVE.tick();mark();APP.same(it);return}
 NATIVE.tick('pop');
 if(it.rec){const undo=BOOK.drop(it.rec,BOOK.cur(it.rec)),k=it.key,left=S.recent.some(r=>'rec:'+r.d===k),i=DECK.to;APP.reload(left?k:(S.recent[Math.min(i,S.recent.length-1)]||{d:''}).d.replace(/^(?=.)/,'rec:'),'recent',false);if(left){APP.dots(APP.cur);APP.same(APP.cur)}toast('נמחק',5000,['ביטול',()=>{undo();APP.reload(k,'recent')}]);return}
 if(it.work){if(b.dataset.ren){WORKS.rename(it.work);return}if(b.dataset.dup){APP.reload('w:'+WORKS.copy(it.work).k,'shop',false);toast('שוכפל');return}const undo=WORKS.drop(it.work),n=S.shop[Math.min(DECK.to,S.shop.length-1)];APP.reload(n?'w:'+n.k:'new','shop',false);toast('נמחק',5000,['ביטול',()=>{undo();if(APP.tab==='shop')APP.reload(it.key,'shop')}]);return}
 const L=S.wid;if(b.dataset.dup){const m={...clone(it.mine),key:'m'+Date.now().toString(36)};delete m.on;L.unshift(m);save();HALL.build();HALL.mine(m.key);toast('שוכפל')}
 else{const i=L.indexOf(it.mine);L.splice(i,1);save();HALL.close(true);toast('נמחק',5000,['ביטול',()=>{L.splice(i,0,it.mine);save();HALL.build()}])}};

const SETS={
 // the open category as a whole
 grid(){const r=DECK.rows[DECK.row],c={...r,n:r.n,lx:r.lx,items:r.items.filter(i=>!i.isNew)};if(!c.items.length)return;const sh=c.items.every(i=>i.shape===c.items[0].shape)?c.items[0].shape:'';SHEET.open(`<h1${c.lx?' class="lx"':''}>${esc(c.n)}</h1><div class="gridp ${sh==='square'?'sq':sh==='wide'?'wd':''}">${c.items.map((it,i)=>`<button data-i="${i}" data-new="${FRESH.of(it)}" data-keep ${press(it===APP.cur)}><img class="${it.shape}${bareOf(it)}" loading="lazy" decoding="async" src="${it.poster()}" alt="">${esc(it.name)}</button>`).join('')}</div>`,true);FRESH.watch($('sheetc'))},
 async open(){const it=APP.cur;SHEET.open(`<h1>הגדרות</h1><div class="card setw"><img src="${it&&it.shape==='round'?it.poster():posterOf('papercut',0)}" alt=""><div class="line" style="flex:1"><div><b id="s-w">בודק חיבור…</b><small id="s-ws">השעון שלך</small></div></div></div>
  ${NAV.choice()}<button class="tog" id="s-24" data-new="s:24" ${press(S.h24)}><span>שעון 24 שעות<small>בשעונים שיישלחו מעכשיו</small></span><i></i></button><button class="tog" id="s-hd" data-new="s:hands" ${press(!!S.hands)}><span>שעה דיגיטלית על מחוגים<small>בכל השעונים האנלוגיים</small></span><i></i></button>
  <div class="card"><div class="line">${ic('down')}<div><b id="s-u">בדיקת עדכונים</b><small id="s-us">גרסה ${esc(ENV.version)}</small></div><button class="cta sm" id="s-ub">בדיקה</button></div><div class="bar" id="s-ubar" hidden><i></i></div><div class="man" id="s-key" hidden><label>מפתח לעדכונים<input id="s-kin" type="password" dir="ltr" autocomplete="off" spellcheck="false" placeholder="github_pat_"></label></div></div>
  <div class="card"><div class="line">${ic('copy')}<div><b>משהו לא עובד?</b><small>מעתיקים את הלוג ושולחים</small></div><button class="cta sm" id="s-log">העתקה</button></div></div>
  <div class="card"><div class="line">${MARK.icon(52)}<div><b class="wm">rega</b><small>הפונטים והאייקונים ברישיון פתוח: <bdi dir="ltr">OFL, Apache 2.0, MIT</bdi></small></div></div></div>`);
  FRESH.watch($('sheetc'));$('s-24').onclick=()=>{S.h24=!S.h24;H24=S.h24;setClock(10,8,36);save();$('s-24').setAttribute('aria-pressed',S.h24);NATIVE.tick()};
  $('s-hd').onclick=()=>{EVERY.set(S.hands?null:{f:'tprint'});$('s-hd').setAttribute('aria-pressed',!!S.hands);NATIVE.tick();if(APP.tab==='watch'&&DECK.still)DECK.show()};
  $('s-log').onclick=copyLog;$('s-ub').onclick=UPD.check;$('s-kin').oninput=()=>UPD.key($('s-kin').value.trim());UPD.draw();
  try{const w=await NATIVE.call('watch');$('s-w').textContent=w.name||'לא נמצא שעון';$('s-ws').textContent=w.renews===false?WST.hand:WST[w.state]||w.msg||'';if(w.state!=='ok'||w.renews===false){const c=$('s-w').closest('.card');c.classList.add('go');c.onclick=()=>{NATIVE.tick();HELP(w)}}}catch(e){$('s-w').textContent='לא נמצא שעון';$('s-ws').textContent='כדאי לבדוק שה־Bluetooth פעיל'}}
};
const WST={ok:'מחובר ומוכן',hand:'מחובר. חסר עדכון אחד בשעון, ואחריו הוא מתעדכן לבד',slow:'יש גרסה מהירה הרבה יותר לשעון. לעדכון',old:'יש גרסה חדשה לשעון. איך מעדכנים?',noapp:'עוד לא מותקנת בשעון. איך מתקינים?',none:'השעון לא מחובר לטלפון. מה עושים?'};
// Putting the watch app on the watch from here: the phone finds the watch on the Wi-Fi, takes the six digits it shows and installs.
const HELP=w=>w.state==='none'?LINK.off(w):LINK.open(w);
const LINK={at:{},on:false,busy:false,
 mini(rows,hot){return `<svg class="mw" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="mwc"><circle cx="50" cy="50" r="46"/></clipPath></defs><circle cx="50" cy="50" r="49" fill="#2c2c2e"/><circle cx="50" cy="50" r="46" fill="#000"/><g clip-path="url(#mwc)">${rows.map((r,i)=>{const y=50+(i-hot)*21;return `<rect x="${i===hot?9:14}" y="${y-9}" width="${i===hot?82:72}" height="18" rx="9" fill="${i===hot?'var(--ac)':'#1c1c1e'}"/><text x="50" y="${y+2.700}" text-anchor="middle" font-size="7.400" font-weight="${i===hot?700:500}" fill="${i===hot?'#fff':'#8e8e93'}" direction="ltr">${r}</text>`}).join('')}</g></svg>`},
 step(n,b,t,pic,x=''){return `<div class="card step" id="l-${n}"><div class="stept"><b><i>${n}</i>${b}</b><small>${t}</small>${x}</div>${pic}</div>`},
 off(w){SHEET.open(`<h1>השעון לא מחובר</h1><p class="lead">כשהשעון יתחבר, כל עיצוב נשלח בלחיצה אחת.</p>${this.step(1,'Bluetooth פעיל','בטלפון וגם בשעון','')}${this.step(2,'Galaxy Wearable','פותחים ומוודאים שהשעון מופיע כמחובר','')}<div class="btns"><button class="cta" id="h-r">בדיקה חוזרת</button></div><button class="more" id="h-i">השעון מחובר? להתקנת Rega בו</button>`);$('h-i').onclick=()=>{NATIVE.tick();this.open(w)};
  $('h-r').onclick=async()=>{NATIVE.tick();const n=await NATIVE.call('watch').catch(()=>w);if(n.state==='ok'){SHEET.close();NATIVE.tick('ok');toast('השעון מחובר ומוכן')}else if(n.state!=='none')HELP(n);else toast('השעון עוד לא מחובר')}},
 open(w){this.at={};this.on=true;this.busy=false;this.old=w.state==='old'||w.state==='slow'||w.renews===false;
  SHEET.open(`<h1>${this.old?'עדכון Rega בשעון':'Rega בשעון'}</h1><p class="lead">${w.state==='slow'?'אחרי העדכון עיצובים עוברים ב־Wi-Fi, הרבה יותר מהר, ואפשר לעצור באמצע.':w.renews===false?'פעם אחת אחרונה ביד. אחריה השעון מתעדכן לבד יחד עם הטלפון.':'התקנה אחת, בלי מחשב. אחריה כל עיצוב נשלח בלחיצה, ואפשר לכבות את מצב המפתחים.'}</p><div class="find" id="l-find"><svg viewBox="0 0 100 100" aria-hidden="true">${MARK.ticks(39,48,5)}</svg><div><b></b><small></small></div></div>`+
   this.step(1,'מצב מפתחים','בשעון: הגדרות, אודות השעון, פרטי תוכנה. לוחצים 5 פעמים על גרסת התוכנה',this.mini(['About watch','Software version','×5'],1))+
   this.step(2,'חיבור אלחוטי','הגדרות, אפשרויות למפתחים. מפעילים Wireless debugging ומאשרים. השעון והטלפון באותה רשת Wi-Fi',this.mini(['ADB debugging','Wireless debugging','On'],1))+
   this.step(3,'קוד מהשעון','באותו מסך בוחרים Pair new device ומקלידים כאן את שש הספרות',this.mini(['IP address & Port','Pair new device','123 456'],1),'')+
   `<div class="code" id="l-code"><input id="l-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="קוד הצימוד"><div>${'<span></span>'.repeat(6)}</div></div><p class="err" id="l-err" role="alert" hidden></p>
   <button class="cta" id="l-go" hidden>${this.old?'עדכון בשעון':'התקנה בשעון'}</button>
   <button class="more" id="l-more">השעון לא נמצא? הקלדת כתובת</button><div class="card hot" id="l-hot" hidden><b>דרך שעובדת בכל מקום: הרשת של הטלפון</b><ol><li>מפעילים בטלפון נקודה חמה<button class="mini" id="l-tether">פתיחה</button></li><li>בשעון: הגדרות, חיבורים, Wi-Fi, ומתחברים לטלפון</li><li>חוזרים בשעון ל־Wireless debugging, ושוב Pair new device</li></ol></div>
   <div class="card man" id="l-man" hidden><label>הכתובת שמתחת לקוד<input id="l-p" dir="ltr" inputmode="decimal" placeholder="192.168.1.20:37123"><small id="l-ph"></small></label><label>הכתובת במסך הקודם בשעון, Wireless debugging<input id="l-l" dir="ltr" inputmode="decimal" placeholder="192.168.1.20:41234"><small id="l-lh"></small></label></div>${w.go?'<button class="more" id="l-slow">לא עכשיו, לשלוח בדרך האיטית</button>':''}`,true);if(w.go)$('l-slow').onclick=()=>{SHEET.close();w.go()};
  const inp=$('l-in'),paint=()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,6);[...$('l-code').querySelectorAll('span')].forEach((e,i)=>{e.textContent=inp.value[i]||'';e.classList.toggle('on',document.activeElement===inp&&i===Math.min(5,inp.value.length))})};
  inp.oninput=()=>{paint();NATIVE.tick();this.err();if(inp.value.length===6)this.go()};inp.onfocus=()=>{paint();SHEET.flow(()=>SHEET.aim($('l-code')))};inp.onblur=paint;
  $('l-more').onclick=()=>SHEET.flow(()=>{$('l-man').hidden=false;$('l-more').hidden=true;SHEET.aim($('l-man'))});for(const e of [$('l-p'),$('l-l')]){e.onfocus=()=>SHEET.flow(()=>SHEET.aim(SHEET.row()));
   // number pads have no colon: any mark after the fourth number becomes one
   e.oninput=()=>{const v=e.value.replace(/[^\d.]+/g,':').replace(/^((?:\d+\.){3}\d+)[.:]+/,'$1:');if(v!==e.value)e.value=v;this.hint();this.see()}}$('l-tether').onclick=()=>{NATIVE.tick();NATIVE.call('hotspot').catch(()=>{})};$('l-go').onclick=()=>{NATIVE.tick('pop');this.go(true)};
  const back=()=>{if(!document.hidden&&this.on&&!this.busy)NATIVE.call('linkfind').catch(()=>{})};document.addEventListener('visibilitychange',back); // the phone may have moved to another network meanwhile
  SHEET.done=()=>{this.on=false;document.removeEventListener('visibilitychange',back);NATIVE.call('linkstop').catch(()=>{})};NATIVE.on.link=o=>{this.at=o||{};this.see()};this.see();NATIVE.call('linkfind').catch(()=>{})},
 // an address, or only the digits after its colon when the rest is already known
 typed(id){const v=($(id)?.value||'').trim(),m=v.match(/^((?:\d+\.){3}\d+):(\d{4,5})$/);if(m)return {host:m[1],port:+m[2]};if(!/^\d{4,5}$/.test(v))return null;const o=($(id==='l-p'?'l-l':'l-p')?.value||'').match(/^(?:\d+\.){3}\d+/),host=o?o[0]:(this.at.pair||this.at.link||{}).host;return host?{host,port:+v}:null},
 hint(){for(const [i,h] of [['l-p','l-ph'],['l-l','l-lh']]){const v=$(i).value.trim(),t=this.typed(i);$(h).textContent=!v||v.includes(':')&&t?'':t?`${t.host}:${t.port}`:/^(\d+\.){3}\d+:?\d{0,3}$/.test(v)?'חסרות הספרות שאחרי הנקודתיים':'';$(h).dir=t?'ltr':'rtl'}},
 places(){return {pair:this.typed('l-p')||this.at.pair,link:this.typed('l-l')||this.at.link}},
 say(b,s,c=''){const e=$('l-find');if(!e)return;e.className='find '+c;e.querySelector('b').textContent=b;e.querySelector('small').textContent=s},
 err(m,log){const e=$('l-err');if(!e)return;SHEET.flow(()=>{e.hidden=!m;e.textContent=m||'';if(log){const b=document.createElement('button');b.textContent='העתקת לוג';b.onclick=copyLog;e.append(b)}if(m)SHEET.aim(e)})},
 see(){if(!this.on||this.busy)return;const {pair,link}=this.places(),d=(n,v)=>$('l-'+n).classList.toggle('done',!!v);d(1,link||pair);d(2,link||pair);d(3,false);
  const known=!!(link&&S.linked);$('l-go').hidden=!known||!!pair;$('l-3').hidden=$('l-code').hidden=known&&!pair;
  // the watch is showing its code: only what is needed to type it stays
  const near=!!pair,c=$('sheetc');if(c.classList.contains('near')!==near)SHEET.flow(()=>{c.classList.toggle('near',near);near&&SHEET.aim(SHEET.row()||$('l-code'))});
  if(pair){this.say('השעון מחכה לקוד','מקלידים את שש הספרות שמופיעות בו','ok');if(this.was!=='pair'){NATIVE.tick('ok');if(!SHEET.row())$('l-in').focus({preventScroll:true})}}
  else if(link)this.say('השעון נמצא',known?'הטלפון כבר מוכר לו, אפשר להתקין':'עכשיו בוחרים בו Pair new device','ok');
  else this.say('מחפש את השעון','ברשת ה־Wi-Fi של הטלפון','seek');this.was=pair?'pair':link?'link':''},
 async go(known){if(this.busy)return;const code=known?'':$('l-in').value,{pair,link}=this.places();if(!known&&!pair){this.err('השעון עוד לא מציג קוד. בוחרים בו Pair new device, ומשאירים את המסך פתוח');return}
  this.busy=true;this.err();$('l-in').blur();$('l-in').disabled=true;$('l-go').disabled=true;const T=[...$('l-find').querySelectorAll('svg path')],fill=v=>T.forEach((t,i)=>t.classList.toggle('on',i<v*T.length));
  SHEET.flow(()=>{$('sheetc').scrollTop=0});this.say(known?'מתחבר לשעון':'מצמיד את הטלפון לשעון','כמה שניות','run');
  NATIVE.on.linkstep=k=>{if(!known){S.linked=true;save();NATIVE.tick('ok');$('l-3')&&$('l-3').classList.add('done')}this.say('מתקין בשעון','להשאיר אותו קרוב ועל המסך','run')};NATIVE.on.linkp=v=>{fill(v*.9);if(v>=1)this.say('עוד רגע','השעון מסיים את ההתקנה','run')};
  try{const r=await NATIVE.call('linkinstall',{code,pair,link}),fine=r&&r.ready===false?'הותקנה. הטלפון עוד מחכה לסימן ממנה':'הכול מוכן. אפשר לשלוח עיצוב';fill(1);NATIVE.tick('ok');this.say('Rega בשעון',fine,'fine');[1,2,3].forEach(n=>$('l-'+n)&&$('l-'+n).classList.add('done'));setTimeout(()=>{if(this.on)SHEET.close();toast(r&&r.ready===false?'Rega הותקנה בשעון. אם שליחה לא עובדת, פותחים אותה בו פעם אחת':'הכול מוכן. אפשר לשלוח עיצוב לשעון')},1900)}
  catch(e){this.busy=false;fill(0);NATIVE.tick('err');if(e.why==='unpaired'){S.linked=false;save()}if($('l-in')){$('l-in').disabled=false;$('l-go').disabled=false;$('l-in').value='';$('l-in').oninput&&[...$('l-code').querySelectorAll('span')].forEach(x=>x.textContent='')}if(e.why==='where'){S.linked=true;save();$('l-more')&&$('l-more').click()}this.see();if(!e.said)fault('link',e);if($('l-hot'))$('l-hot').hidden=!(e.why==='apart'||e.why==='reach');this.err(e.said?e.message:'ההתקנה בשעון לא הצליחה. אפשר לנסות שוב',!e.said||e.log)}}};
const UPD={st:null,p:0,need:false,async key(k){if(!/^(github_pat_\w{60,}|ghp_\w{30,})$/.test(k))return;$('s-kin').blur();await NATIVE.call('updkey',{key:k});UPD.need=false;UPD.st=null;UPD.check()},async check(){const b=$('s-ub');if(UPD.st==='ready'){UPD.st='load';UPD.draw();UPD.msg='';try{await NATIVE.call('install')}catch(e){UPD.st='ready';UPD.msg=e.message;UPD.draw()}return}b.disabled=true;try{const u=await NATIVE.call('update');UPD.st=u.latest?'ready':'same';UPD.v=u.version;UPD.msg='';UPD.need=false}catch(e){UPD.st='err';UPD.msg=e.message;UPD.need=e.why==='key'}b.disabled=false;UPD.draw()},
 draw(){if(!$('s-u'))return;const s=UPD.st;$('s-u').textContent=s==='ready'||s==='load'?`גרסה ${UPD.v} מוכנה`:s==='same'?'הכול מעודכן':s==='err'?'הבדיקה לא הצליחה':'בדיקת עדכונים';$('s-us').textContent=s==='load'?'מוריד ומתקין':s==='err'?UPD.msg||'אין חיבור לאינטרנט':s==='ready'&&UPD.msg||`מותקנת גרסה ${ENV.version}`;$('s-ub').textContent=s==='ready'?'התקנה':s==='load'?Math.round(UPD.p*100)+'%':'בדיקה';$('s-ub').disabled=s==='load';$('s-ubar').hidden=s!=='load';if($('s-key'))$('s-key').hidden=!UPD.need;$('s-ubar').firstChild.style.setProperty('--v',UPD.p)}};
// A new version shows itself: over whatever stands there, but never in the middle of editing or sending, and each version once in half a day.
const NEWS={t:-1e9,wait:0,
 async look(asked){const now=performance.now();if(UPD.st==='load'||!asked&&now-this.t<18e5)return;this.t=now;let u;try{u=await NATIVE.call('news',{asked:!!asked})}catch(e){if(asked)toast(e.message);return}
  if(!u||!u.latest)return;const l=S.later;if(!asked&&l&&l.v===u.version&&Date.now()-l.t<432e5)return;this.show(u,asked)},
 show(u,asked){clearTimeout(this.wait);if(document.hidden||APP.turning||!asked&&(SHEET.on||ED.on||WRK.on||WHEEL.on||SEND.busy)){this.wait=setTimeout(()=>this.show(u,asked),1500);return}
  if(SHEET.on)SHEET.close();UPD.st='ready';UPD.v=u.version;UPD.msg='';S.later={v:u.version,t:Date.now()};save();NATIVE.call('newsseen').catch(()=>{});NATIVE.tick('pop');
  SHEET.open(`<div class="news">${MARK.icon(84)}<h1 id="s-u"></h1><p class="lead" id="s-us"></p><div class="bar" id="s-ubar" hidden><i></i></div><div class="btns"><button class="cta" id="s-ub"></button></div><button class="more" id="n-no">אחר כך</button></div>`);$('s-ub').onclick=()=>{NATIVE.tick();UPD.check()};$('n-no').onclick=()=>{NATIVE.tick();SHEET.close()};UPD.draw()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)NEWS.look()});
NATIVE.on.dl=p=>{UPD.p=p;UPD.draw()};
$('b-set').onclick=()=>{NATIVE.tick();SETS.open()};
$('sheetc').addEventListener('click',e=>{const b=e.target.closest('[data-i],[data-cat],[data-way]');if(!b)return;if(b.dataset.way){$('sheetc').querySelectorAll('[data-way]').forEach(x=>x.setAttribute('aria-pressed',x===b));NAV.set(b.dataset.way);return}NATIVE.tick();SHEET.close();b.dataset.cat?NAV.go(b.dataset.cat):DECK.fly(+b.dataset.i)});

/* ---------- send ---------- */
const SEND={busy:false,p(v,c){const e=$('prog');if(!e.firstChild)e.innerHTML=`<g class="tk">${MARK.ticks(47.6,50.4,1.2)}</g>`;[...e.firstChild.children].forEach((t,i)=>t.classList.toggle('on',i<v*60));e.style.setProperty('--pc',c||'var(--ac)')},
 txt:null,halt:null,told:false,
 // while a design is on its way the button says how far it got, and a tap on it calls the whole thing off
 say(t,stop){this.txt=t&&[t,stop];sendLabel()},
 async go(btn,item,f){if(APP.tab==='widget'){if(this.busy)return;if(ED.on)item=item||ED.item;return WIDGET.pin(btn,item,f)}if(this.busy){if(this.halt&&performance.now()-this.t0>450)this.halt();return}
  this.busy=true;this.t0=performance.now();const w=await NATIVE.call('watch').catch(()=>({state:'ok'}));if(w.state==='none'||w.state==='noapp'){this.busy=false;NATIVE.tick('err');HELP(w);return}
  if(w.state==='slow'&&!this.told){this.told=true;this.busy=false;NATIVE.tick();HELP({...w,go:()=>this.go(btn,item,f)});return}
  $('hold').classList.add('sending');this.p(.02);NATIVE.tick('pop');const halt={on:false},stop=new Promise((_,j)=>{this.halt=()=>{halt.on=true;this.halt=null;NATIVE.call('stop').catch(()=>{});j({why:'stop'})}});this.say('0%',true);let rest=1500;
  try{const r=await Promise.race([pushFace(f,item,v=>{if(halt.on)return;this.p(v);this.say(Math.round(v*100)+'%',true)},halt),stop]);this.halt=null;this.p(1,'#30d158');this.say(r&&r.unsaid?'הועבר':'על השעון');NATIVE.tick('ok');if(!DECK.live.asleep&&DECK.live.el.isConnected)DECK.live.run('wake');toast(...r&&r.unsaid?['העיצוב עבר לשעון, אבל השעון לא ענה אם החליף. אם הוא לא מוצג, שולחים שוב',5200]:['השעון החדש על היד']);(f.d==='shop'||DIGI.is(f.d)?WORKS.sent(item,f).then(m=>{if(WRK.on&&!WRK.m)WRK.m=m}):BOOK.sent(f)).then(()=>APP.refresh()).catch(x=>fault('sent',x))}
  catch(e){this.halt=null;if(e.why==='stop'){rest=800;this.p(0);this.say('נעצר');NATIVE.tick()}else{this.p(1,'#ff453a');NATIVE.tick('err');this.say('לא הצליח');if(w.state==='old')HELP(w);else oops(e,'העיצוב לא הגיע לשעון. אפשר לנסות שוב')}}
  setTimeout(()=>{$('hold').classList.remove('sending');this.busy=false;this.say(null);this.p(0)},rest)}};
sendLabel();
for(const t of ['pointerdown','touchstart','keydown'])addEventListener(t,e=>AHEAD.touch(e),{capture:true,passive:true});document.addEventListener('visibilitychange',()=>{document.hidden&&AHEAD.touch()});
setInterval(()=>{if(APP.tab==='widget')return;if(WRK.on){if(WRK.w.l.length)AHEAD.look(WRK.f);return}if(ED.on){AHEAD.look(ED.face);return}const it=DECK.items&&DECK.items[DECK.to];if(it&&!it.isNew&&it.face)AHEAD.look(it.face)},700);
$('b-send').onclick=()=>{const it=DECK.land();if(!DECK.live.el.isConnected)DECK.go();SEND.go($('b-send'),it,clone(it.face))};
// one that is on the home screen already is not placed again: the change goes to it
$('e-send').onclick=()=>WRK.on?WRK.w.l.length&&SEND.go($('e-send'),WRK.m?{work:WRK.m,name:WRK.m.n}:{name:'הסדנה'},clone(WRK.f)):APP.tab==='widget'&&ED.item.mine&&ED.item.mine.on?ED.close():SEND.go($('e-send'),ED.item,clone(ED.face));

/* ---------- start ---------- */
const ENV={version:'1.0.0',name:'Rega'};
// The dial of the logo opens until it becomes the rim of the first watch.
const INTRO=()=>{const e=$('intro'),r=APP.D*1.13,y=parseFloat($('hold').style.getPropertyValue('--sy'))||innerHeight/2;if(matchMedia('(prefers-reduced-motion:reduce)').matches){e.remove();return}
 e.innerHTML=MARK.svg();const s=e.firstChild;s.style.cssText=`width:${r}px;height:${r}px`;const k=Math.min(1,200/r),d=innerHeight/2-y;s.style.top=y-r/2+'px';
 document.body.classList.add('intro');s.animate([{transform:`translateY(${d}px) scale(${k})`},{transform:`translateY(${d*.96}px) scale(${k*1.04})`,offset:.22},{transform:'none'}],{duration:980,easing:'cubic-bezier(.3,.9,.25,1)',fill:'both'});
 s.querySelector('.hd').animate([{transform:'rotate(42deg)',opacity:1},{transform:'rotate(402deg)',opacity:1,offset:.8},{transform:'rotate(420deg)',opacity:0}],{duration:900,easing:'cubic-bezier(.5,0,.15,1)',fill:'both'});
 setTimeout(()=>document.body.classList.remove('intro'),330);e.animate([{opacity:1},{opacity:1,offset:.7},{opacity:0}],{duration:1250,fill:'both'}).onfinish=()=>e.remove()};
// a widget on the home screen was touched: its design opens here
window.goOpen=v=>{if(v==='update'){NEWS.look(true);return}const key=v.split(':')[1];const at=()=>{if(!APP.turning&&(HALL.on||HALL.one)){if(!HALL.one||APP.cur.key!==key)HALL.mine(key)||HALL.sync().then(()=>HALL.mine(key))}else setTimeout(at,60)};SHEET.on&&SHEET.close();if(ED.on||WRK.on)return;APP.setTab('widget');if(key)at()};
window.goBack=()=>{if(WHEEL.on){WHEEL.close();return true}if(SHEET.on){SHEET.close();return true}if(WRK.on){WRK.close();return true}if(ED.on){if(ED.sel){ED.sel=null;ED.over();ED.pane()}else ED.close();return true}if(HALL.one){HALL.close();return true}if(APP.tab!=='watch'){APP.setTab('watch');return true}return false};
(async()=>{setClock(10,8,36);try{Object.assign(ENV,await NATIVE.call('init'))}catch(e){}if(S.h24===null)S.h24=ENV.h24!==false;H24=S.h24;setClock(10,8,36);if(ENV.st!==undefined){document.documentElement.style.setProperty('--st',ENV.st+'px');document.documentElement.style.setProperty('--sb',ENV.sb+'px')}
 FRESH.start();APP.layout();INTRO();BOOK.move();APP.reload(S.at.watch||'papercutround',S.row.watch);if(location.hash.startsWith('#widget')||location.hash==='#update')goOpen(location.hash.slice(1));else setTimeout(()=>NEWS.look(),5000);document.body.classList.add('ready');document.title='ready';NATIVE.call('ready');
 addEventListener('resize',()=>{APP.layout();WHEEL.close();if(HALL.on)HALL.measure();else{DECK.load(DECK.rows,DECK.row,DECK.to);if(ED.on)ED.apply();if(WRK.on)WRK.draw()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ED.on&&!WRK.on&&!HALL.on&&DECK.live.el.isConnected)DECK.live.run('wake')});
 TYPE.again=()=>{const L=DECK.live;if(L.el.isConnected&&L.f){L.dirty=true;if(!L.anim)L.paint(null,L.asleep?0:1)}if(ED.on)ED.pane(true)};TYPE.all()})();
