// Where the categories live. Three ways to reach them, chosen in the settings: a shelf that opens from below, floors above and below
// the watch, and a wheel under the thumb.
const CATS={recent:['אחרונים','#2b2d33','#ffffff'],liked:['אהבתי','#ff4d6d','#2a0010'],mine:['הווידג׳טים שלי','#2b2d33','#ffffff'],
 art:['אמנות','#0e6f76','#fff3dc','chrome'],word:['מילים','#e8331f','#fff4e2','hebrew'],quiet:['שקט','#d9cdf2','#1e1533','hairline'],hand:['מחוגים','#f2b52c','#211500','porcelain'],info:['מידע','#1f6bff','#ffffff','f-dusk'],
 // the phone's widgets, by what they show; its clocks, by their look
 weather:['מזג אוויר','#1b66c9','#ffffff','w-sky'],cal:['לוח שנה','#ff5a2a','#1c0600','w-headline'],next:['הבא בתור','#5a3fd6','#ffffff','w-alarm'],sky:['שמש, ירח וארץ','#14203f','#ffffff','w-luna'],power:['סוללה ומכשיר','#e39a3b','#1f0f02','w-meter'],folds:['תיקיות','#8fdcb8','#0b2b1d','w-sfold'],
 cart:['שעון צבעוני','#0e6f76','#fff3dc','chrome'],cquiet:['שעון שקט','#d9cdf2','#1e1533','hairline'],chand:['שעון מחוגים','#f2b52c','#211500','porcelain'],cword:['שעון במילים','#e8331f','#fff4e2','hebrew'],cinfo:['שעון עם נתונים','#1f6bff','#ffffff','f-dusk'],
 shop:['הסדנה','#2b2d33','#ffffff']};
// makers, by the first letter of their designs: the field, the letters on it, the watch on the cover
const HOUSES={r:['#0b5a34','#f3e6c0','r-sub'],o:['#a3142a','#ffffff','o-smp'],p:['#3b2616','#f1ddbb','p-naut'],a:['#123a63','#e9f1fa','a-ro'],v:['#5d1a2c','#f6dfd6','v-ov'],l:['#d8cfbf','#1d1a16','l-one'],c:['#b3122c','#fff1e4','c-bal'],i:['#25303a','#eef3f6','i-pil'],b:['#ffcf2e','#1c1500','b-nav'],t:['#4b5540','#f2ecd2','t-lum'],k:['#1d4584','#eef1f6','k-any'],x:['#ff5a2a','#1c0600','x-diver']};
const catOf=(k,items)=>{const c=CATS[k],h=c?null:HOUSES[(items[0].id||'x')[0]]||HOUSES.x,[n,b,f,on]=c||[k,...h],top=items.find(i=>i.id===on)||items[0];return {k,n,b,f,lx:!c,items,get cover(){return top.id&&top.shape!=='wide'?posterOf(top.id,0,top.shape):top.poster()}}};

const NAV={ways:[['shelf','מדף'],['floors','קומות'],['wheel','גלגל']],
 get rows(){return APP.tab==='widget'?HALL.rows:DECK.rows},get row(){return APP.tab==='widget'?Math.max(0,HALL.row):DECK.row},rise(r){APP.tab==='widget'?HALL.go(r):DECK.rise(r)},
 get way(){return S.nav||'shelf'},
 set(w){S.nav=w;save();NATIVE.tick();this.apply()},
 apply(){document.body.dataset.nav=this.way;DECK.vert=this.way==='floors'&&APP.tab==='watch';APP.layout();if(!HALL.on&&DECK.rows.length)DECK.load(DECK.rows,DECK.row,DECK.to);this.mark()},
 // the open category, wherever it shows: the button beside the dock, the next floor, the rail
 mark(){const R=this.rows,c=R[this.row],n=R[this.row+1];if(!c)return;const u=`url("${c.cover}")`,i=$('catb').firstElementChild;if(i.style.backgroundImage!==u)i.style.backgroundImage=u;i.classList.toggle('sq',c.items[0].shape!=='round');$('next').innerHTML=n?ic('chev')+`<span>${esc(n.n)}</span>`:'';RAIL.draw();this.fresh()},
 // a category with something new in it, other than the open one
 fresh(){const R=this.rows,on=R.map(c=>FRESH.cat(c));$('catb').classList.toggle('dotted',on.some((x,i)=>x&&i!==this.row));[...$('rail').children].forEach((e,i)=>e.classList.toggle('fr',!!on[i]))},
 go(k){if(APP.tab==='widget'){HALL.go(k);return}const r=DECK.rows.findIndex(c=>c.k===k);if(r>=0){DECK.land();DECK.rise(r)}},
 open(){NATIVE.tick();if(this.way==='wheel')WHEEL.open();else this.shelf()},
 shelf(){const R=this.rows,at=R[this.row],tile=(c,w)=>`<button class="cat${w?' w':''}${c.lx?' lx':''}" data-cat="${esc(c.k)}" ${press(c===at)} style="--b:${c.b};--f:${c.f}"><b>${esc(c.n)}</b><small>${c.items.length}</small>${FRESH.cat(c)?'<em class="nw">חדש</em>':''}<img alt="" loading="lazy" decoding="async" class="${c.items[0].shape}" src="${c.cover}"></button>`;
  const own=R.filter(c=>['recent','liked','mine'].includes(c.k)),lux=R.filter(c=>c.lx),rest=R.filter(c=>!own.includes(c)&&!c.lx),wide=(l,i)=>l.length%2&&i===0;
  const part=(n,l)=>l.length?`<div>${n?`<h2>${n}</h2>`:''}<div class="cats">${l.map((c,i)=>tile(c,wide(l,i))).join('')}</div></div>`:'';SHEET.open(part('',own)+part(own.length&&lux.length?'הסטודיו':'',rest)+part('יוקרה',lux),true);
  const on=$('sheetc').querySelector('.cat[aria-pressed=true]');if(on){const y=on.offsetTop-$('sheetc').clientHeight*.42;if(y>0)$('sheetc').scrollTop=y}},
 // in the settings: a small moving picture of each way
 pics:{shelf:'<rect x="14" y="34" width="72" height="80" rx="13" fill="#3a3a40"/><g class="up"><rect x="21" y="42" width="28" height="27" rx="8" fill="#ff4d6d"/><rect x="51" y="42" width="28" height="27" rx="8" fill="#0e8b92"/><rect x="21" y="72" width="28" height="27" rx="8" fill="#f2b52c"/><rect x="51" y="72" width="28" height="27" rx="8" fill="#1f6bff"/></g>',
  floors:'<g class="fl"><circle cx="50" cy="-10" r="24" fill="#0e8b92"/><circle cx="50" cy="50" r="24" fill="#f2b52c"/><circle cx="50" cy="110" r="24" fill="#ff4d6d"/></g><path d="M80 30v3M80 38v3M76 47h5M80 55v3M80 63v3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
  wheel:'<circle cx="50" cy="104" r="62" fill="#3a3a40"/><g class="wh">'+['#ff4d6d','#f2b52c','#0e8b92','#1f6bff','#ff4d6d','#f2b52c','#0e8b92'].map((c,i)=>`<circle cx="50" cy="57" r="11" fill="${c}" transform="rotate(${(i-3)*30} 50 104)"/>`).join('')+'</g>'},
 choice(){return `<div class="card" data-new="s:nav"><b class="ct">מעבר בין קטגוריות</b><div class="g3 ways">${this.ways.map(([k,n])=>`<button class="tile" data-way="${k}" ${press(this.way===k)}><svg viewBox="0 0 100 100" aria-hidden="true">${this.pics[k]}</svg>${n}</button>`).join('')}</div></div>`}};

/* ---------- floors: a rail at the edge for the far ones ---------- */
const RAIL={at:null,last:-1,
 draw(){const e=$('rail'),R=NAV.rows,n=R.length;if(e.childElementCount!==n)e.innerHTML='<i></i>'.repeat(n);[...e.children].forEach((x,i)=>{const on=i===NAV.row,f=this.at===null?(on?1:0):Math.max(on?.6:0,Math.exp(-((i-this.at)**2)/3.2));x.style.top=(i+.5)/n*100+'%';x.style.transform=`scaleX(${1+f*(this.at===null?.9:1.9)})`;x.style.opacity=.45+.55*f});e.setAttribute('aria-valuemax',n);e.setAttribute('aria-valuenow',NAV.row+1);R[NAV.row]&&e.setAttribute('aria-valuetext',R[NAV.row].n)},
 move(ev){const e=$('rail'),b=e.getBoundingClientRect(),n=NAV.rows.length,q=Math.max(0,Math.min(n-.01,(ev.clientY-b.top)/b.height*n)),c=Math.floor(q);this.at=q-.5;const u=$('bub');u.style.top=ev.clientY+'px';if(c!==this.last){this.last=c;const k=NAV.rows[c];u.innerHTML=`<i style="background-image:url('${k.cover}')"></i>${esc(k.n)}`;NATIVE.tick();NAV.rise(c)}this.draw()},
 end(){this.at=null;this.last=-1;DECK.hush=false;$('bub').classList.remove('on');this.draw()}};
{const e=$('rail');let id=null;e.onpointerdown=ev=>{if(id!==null)return;id=ev.pointerId;e.setPointerCapture(id);DECK.hush=true;$('bub').classList.add('on');RAIL.move(ev)};e.onpointermove=ev=>{if(ev.pointerId===id)RAIL.move(ev)};const end=ev=>{if(ev.pointerId!==id)return;id=null;RAIL.end()};e.onpointerup=e.onpointercancel=e.onlostpointercapture=end}

/* ---------- the wheel ---------- */
const WHEEL={step:22,on:false,p:0,v:0,to:0,coins:[],shown:-1,
 count(n){const w=APP.tab==='watch';return n===1?(w?'שעון אחד':'ווידג׳ט אחד'):n+(w?' שעונים':' ווידג׳טים')},
 size(){const W=innerWidth,r=this.r=Math.min(W*.68,300);this.cy=r*.18-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sb'))||0);const k=$('knurl').style;$('disc').style.setProperty('--cy',this.cy+'px');k.left=k.top=-r+'px';k.width=k.height=r*2+'px';$('wname').style.top=innerHeight+this.cy-r-96+'px'},
 open(){const R=NAV.rows;if(APP.tab==='watch')DECK.land();this.size();$('coins').innerHTML=R.map(c=>`<i class="${c.items[0].shape}${FRESH.cat(c)?' dotted':''}" style="background-image:url('${c.cover}')"></i>`).join('');this.coins=[...$('coins').children];this.p=this.to=NAV.row;this.v=0;this.shown=-1;this.on=true;DECK.hush=true;document.body.classList.add('wheeling');APP.place();this.draw()},
 close(){clearTimeout(this.t);if(!this.on)return;this.on=false;DECK.hush=false;document.body.classList.remove('wheeling');APP.place()},
 later(ms=1000){clearTimeout(this.t);this.t=setTimeout(()=>this.close(),ms)},
 draw(){const R=NAV.rows,z=this.r-58;this.coins.forEach((e,i)=>{const d=i-this.p,a=-d*this.step*Math.PI/180,f=Math.exp(-d*d*1.6);if(Math.abs(d)>5.2){e.style.visibility='hidden';return}e.style.visibility='';e.style.transform=`translate(${(Math.sin(a)*(z+f*10)).toFixed(1)}px,${(-Math.cos(a)*(z+f*10)).toFixed(1)}px) scale(${(.82+f*.42).toFixed(3)})`;e.style.zIndex=Math.round(f*10);e.style.opacity=(.6+.4*f).toFixed(3)});
  $('knurl').style.setProperty('--a',(this.p*this.step).toFixed(2)+'deg');const c=Math.max(0,Math.min(R.length-1,Math.round(this.p)));if(c!==this.shown){const first=this.shown<0;this.shown=c;$('wname').innerHTML=`<b${R[c].lx?' class="lx"':''}>${esc(R[c].n)}</b><span>${this.count(R[c].items.length)}</span>`;if(!first){NATIVE.tick();NAV.rise(c)}}},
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
