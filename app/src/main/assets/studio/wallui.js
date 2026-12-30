// The wallpapers in the studio: a page with all of them, one of them on the whole screen, and its editor. The home screen and the lock screen
// are chosen apart, each with a clock of its own inside the picture. The phone has a clock on its lock screen too, and no app can take it away: hide() tells how.
// A lock screen without our clock can also be a picture alone, which the phone takes without asking.
const WALLC={mine:['#e4572e','#ffffff'],mount:['#33526e','#ffffff'],sand:['#d9642a','#2a0f00'],space:['#141b38','#ffffff'],alive:['#4f7d4a','#ffffff'],town:['#4a4668','#ffffff'],drawn:['#c56b9a','#2c0719']};
const WALLP={on:false,rows:[['mine','התמונות שלך',[['my','']]],...WALLS].map(([k,n,l])=>({k:'g-'+k,n,b:WALLC[k][0],f:WALLC[k][1],items:l.map(x=>({shape:'square',name:x[1]})),cover:`walls/g-${k}.webp`,make:false,lx:false})),row:-1,tops:[],home:null,lock:null,
 /* ---- the page ---- */
 card(id){const w=WALL.by[id],o=WALL.of(id);return `<button class="wq" data-w="${id}" aria-label="${esc(w.n)}">${WALL.html(o)}${w.sky?`<span class="wq-d">${Object.keys(w.sky).map(v=>`<i style="background:${this.dot(id,v)}"${v===o.v?' class="on"':''}></i>`).join('')}</span>`:''}</button>`},
 // a drawn one by its colours: the sky and what stands before it
 dot(id,v){const [a,b]=WALLF[id+'_'+v].d;return `linear-gradient(180deg,${a} 52%,${b} 52.5%)`},
 mini(){const e=$('walls').querySelector('.wnow');if(!e)return;e.innerHTML=[['home','מסך הבית'],['lock','מסך הנעילה']].map(([m,n])=>{const o=this[m]||m==='lock'&&this.both&&this.home&&{...this.home,clock:0};return `<button class="wq-n" data-now="${m}"><span class="wq${o?'':' none'}">${o?WALL.html(o)+(m==='lock'&&(!o.clock||o===this.home)?this.hour(o):''):ic('plus')}</span><b>${n}</b><small>${o?esc(WALL.by[o.id].n):'עוד לא נבחר'}</small></button>`}).join('')},
 // the phone's own clock, as it stands on the lock screen
 hour(o){const d=new Date(),h=S.h24!==false?d.getHours():(d.getHours()+11)%12+1;return `<span class="wq-h${o&&o.sky>168&&!o.day?' dk':''}"><small>${esc(WALL.say(d))}</small><b>${h}:${String(d.getMinutes()).padStart(2,'0')}</b></span>`},
 build(){const h=$('walls'),y=h.scrollTop;h.innerHTML=`<div class="wnow"></div><div class="wlast">${WLAST.html()}</div>`+MYPIC.sect()+WALLS.map(([k,n,l])=>`<section data-k="g-${k}"><h2>${n}</h2><div class="wgrid">${l.map(x=>this.card(x[0])).join('')}</div></section>`).join('');this.mini();h.scrollTop=y;this.measure()},
 redo(id){const e=$('walls').querySelector(`.wq[data-w="${id}"]`);if(e)e.outerHTML=this.card(id)},
 measure(){this.tops=[...$('walls').querySelectorAll('section')].map(s=>s.offsetTop);this.head(true)},
 get pad(){return parseFloat(getComputedStyle($('walls')).paddingTop)-52},
 head(quiet){const y=$('walls').scrollTop+this.pad+20;let r=-1;this.tops.forEach((t,i)=>{if(t<=y)r=i});if(!quiet&&r===this.row)return;const d=r>this.row?1:-1;this.row=r;if(this.on)APP.head(r<0?{n:'רקעים'}:this.rows[r],quiet?0:d);NAV.mark()},
 go(k){const i=typeof k==='number'?k:this.rows.findIndex(c=>c.k===k);if(i<0)return;const h=$('walls'),d=i>this.row?1:-1;h.scrollTop=this.tops[i]-this.pad+2;this.head();h.animate([{opacity:.2,transform:`translateY(${d*34}px)`},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})},
 async show(){this.on=true;if(!this.kept){this.kept=true;MYPIC.keep()}document.body.dataset.hall=1;FRESH.see('s:walls');await WALL.ready();if(!this.on)return;this.row=-1;this.build();this.beat();this.sync()},
 hide(){this.on=false;clearTimeout(this.t);WV.on&&WV.close(true)},
 // the clocks in the pictures are right, always
 beat(){clearTimeout(this.t);this.t=setTimeout(()=>{if(!this.on)return;if(!document.hidden)this.tick();this.beat()},60020-Date.now()%60000)},
 tick(){const d=new Date();$('walls').querySelectorAll('.wq[data-w]').forEach(e=>WALL.tune(e,WALL.of(e.dataset.w),{d}));$('walls').querySelectorAll('.wq[data-l]').forEach(e=>WLAST.l[e.dataset.l]&&WALL.tune(e,WLAST.l[e.dataset.l],{d}));this.mini();WV.on&&WV.tick()},
 /* ---- what the phone wears now ---- */
 async sync(){const r=await NATIVE.call('wall').catch(()=>null);if(!r)return;const w=S.wall||={},was=this.home;await WALL.ready();if(r.on&&!w.home){w.home=WALL.fresh('cliff');save()}this.home=r.on?w.home:null;this.live=r.on&&!!r.both;this.lock=this.live&&w.live?w.lock:r.lock&&r.lock===w.lockId?w.lock:null;this.both=!this.lock&&this.live&&!!this.home;const a=this.wait;if(a&&this.home){this.wait=null;if(a==='home')toast('זה הרקע של מסך הבית עכשיו');else if(this.live)WV.shown();else WV.missed()}if(this.on)this.mini();WV.on&&WV.foot();this.ease()},
 // what is on the phone with a clock in a font that was pulled gets the natural one, by itself and once
 async ease(){for(const m of ['home','lock']){const o=this[m];if(!o||!o.clock||!PULLED[o.f]||this.eased)continue;try{if(await this.put(WALL.natural(clone(o)),m)==='ask')this.eased=true}catch(e){this.eased=true;fault('wall',e)}}},
 shut:()=>Object.assign(new Error('הטלפון לא פתח את בחירת הרקע. אפשר גם דרך ההגדרות שלו: רקע, רקעים חיים, Rega'),{said:true}),
 async put(o,mode,how){const w=S.wall||={};if(mode==='lock'){const go=how=>NATIVE.call('walllock',{how,spec:WALL.spec(o)}),mine=live=>{w.lock=clone(o);w.live=live;save();this.lock=w.lock;this.both=false};
   if(how==='ask'){if(!this.home){w.home=clone(o);save()}const r=await go('ask');if(!r.asked)throw this.shut();w.lock=clone(o);w.live=true;save();this.wait='lock'}
   else if(how!=='pic'&&(o.clock||this.live)){const r=await go('live');if(!r.live)return 'ask';mine(true);this.live=true}
   else{const r=await go('pic');w.lockId=r.id;mine(false);this.live=false}}
  else{w.home=clone(o);save();const r=await NATIVE.call('wallhome',{spec:WALL.spec(o)});if(r.on)this.home=w.home;else if(r.asked)this.wait='home';else throw this.shut()}
  this.on&&this.mini();return !this.wait}
};
$('walls').addEventListener('scroll',()=>WALLP.on&&WALLP.head(),{passive:true});
$('walls').onclick=e=>{const b=e.target.closest('button');if(!b)return;NATIVE.tick('pop');if(b.dataset.add)MYPIC.add();else if(b.dataset.now){const m=b.dataset.now,o=WALLP[m];WV.open(o?o.id:WALL.base[m==='lock'?1:0].id,m,b.querySelector('.wq'))}else if(b.dataset.l)WLAST.open(WLAST.l[b.dataset.l],b);else WV.open(b.dataset.w,'home',b)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&WALLP.on){WALLP.sync();WALLP.tick();WALLP.beat()}});

/* ---------- what the person designed: every clock that was finished in the editor, the newest first, also several on one picture ---------- */
const WLAST={get l(){return S.wlast||[]},
 // before the first time: what was edited until now
 seed(){if(S.wlast)return;S.wlast=[];const w=S.wall||{};for(const m of ['lock','home'])for(const id of Object.keys((S.walls||{})[m]||{}))if(WALL.by[id])this.add(WALL.of(id,m));for(const m of ['lock','home'])if(w[m]&&w[m].clock&&WALL.by[w[m].id])this.add(PULLED[w[m].f]?WALL.natural(clone(w[m])):w[m])},
 at(o){return this.l.findIndex(x=>WALL.same(x,o))},
 add(o){if(WALL.same(o,WALL.fresh(o.id,'home',o.v)))return;const l=S.wlast||=[],i=this.at(o);if(i>=0)l.splice(i,1);l.unshift(clone(o));l.length=Math.min(l.length,40);save()},
 // opened again, it is the design of its picture again, on both screens
 open(o,el){for(const m of ['home','lock'])WALL.keep(o,m);WALLP.redo(o.id);WV.open(o.id,'home',el)},
 drop(o){const i=this.at(o);if(i<0)return;const kept=['home','lock'].filter(m=>WALL.same(WALL.of(o.id,m,o.v),o));S.wlast.splice(i,1);for(const m of kept)WALL.drop(o.id,m);save();WV.close(true);WALLP.on&&WALLP.build();toast('נמחק מהאחרונים',5000,['ביטול',()=>{S.wlast.splice(i,0,o);for(const m of kept)WALL.keep(o,m);save();WALLP.on&&WALLP.build()}])},
 html(){return this.l.length?`<h2>אחרונים</h2><div class="rowx">${this.l.map((o,i)=>`<button class="wq" data-l="${i}" aria-label="${esc(WALL.by[o.id].n)}, העיצוב שלך">${WALL.html(o)}</button>`).join('')}</div>`:''},
 draw(){const e=$('walls').querySelector('.wlast');if(e){const x=e.querySelector('.rowx');const at=x?x.scrollLeft:0;e.innerHTML=this.html();const y=e.querySelector('.rowx');if(y&&at)y.scrollLeft=at}}
};

/* ---------- one of them, on the whole screen. Sideways are the others ---------- */
const WV={on:false,mode:'home',i:0,o:null,ed:false,tab:'time',hist:[],at:0,
 get w(){return WALL.list[this.i]},slide(i=this.i){return $('wtrack').children[i]},
 // the picture covers the screen, whatever its shape, and the clock stays in sight
 fit(o){const W=innerWidth,H=innerHeight,k=Math.max(W/WAS,H/WAH),more=WAH*k-H,y=Math.max(0,Math.min(more,(o.y??.3)*WAH*k-H*.36));return `width:${(WAS*k).toFixed(1)}px;height:${(WAH*k).toFixed(1)}px;left:${((W-WAS*k)/2).toFixed(1)}px;top:${(-y).toFixed(1)}px`},
 spec(i){const id=WALL.list[i].id;return i===this.i&&this.o||WALL.of(id,this.mode)},
 paint(i,big){const e=this.slide(i);if(!e)return;const o=this.spec(i),k=WALL.key(o)+(big?'+':'')+this.mode;e.innerHTML=`<div class="wq-b" style="${this.fit(o)}">${WALL.html(o,{big,still:true,fx:i===this.i&&big})}</div>`;e.dataset.k=k},
 async big(i){const o=this.spec(i),k=WALL.key(o),l=WALL.by[o.id].sun?['f']:['b','f'];await Promise.all(l.map(p=>{const m=new Image();m.src=WALL.src(k,p,true);return m.decode().catch(()=>{})}));if(this.on&&this.i===i&&WALL.key(this.spec(i))===k)this.paint(i,true)},
 open(id,mode,el){this.on=true;this.mode=mode;this.i=Math.max(0,WALL.list.findIndex(w=>w.id===id));this.o=null;const v=$('wv'),t=$('wtrack');t.innerHTML=WALL.list.map(()=>'<div class="wq-s"></div>').join('');v.className='';v.classList.add('on');document.body.classList.add('viewing');
  const go=()=>{t.scrollLeft=-this.i*t.clientWidth};go();this.arrive(this.i);const r=el&&el.getBoundingClientRect();
  if(r&&r.width&&!matchMedia('(prefers-reduced-motion:reduce)').matches)v.animate([{clipPath:`inset(${r.top}px ${innerWidth-r.right}px ${innerHeight-r.bottom}px ${r.left}px round 22px)`,opacity:.4},{clipPath:'inset(0 0 0 0 round 0)',opacity:1}],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'})},
 close(quick){if(this.ed)this.done();this.on=false;document.body.classList.remove('viewing');const v=$('wv'),end=()=>{if(!this.on){v.className='';$('wtrack').innerHTML=''}};this.o=null;if(quick)end();else v.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.94)'}],{duration:220,easing:'ease-in'}).onfinish=end},
 // it stands in front: sharp, with its name and colours, and the two beside it are ready
 arrive(i){this.i=i;this.o=WALL.of(this.w.id,this.mode);[...$('wtrack').children].forEach((e,j)=>{if(Math.abs(j-i)>1){if(e.firstChild){e.innerHTML='';e.dataset.k=''}}else if(!e.firstChild||e.dataset.k!==WALL.key(this.spec(j))+this.mode)this.paint(j)});this.big(i);this.foot()},
 foot(){const w=this.w,o=this.o,$n=$('wv-name');$n.innerHTML=`<b>${esc(w.n)}</b>`;const e=$('wv-sky');e.hidden=!w.sky;e.innerHTML=w.sky?Object.entries(w.sky).map(([v,[n]])=>`<button class="dot" data-v="${v}" ${press(v===o.v)} aria-label="${n}"><i style="background:${WALLP.dot(w.id,v)}"></i></button>`).join(''):'';
  $('wv-mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===this.mode));const lock=this.mode==='lock',is=WALL.same(WALLP[this.mode],o),b=$('wv-set');b.disabled=is||!!this.busy;b.innerHTML=this.busy?'<span>רגע…</span>':is?ic('check')+`<span>${lock?'במסך הנעילה':'במסך הבית'}</span>`:`<span>${lock?'למסך הנעילה':'למסך הבית'}</span>`;
  $('wv-del').hidden=!w.own&&WLAST.at(o)<0;const l=$('wlock');l.innerHTML=lock&&!o.clock?WALLP.hour(o):'';$('wv').classList.toggle('lock',lock)},
 tick(){this.draw()},
 way(m){if(m===this.mode)return;NATIVE.tick();const was=this.o;this.mode=m;$('wlock').animate([{opacity:0},{opacity:1}],{duration:260});this.arrive(this.i);WALL.run=0;m==='home'&&WALL.opens(this.slide(),this.o,was)}, // and it is seen what the clock does when the phone opens
 async sky(v){NATIVE.tick();(S.wallv||={})[this.w.id]=v;save();if(this.ed){this.o=WALL.of2(this.o,v,this.mode);this.push()}else{WALL.pickSky(this.w.id,v,this.mode);this.o=WALL.of(this.w.id,this.mode)}this.foot();await this.big(this.i);if(this.ed)this.pane(true)},
 /* ---- to the phone ---- */
 async set(){if(this.busy)return;NATIVE.tick('pop');const o=clone(this.o),m=this.mode;if(m==='home'&&!WALLP.home){this.ask(o);return}await this.send(o,m)},
 async send(o,m,quiet,how){this.busy=true;this.on&&this.foot();try{const ok=await WALLP.put(o,m,how);if(ok==='ask')this.askLock(o);else if(ok){NATIVE.tick('ok');toast(m==='lock'?quiet?'מסך הנעילה עודכן':'זה הרקע של מסך הנעילה עכשיו':quiet?'הרקע עודכן':'זה הרקע של מסך הבית עכשיו');if(m==='lock'&&!quiet)this.shown(true)}}catch(e){oops(e,'הרקע לא הוחלף')}finally{this.busy=false;this.on&&this.foot()}},
 // the phone asks once, on a screen of its own
 ask(o){SHEET.open(`<h1>הטלפון ישאל פעם אחת</h1><p class="say">עכשיו ייפתח מסך של הטלפון עם הרקע. שם לוחצים על <b>הגדרת רקע</b> ובוחרים <b>מסך הבית</b>.</p><p class="say">מכאן והלאה כל רקע שתבחר כאן יתחלף מיד. למסך הנעילה בוחרים כאן, בנפרד.</p><button class="cta wide" id="wv-go">המשך</button>`);$('wv-go').onclick=()=>{SHEET.close();this.send(o,'home')}},
 // the lock screen gets the living one only together with the home screen: that is how the phone asks it
 askLock(o){const alone=!WALLP.home;SHEET.open(`<h1>הטלפון ישאל פעם אחת</h1><p class="say">עכשיו ייפתח מסך של הטלפון. שם לוחצים על <b>הגדרת רקע</b> ובוחרים <b>מסך הבית ומסך הנעילה</b>.</p><p class="say">${alone?'זו הדרך היחידה לקבל שעון חי במסך הנעילה, ולכן גם מסך הבית יקבל את הרקע הזה. אחר כך אפשר לבחור כאן לכל מסך רקע משלו.':'מסך הבית יישאר עם הרקע שבחרת לו.'}</p><button class="cta wide" id="wl-go">המשך</button><button class="cta alt wide" id="wl-pic">רק התמונה, בלי השעון</button>`);
  $('wl-go').onclick=()=>{SHEET.close();this.send(o,'lock',false,'ask')};$('wl-pic').onclick=()=>{SHEET.close();this.send({...o,clock:0},'lock',false,'pic');if(this.on&&this.mode==='lock'){this.o.clock=0;this.draw();this.foot()}}},
 // it is there. The first time: what to do with the clock of the phone
 shown(told){if(!told)toast('זה הרקע של מסך הנעילה עכשיו');this.on&&this.foot();const w=S.wall;if(ENV.sam&&w.lock&&w.lock.clock&&w.hid!==2)setTimeout(()=>this.hide(),told?1400:900)},
 missed(){SHEET.open(`<h1>הרקע עוד לא במסך הנעילה</h1><p class="say">נראה שנבחר רק מסך הבית. כדי שהשעון יופיע גם במסך הנעילה, בוחרים <b>מסך הבית ומסך הנעילה</b>.</p><button class="cta wide" id="wl-go">לנסות שוב</button><button class="cta alt wide" id="wl-pic">רק התמונה, בלי השעון</button>`);const o=S.wall.lock;$('wl-go').onclick=()=>{SHEET.close();this.send(o,'lock',false,'ask')};$('wl-pic').onclick=()=>{SHEET.close();this.send({...o,clock:0},'lock',false,'pic')}},
 // no app may touch the clock of the phone, but a person can make it clear as glass
 // an empty clock of ClockFace in its place is the way that takes it away whole; the see-through colour only makes it hard to see, and is the second one
 hide(){const o=S.wall&&S.wall.lock||this.o||WALL.of('cliff','lock'),li=l=>`<ol class="steps">${l.map(x=>`<li>${x}</li>`).join('')}</ol>`;SHEET.open(`<h1>השעון של סמסונג</h1><div class="wh"><span class="wq">${WALL.html({...o,clock:0})}${WALLP.hour(o)}</span><p>שמים במקומו <b>שעון ריק</b> מ־ClockFace, התוסף של סמסונג לעיצוב שעונים. עושים את זה פעם אחת, והוא נשאר מוסתר גם כשמחליפים כאן רקע.</p></div>${li(['לוחצים כאן למטה. ClockFace נפתח (או החנות, אם הוא עוד לא מותקן), והתו הריק כבר מועתק.','יוצרים שעון חדש, ומוחקים את השעון שמופיע בו.','נוגעים ב־<b>+</b>, בוחרים <b>טקסט</b>, מדביקים את התו הריק ושומרים.','לחיצה ארוכה על מסך הנעילה, נגיעה בשעון, ובסוף הסגנונות בוחרים ב־ClockFace את השעון הריק. <b>סיום</b>.'])}<button class="cta wide" id="wh-go">פתיחת ClockFace</button><details class="wh-2"><summary>בלי להתקין כלום ${ic('chev')}</summary><p>כך הוא כמעט לא נראה, אבל לא נעלם לגמרי.</p>${li(['לחיצה ארוכה על מסך הנעילה, ונגיעה בשעון.','בוחרים סגנון <b>בצבע אחד</b>, ובבורר הצבעים מורידים את השקיפות ל־<b>0%</b>.','מקטינים אותו, גוררים לפינה, ו<b>סיום</b>.'])}</details><button class="cta alt wide" id="wh-ok">סיימתי</button>`);
  $('wh-go').onclick=async()=>{NATIVE.tick();const r=await NATIVE.call('noclock',{});if(r&&!r.ok)toast('לא הצלחתי לפתוח. חפשו ClockFace ב־Galaxy Store')};$('wh-ok').onclick=()=>{S.wall&&(S.wall.hid=2);save();SHEET.close()}},
 /* ---- the editor ---- */
 tabs(){return [...this.w.own?[['deep','עומק','layers']]:[],['time','שעון','clock'],['ink','צבע','color'],['pic','תמונה','image']]},
 edit(){if(!this.on||this.ed)return;NATIVE.tick('pop');this.ed=true;this.hist=[JSON.stringify(this.o)];this.at=0;this.tab=this.tabs()[0][0];$('wv').classList.add('ed');this.pair=false;this.twin();this.room();this.bar();this.pane();WALL.rest();if(this.slide().dataset.k.includes('+'))0;else this.big(this.i)},
 room(){const s=getComputedStyle(document.documentElement),st=parseFloat(s.getPropertyValue('--st'))||0,H=innerHeight,ph=Math.max(290,Math.min(H*.43,400)),top=st+66,k=(H-ph-top-14)/H;$('wv').style.setProperty('--wedh',ph+'px');for(const e of ['wtrack','wlock'])$(e).style.transform=this.ed?`translateY(${top}px) scale(${k.toFixed(4)})`:''},
 // the switch that stands first in the editor: what is changed for one screen is changed for the other too. The clock itself is on or off for each alone
 twin(){const e=$('wv-both');e.setAttribute('aria-pressed',!S.wapart);e.firstChild.textContent=this.mode==='lock'?'לשנות גם במסך הבית':'לשנות גם במסך הנעילה'},
 // pair: the switch was turned on just now, so the other screen gets all of it even if nothing else changed
 done(){if(!this.ed)return;this.ed=false;$('wv').classList.remove('ed');this.room();const o=this.o,m=this.mode,n=m==='home'?'lock':'home',moved=this.hist.length>1,go=[],put=(o,m)=>{if(WALL.same(o,WALL.fresh(o.id,m,o.v)))WALL.drop(o.id,m);else WALL.keep(o,m);const now=WALLP[m];if(now&&now.id===o.id&&!WALL.same(now,o))go.push([clone(o),m])};
  put(o,m);if(!S.wapart&&(moved||this.pair))put({...clone(o),clock:WALL.of(o.id,n,o.v).clock},n);if(!moved&&!this.pair)go.length=0;if(moved){WLAST.add(o);if(WALLP.on){WLAST.draw();WALLP.measure()}}WALLP.redo(o.id);if(go.length)this.follow(go);if(this.on)this.foot()},
 // what is on the phone follows, on each screen where this picture is
 async follow(l){if(l.length<2)return this.send(...l[0],true);this.busy=true;this.on&&this.foot();try{let ok=true;for(const [o,m] of l)ok=await WALLP.put(o,m)===true&&ok;if(ok){NATIVE.tick('ok');toast('שני המסכים עודכנו')}}catch(e){oops(e,'הרקע לא הוחלף')}finally{this.busy=false;this.on&&this.foot()}},
 push(){const s=JSON.stringify(this.o);if(s===this.hist[this.at])return;this.hist.length=this.at+1;this.hist.push(s);if(this.hist.length>60)this.hist.shift();this.at=this.hist.length-1;this.bar()},
 go(d){const n=this.at+d;if(n<0||n>=this.hist.length)return;NATIVE.tick();const v=this.o.v;this.at=n;this.o=JSON.parse(this.hist[n]);this.bar();if(v!==this.o.v)this.big(this.i);else this.draw();this.pane(true)},
 bar(){$('wv-undo').disabled=this.at<1;$('wv-redo').disabled=this.at>=this.hist.length-1;$('wv-reset').disabled=WALL.same(this.o,WALL.fresh(this.o.id,this.mode,this.o.v))},
 draw(){const e=this.slide();if(e&&e.firstChild)WALL.tune(e,this.o);if(this.mode==='lock')$('wlock').innerHTML=this.o.clock?'':WALLP.hour(this.o)},
 // after any change by a button
 did(still=true){WALL.hold(this.o);this.draw();this.push();this.pane(still)},
 pane(still){const o=this.o,w=this.w,p=$('wedp'),y=p.scrollTop,x=[...p.querySelectorAll('.rowx')].map(e=>e.scrollLeft),T=this.tabs(),i=T.findIndex(t=>t[0]===this.tab),n=$('wedt');n.hidden=T.length<2;
  n.innerHTML=`<i style="width:calc((100% - 10px)/${T.length});transform:translateX(${-i*100}%)"></i>`+T.map(([k,t,c])=>`<button data-t="${k}" ${press(k===this.tab)}>${ic(c)}${t}</button>`).join('');
  p.innerHTML=this[this.tab](o,w);[...p.children].forEach((e,j)=>e.style.setProperty('--i',Math.min(j,6)));p.classList.toggle('still',!!still);p.scrollTop=still?y:0;[...p.querySelectorAll('.rowx')].forEach((e,j)=>{if(still&&x[j]!==undefined)e.scrollLeft=x[j];else{const a=e.querySelector('[aria-pressed=true]');a&&(e.scrollLeft=a.offsetLeft-e.clientWidth/2+a.offsetWidth/2)}});
  p.querySelectorAll('.sl').forEach(e=>this.cp&&pickBg(e,this.cp));wireSliders(p,(k,v)=>this.slideTo(k,v),()=>this.push())},
 deep(o,w){return MYPIC.deep(o,w)},
 seg:(k,l,v)=>`<div class="seg">${l.map(([x,n])=>`<button data-set="${k}:${x}" ${press(x===v)}>${n}</button>`).join('')}</div>`,
 time(o){const on=`<button class="tog" data-flip="clock" ${press(o.clock)}><span>שעון בתוך הרקע</span><i></i></button>`;if(!o.clock)return on;const pc=v=>Math.round(v*100)+'%';
  return `${this.mode==='lock'&&ENV.sam!==false?'<button class="tog go" id="we-hide"><span>להסתיר את השעון של סמסונג<small>פעם אחת, בהגדרות של הטלפון</small></span>'+ic('back')+'</button>':''}<div class="rowx fnt">${FACES.map(([f,n])=>`<button class="tile" data-font="${f}" ${press(o.f===f)}><span class="pv" style="font-family:'Wall ${f}'">12</span>${n}</button>`).join('')}</div>${this.seg('l',[[1,'שורה אחת'],[2,'שתי שורות']],o.l)}${this.seg('z',[[0,'מאחורי הנוף'],[1,'לפני הנוף']],o.z)}${slider('s',['גודל',.25,.96,.01,pc],o.s)}<button class="tog" data-flip="date" ${press(o.date)}><span>תאריך מעל השעה</span><i></i></button>${on}<p class="hint">אפשר גם לגרור את השעון על התמונה, ולהגדיל אותו בשתי אצבעות</p>`},
 inks(o){const w=this.w,k=WALL.key(o),c=w.sky?w.sky[o.v][1]:w.c;return [...new Set([c,...(WALLF[k]?WALLF[k].c:[]),'#ffffff','#fff1dc','#ffd166','#ff6b4a','#14161c'])]},
 ink(o){const l=this.inks(o),c=o.c||'#ffffff';this.cp=h2(c);return `<div class="rowx inks">${l.map(c=>`<button class="sw" data-ink="${c}" ${press(c===o.c)} style="background:${c||'linear-gradient(135deg,#ffb48a,#fff 50%,#5a9bdc)'}" aria-label="${c?'צבע':'לפי השעה'}"></button>`).join('')}</div><h2>צבע משלך</h2>${slider('c:h',['גוון',0,359,1,()=>''],Math.round(this.cp[0]),'hue pick')}${slider('c:s',['עוצמת צבע',0,1,.01,()=>''],+this.cp[1].toFixed(2),'sat pick')}${slider('c:l',['בהירות',0,1,.01,()=>''],+this.cp[2].toFixed(2),'lum pick')}${slider('a',['אטימות',.2,1,.01,v=>Math.round(v*100)+'%'],o.a)}`},
 pic(o,w){const p=v=>Math.round(v*100)+'%';return (w.sky?`<div class="sws">${Object.entries(w.sky).map(([v,[n]])=>`<label><button class="sw" data-v="${v}" ${press(v===o.v)} style="background:${WALLP.dot(w.id,v)}" aria-label="${n}"></button>${n}</label>`).join('')}</div>`:'')
  +(w.day&&!w.sun?`<button class="tog" data-flip="day" ${press(o.day)}><span>האור משתנה עם היום<small>זריחה, צהריים, שקיעה ולילה</small></span><i></i></button>`:'')
  +slider('warm',['חמימות',-1,1,.05,v=>v?(v>0?'+':'')+Math.round(v*100):'0'],o.warm)+slider('dim',['עמעום',0,.8,.02,p],o.dim)+slider('shade',[this.mode==='lock'?'הצללה למטה':'הצללה מתחת לאפליקציות',0,.8,.02,p],o.shade)},
 slideTo(k,v){const o=this.o;if(k.startsWith('c:')){this.cp['hsl'.indexOf(k[2])]=v;o.c=h3(...this.cp);$('wedp').querySelectorAll('.sl').forEach(e=>pickBg(e,this.cp));$('wedp').querySelectorAll('[data-ink]').forEach(b=>b.setAttribute('aria-pressed','false'))}else{o[k]=+(+v).toFixed(3);if(k==='s')WALL.hold(o)}this.draw();const e=$('wedp').querySelector(`[data-sl="${k}"]`);return this.text(k,v)},
 text(k,v){return k.startsWith('c:')?'':k==='warm'?(v?(v>0?'+':'')+Math.round(v*100):'0'):Math.round(v*100)+'%'},
 reset(){NATIVE.tick('pop');this.o=WALL.fresh(this.o.id,this.mode,this.o.v);this.did()},
 // another look for the same picture: always one that can be read
 async dice(){NATIVE.tick('pop');const o=this.o,any=l=>l[Math.floor(Math.random()*l.length)];{let f;do f=any(FACES)[0];while(f===o.f);await WALL.font(f);const two=WALL.room(f,2,.36+Math.random()*.24,this.w.b),l=Math.random()<.4&&two>=.3?2:1;Object.assign(o,{clock:1,f,l,s:l===2?two:WALL.room(f,1,.68+Math.random()*.22,this.w.b),z:0,x:.5});WALL.stand(o,this.w.b);const c=this.inks(o).filter(c=>c&&Math.abs(lumOf(c)-o.sky)>80);o.c=any(c.length?c:['#ffffff']);o.date=Math.random()<.8?1:0}
  o.warm=any([0,0,0,.25,-.25,.4]);if(this.w.day&&!this.w.sun)o.day=Math.random()<.3?1:0;this.did()}
};
Object.assign(WALL,{
 // the same choices over another colour of the picture: the digits follow it unless their colour was chosen by hand
 of2(o,v,mode){const a=this.fresh(o.id,mode,o.v),b=this.fresh(o.id,mode,v);return {...clone(o),v,sky:b.sky,...o.c===a.c&&{c:b.c}}},
 pickSky(id,v,mode){const o=((S.walls||{})[mode]||{})[id];if(o)this.keep(this.of2(o,v,mode),mode)},
 // the largest size, up to s, that leaves the digits whole between the top of the screen and the feet they stand on
 room(f,l,s,feet){const F=this.fonts[f];return +Math.max(.25,Math.min(s,s*(feet-.08)*WAH/this.high(F,this.size(F,s,l),l))).toFixed(3)},stand(o,feet){const F=this.fonts[o.f];o.y=feet-this.high(F,this.size(F,o.s,o.l),o.l)/2/WAH},
 // the clock stays on the screen, and its date under the status bar
 hold(o){if(!o.clock||!this.fonts[o.f])return o;const F=this.fonts[o.f],h=this.high(F,this.size(F,o.s,o.l),o.l)/WAH,up=o.date?.078:.05;o.y=+Math.max(h/2+up,Math.min(.95-h/2,o.y)).toFixed(4);o.x=+Math.max(.1,Math.min(.9,o.x)).toFixed(4);return o}
});
$('wv-back').innerHTML=ic('back');$('wv-undo').innerHTML=ic('undo');$('wv-redo').innerHTML=ic('redo');$('wv-dice').innerHTML=ic('dice');$('wv-reset').innerHTML=ic('reset');$('wv-del').innerHTML=ic('trash');
$('wv-back').onclick=()=>{NATIVE.tick();WV.ed?WV.done():WV.close()};$('wv-edit').onclick=()=>WV.edit();$('wv-set').onclick=()=>WV.set();$('wv-undo').onclick=()=>WV.go(-1);$('wv-redo').onclick=()=>WV.go(1);$('wv-dice').onclick=()=>WV.dice();$('wv-reset').onclick=()=>WV.reset();$('wv-del').onclick=()=>{NATIVE.tick();WV.w.own?MYPIC.drop():WLAST.drop(clone(WV.o))};$('wv-both').onclick=()=>{NATIVE.tick();S.wapart=S.wapart?0:1;save();WV.pair=!S.wapart;WV.twin()};
$('wv-mode').onclick=e=>{const b=e.target.closest('button');b&&WV.way(b.dataset.m)};$('wv-sky').onclick=e=>{const b=e.target.closest('button');b&&WV.sky(b.dataset.v)};
$('wedt').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.t===WV.tab)return;NATIVE.tick();WV.tab=b.dataset.t;WV.pane()};
$('wedp').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,o=WV.o;NATIVE.tick();if(b.id==='we-hide')return WV.hide();if(d.cut)return MYPIC.cut(+d.cut);if(d.font){await WALL.font(d.font);const F=WALL.fonts,a=WALL.high(F[o.f],WALL.size(F[o.f],o.s,o.l),o.l),z=WALL.high(F[d.font],WALL.size(F[d.font],o.s,o.l),o.l);o.y+=(a-z)/2/WAH;o.f=d.font;WV.did()}
 else if(d.flip){o[d.flip]=o[d.flip]?0:1;WV.did()}else if(d.set){const [k,v]=d.set.split(':');if(o[k]===+v)return;if(k==='l'){const F=WALL.fonts[o.f],feet=o.y+WALL.high(F,WALL.size(F,o.s,o.l),o.l)/2/WAH;o.l=+v;o.s=WALL.room(o.f,o.l,o.l===2?o.s*.62:Math.min(.9,o.s/.62),feet);WALL.stand(o,feet)}else o[k]=+v;WV.did()}
 else if(d.ink!==undefined){o.c=d.ink;WV.did()}else if(d.v)WV.sky(d.v)};
{const t=$('wtrack');let s=0;
 t.addEventListener('scroll',()=>{if(!WV.on||WV.ed)return;const i=Math.max(0,Math.min(WALL.list.length-1,Math.round(-t.scrollLeft/t.clientWidth)));for(const j of [i-1,i,i+1])if(WALL.list[j]&&!t.children[j].firstChild)WV.paint(j);clearTimeout(s);s=setTimeout(()=>{if(WV.on&&!WV.ed&&i!==WV.i){NATIVE.tick();WV.arrive(i)}},90)},{passive:true});
 // a touch shows the picture alone, and another brings the buttons back
 t.onclick=()=>{if(!WV.ed)$('wv').classList.toggle('clean')};
 // in the editor the clock follows the finger, and two fingers size it
 const P=new Map();let g=null;const start=()=>{const l=[...P.values()],o=WV.o,b=WV.slide().firstChild.getBoundingClientRect();g={u:b.width/WAS,h:b.height,x:o.x,y:o.y,s:o.s,cx:l.reduce((a,p)=>a+p.x,0)/l.length,cy:l.reduce((a,p)=>a+p.y,0)/l.length,d:l.length>1?Math.hypot(l[0].x-l[1].x,l[0].y-l[1].y):0}};
 t.addEventListener('pointerdown',e=>{if(!WV.ed||!WV.o.clock||P.size>1)return;t.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});start()});
 t.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;const l=[...P.values()],o=WV.o,cx=l.reduce((a,p)=>a+p.x,0)/l.length,cy=l.reduce((a,p)=>a+p.y,0)/l.length;let x=g.x+(cx-g.cx)/(g.u*WAS);const mid=Math.abs(x-.5)<.022;if(mid&&o.x!==.5)NATIVE.tick();o.x=mid?.5:x;o.y=g.y+(cy-g.cy)/g.h;if(l.length>1&&g.d)o.s=+Math.max(.25,Math.min(.96,g.s*Math.hypot(l[0].x-l[1].x,l[0].y-l[1].y)/g.d)).toFixed(3);WALL.hold(o);WV.draw()});
 const end=e=>{if(!P.delete(e.pointerId))return;if(P.size)start();else{WV.push();if(WV.tab==='time')WV.pane(true)}};t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end)}
addEventListener('resize',()=>{if(!WV.on)return;WV.room();const t=$('wtrack');t.scrollLeft=-WV.i*t.clientWidth;[...t.children].forEach((e,j)=>e.firstChild&&WV.paint(j,e.dataset.k.includes('+')))});
