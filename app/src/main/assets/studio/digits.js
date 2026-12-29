// The digital side of the workshop: the editor of the ready watches, with two more tools in front of it. digi.js knows what a digital watch is made of.
const DTOOLS=[['digits','ספרות','num'],['ground','רקע','ground']];
const DIG={
 // the motion that belongs to one style alone
 sig:a=>MOTION.list(MOTION.WAKE,a).some(x=>x.id==='sig'),
 // watches to start from: a name, what it is made of, its palette. Their pictures: posters/dig-k-<n>.webp
 READY:[['Pop','block~rubik~stack~dots~none',5],['Tide','duo~unbounded~stack~waves~none',9],['Disco','metal~shoulders~step~slash~ticks',1],['Miami','sun~archivo~under~plain~none',0],['Kite','flat~instrument~tall~plain~hoop',8],['Echo','echo~savate~row~plain~none',1],['Paper','cut~chango~step~plain~none',2],['Signal','flat~dseg~row~grid~comet',0],['Studio','slice~archivo~stack~terrazzo~none',5],['Aurora','fade~flex~stack~aurora~hoop',12],['Bauhaus','duo~dela~big~sun~second',1],['Tube','neon~tilt~row~plain~none',2]],
 face(id,pal=0){const f=newFace(id);f.pal=Math.min(pal,BY[id].p.length-1);if(this.sig(BY[id]))f.wake.id='sig';return f},
 random(){const id=DIGI.surprise();return this.face(id,Math.random()*BY[id].p.length|0)},
 // one thing of the watch changes, and what no longer goes with it gives way
 put(k,v){const f=ED.face,a=BY[f.d],q=DIGI.split(f.d);if(q[k]===v)return;NATIVE.tick();f.d=DIGI.change(f.d,{[k]:v});const b=BY[f.d];
  if(k==='s'){const common=f.pal-a.pp;f.pal=common>=0&&b.p.length>b.pp?b.pp+common:0;if(q.s==='metal'||v==='metal')f.cc=Object.fromEntries(Object.entries(f.cc||{}).filter(([c])=>!/^[abc]/.test(c)));f.hue=0;ED.cp=null;
   for(const [m,set] of [['wake',MOTION.WAKE],['tap',MOTION.TAP]]){const L=MOTION.list(set,b);if(!L.some(x=>x.id===f[m].id))f[m].id=(L.find(x=>x.id==='hop')||L[0]).id}if(this.sig(b)&&!this.sig(a))f.wake.id='sig'}
  if(k==='l')f.T=null;ED.home();tidy(f);ED.apply();if(k==='s'||k==='l')ED.live.run('wake');ED.commit();ED.pane(true)},
 tile:(k,v,on,pic,n)=>`<button class="tile dg" data-dg="${k}:${v}" ${press(on)}><div class="dp">${pic}</div>${n}</button>`,
 svg:s=>`<svg viewBox="-228 -228 456 456" direction="ltr" aria-hidden="true">${s}</svg>`,
 swatch:([n,C],i,on)=>`<button class="tile look sw3" data-pal="${i}" ${press(on)} style="--b:${C.bg};--i:${C.ink};--a:${isHex(C.a)?C.a:C.ink}" aria-label="${n}"><b>1<i>0</i></b></button>`,
 // a new watch stands in the list first and is opened there; one that was left as it began goes again
 async begin(face,made){const m={k:Date.now().toString(36),n:WORKS.name(),face,t:Date.now(),...(made?{}:{raw:1})};S.shop.unshift(m);m.th=await thumb(face,WATCH);save();APP.reload('w:'+m.k,'shop');const it=DECK.land();if(!it.work||it.work!==m)return;if(!DECK.live.el.isConnected)DECK.show(true,true);ED.open(it)}};
Object.assign(PANES,{
 digits(f){const q=DIGI.split(f.d);return `<h2 style="margin-top:0">סגנון</h2><div class="g4 dgs">${Object.entries(DIGI.STY).map(([k,[n]])=>DIG.tile('s',k,q.s===k,`<img src="posters/dig-s-${k}.webp${BUST}" alt="">`,n)).join('')}</div>
  <h2>סידור</h2><div class="g4 dgs">${Object.entries(DIGI.LAY).map(([k,[n]])=>DIG.tile('l',k,q.l===k,DIG.svg(disk('#0b0b0d')+DIGI.show(q.f,k,'#ffffff')),n)).join('')}</div>
  <h2>גופן</h2><div class="g4 dgs">${Object.entries(DIGI.FO).map(([k,F])=>`<button class="tile dg fo" data-dg="f:${k}" ${press(q.f===k)} aria-label="גופן"><b style="font-family:${F.ff.replace(/'/g,'')};font-weight:${F.w};${F.st.replace(/"/g,'')}">28</b></button>`).join('')}</div>`},
 ground(f){const q=DIGI.split(f.d),C=palOf(f),cut=q.s==='cut';return `${cut?'<p class="hint" style="margin-top:0">בנייר חתוך השכבות עצמן הן הרקע. בסגנון אחר אפשר לבחור מה יש מאחורי הספרות.</p>':`<h2 style="margin-top:0">מאחורי הספרות</h2><div class="g4 dgs">${Object.entries(DIGI.GND).map(([k,[n,s]])=>DIG.tile('b',k,q.b===k,DIG.svg(disk(C.bg)+s(C)),n)).join('')}</div>`}
  <h2>לאורך השוליים</h2><div class="g4 dgs">${Object.entries(DIGI.RIMS).map(([k,[n,s]])=>DIG.tile('r',k,q.r===k,DIG.svg(disk(cut?C.c:C.bg)+s(C).map(drawPass).join('')),n)).join('')}</div>`}});
