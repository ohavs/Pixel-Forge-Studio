// The workshop's own place: the first category of the watches. A watch starts here from nothing and is put together piece by piece (shop.js knows the pieces, smith.js colours them).
// On the bench every layer is a picture of its own, so a finger moves it without anything being drawn again.
const WTABS=[['plate','לוח','<circle cx="12" cy="12" r="8.500"/>'],['bezel','טבעת','<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="5"/>'],['hours','שעות','<path d="M12 3.500v4M12 16.500v4M3.500 12h4M16.500 12h4M6 6l1.600 1.600M16.400 16.400L18 18M18 6l-1.600 1.600M7.600 16.400L6 18"/>'],['track','דקות','<circle cx="12" cy="12" r="8.500" stroke-dasharray="1.200 2.140"/>'],['hands','מחוגים','<path d="M12 12L8 7M12 12l6.500-3.500"/><circle cx="12" cy="12" r="1.400"/><path d="M12 13.400V19"/>'],['sub','חוגות','<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="15.500" r="2.600"/><path d="M12 15.500V14"/>'],['window','חלונות','<rect x="4" y="7" width="16" height="10" rx="2.500"/><path d="M9.500 10.500v3.500M13.500 10.500h2v1.700h-2v1.800h2"/>'],['logo','לוגו','<path d="M5 18l-1.500-9 4.500 4L12 6l4 7 4.500-4L19 18z"/>'],['text','טקסט','<path d="M5.500 7.500V5.500h13v2M12 5.500v13M9.500 18.500h5"/>']];
const WINK=['#0b0c0e','#33373d','#8d9299','#c9ccd0','#f3f2ec','#efe3c4','#c8a56a','#7a4b2a','#7d1020','#c4152f','#e2542b','#f2a516','#f4d23c','#7fae3c','#1f7a41','#0b4a2c','#0f6f6c','#8ed6cf','#54b4e8','#1f66c1','#123f8c','#0a1c46','#5a3a9a','#e58fb0'];
const WKIND={m:'מתכת',l:'זוהר',s:'צבע',p:'צבע',i:'הדפסה'},WFN=[['S','שניות'],['Q','30 דקות'],['Z','12 שעות'],['D','24 שעות'],['T','תאריך'],['W','יום'],['N','חודש'],['B','סוללה']];
const WHAND=[['set','סט'],['h','שעות'],['m','דקות'],['s','שניות'],['g','24 שעות']];

/* ---------- what was made here ---------- */
const WORKS={
 get list(){return S.shop||(S.shop=[])},
 own:m=>({key:'w:'+m.k,sec:'shop',work:m,name:m.n,shape:'round',canvas:SHAPES3.round,get face(){return m.face},get sub(){return (m.sent?'נשלח ':'נשמר ')+BOOK.when(m)},poster:()=>m.th||''}),
 fresh:{key:'new',isNew:true,sec:'shop',name:'שעון חדש',sub:'מאפס, או משעון קיים',shape:'round',get canvas(){return SHAPES3.round},face:null,poster:()=>''},
 rows(){return [['shop',[...this.list.map(this.own),this.fresh]]]},
 name(){let n=this.list.length+1;while(this.list.some(m=>m.n==='שעון '+n))n++;return 'שעון '+n},
 async put(m,f){const known=m&&this.list.includes(m);if(known&&sigOf(m.face)===sigOf(f))return m;if(!known){m={k:Date.now().toString(36),n:m&&m.n||this.name()};}m.face=f;m.t=Date.now();delete m.sent;delete m.raw;const i=this.list.indexOf(m);if(i>=0)this.list.splice(i,1);this.list.unshift(m);save();m.th=f.d==='shop'?await SHOP.glance(f.w):await thumb(f,WATCH);save();return m},
 async sent(item,f){let m=item&&item.work;if(!m||sigOf(m.face)!==sigOf(f))m=await this.put(m,f);m.sent=1;delete m.raw;m.t=Date.now();save();return m},
 rename(m){SHEET.open(`<h1>שם לשעון</h1><div class="card man"><label>איך לקרוא לו<input id="w-nm" maxlength="24" dir="auto" autocomplete="off" value="${esc(m.n)}"></label></div><div class="btns"><button class="cta" id="w-ok">סיום</button></div>`);const i=$('w-nm');i.focus();i.select();const ok=()=>{const t=i.value.trim();SHEET.close();if(t&&t!==m.n){m.n=t;save();APP.reload('w:'+m.k,'shop',false)}};$('w-ok').onclick=()=>{NATIVE.tick('pop');ok()};i.onkeydown=e=>{if(e.key==='Enter')ok()}},
 copy(m){const c={...clone(m),k:Date.now().toString(36),n:this.name(),t:Date.now()};delete c.sent;this.list.splice(this.list.indexOf(m),0,c);save();return c},
 drop(m){const i=this.list.indexOf(m);this.list.splice(i,1);save();return ()=>{this.list.splice(i,0,m);save()}}};

/* ---------- the bench: every layer a picture that can be moved ---------- */
const BENCH={nodes:new Map(),night:false,u:1,
 get el(){return $('wstage')},
 // colours are asked for one after the other; of several wishes for one layer only the last is made
 want:new Map(),busy:new Set(),ask(id,job){this.want.set(id,job);if(this.busy.has(id))return;this.busy.add(id);(async()=>{while(this.want.has(id)){const j=this.want.get(id);this.want.delete(id);try{await j()}catch(e){fault('bench',e)}}this.busy.delete(id);if(!this.busy.size)this.idle.splice(0).forEach(f=>f())})()},
 idle:[],settled(){return this.busy.size?new Promise(r=>this.idle.push(r)):Promise.resolve()},
 clear(){for(const n of this.nodes.values())n.el.remove();this.nodes.clear();this.want.clear()},
 // lazy: sizes follow the finger, sharpness comes when it rests
 sync(w,lazy){const U=this.u=APP.D/450,seen=new Set(),R=SHOP.open(w),px=U*(APP.at.work[1]||1)*Math.min(3,devicePixelRatio||1),night=this.night&&{amb:.02,glow:SHOP.lumeOf(w)[1],flat:null},lit=w.l.some(l=>SHOP.cat(l)==='hours'&&SHOP.D[l.e].e);let z=0;
  const node=(id,kind)=>{seen.add(id);let n=this.nodes.get(id);if(n&&n.kind!==kind){n.el.remove();this.nodes.delete(id);n=null}if(!n){const el=document.createElement('div');el.className='wl '+kind;const c=document.createElement('canvas');el.append(c);this.el.append(el);n={el,c,kind,key:''};this.nodes.set(id,n)}n.el.style.zIndex=++z;return n};
  const box=(n,b,k,x,y)=>{const s=n.c.style;s.width=(b[2]-b[0])*k*U+'px';s.height=(b[3]-b[1])*k*U+'px';n.el.style.transform=`translate(${((225+x)*U).toFixed(2)}px,${((225+y)*U).toFixed(2)}px)`;s.left=b[0]*k*U+'px';s.top=-b[3]*k*U+'px'};
  const show=(n,bm,extra)=>{const x=n.c.getContext('2d');n.c.width=bm.width;n.c.height=bm.height;x.drawImage(bm,0,0);bm.close&&bm.close();extra&&extra(x)};
  for(const q of SHOP.dialOf(w)){const l=q.l,id='d'+l.i,n=node(id,q.c);
   if(q.c==='text'){const t=SHOP.text(l);box(n,t.box,1,q.x,q.y);const Z=px*1.2,key=[l.t,l.f,l.z,l.c,l.b,l.s,Z|0].join('|');n.el.style.opacity=night?0:1;if(!lazy&&n.key!==key){n.key=key;const c=t.draw(Z);show(n,c)}else if(lazy&&n.key!==key){const c=t.draw(px*.7);show(n,c);n.key=''}continue}
   const e=SHOP.D[l.e],Z=Math.min(px*q.k,960/450*(e.q||1)),c=SHOP.cols(l),look=[l.e,c.join(),q.off?q.off.join():'',!!night,night?w.g:'',e.num?SHOP.inkOn(l)+(l.he||''):''].join('|');box(n,e.box,q.k,q.x,q.y);
   if(lazy&&n.look===look)continue;const key=look+Z.toFixed(2);if(n.key===key)continue;const other=n.of!==l.e;n.key=key;n.look=look;n.of=l.e;
   this.ask(id,async()=>{const bm=await SHOP.work.do('tint',{e:SHOP.plain(e),c,z:Z,off:q.off,night:night&&{...night,flat:e.c==='hours'&&!lit?SHOP.flat(w):null}});if(!n.el.isConnected)return;show(n,bm,x=>{if(!e.num||night)return;const [cnt]=SHOP.KEYN[e.num.t],s=SHOP.strip({...l,k:1},Z),i={dom:27,big:27,dow:3,mon:11}[e.num.t],W=s.width/cnt;x.drawImage(s,i*W,0,W,s.height,(-e.num.w/2-e.box[0])*Z,(e.box[3]-e.num.h/2)*Z,W,s.height)});if(other)n.c.animate([{opacity:0},{opacity:1}],{duration:200})})}
  const T={H:304,M:48,S:216,D:152,Q:0,T:325,W:154,N:330,B:34};
  for(const h of SHOP.handsOf(w)){const own=h.x||h.y||h.l.h,id=(own?'s':'h')+h.l.i,n=node(id,'hand'),e=h.e,a=h.turn==='H'&&own?0:T[h.turn]||0,Z=Math.min(px*h.k,960/450*(e.q||1)),c=e.p.map((p,i)=>h.c&&h.c[i]||p[1]);box(n,e.box,h.k,h.x,h.y);n.c.style.transformOrigin=`${-e.box[0]*h.k*U}px ${e.box[3]*h.k*U}px`;n.c.style.transform=`rotate(${a}deg)`;n.c.classList.toggle('run',h.turn==='S');n.el.style.opacity=night&&h.turn==='S'&&!own?0:1;
   const look=[e.id,c.join(),!!night,night?w.g:''].join('|');if(lazy&&n.look===look)continue;const key=look+Z.toFixed(2);if(n.key===key)continue;const other=n.of!==e.id;n.key=key;n.look=look;n.of=e.id;
   this.ask(id,async()=>{const bm=await SHOP.work.do('tint',{e:SHOP.plain(e),c,z:Z,i:Math.round(a/15)%24,night:night&&{amb:.05,glow:night.glow,flat:SHOP.flat(w)}});if(!n.el.isConnected)return;show(n,bm);if(other)n.c.animate([{opacity:0},{opacity:1}],{duration:200})})}
  for(const [id,n] of this.nodes)if(!seen.has(id)){n.el.remove();this.nodes.delete(id);this.want.delete(id)}
  this.el.classList.toggle('bare',!w.l.length);this.frame()},
 // the frame around the chosen piece, with a corner to pull
 frame(){const l=WRK.on&&WRK.free(),f=$('wframe');f.hidden=!l||this.night;if(!l)return;const [W,H]=SHOP.half(l),U=this.u,b=6;f.style.cssText=`width:${(2*W+2*b)*U}px;height:${(2*H+2*b)*U}px;transform:translate(${(225+(l.x||0)-W-b)*U}px,${(225+(l.y||0)-H-b)*U}px)`},
 guides(l){$('wguide').innerHTML=(l||[]).map(([x1,y1,x2,y2])=>`<path d="M${225+x1} ${225+y1}L${225+x2} ${225+y2}"/>`).join('')}};

/* ---------- the editor ---------- */
const WRK={on:false,cat:'plate',sel:null,part:0,hk:'set',fn:'S',f:null,m:null,hist:[],hi:0,pick:null,
 get w(){return this.f.w},one(c){return this.w.l.find(l=>SHOP.cat(l)===c)},layer(i=this.sel){return this.w.l.find(l=>l.i===i)},
 // the chosen piece that may stand anywhere
 free(){const l=this.layer();return l&&SHOP.FREE.includes(SHOP.cat(l))?l:null},
 // what the panel is about right now: one piece, or for a set of hands several
 now(){const c=this.cat;if(c==='hands')return this.hk==='set'?['h','m','s'].map(k=>this.one(k)).filter(Boolean):[this.one(this.hk)].filter(Boolean);if(SHOP.ONE.includes(c))return [this.one(c)].filter(Boolean);const l=this.free();return l?[l]:[]},
 open(m,f){this.m=m;this.f=clone(f||m.face);this.hist=[JSON.stringify(this.f)];this.hi=0;this.on=true;this.sel=null;this.part=0;this.pick=null;this.cat='plate';this.hk='set';BENCH.night=false;$('w-night').setAttribute('aria-pressed',false);DECK.locked=true;DECK.unlive();document.body.dataset.work='1';document.body.dataset.mode='edit';APP.layout();BENCH.clear();BENCH.sync(this.w);this.tabs();this.pane();this.btns();sendLabel();SHOP.work.start()},
 get changed(){return this.hist[this.hi]!==this.hist[0]||!this.m&&this.w.l.length>0},
 // not in the list yet, or not as it is now
 get unsaved(){return this.changed&&this.w.l.length>0&&!(this.m&&sigOf(this.m.face)===sigOf(this.f))},
 async close(){if(!this.on)return;const keep=this.unsaved;this.on=false;this.sel=null;BENCH.guides();$('wframe').hidden=true;let m=this.m;
  if(keep){const f=clone(this.f);$('wstage').classList.add('wait');m=await WORKS.put(m,f)}
  document.body.dataset.mode='home';delete document.body.dataset.work;$('wstage').classList.remove('wait');DECK.locked=false;APP.layout();sendLabel();APP.reload(m?'w:'+m.k:'new','shop');if(keep)toast('נשמר בסדנה');setTimeout(()=>{if(!this.on)BENCH.clear()},400)},
 btns(){$('e-undo').disabled=this.hi===0;$('e-redo').disabled=this.hi>=this.hist.length-1},
 commit(){const j=JSON.stringify(this.f);if(j===this.hist[this.hi])return;this.hist.length=this.hi+1;this.hist.push(j);if(this.hist.length>80)this.hist.shift();this.hi=this.hist.length-1;this.btns()},
 go(d){const n=this.hi+d;if(n<0||n>=this.hist.length)return;this.hi=n;this.f=JSON.parse(this.hist[n]);if(!this.layer())this.sel=null;NATIVE.tick();this.draw();this.pane(true);this.btns()},
 draw(lazy){BENCH.sync(this.w,lazy)},
 done(still=true){this.draw();this.commit();this.pane(still)},
 tabs(){$('wtabs').innerHTML='<i id="wtabp"></i>'+WTABS.map(([k,n,p])=>`<button data-wt="${k}" ${press(k===this.cat)}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}</button>`).join('');this.mark()},
 mark(){const b=$('wtabs').querySelector(`[data-wt=${this.cat}]`);[...$('wtabs').querySelectorAll('button')].forEach(x=>x.setAttribute('aria-pressed',x===b));const p=$('wtabp').style;p.width=b.offsetWidth+'px';p.transform=`translateX(${b.offsetLeft}px)`;const s=$('wtabs');s.scrollTo({left:b.offsetLeft-s.clientWidth/2+b.offsetWidth/2,behavior:'smooth'})},
 tab(k,sel=null){const same=k===this.cat;this.cat=k;this.part=0;this.pick=null;if(!SHOP.ONE.includes(k)&&k!=='hands'){const l=this.w.l.filter(l=>this.home(l)===k);this.sel=sel||(this.layer()&&this.home(this.layer())===k?this.sel:l.length?l[l.length-1].i:null);const s=this.layer();if(k==='sub'&&s)this.fn=SHOP.D[s.e].fn}else this.sel=null;this.mark();BENCH.frame();this.pane(same)},
 home(l){const c=SHOP.cat(l);return c==='lens'?'window':SHOP.HANDS.includes(c)?'hands':c},
 /* ---- putting pieces in ---- */
 R(){return SHOP.open(this.w)},
 bare(id){return SHOP.D[id]},
 // a new free piece goes to the first good place nobody stands in
 place(l){const c=SHOP.cat(l),R=this.R(),e=SHOP.D[l.e];if(c==='sub'){l.k=+(.31*R/((e.box[2]-e.box[0])/2-3)).toFixed(3)}else if(c==='window'){l.k=+(R/175).toFixed(3)}else if(c==='logo'){const w=(e.box[2]-e.box[0])/2-3;l.k=+Math.min(R/150,.42*R/w).toFixed(3)}else if(c==='text')l.z=Math.round(R*.08);else if(c==='lens'){const d=this.w.l.find(q=>q.e!=='text'&&SHOP.D[q.e].num&&'domdowbig'.includes(SHOP.D[q.e].num.t)),h=d?SHOP.half(d):[27*R/175,17*R/175];l.k=+((h[0]*2+20)/80).toFixed(3);l.x=d?d.x:.66*R;l.y=d?d.y:0;return}
  const [W,H]=SHOP.half(l),edge=R*.83-W,t=e&&e.num&&e.num.t,P={sub:[[0,.47],[-.47,0],[.47,0],[0,-.47]],window:t==='dow'?[[0,-.5],[0,.5]]:t==='mon'?[[0,.5],[0,-.5]]:t==='big'?[[0,-.45],[0,.45]]:[[edge/R,0],[0,.62],[-edge/R,0]],logo:[[0,-.52],[0,.45],[0,-.25]],text:[[0,.36],[0,.52],[0,-.3],[0,.68],[0,.22],[0,-.2],[0,-.55]]}[c];
  const hit=([x,y])=>this.w.l.some(q=>{if(!SHOP.FREE.includes(SHOP.cat(q)))return false;const [w,h]=SHOP.half(q);return Math.abs((q.x||0)-x*R)<w+W-2&&Math.abs((q.y||0)-y*R)<h+H-2}),p=P.find(p=>!hit(p))||P[P.length-1];l.x=Math.round(p[0]*R);l.y=Math.round(p[1]*R)},
 choose(id){const e=SHOP.D[id],c=e.c,w=this.w;NATIVE.tick();
  if(SHOP.ONE.includes(c)){let l=this.one(c);const R0=this.R();if(l){if(l.e===id){this.pane(true);return}const was=SHOP.D[l.e];l.c=this.carry(l,was,e);l.e=id;delete l.off;if(c==='bezel')delete l.k}else w.l.push(l=wlay(id));this.part=Math.min(this.part,e.p.length-1);if(c==='bezel')this.refit(R0)}
  else{let l=this.free();const like=l&&this.home(l)===this.cat&&!e.lens===!SHOP.D[l.e]?.lens&&(!e.num||!SHOP.D[l.e].num||true);
   if(l&&like&&SHOP.cat(l)!=='text'&&(c!=='window'||e.num&&SHOP.D[l.e].num&&SHOP.D[l.e].num.t===e.num.t||this.kin(e,SHOP.D[l.e]))){const was=SHOP.D[l.e],[W]=SHOP.half(l);l.c=this.carry(l,was,e);l.e=id;if(c==='sub'){const nw=(e.box[2]-e.box[0])/2-3;l.k=+(W/nw).toFixed(3);if(e.fn!==was.fn)delete l.off}}
   else{l=wlay(id);if(c==='sub'){l.h=this.lastH||'s-dayt';if(this.lastHC)l.hc=this.lastHC}this.place(l);w.l.push(l);this.sel=l.i}
   if(e.num){const twin=w.l.find(q=>q!==l&&q.e!=='text'&&SHOP.D[q.e].num&&this.key(q.e)===this.key(id));if(twin)w.l.splice(w.l.indexOf(twin),1)}this.part=Math.min(this.part,this.parts(l).length-1)}
  this.done()},
 key(id){const t=SHOP.D[id].num.t;return t==='big'?'dom':t},kin(a,b){return a.num&&b.num&&{dom:1,big:1}[a.num.t]&&{dom:1,big:1}[b.num.t]},
 // the colours go along to the next shape, part by part of the same kind
 carry(l,a,b){if(!l.c)return undefined;const used=new Set(),c=b.p.map(p=>{const i=a.p.findIndex((q,i)=>!used.has(i)&&l.c[i]&&(q[0]===p[0]||'sp'.includes(q[0])&&'sp'.includes(p[0])));if(i<0)return null;used.add(i);return l.c[i]});return c.some(Boolean)?c:undefined},
 // another opening: everything that stands on the dial moves with it
 refit(R0){const k=this.R()/R0;if(Math.abs(k-1)<.002)return;for(const l of this.w.l)if(SHOP.FREE.includes(SHOP.cat(l))){l.x=Math.round((l.x||0)*k);l.y=Math.round((l.y||0)*k);if(l.e==='text'){l.z=+(l.z*k).toFixed(1);if(l.b)l.b=Math.round(l.b*k)}else l.k=+((l.k||1)*k).toFixed(3)}},
 set(id){const R=['H-','M-','S-'];NATIVE.tick();for(const [i,p] of R.entries()){const e=SHOP.D[p+id]||(i===2?SHOP.D['S-'+({exp:'sub',dd:'dj',kray:'por',lan:'por',pan:'pil',pat:'naut'}[id]||'dj')]:null);if(!e)continue;const c='hms'[i];let l=this.one(c);if(l){l.c=this.carry(l,SHOP.D[l.e],e);l.e=e.id}else this.w.l.push(wlay(e.id))}this.done()},
 drop(){const L=this.now();if(!L.length)return;const R0=this.R();for(const l of L)this.w.l.splice(this.w.l.indexOf(l),1);if(this.cat==='bezel')this.refit(R0);this.sel=null;NATIVE.tick('pop');const n=this.w.l.filter(l=>this.home(l)===this.cat);if(n.length&&!SHOP.ONE.includes(this.cat)&&this.cat!=='hands')this.sel=n[n.length-1].i;this.done()},
 /* ---- colours: a part is a kind of material in one piece, or the same kind in a set ---- */
 parts(l){const L=l?[l]:this.now(),o=[];if(!L.length)return o;if(L[0].e==='text')return [{n:'צבע',k:'t',get:()=>L[0].c||'#ffffff',set:v=>{L[0].c=v}}];
  const many=L.length>1;L.forEach(l=>{const e=SHOP.D[l.e],c=SHOP.cols(l),count={};e.p.forEach((p,i)=>{const n=count[p[0]]=(count[p[0]]||0)+1;if(many){const q=o.find(x=>x.k===p[0]&&x.nth===n);const put=v=>{l.c=l.c||e.p.map(()=>null);l.c[i]=v};if(q){const s=q.set;q.set=v=>{s(v);put(v)}}else o.push({k:p[0],nth:n,d:p[1].split('/')[0],n:WKIND[p[0]],get:()=>(l.c&&l.c[i]||c[i]).split('/')[0],set:put})}else o.push({k:p[0],nth:n,d:p[1].split('/')[0],n:WKIND[p[0]],get:()=>(l.c&&l.c[i]||SHOP.cols(l)[i]).split('/')[0],set:v=>{l.c=l.c||e.p.map(()=>null);l.c[i]=v}})})});
  const twice={};o.forEach(p=>twice[p.n]=(twice[p.n]||0)+1);const at={};o.forEach(p=>{if(twice[p.n]>1){at[p.n]=(at[p.n]||0)+1;p.n+=' '+at[p.n]}});
  if(!many){const l=L[0],e=SHOP.D[l.e];if(e.num){const p=o.find(x=>x.k==='i');if(p)p.n='רקע';const m=o.find(x=>x.k==='m');if(m)m.n='מסגרת';o.push({n:'ספרות',k:'n',get:()=>SHOP.inkOn(l),set:v=>{l.n=v}})}
   if(e.c==='sub'&&SHOP.D[l.h]){const h=SHOP.D[l.h];h.p.forEach((p,i)=>o.push({n:h.p.length>1?'מחוג '+(i+1):'מחוג',k:p[0],hand:1,get:()=>l.hc&&l.hc[i]||p[1],set:v=>{l.hc=l.hc||h.p.map(()=>null);l.hc[i]=v;this.lastHC=[...l.hc]}}))}}
  return o.filter(p=>!(L[0].e!=='text'&&(SHOP.D[L[0].e].lens||SHOP.D[L[0].e].num&&p.d==='#808080')))},
 paint(v){const P=this.parts()[this.part];if(!P)return;P.set(v)},
 /* ---- the panel ---- */
 sw(c,on,n=''){const m=SHOP.METALS[c],h=m||c;return `<button class="wsw${m?' mt':''}" data-c="${c}" ${press(on)} aria-label="${n||c}" style="--c:${h}"></button>`},
 colours(){const P=this.parts();if(!P.length)return '';const p=P[Math.min(this.part,P.length-1)],v=p.get(),met=Object.keys(SHOP.METALS),own0=p.k==='m'?met.concat(WINK):p.k==='t'?WINK.slice(4,5).concat(met,WINK.filter((_,i)=>i!==4)):WINK,list=p.d&&!own0.includes(p.d)?[p.d,...own0]:own0,own=!list.includes(v);
  return `<div class="wps">${P.map((q,i)=>`<button data-wp="${i}" ${press(i===this.part)}><i class="${SHOP.METALS[q.get()]?'mt':''}" style="--c:${SHOP.METALS[q.get()]||q.get()}"></i>${q.n}</button>`).join('')}</div><div class="rowx wcs"><button class="wsw any" data-any="1" ${press(!!this.pick||own)} aria-label="כל צבע"></button>${list.map(c=>this.sw(c,c===v)).join('')}</div>${this.pick?`<div class="wpk">${slider('c:h',['גוון',0,359,1,()=>''],Math.round(this.pick[0]),'hue pick')}${slider('c:s',['עוצמת צבע',0,1,.01,()=>''],this.pick[1],'sat pick')}${slider('c:l',['בהירות',0,1,.01,()=>''],this.pick[2],'lum pick')}</div>`:''}${p.k==='l'?`<div class="wps gl"><span>בלילה</span>${Object.entries(SHOP.GLOWS).map(([k,[c]])=>`<button data-gl="${k}" ${press((this.w.g||'blue')===k)} aria-label="זוהר"><i style="--c:${c};box-shadow:0 0 12px ${c}"></i></button>`).join('')}</div>`:''}`},
 tile(e,on,n=e.n){return `<button class="wt" data-e="${e.id}" ${press(on)}><img loading="lazy" decoding="async" src="shop/${e.id}/t.webp" alt=""><span dir="auto">${esc(n)}</span></button>`},
 // the shapes the panel offers now, also for the sheet that shows them side by side
 all(){const c=this.cat,D=SHOP.D;return c==='hands'?this.hk==='set'?SHOP.of('m').map(e=>e.id.slice(2)).filter(k=>D['H-'+k]):SHOP.of(this.hk):c==='sub'?SHOP.of('sub').filter(e=>e.fn===this.fn):SHOP.of(c)},
 duo(k){const D=SHOP.D,l=this.one('h'),m=this.one('m'),im=e=>`<img loading="lazy" src="shop/${e.id}/t.webp" alt="" style="--h:${e.box[3]-e.box[1]};--b:${-e.box[1]}">`;return `<button class="wt" data-set="${k}" ${press(l&&l.e==='H-'+k&&m&&m.e==='M-'+k)}><span class="duo">${im(D['H-'+k])}${im(D['M-'+k])}</span><span>${esc(D['M-'+k].n)}</span></button>`},
 whole(){const l=this.now()[0],L=this.all();SHEET.open(`<h1>${this.cat==='hands'?'מחוגים':WTABS.find(t=>t[0]===this.cat)[1]}</h1><div class="wall">${L.map(e=>typeof e==='string'?this.duo(e):this.tile(e,l&&l.e===e.id,this.cat==='sub'?e.n.split(' · ')[0]:e.n)).join('')}</div>`,true)},
 size(L){const l=L[0];if(!l)return '';if(l.e==='text')return slider('z',['גודל',5,60,.5,v=>Math.round(v)],l.z||14);const c=SHOP.cat(l),k=l.k||1;if(SHOP.FREE.includes(c))return slider('k',['גודל',.3,2.4,.01,v=>Math.round(v*100)+'%'],k);return slider('k',['גודל',c==='bezel'||c==='plate'?1:.5,c==='bezel'?1.5:1.6,.01,v=>Math.round(v*100)+'%'],k)},
 pane(still){const p=$('wpane'),y=p.scrollTop,c=this.cat,L=this.now(),l=L[0],D=SHOP.D,x=[...p.querySelectorAll('.rowx')].map(r=>r.scrollLeft);let h='';
  const many=c!=='text'&&this.all().length>6,head=(n,mid='')=>`<div class="wh"><b>${n}</b>${mid}<span class="grow"></span>${many?`<button class="ib" data-all="1" aria-label="הכול יחד">${ic('grid')}</button>`:''}`+`${L.length?`<button class="ib danger" data-del="1" aria-label="הסרה">${ic('trash')}</button>`:''}</div>`,row=s=>`<div class="rowx wts">${s}</div>`;
  const inst=()=>{const all=this.w.l.filter(l=>this.home(l)===c);return all.length?`<div class="wins">${all.map(l=>`<button data-in="${l.i}" ${press(l.i===this.sel)} aria-label="${esc(l.e==='text'?l.t:D[l.e].n)}">${l.e==='text'?`<em>${esc((l.t||' ').slice(0,6))}</em>`:`<img src="shop/${l.e}/t.webp" alt="">`}</button>`).join('')}<button data-in="0" class="add" ${press(!this.free())} aria-label="הוספה">${ic('plus')}</button></div>`:''};
  if(c==='hands'){h=head('מחוגים')+`<div class="seg sm">${WHAND.map(([k,n])=>`<button data-hk="${k}" ${press(this.hk===k)}>${n}</button>`).join('')}</div>`+(this.hk==='set'?row(this.all().map(k=>this.duo(k)).join('')):row(SHOP.of(this.hk).map(e=>this.tile(e,l&&l.e===e.id)).join('')))}
  else if(c==='sub'){const list=SHOP.of('sub').filter(e=>e.fn===this.fn),s=l&&D[l.e];h=head('חוגות',inst())+`<div class="rowx wfs">${WFN.map(([k,n])=>`<button data-fn="${k}" ${press(this.fn===k)}>${n}</button>`).join('')}</div>`+row(list.map(e=>this.tile(e,l&&l.e===e.id,e.n.split(' · ')[0])).join('')+(l?'<i class="wsep"></i>'+SHOP.of('sh').map(e=>this.tile(e,l.h===e.id)).join(''):''));if(luxCan(BY.shop,this.f).ch)h+=`<button class="tog" data-ch="1" ${press(!!this.f.ch)}><span>סטופר<small>המחוג הגדול סופר, הלחצנים בצד השעון</small></span><i></i></button>`}
  else if(c==='text'){h=head('טקסט',inst())+(l?`<button class="wtx" data-tx="1" dir="auto"><span>${esc(l.t)}</span>${ic('chev')}</button>`+row(SHOP.FONTS.map(([n,w,t],i)=>`<button class="wt fn" data-f="${i}" ${press((l.f||0)===i)}><b style="font:${w} 25px '${n}',Rubik">${/[\u0590-\u05ff]/.test(t)?'אבג':'Abc'}</b><span>${t}</span></button>`).join('')):`<button class="cta wide" data-tx="1">${ic('plus')}<span>הוספת טקסט</span></button>`)}
  else{const name=WTABS.find(t=>t[0]===c)[1];h=head(name,SHOP.ONE.includes(c)?'':inst())+row(SHOP.of(c).map(e=>this.tile(e,l&&l.e===e.id)).join(''));if(c==='window'&&l&&D[l.e].num&&'dowmon'.includes(D[l.e].num.t))h+=`<div class="seg sm"><button data-he="" ${press(!l.he)}>English</button><button data-he="1" ${press(!!l.he)}>עברית</button></div>`}
  h+=this.colours();if(L.length)h+=`<div class="wsl">${this.size(L)}${l.e==='text'?slider('s',['ריווח',-.05,.6,.01,v=>Math.round(v*100)],l.s||0)+slider('b',['קשת',-1,1,.02,v=>Math.abs(v)<.06?'ישר':v>0?'למעלה':'למטה'],this.bend(l)):''}</div>`;
  if(c==='hours'&&l){const off=l.off||SHOP.covered(this.w,this.R());h+=`<div class="whr">${[12,1,2,3,4,5,6,7,8,9,10,11].map((n,i)=>`<button data-hr="${i}" ${press(!off.includes(i))}>${n}</button>`).join('')}</div>`}
  if(c==='plate'&&!this.w.l.length)h+='<p class="hint">בוחרים לוח, וממשיכים מהסרגל למטה לפי הסדר שרוצים. נגיעה בשעון בוחרת את החלק שנגעו בו.</p>';
  p.classList.toggle('still',!!still);p.innerHTML=h;[...p.children].forEach((e,i)=>e.style.setProperty('--i',Math.min(i,8)));p.scrollTop=still?y:0;
  p.querySelectorAll('.rowx').forEach((r,i)=>{if(still&&x[i]!==undefined)r.scrollLeft=x[i];const t=r.querySelector('[aria-pressed=true]:not(.any)');if(t){const a=t.getBoundingClientRect(),b=r.getBoundingClientRect();if(!still||a.left<b.left+8||a.right>b.right-8)r.scrollLeft+=a.left+a.width/2-innerWidth/2}});
  wireSliders(p,(id,v)=>this.slide(id,v),()=>{this.draw();this.commit()});if(this.pick)this.pickers();BENCH.frame()},
 pickers(){$('wpane').querySelectorAll('.sl.pick').forEach(e=>pickBg(e,this.pick))},
 // a bend of 0 is straight, 1 the tightest arc around the top, -1 the same along the bottom
 bend(l){if(!l.b)return 0;const R=this.R();return Math.sign(l.b)*Math.max(.06,Math.min(1,(1.6*R-Math.abs(l.b))/(1.35*R)))},
 slide(id,v){const L=this.now();if(!L.length)return;if(id==='k'){const R0=this.R();for(const l of L)l.k=v;if(this.cat==='bezel')this.refit(R0);this.draw(true);return Math.round(v*100)+'%'}
  const l=L[0];if(id==='z'){l.z=v;this.draw(true);return Math.round(v)}if(id==='s'){l.s=v;this.draw(true);return Math.round(v*100)}
  if(id==='b'){const R=this.R();if(Math.abs(v)<.06)delete l.b;else l.b=Math.sign(v)*Math.round(1.6*R-Math.abs(v)*1.35*R);this.draw(true);return Math.abs(v)<.06?'ישר':v>0?'למעלה':'למטה'}
  if(id[0]==='c'){this.pick['hsl'.indexOf(id[2])]=v;this.paint(h3(...this.pick));this.pickers();this.draw(true);const s=$('wpane').querySelector('.wps [aria-pressed=true] i');if(s)s.style.setProperty('--c',h3(...this.pick));return ''}},
 words(){const l=this.free()&&this.free().e==='text'?this.free():null;SHEET.open(`<h1>טקסט</h1><div class="card man"><label>מה יהיה כתוב<input id="w-tx" maxlength="40" dir="auto" autocomplete="off" value="${esc(l?l.t:'')}"></label></div><div class="btns"><button class="cta" id="w-ok">${l?'סיום':'הוספה'}</button></div>`);const i=$('w-tx');i.focus();const ok=()=>{const t=i.value.trim();SHEET.close();if(!t)return;if(l)l.t=t;else{const n=wlay('text',{t,f:/[\u0590-\u05ff]/.test(t)?10:0,c:lumOf(SHOP.pal(this.f).bg)>140?'#0b0c0e':'#f3f2ec',s:.04});this.place(n);this.w.l.push(n);this.sel=n.i;this.cat='text'}SHOP.fonts(this.w).then(()=>this.done())};$('w-ok').onclick=()=>{NATIVE.tick('pop');ok()};i.onkeydown=e=>{if(e.key==='Enter')ok()}},
 /* ---- a new watch ---- */
 // two kinds of watch: with hands, piece by piece, or with digits
 start(way){if(way){S.way=way;save()}const d=S.way==='d',card=(a,p,n,t)=>`<button class="card go" ${a}>${p}<b>${n}</b><small>${t}</small></button>`,none='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--hi)" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 5"/><path d="M50 38v24M38 50h24" stroke="var(--hi)" stroke-width="4" stroke-linecap="round"/></svg>';
  const h=`<h1>שעון חדש</h1><div class="seg way"><button data-kind="a" ${press(!d)}>מחוגים</button><button data-kind="d" data-new="s:digits" ${press(d)}>ספרות</button></div><div class="wst">${card('data-w0="1"',none,'מאפס',d?'ספרות, רקע וכל התנועות':'לוח ריק, וכל החלקים')}${card('data-wr="1"',`<span class="dice">${d?[1,5,3].map(i=>`<img alt="" src="posters/dig-k-${i}.webp${BUST}">`).join(''):this.dice()}</span>`,'תפתיע אותי','שילוב שלא היה')}</div>
   <h2>${d?'מנקודת התחלה':'משעון קיים'}</h2><div class="gridp">${d?DIG.READY.map(([n],i)=>`<button data-dk="${i}"><img loading="lazy" decoding="async" src="posters/dig-k-${i}.webp${BUST}" alt="">${n}</button>`).join(''):KITS.map((k,i)=>`<button data-kit="${i}"><img loading="lazy" decoding="async" src="shop/kit/${k.id}.webp" alt="">${esc(k.n)}</button>`).join('')}</div>`;
  if(way&&SHEET.on)$('sheetc').innerHTML=h;else SHEET.open(h,true);FRESH.watch($('sheetc'))},
 dice:()=>['r-sub','p-naut','o-aqua'].map(id=>`<img alt="" src="${posterOf(id,0)}">`).join('')};

/* ---------- touch ---------- */
{const s=$('wstage'),pts=new Map();let id=null,x0,y0,l0,moved,snap='',two=null;const at=e=>{const b=s.getBoundingClientRect();return [(e.clientX-b.left)/b.width*450-225,(e.clientY-b.top)/b.height*450-225]};
 const frees=()=>[...SHOP.dialOf(WRK.w)].reverse().filter(q=>SHOP.FREE.includes(q.c)).map(q=>q.l),under=(x,y,m)=>frees().find(l=>{const [W,H]=SHOP.half(l),dx=Math.abs(x-(l.x||0)),dy=Math.abs(y-(l.y||0)),k=Math.max(m,22-Math.min(W,H));return SHOP.cat(l)==='sub'?Math.hypot(dx,dy)<W+k*.4:dx<W+k&&dy<H+k});
 // lines the piece is drawn to: the middle, the axes, the places of the others and their mirrors
 const magnet=(l,x,y)=>{const T=5,o=[],xs=[[0,'x0']],ys=[[0,'y0']];for(const q of WRK.w.l){if(q===l||!SHOP.FREE.includes(SHOP.cat(q)))continue;for(const v of [q.x||0,-(q.x||0)])xs.push([v,'x'+v]);for(const v of [q.y||0,-(q.y||0)])ys.push([v,'y'+v]);const r=Math.max(Math.abs(q.x||0),Math.abs(q.y||0));for(const v of [r,-r]){xs.push([v,'x'+v]);ys.push([v,'y'+v])}}
  const near=(L,v)=>L.map(q=>[Math.abs(q[0]-v),q]).filter(q=>q[0]<T).sort((a,b)=>a[0]-b[0])[0],X=near(xs,x),Y=near(ys,y);let k='';if(X){x=X[1][0];o.push([x,-225,x,225]);k+=X[1][1]}if(Y){y=Y[1][0];o.push([-225,y,225,y]);k+=Y[1][1]}return [x,y,o,k]};
 const seat=(x,y)=>{const R=WRK.R(),r=Math.hypot(x,y),h=WRK.one('hours'),a=(Math.atan2(x,-y)*180/Math.PI+360)%30;if(r<20&&WRK.w.l.some(l=>SHOP.HANDS.includes(SHOP.cat(l))))return 'hands';if(r>R+4)return 'bezel';
  for(const q of SHOP.handsOf(WRK.w))if(!q.x&&!q.y){const t={H:304,M:48,S:216,D:152}[q.turn]*Math.PI/180,u=x*Math.sin(t)-y*Math.cos(t),v=x*Math.cos(t)+y*Math.sin(t);if(u>0&&u<q.e.box[3]*q.k&&Math.abs(v)<9)return 'hands:'+{H:'h',M:'m',S:'s',D:'g'}[q.turn]}if(h&&Math.abs(r-R*(h.k||1)*.84)<R*.18&&(a<9||a>21))return 'hours';return r>R*.9&&WRK.one('track')?'track':'plate'};
 s.onpointerdown=e=>{if(!WRK.on)return;e.preventDefault();s.setPointerCapture(e.pointerId);pts.set(e.pointerId,at(e));if(pts.size===2){const [a,b]=[...pts.values()],l=WRK.now()[0];two=l?{d:Math.hypot(a[0]-b[0],a[1]-b[1]),v:l.e==='text'?l.z||14:l.k||1,l}:null;return}if(pts.size>1)return;id=e.pointerId;[x0,y0]=at(e);moved=false;const grip=e.target.id==='wgrip';l0=grip?WRK.free():under(x0,y0,5);if(l0)l0={l:l0,x:l0.x||0,y:l0.y||0,grip:grip&&{d:Math.hypot(x0-(l0.x||0),y0-(l0.y||0)),v:l0.e==='text'?l0.z||14:l0.k||1}}};
 const scale=(l,v)=>{const c=SHOP.cat(l),R0=WRK.R();if(l.e==='text')l.z=+Math.max(5,Math.min(60,v)).toFixed(1);else{const [a,b]=SHOP.FREE.includes(c)?[.3,2.4]:c==='bezel'?[1,1.5]:c==='plate'?[1,1.6]:[.5,1.6];l.k=+Math.max(a,Math.min(b,v)).toFixed(3)}if(c==='bezel')WRK.refit(R0);WRK.draw(true)};
 s.onpointermove=e=>{if(!WRK.on||!pts.has(e.pointerId))return;pts.set(e.pointerId,at(e));if(pts.size>1){if(two){const [a,b]=[...pts.values()];moved=true;scale(two.l,two.v*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(20,two.d))}return}if(e.pointerId!==id||!l0)return;const [x,y]=at(e);if(!moved){if(Math.hypot(x-x0,y-y0)<4)return;moved=true;if(WRK.sel!==l0.l.i){WRK.sel=l0.l.i;WRK.tab(WRK.home(l0.l),l0.l.i)}}
  if(l0.grip){scale(l0.l,l0.grip.v*Math.hypot(x-l0.x,y-l0.y)/Math.max(8,l0.grip.d));return}
  const R=WRK.R(),[W,H]=SHOP.half(l0.l);let nx=l0.x+x-x0,ny=l0.y+y-y0;const r=Math.hypot(nx,ny),m=SHOP.cat(l0.l)==='text'||SHOP.cat(l0.l)==='logo'?215:R-6;if(r>m){nx*=m/r;ny*=m/r}const [a,b,g,k]=magnet(l0.l,nx,ny);if(k!==snap){if(k)NATIVE.tick();snap=k}l0.l.x=Math.round(a*2)/2;l0.l.y=Math.round(b*2)/2;WRK.draw(true);BENCH.guides(g)};
 const end=e=>{if(!pts.delete(e.pointerId))return;BENCH.guides();snap='';if(two||moved){if(!pts.size){two=null;moved=false;id=null;l0=null;WRK.draw();WRK.commit();WRK.pane(true)}return}if(e.pointerId!==id)return;id=null;if(e.type!=='pointerup'||!WRK.on)return;
  if(l0){NATIVE.tick();WRK.tab(WRK.home(l0.l),l0.l.i);l0=null;return}const c=seat(x0,y0);NATIVE.tick();if(c.startsWith('hands')){WRK.hk=c.split(':')[1]||'set';WRK.tab('hands')}else WRK.tab(c)};
 s.onpointerup=s.onpointercancel=end}
$('wtabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;NATIVE.tick();WRK.hk='set';WRK.tab(b.dataset.wt)};
$('w-night').onclick=()=>{BENCH.night=!BENCH.night;NATIVE.tick();$('w-night').setAttribute('aria-pressed',BENCH.night);$('wstage').classList.toggle('dark',BENCH.night);WRK.draw()};
$('wpane').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,W=WRK;
 if(d.e){const el=SHOP.D[d.e];if(el.c==='sh'){const l=W.free();l.h=d.e;delete l.hc;W.lastH=d.e;W.lastHC=null;NATIVE.tick();W.done()}else W.choose(d.e)}
 else if(d.set)W.set(d.set);else if(d.hk){W.hk=d.hk;W.part=0;W.pick=null;NATIVE.tick();W.pane()}
 else if(d.fn){W.fn=d.fn;NATIVE.tick();const l=W.free(),st=l&&SHOP.D[l.e].id.split('-')[1],n=l&&SHOP.of('sub').filter(e=>e.fn===d.fn),t=n&&(n.find(e=>e.id.split('-')[1]===st)||n[0]);if(t)W.choose(t.id);else W.pane(true)}
 else if(d.wp){W.part=+d.wp;W.pick=null;NATIVE.tick();W.pane(true)}
 else if(d.any){const p=W.parts()[W.part],v=p.get();W.pick=W.pick?null:h2(SHOP.METALS[v]||v);NATIVE.tick();W.pane(true);if(W.pick)$('wpane').querySelector('.wpk').scrollIntoView({behavior:'smooth',block:'nearest'})}
 else if(d.c){W.pick=null;NATIVE.tick();W.paint(d.c);W.done()}
 else if(d.gl){W.w.g=d.gl;NATIVE.tick();W.done()}
 else if(d.all){NATIVE.tick();W.whole()}
 else if(d.del)W.drop();
 else if(d.in!==undefined){W.sel=+d.in||null;W.part=0;W.pick=null;NATIVE.tick();const l=W.free();if(W.cat==='sub'&&l)W.fn=SHOP.D[l.e].fn;if(W.cat==='text'&&!l){W.words();return}W.pane(true)}
 else if(d.tx)W.words();else if(d.f){W.free().f=+d.f;NATIVE.tick();SHOP.fonts(W.w).then(()=>W.done())}
 else if(d.he!==undefined){const l=W.free();if(d.he)l.he=1;else delete l.he;NATIVE.tick();W.done()}
 else if(d.hr){const l=W.one('hours'),i=+d.hr,o=new Set(l.off||SHOP.covered(W.w,W.R()));o.has(i)?o.delete(i):o.add(i);l.off=[...o].sort((a,b)=>a-b);NATIVE.tick();W.done()}
 else if(d.ch){if(W.f.ch)delete W.f.ch;else W.f.ch=1;NATIVE.tick();W.done()}};
$('sheetc').addEventListener('click',e=>{const b=e.target.closest('[data-w0],[data-wr],[data-kit],[data-dk],[data-kind],.wall .wt');if(!b)return;if(b.dataset.kind){NATIVE.tick();WRK.start(b.dataset.kind);return}NATIVE.tick('pop');SHEET.close();const d=b.dataset;if(d.e||d.set){d.e?WRK.choose(d.e):WRK.set(d.set);return}if(S.way==='d'){const k=d.dk&&DIG.READY[+d.dk];DIG.begin(k?DIG.face('dig~'+k[1],k[2]):d.wr?DIG.random():DIG.face(DIGI.START),!!k||!!d.wr);return}if(d.w0)WRK.open(null,wface());else if(d.wr)WRK.open(null,wface(SURPRISE()));else WRK.open(null,wface(kitOf(KITS[+d.kit])))});
// a phone may close an app that is out of sight: what is on the bench is kept before that
document.addEventListener('visibilitychange',()=>{if(document.hidden&&WRK.on&&WRK.unsaved)WORKS.put(WRK.m,clone(WRK.f)).then(m=>{WRK.m=m}).catch(e=>fault('shop',e))});
