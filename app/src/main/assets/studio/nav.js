// Where the categories live. Three ways to reach them, chosen in the settings: a shelf that opens from below, floors above and below
// the watch, and a wheel under the thumb.
// A way of moving draws whatever it is given: a category brings its name, its colours, its cover and what to say about it, and nothing here
// knows which one it is. The only mark is `make`, the category in which things are made (the workshop): it comes first and wears a plus.
const CATS={recent:['אחרונים','#2b2d33','#ffffff'],liked:['אהבתי','#ff4d6d','#2a0010'],mine:['הווידג׳טים שלי','#2b2d33','#ffffff'],last:['אחרונים','#2b2d33','#ffffff'],
 art:['אמנות','#0e6f76','#fff3dc','chrome'],word:['מילים','#e8331f','#fff4e2','hebrew'],quiet:['שקט','#d9cdf2','#1e1533','hairline'],hand:['מחוגים','#f2b52c','#211500','porcelain'],info:['מידע','#1f6bff','#ffffff','f-dusk'],
 // the phone's widgets, by their family; the clocks among them, by their look
 own:['שלי','#2b2d33','#ffffff'],clock:['שעון','#2f6fa3','#ffffff','w-vclk'],clean:['נקי','#2a2c31','#ffffff','w-cwx'],shapes:['צורות','#8fdcb8','#0b2b1d','w-swx'],dots:['נקודות','#1b1c20','#ffffff','w-dmoon'],shade:['צל','#d98f6c','#34130f','w-hwx'],quick:['כספית','#1d0c0a','#ffb999','w-qwx'],prism:['פריזמה','#050608','#c9b6ff','w-xclk'],wind:['רוח','#17504f','#ffb08a','w-wclk'],bloom:['פריחה','#ffe1e6','#e8489a','w-fclk'],ribbon:['סרט','#dfe9ff','#1746e0','w-nclk'],heat:['להט','#3a1470','#ffb43a','w-eclk'],canyon:['קניון','#ffc48f','#8f2a45','w-yclk'],knit:['סריג','#8f2036','#f7e9d7','w-kclk'],haze:['ערפל','#a9bccb','#1d3346','w-oclk'],glass:['זכוכית','#a8c4e8','#0a1f44','w-gclk'],view:['נוף','#e39a5b','#1f0f02','w-vclk'],solo:['מיוחדים','#14203f','#ffffff','w-luna'],faces:['שעונים','#0e6f76','#fff3dc','chrome'],
 weather:['מזג אוויר','#1b66c9','#ffffff','w-sky'],cal:['לוח שנה','#ff5a2a','#1c0600','w-headline'],next:['הבא בתור','#5a3fd6','#ffffff','w-alarm'],sky:['שמש, ירח וארץ','#14203f','#ffffff','w-luna'],power:['סוללה ומכשיר','#e39a3b','#1f0f02','w-meter'],pics:['תמונות','#b8dfec','#0c2834','w-phcut'],folds:['תיקיות','#8fdcb8','#0b2b1d','w-sfold'],people:['אנשי קשר','#ffb8d2','#3d0a22','w-sppl'],keys:['קיצורים','#d9f26a','#1c2600','w-skey'],lists:['רשימות ופתקים','#ff6f59','#2c1a4b','w-slist'],habits:['הרגלים וספירה','#c9b1ff','#2c1a4b','w-shab'],nowx:['שעון ומזג אוויר','#a8d0ff','#0a1f44','w-ctw'],world:['שעון עולמי','#ff9f7a','#3a1204','w-dmap'],clocal:['שעון ולוח שנה','#e6e8ec','#10131a','w-dtc'],daily:['הכול במבט אחד','#7b5cd6','#ffffff','w-gall'],
 song:['מוזיקה','#3a1230','#ffe3f4','w-mvin'],
 cart:['שעון צבעוני','#0e6f76','#fff3dc','chrome'],cquiet:['שעון שקט','#d9cdf2','#1e1533','hairline'],chand:['שעון מחוגים','#f2b52c','#211500','porcelain'],cword:['שעון במילים','#e8331f','#fff4e2','hebrew'],cinfo:['שעון עם נתונים','#1f6bff','#ffffff','f-dusk'],
 shop:['הסדנה','#2b2d33','#ffffff']};
// makers, by the first letter of their designs: the field, the letters on it, the watch on the cover
const HOUSES={r:['#0b5a34','#f3e6c0','r-sub'],o:['#a3142a','#ffffff','o-smp'],p:['#3b2616','#f1ddbb','p-naut'],a:['#123a63','#e9f1fa','a-ro'],v:['#5d1a2c','#f6dfd6','v-ov'],l:['#d8cfbf','#1d1a16','l-one'],c:['#b3122c','#fff1e4','c-bal'],i:['#25303a','#eef3f6','i-pil'],b:['#ffcf2e','#1c1500','b-nav'],t:['#4b5540','#f2ecd2','t-lum'],k:['#1d4584','#eef1f6','k-any'],x:['#ff5a2a','#1c0600','x-diver']};
const catOf=(k,items)=>{const c=CATS[k],h=c?null:HOUSES[(items[0].id||'x')[0]]||HOUSES.x,[n,b,f,on]=c||[k,...h],top=items.find(i=>i.id===on)||items[0];return {k,n,b,f,lx:!c,make:k==='shop',items,get cover(){return top.isNew?EMPTY:top.id&&top.shape!=='wide'?posterOf(top.id,0,top.shape):top.poster()}}};

// the watch that is not there yet: a dial with nothing on it but the way to begin
const EMPTY="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#1b1c20"/><circle cx="50" cy="50" r="39" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="2.4" stroke-dasharray="2.4 18.02" pathLength="245.04"/><circle cx="50" cy="50" r="21" fill="#ff5a2a"/><path d="M50 41v18M41 50h18" stroke="#fff" stroke-width="4.6" stroke-linecap="round"/></svg>');
const NAV={ways:[['shelf','מדף'],['floors','קומות'],['wheel','גלגל']],
 // the widgets and the wallpapers are pages that scroll, the watches are a deck
 get page(){return APP.tab==='widget'?HALL:APP.tab==='wall'?WALLP:null},get rows(){return (this.page||DECK).rows},get row(){return this.page?Math.max(0,this.page.row):DECK.row},rise(r){this.page?this.page.go(r):DECK.rise(r)},
 // each of the three is arranged in a way of its own (the wallpapers once shared that of the widgets). The families of the widgets have their names in
 // sight and need none
 kinds:[['watch','שעונים'],['widget','ווידג׳טים'],['wall','רקעים']],wayOf(t){const n=S.navs||{};return n[t]||t==='wall'&&n.widget||S.nav||'shelf'},get way(){return APP.tab==='widget'&&HALL.view!=='sub'?'shelf':this.wayOf(APP.tab)},tab:null,
 set(w){const t=this.tab||APP.tab;S.navs={...Object.fromEntries(this.kinds.map(([k])=>[k,this.wayOf(k)])),[t]:w};save();NATIVE.tick();if(t===APP.tab)this.apply()},
 apply(){document.body.dataset.nav=this.way;DECK.vert=this.way==='floors'&&APP.tab==='watch';APP.layout();if((APP.tab==='watch'||HALL.one)&&DECK.rows.length)DECK.load(DECK.rows,DECK.row,DECK.to);this.mark()},
 // the open category, wherever it shows: the button beside the dock, the next floor, the rail
 mark(){const R=this.rows,c=R[this.row],n=R[this.row+1];if(!c)return;const u=`url("${c.mini||c.cover}")`,i=$('catb').firstElementChild;if(i.style.backgroundImage!==u)i.style.backgroundImage=u;i.classList.toggle('sq',!!c.mini||c.items[0].shape!=='round');i.classList.toggle('mk',this.marked(c));$('next').innerHTML=n?ic('chev')+`<span>${esc(n.n)}</span>`:'';RAIL.draw();this.fresh()},
 // a category with something new in it, other than the open one
 fresh(){const R=this.rows,on=R.map(c=>FRESH.cat(c));$('catb').classList.toggle('dotted',on.some((x,i)=>x&&i!==this.row));[...$('rail').children].forEach((e,i)=>e.classList.toggle('fr',!!on[i]));if(this.page===HALL&&HALL.view==='fam')[...$('fams').children].forEach((e,i)=>e.classList.toggle('dotted',!!on[i]))},
 go(k){if(this.page){this.page.go(k);return}const r=DECK.rows.findIndex(c=>c.k===k);if(r>=0){DECK.land();DECK.rise(r)}},
 // the plus on a cover, wherever a cover shows. The empty watch has one already
 marked:c=>c.make&&!c.items[0].isNew,coin:(c,x='')=>`<i class="${c.mini?'square':c.items[0].shape}${NAV.marked(c)?' mk':''}${x}" style="background-image:url('${c.mini||c.cover}')"></i>`,
 say(c){const n=c.items.filter(i=>!i.isNew).length;return c.make?n?`${n===1?'שעון אחד':n+' שעונים'} שבנית`:'שעון משלך, מאפס':WHEEL.count(n)},
 open(){NATIVE.tick();if(this.way==='wheel')WHEEL.open();else this.shelf()},
 shelf(){if(this.page===HALL)return HALL.index();const R=this.rows,at=R[this.row],tile=(c,w)=>`<button class="cat${w?' w':''}${c.lx?' lx':''}" data-cat="${esc(c.k)}" ${press(c===at)} style="--b:${c.b};--f:${c.f}"><b>${esc(c.n)}</b><small>${c.items.length}</small>${FRESH.cat(c)?'<em class="nw">חדש</em>':''}<img alt="" loading="lazy" decoding="async" class="${c.items[0].shape}" src="${c.cover}"></button>`;
  const shop=R.filter(c=>c.make),own=R.filter(c=>['recent','liked','mine'].includes(c.k)),lux=R.filter(c=>c.lx),rest=R.filter(c=>!own.includes(c)&&!c.lx&&!c.make),wide=(l,i)=>l.length%2&&i===0;
  const part=(n,l)=>l.length?`<div>${n?`<h2>${n}</h2>`:''}<div class="cats">${l.map((c,i)=>tile(c,wide(l,i))).join('')}</div></div>`:'';SHEET.open(shop.map(c=>this.bench(c,c===at)).join('')+part('',own)+part(own.length&&lux.length?'הסטודיו':'',rest)+part('יוקרה',lux),true);
  const on=$('sheetc').querySelector('.cat[aria-pressed=true]');if(on){const y=on.offsetTop-$('sheetc').clientHeight*.42;if(y>0)$('sheetc').scrollTop=y}},
 // the workshop on the shelf: the last watches that were made, or a watch taken to pieces, and the plus that begins another
 bench(c,on){const l=c.items.filter(i=>!i.isNew).slice(0,3),parts=['b-sub','p-sun','h-bar','H-sub'];return `<div class="bench"><button class="cat" data-cat="${c.k}" ${press(on)} style="--b:${c.b};--f:${c.f}"><b>${esc(c.n)}</b><small>${this.say(c)}</small>${FRESH.has('s:work')?FRESH.tag('s:work'):FRESH.cat(c)?'<em class="nw">חדש</em>':''}<span class="${l.length?'fan':'apart'}">${l.length?l.map(i=>`<img alt="" src="${i.poster()}">`).join(''):parts.map((e,i)=>`<img alt="" style="--i:${i}" src="shop/${e}/t.webp">`).join('')}</span></button><button class="plus" data-make aria-label="שעון חדש">${ic('plus')}</button></div>`},
 // in the settings: a small moving picture of each way
 pics:{shelf:'<rect x="14" y="34" width="72" height="80" rx="13" fill="var(--r3)"/><g class="up"><rect x="21" y="42" width="28" height="27" rx="8" fill="#ff4d6d"/><rect x="51" y="42" width="28" height="27" rx="8" fill="#0e8b92"/><rect x="21" y="72" width="28" height="27" rx="8" fill="#f2b52c"/><rect x="51" y="72" width="28" height="27" rx="8" fill="#1f6bff"/></g>',
  floors:'<g class="fl"><circle cx="50" cy="-10" r="24" fill="#0e8b92"/><circle cx="50" cy="50" r="24" fill="#f2b52c"/><circle cx="50" cy="110" r="24" fill="#ff4d6d"/></g><path d="M80 30v3M80 38v3M76 47h5M80 55v3M80 63v3" stroke="var(--hi)" stroke-width="2.4" stroke-linecap="round"/>',
  wheel:'<circle cx="50" cy="104" r="62" fill="var(--r3)"/><g class="wh">'+['#ff4d6d','#f2b52c','#0e8b92','#1f6bff','#ff4d6d','#f2b52c','#0e8b92'].map((c,i)=>`<circle cx="50" cy="57" r="11" fill="${c}" transform="rotate(${(i-3)*30} 50 104)"/>`).join('')+'</g>'},
 choice(){const t=this.tab||APP.tab,w=this.wayOf(t);return `<div class="card" data-new="s:navs"><div class="hd"><b>מעבר בין קטגוריות</b><div class="seg sm">${this.kinds.map(([k,n])=>`<button data-wtab="${k}" ${press(k===t)}>${n}</button>`).join('')}</div></div><div class="g3 ways">${this.ways.map(([k,n])=>`<button class="tile" data-way="${k}" ${press(w===k)}><svg viewBox="0 0 100 100" aria-hidden="true">${this.pics[k]}</svg>${n}</button>`).join('')}</div></div>`}};

/* ---------- floors: a rail at the edge for the far ones ---------- */
const RAIL={at:null,last:-1,
 draw(){const e=$('rail'),R=NAV.rows,n=R.length;if(e.childElementCount!==n)e.innerHTML='<i></i>'.repeat(n);[...e.children].forEach((x,i)=>{const on=i===NAV.row,f=this.at===null?(on?1:0):Math.max(on?.6:0,Math.exp(-((i-this.at)**2)/3.2));x.style.top=(i+.5)/n*100+'%';x.classList.toggle('mk',R[i].make);x.style.transform=R[i].make?`scale(${1+f*.5})`:`scaleX(${1+f*(this.at===null?.9:1.9)})`;x.style.opacity=.45+.55*f});e.setAttribute('aria-valuemax',n);e.setAttribute('aria-valuenow',NAV.row+1);R[NAV.row]&&e.setAttribute('aria-valuetext',R[NAV.row].n)},
 move(ev){const e=$('rail'),b=e.getBoundingClientRect(),n=NAV.rows.length,q=Math.max(0,Math.min(n-.01,(ev.clientY-b.top)/b.height*n)),c=Math.floor(q);this.at=q-.5;const u=$('bub');u.style.top=ev.clientY+'px';if(c!==this.last){this.last=c;const k=NAV.rows[c];u.innerHTML=NAV.coin(k)+esc(k.n);NATIVE.tick();NAV.rise(c)}this.draw()},
 end(){this.at=null;this.last=-1;DECK.hush=false;$('bub').classList.remove('on');this.draw()}};
{const e=$('rail');let id=null;e.onpointerdown=ev=>{if(id!==null)return;id=ev.pointerId;e.setPointerCapture(id);DECK.hush=true;$('bub').classList.add('on');RAIL.move(ev)};e.onpointermove=ev=>{if(ev.pointerId===id)RAIL.move(ev)};const end=ev=>{if(ev.pointerId!==id)return;id=null;RAIL.end()};e.onpointerup=e.onpointercancel=e.onlostpointercapture=end}

/* ---------- the wheel ---------- */
const WHEEL={step:22,on:false,p:0,v:0,to:0,coins:[],shown:-1,
 count(n){const w=APP.tab==='watch';if(APP.tab==='wall')return n+' רקעים';return n===1?(w?'שעון אחד':'ווידג׳ט אחד'):n+(w?' שעונים':' ווידג׳טים')},
 size(){const W=innerWidth,r=this.r=Math.min(W*.68,300);this.cy=r*.18-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sb'))||0);const k=$('knurl').style;$('disc').style.setProperty('--cy',this.cy+'px');k.left=k.top=-r+'px';k.width=k.height=r*2+'px';$('wname').style.top=innerHeight+this.cy-r-96+'px'},
 open(){const R=NAV.rows;if(APP.tab==='watch')DECK.land();this.size();$('coins').innerHTML=R.map(c=>NAV.coin(c,FRESH.cat(c)?' dotted':'')).join('');this.coins=[...$('coins').children];this.p=this.to=NAV.row;this.v=0;this.shown=-1;this.on=true;DECK.hush=true;document.body.classList.add('wheeling');APP.place();this.draw()},
 close(){clearTimeout(this.t);if(!this.on)return;this.on=false;DECK.hush=false;document.body.classList.remove('wheeling');APP.place()},
 later(ms=1000){clearTimeout(this.t);this.t=setTimeout(()=>this.close(),ms)},
 draw(){const R=NAV.rows,z=this.r-58;this.coins.forEach((e,i)=>{const d=i-this.p,a=-d*this.step*Math.PI/180,f=Math.exp(-d*d*1.6);if(Math.abs(d)>5.2){e.style.visibility='hidden';return}e.style.visibility='';e.style.transform=`translate(${(Math.sin(a)*(z+f*10)).toFixed(1)}px,${(-Math.cos(a)*(z+f*10)).toFixed(1)}px) scale(${(.82+f*.42).toFixed(3)})`;e.style.zIndex=Math.round(f*10);e.style.opacity=(.6+.4*f).toFixed(3)});
  $('knurl').style.setProperty('--a',(this.p*this.step).toFixed(2)+'deg');const c=Math.max(0,Math.min(R.length-1,Math.round(this.p)));if(c!==this.shown){const first=this.shown<0;this.shown=c;$('wname').innerHTML=`<b${R[c].lx?' class="lx"':''}>${esc(R[c].n)}</b><span>${NAV.say(R[c])}</span>`;if(!first){NATIVE.tick();NAV.rise(c)}}},
 tick(now){this.raf=0;if(!this.on)return;if(this.held){this.draw();return}const dt=Math.max(.001,Math.min(.3,(now-this.ft)/1000||.016)),n=Math.ceil(dt/.008),h=dt/n,K=150,C=2*Math.sqrt(K)*.82;this.ft=now;for(let j=0;j<n;j++){this.v+=(-K*(this.p-this.to)-C*this.v)*h;this.p+=this.v*h}
  if(Math.abs(this.v)<.02&&Math.abs(this.p-this.to)<.002){this.p=this.to;this.v=0;this.draw();return}this.draw();this.go()},
 go(){if(!this.raf)this.raf=requestAnimationFrame(t=>this.tick(t))},
 aim(i,v=this.v){this.to=Math.max(0,Math.min(NAV.rows.length-1,i));this.v=v;this.ft=performance.now();this.go()},
 ang(ev){return Math.atan2(ev.clientX-innerWidth/2,innerHeight+this.cy-ev.clientY)*180/Math.PI}};
// One movement is enough: press the button, turn without lifting, let go. A short tap leaves the wheel open for a second touch.
{let id=null,a0,p0,hist,moved,sx,sy;const W=WHEEL,b=$('catb'),w=$('wheel');
 const start=ev=>{clearTimeout(W.t);id=ev.pointerId;a0=W.ang(ev);p0=W.p;moved=false;sx=ev.clientX;sy=ev.clientY;hist=[[ev.timeStamp,W.p]];W.held=true};
 const move=ev=>{if(ev.pointerId!==id)return;if(!moved){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<8)return;moved=true;a0=W.ang(ev)}let p=p0+(W.ang(ev)-a0)/W.step;const m=NAV.rows.length-1;if(p<0)p*=.3;if(p>m)p=m+(p-m)*.3;W.p=p;hist.push([ev.timeStamp,p]);if(hist.length>6)hist.shift();W.go()};
 // true: it was only a tap
 const end=ev=>{if(ev.pointerId!==id)return false;id=null;W.held=false;if(!moved)return true;const h=hist[0],l=hist[hist.length-1],v=ev.timeStamp-l[0]>90?0:(l[1]-h[1])/((l[0]-h[0])/1000||.016);W.aim(Math.round(W.p+v*.22),Math.max(-16,Math.min(16,v)));W.later();return false};
 b.onpointerdown=ev=>{if(NAV.way!=='wheel'||id!==null)return;b.setPointerCapture(ev.pointerId);NAV.open();start(ev)};b.onpointermove=move;b.onpointerup=b.onpointercancel=b.onlostpointercapture=end;
 b.onclick=ev=>{if(NAV.way==='shelf')NAV.open();else if(!ev.detail&&!W.on)NAV.open()};
 w.onpointerdown=ev=>{if(id!==null)return;w.setPointerCapture(ev.pointerId);start(ev)};w.onpointermove=move;w.onpointercancel=w.onlostpointercapture=end;
 w.onpointerup=ev=>{if(!end(ev))return;const d=Math.hypot(ev.clientX-innerWidth/2,innerHeight+W.cy-ev.clientY);if(d>W.r+20||d<W.r-130){W.close();return}const i=Math.round(W.p-W.ang(ev)/W.step);if(i===Math.round(W.p)){W.close();return}W.aim(i);W.later()}}
$('next').onclick=()=>{NATIVE.tick();DECK.rise(DECK.yto+1)};
$('title').onclick=()=>{NATIVE.tick();APP.tab==='watch'?SETS.grid():HALL.one?HALL.close():NAV.shelf()};
