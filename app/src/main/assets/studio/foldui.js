// The contents of a folder widget, in the editor: what is inside, in which order, at which hours and behind which lock.
const FOLDT=['fold','תוכן','widget'];
const HOURN=['בוקר','צהריים','ערב'];
const FUI={
 face:()=>ED.face,
 // one change to the folder is one step back
 edit(fn){const f=ED.face,q=clone(f.fold||{});if(fn(q)===false)return;for(const k in q)if(q[k]===undefined||q[k]===0||k==='not'&&!q.not.length)delete q[k];f.fold=q;ED.apply();ED.commit();ED.pane(true);FOLD.show()},
 // the list under the finger: of this part of the day, or of the folder. One that nobody touched begins as what it already shows
 list:q=>q.hours?q.hours[FOLD.part].l:q.l||(FOLD.apps&&FOLD.raw({})||[]).map(FUI.bare),
 bare:({t,v,n,g})=>({t,v,n,...g?{g}:{}}),
 put(q,l){if(q.hours)q.hours[FOLD.part].l=l;else q.l=l},
 // a picture for a tile: the app's own icon, or the sign on its colour
 pic(x){if(x.t==='app')return ZONES.icon('app:'+x.v+'|'+x.n);const s=x.g&&FSIGNS[x.g];return `<span class="aic" style="background:${FTINT[x.t]}">${s?`<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`:esc(FOLD.letter(x))}</span>`},
 kinds(){const n={};for(const a of FOLD.apps||[])if(a.k)n[a.k]=(n[a.k]||0)+1;return Object.entries(FKINDS).filter(([k])=>n[k]).map(([k,t])=>[k,t,n[k]])},
 tap(d){const f=ED.face,q=f.fold||{};NATIVE.tick();if(d.fi!==undefined){this.item(+d.fi);return}const [k,v]=d.fd.split(':');
  if(k==='name')this.name();else if(k==='add')this.add();else if(k==='back')this.edit(q=>{q.not=[]});
  else if(k==='by'){FOLD.part=null;this.edit(q=>{if(v!=='hand')delete q.hours;q.by=v==='hand'?undefined:v==='new'?'new':'kind:'+((this.kinds()[0]||['social'])[0]);q.not=[]})}
  else if(k==='kind')this.edit(q=>{q.by='kind:'+v;q.not=[]});
  else if(k==='part'){FOLD.part=+v;ED.apply();ED.pane(true);FOLD.show()}
  else if(k==='h')this.edit(q=>{const p=q.hours,i=FOLD.part,h=p[i].h+ +v,lo=i?p[i-1].h+1:0,hi=i<2?p[i+1].h-1:23;if(h<lo||h>hi)return false;p[i].h=h});
  else if(k==='hours'){const on=!q.hours,l=on?this.list(q):0;FOLD.part=null;this.edit(q=>{q.hours=on?[6,12,18].map(h=>({h,l:clone(l)})):undefined});}
  else if(k==='learn')this.edit(q=>{q.learn=q.learn?0:1});
  else if(k==='lock')(q.lock?Promise.resolve({ok:true}):NATIVE.call('canlock').catch(()=>({}))).then(r=>r.ok?this.edit(q=>{q.lock=q.lock?0:1}):toast('קודם צריך להגדיר נעילת מסך בטלפון',3200))},
 name(){const q=ED.face.fold||{};SHEET.open(`<h1>שם לתיקייה</h1><div class="card man"><label>מה כתוב עליה<input id="fo-n" maxlength="18" dir="auto" autocomplete="off" value="${esc(q.n||'')}" placeholder="${esc((FOLD.q=q,FOLD.name(true)))}"></label></div><div class="btns"><button class="cta" id="fo-ok">סיום</button></div>`);
  const i=$('fo-n'),ok=()=>{const t=i.value.trim();SHEET.close();if(t!==(q.n||''))this.edit(q=>{q.n=t||undefined})};i.focus();i.select();$('fo-ok').onclick=()=>{NATIVE.tick('pop');ok()};i.onkeydown=e=>{if(e.key==='Enter')ok()}},
 // one thing that is inside
 item(i){const q=ED.face.fold||{},x=FOLD.items()[i];if(!x)return;const auto=!!q.by,own=x.t!=='app';
  SHEET.open(`<div class="phead fo">${this.pic(x)}<b>${esc(x.n)}</b></div>${own?`<div class="card man"><label>שם<input id="fo-n" maxlength="24" dir="auto" autocomplete="off" value="${esc(x.n)}"></label></div>${this.signs(x)}`:''}<div class="btns">${own?'<button class="cta" id="fo-ok">סיום</button>':''}<button class="cta alt" id="fo-rm">${auto?'הסתרה מהתיקייה':'הסרה מהתיקייה'}</button></div>`);
  $('fo-rm').onclick=()=>{NATIVE.tick('pop');SHEET.close();this.edit(q=>{if(auto)q.not=[...q.not||[],x.id];else this.put(q,this.list(q).filter((_,k)=>k!==i))})};
  if(own){this.signed(x);$('fo-ok').onclick=()=>{NATIVE.tick('pop');const n=$('fo-n').value.trim()||x.n;SHEET.close();this.edit(q=>{const l=this.list(q);l[i]=this.bare({...x,n});this.put(q,l)})}}},
 // the sign a site, a person or a place carries: its first letter, or one of a few
 signs:x=>`<h2>סימן</h2><div class="sws fsg" id="fo-g">${['',...Object.keys(FSIGNS)].map(k=>`<button class="sw" data-g="${k}" ${press((x.g||'')===k)} aria-label="${k?'סימן':'האות הראשונה'}">${k?`<svg viewBox="0 0 24 24" aria-hidden="true">${FSIGNS[k]}</svg>`:`<b>${esc(FOLD.letter(x))}</b>`}</button>`).join('')}</div>`,
 signed(x){$('fo-g').onclick=e=>{const b=e.target.closest('button');if(!b)return;NATIVE.tick();x.g=b.dataset.g||undefined;[...$('fo-g').children].forEach(c=>c.setAttribute('aria-pressed',c===b))}},
 /* ---- adding ---- */
 has:x=>FUI.list(ED.face.fold||{}).some(y=>FOLD.id(y)===FOLD.id(x)),
 push(x){this.edit(q=>{this.put(q,[...this.list(q),this.bare(x)])})},
 add(k='app'){SHEET.open(`<div class="phead"><b>מה להוסיף</b><button class="ib" id="fo-x" aria-label="סיום">${ic('check')}</button></div><div class="seg" id="fo-s">${[['app','אפליקציה'],['tel','איש קשר'],['url','אתר'],['geo','ניווט']].map(([v,n])=>`<button data-v="${v}">${n}</button>`).join('')}</div><div id="fo-b"></div>`,true);
  $('fo-x').onclick=()=>{NATIVE.tick();SHEET.close()};const go=v=>{[...$('fo-s').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));this['add_'+v]($('fo-b'))};$('fo-s').onclick=e=>{const b=e.target.closest('button');if(b){NATIVE.tick();go(b.dataset.v)}};go(k)},
 // apps stay open for one touch after another; a second touch takes one back out
 async add_app(b){b.innerHTML='<label class="find2"><input id="fo-q" type="search" placeholder="חיפוש" autocomplete="off"></label><div class="g4 acts" id="fo-l"></div>';const apps=await ZONES.load();if(!SHEET.on||!$('fo-l'))return;
  const draw=()=>{const s=$('fo-q').value.trim().toLowerCase();$('fo-l').innerHTML=apps.filter(a=>!s||a.n.toLowerCase().includes(s)).map(a=>`<button class="tile act" data-p="${esc(a.p)}" ${press(this.has(FOLD.app(a)))}>${ZONES.icon('app:'+a.p+'|'+a.n)}<span>${esc(a.n)}</span></button>`).join('')||'<p class="hint">לא נמצאה אפליקציה בשם הזה</p>'};draw();$('fo-q').oninput=draw;
  $('fo-l').onclick=e=>{const t=e.target.closest('[data-p]');if(!t)return;const x=FOLD.app(apps.find(a=>a.p===t.dataset.p)),on=this.has(x);NATIVE.tick(on?'tick':'pop');if(on)this.edit(q=>{this.put(q,this.list(q).filter(y=>FOLD.id(y)!==FOLD.id(x)))});else this.push(x);t.setAttribute('aria-pressed',!on)}},
 add_tel(b){b.innerHTML=`<p class="hint">רק מי שבוחרים מגיע לתיקייה. לאפליקציה אין גישה לשאר אנשי הקשר.</p><button class="cta wide" id="fo-c">בחירה מאנשי הקשר</button><div id="fo-w"></div>`;
  $('fo-c').onclick=async()=>{NATIVE.tick('pop');const r=await NATIVE.call('contact').catch(()=>({}));if(!r.v||!$('fo-w'))return;const x={t:'tel',v:r.v.replace(/[^\d+*#]/g,''),n:(r.n||r.v).trim()};
   $('fo-w').innerHTML=`<h2>מה קורה בנגיעה על ${esc(x.n)}</h2><div class="g3 acts">${[['tel','שיחה','phone'],['sms','הודעה','message'],['wa','WhatsApp','message']].map(([t,n,g])=>`<button class="tile act" data-t="${t}"><span class="aic" style="background:${FTINT[t]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.r[g][0]}</svg></span><span>${n}</span></button>`).join('')}</div>`;
   $('fo-w').onclick=e=>{const t=e.target.closest('[data-t]');if(!t)return;NATIVE.tick('pop');this.done({...x,t:t.dataset.t})}}},
 // people write WhatsApp numbers as they dial them; the link wants the country
 done(x){if(this.has(x)){toast('זה כבר בתיקייה');return}this.push(x);SHEET.close();toast(`${x.n} בתיקייה`)},
 form(b,k,rows,make){const x={t:k,v:'',n:''};b.innerHTML=`<div class="card man">${rows}</div>${this.signs(x)}<div class="btns"><button class="cta" id="fo-ok">הוספה</button></div>`;this.signed(x);const L=()=>{x.n=$('fo-n').value.trim();const l=$('fo-g').querySelector('b');if(l)l.textContent=FOLD.letter({n:x.n||make(x,$('fo-v').value.trim()).n||'?'})};$('fo-n').oninput=$('fo-v').oninput=L;
  $('fo-ok').onclick=()=>{const y=make(x,$('fo-v').value.trim());if(!y.v){toast(y.why);$('fo-v').focus();return}NATIVE.tick('pop');this.done(y)}},
 add_url(b){this.form(b,'url','<label>כתובת<input id="fo-v" dir="ltr" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="example.com"></label><label>שם<input id="fo-n" maxlength="24" dir="auto" autocomplete="off"></label>',(x,s)=>{const v=/^https?:\/\//i.test(s)?s:'https://'+s;let u=null;try{u=new URL(v)}catch(e){}const ok=u&&/^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname);return {...x,v:ok?u.href:'',n:x.n||(ok?u.hostname.replace(/^www\./,'').split('.')[0]:''),why:'הכתובת לא נראית כמו אתר'}})},
 add_geo(b){this.form(b,'geo','<label>כתובת או שם של מקום<input id="fo-v" dir="auto" autocomplete="off" placeholder="הרצל 10, תל אביב"></label><label>שם<input id="fo-n" maxlength="24" dir="auto" autocomplete="off" placeholder="הבית"></label>',(x,s)=>{const n=x.n||s.split(',')[0].slice(0,24);return {...x,v:s,n,g:x.g||(/בית|home/i.test(n)?'home':/עבודה|משרד|work|office/i.test(n)?'work':undefined),why:'חסרה כתובת'}})}};
PANES.fold=f=>{const q=f.fold||{};if(q.hours&&FOLD.part===null){const p=FOLD.now(q);FOLD.part=q.hours.indexOf(p)}FOLD.q=q;const by=!q.by?'hand':q.by==='new'?'new':'kind',l=FOLD.items(),real=!!FOLD.apps||!!(q.l||q.hours),tog=(k,on,n,s)=>`<button class="tog" data-fd="${k}" ${press(on)}><span>${n}<small>${s}</small></span><i></i></button>`,hm=h=>h+':00';
 return `<div class="seg">${[['hand','בחירה שלי'],['kind','לפי סוג'],['new','חדשות']].map(([k,n])=>`<button data-fd="by:${k}" ${press(by===k)}>${n}</button>`).join('')}</div>
 ${by==='kind'?`<div class="chips">${FUI.kinds().map(([k,n,c])=>`<button data-fd="kind:${k}" ${press(q.by==='kind:'+k)}>${n}<small>${c}</small></button>`).join('')}</div>`:''}
 ${q.hours?`<div class="seg sm">${HOURN.map((n,i)=>`<button data-fd="part:${i}" ${press(FOLD.part===i)}>${n}</button>`).join('')}</div><div class="step"><span>החל משעה</span><button class="ib" data-fd="h:-1" aria-label="שעה אחת קודם">−</button><b>${hm(q.hours[FOLD.part].h)}</b><button class="ib" data-fd="h:1" aria-label="שעה אחת אחר כך">+</button></div>`:''}
 <div class="g4 acts" id="fo-in">${real?l.map((x,i)=>`<button class="tile act" data-fi="${i}">${FUI.pic(x)}<span>${esc(x.n)}</span></button>`).join(''):''}${by==='hand'&&real?`<button class="tile act add" data-fd="add"><span class="aic none">${ic('plus')}</span><span>הוספה</span></button>`:''}</div>
 ${!real?'<p class="hint">טוען את האפליקציות</p>':by==='hand'?(l.length>1?'<p class="hint">לחיצה ארוכה וגרירה משנות את הסדר.</p>':''):by==='new'?'<p class="hint">מה שהותקן לאחרונה נכנס לכאן לבד.</p>':'<p class="hint">אפליקציה חדשה מהסוג הזה תיכנס לכאן לבד.</p>'}${q.not&&q.not.length?`<button class="more" data-fd="back">להחזיר את מה שהוסתר (${q.not.length})</button>`:''}
 <h2>איך היא מתנהגת</h2>${tog('learn',q.learn,'סדר לומד','מה שנפתח מהתיקייה הרבה עולה לראש')}${by==='hand'?tog('hours',q.hours,'תוכן לפי שעה','תיקייה אחרת בבוקר, בצהריים ובערב'):''}${tog('lock',q.lock,'נעילה','טביעת אצבע או קוד לפני שרואים מה בפנים')}
 <button class="card zone" data-fd="name"><span><b>שם</b><small>${esc(FOLD.name(true))}</small></span>${ic('chev')}</button>`};
// draws what is on the screen again once the phone has told what it has
FOLD.show=()=>{const f=ED.on?ED.face:DECK.live.f;return FOLD.stir(f).then(n=>{if(!n)return;const L=DECK.live;if(L.f&&BY[L.f.d].fold&&L.el.isConnected)L.paint(null,L.asleep?0:1);if(ED.on&&ED.tab==='fold'&&!FUI.drag)ED.pane(true)}).catch(e=>fault('folder',e))};
// A long press lifts one of them, and the others make room as it moves
{const p=$('pane');let t=0,d=null;const cards=()=>[...$('fo-in').querySelectorAll('[data-fi]')],drop=ok=>{clearTimeout(t);const g=d;d=FUI.drag=null;if(!g||!g.up)return;g.el.classList.remove('up');g.el.style.transform='';const l=cards().map(e=>+e.dataset.fi);if(ok&&l.some((v,i)=>v!==i)){NATIVE.tick('pop');FUI.edit(q=>{const a=FUI.list(q);FUI.put(q,l.map(i=>a[i]))})}else ED.pane(true)};
 p.addEventListener('pointerdown',e=>{const b=e.target.closest('#fo-in [data-fi]'),q=ED.face&&ED.face.fold||{};if(!b||q.by||cards().length<2)return;d={el:b,id:e.pointerId,x:e.clientX,y:e.clientY};t=setTimeout(()=>{if(!d)return;d.up=FUI.drag=true;const r=b.getBoundingClientRect();d.ox=d.x-r.left;d.oy=d.y-r.top;b.classList.add('up');NATIVE.tick('pop')},300)});
 p.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;if(!d.up){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){clearTimeout(t);d=null}return}d.x=e.clientX;d.y=e.clientY;const all=cards(),i=all.indexOf(d.el),j=all.findIndex(c=>{if(c===d.el)return false;const r=c.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom});
  if(j>=0){const was=all.map(c=>c.getBoundingClientRect());(j>i?all[j].after(d.el):all[j].before(d.el));all.forEach((c,k)=>{if(c===d.el)return;const r=c.getBoundingClientRect(),x=was[k].left-r.left,y=was[k].top-r.top;if(x||y)c.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})});NATIVE.tick()}
  d.el.style.transform='';const r=d.el.getBoundingClientRect();d.el.style.transform=`translate(${e.clientX-d.ox-r.left}px,${e.clientY-d.oy-r.top}px) scale(1.08)`});
 p.addEventListener('touchmove',e=>{if(d&&d.up)e.preventDefault()},{passive:false});
 // the click that ends a move is not a touch on what was moved
 p.addEventListener('click',e=>{if(FUI.moved){FUI.moved=false;e.stopImmediatePropagation();e.preventDefault()}},true);
 p.addEventListener('pointerup',()=>{if(d&&d.up){FUI.moved=true;setTimeout(()=>{FUI.moved=false},60)}drop(true)});p.addEventListener('pointercancel',()=>drop(false));p.addEventListener('contextmenu',e=>{if(e.target.closest('#fo-in'))e.preventDefault()})}
