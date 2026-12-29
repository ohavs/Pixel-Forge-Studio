// The photographs of a widget, in the editor: which ones, in which order, what of each is seen, and how often they change places.
IC.pics='<rect x="3.500" y="5" width="17" height="14" rx="4"/><path d="M4.500 16.500l4.300-4.300a2 2 0 0 1 2.800 0l5.900 5.900"/><circle cx="15.300" cy="9.800" r="1.200"/>';
const PICT=['pics','תמונות','pics'],PMOST=20;
const PICUI={sel:0,busy:false,
 get q(){return ED.face&&ED.face.pics||{}},get p(){return PIC.blank(this.q)?null:this.q.l[this.sel]},
 // one change is one step back. Another list, or another order, begins again from its first picture on the home screen too
 edit(fn,list){const q=clone(this.q);if(fn(q)===false)return;if(!q.t)delete q.t;if(list){q.v=Date.now();q.s=PIC.turn(q.e??60)}ED.face.pics=q;this.sel=Math.max(0,Math.min(this.sel,(q.l||[]).length-1));PIC.on=this.sel;ED.apply();APP.tint(ED.face);ED.commit();ED.pane(true)},
 leave(){this.sel=PIC.on=0},
 /* ---- choosing ---- */
 // the phone opens its own gallery and keeps a copy of what was chosen. The colours of each are found here
 async pick(max){const r=await NATIVE.call('photos',{max}),l=[];for(const p of r.l||[]){const im=await new Promise(a=>{const im=new Image();im.onload=()=>a(im);im.onerror=()=>a(null);im.src=PIC.url(p.i,1)});if(im)l.push({...p,...PIC.tones(im)})}if((r.l||[]).length>l.length||r.lost)toast('חלק מהתמונות לא נפתחו. אפשר לבחור אחרות');return l},
 async add(){if(this.busy)return;const n=PMOST-(this.q.l||[]).length;if(n<1){toast(`עד ${PMOST} תמונות בווידג׳ט אחד`);return}this.busy=true;ED.pane(true);const on=ED.face;
  try{const l=await this.pick(n);this.busy=false;if(ED.on&&ED.face===on&&l.length){this.sel=(this.q.l||[]).length;this.edit(q=>{q.l=[...q.l||[],...l]},true);NATIVE.tick('pop');return}}catch(e){oops(e,'התמונות לא נכנסו. אפשר לנסות שוב')}this.busy=false;if(ED.on&&ED.tab==='pics')ED.pane(true)},
 tap(d){NATIVE.tick();if(d.ph!==undefined){this.show(+d.ph);return}const [k,v]=d.pk.split(':');
  if(k==='add')this.add();else if(k==='rm')this.edit(q=>{q.l.splice(this.sel,1);if(!q.l.length)delete q.l},true);else if(k==='e')this.edit(q=>{q.e=+v},true);else if(k==='cap')this.words()},
 show(i){this.sel=PIC.on=i;ED.live.set(ED.face,ED.item.canvas);APP.tint(ED.face);ED.pane(true)},
 words(){const h=ED.a.cap,q=this.q;SHEET.open(`<h1>מה כתוב</h1><div class="card man"><label>על התמונה<input id="pc-v" maxlength="24" dir="auto" autocomplete="off" enterkeyhint="done" value="${esc(q.t||'')}" placeholder="${esc(h)}"></label></div><div class="btns"><button class="cta" id="pc-ok">סיום</button></div>`);
  const i=$('pc-v'),ok=()=>{const t=i.value.trim();SHEET.close();if(t!==(this.q.t||''))this.edit(q=>{q.t=t})};$('pc-ok').onclick=()=>{NATIVE.tick('pop');ok()};PUI.ready(i,ok)},
 // a set of colours is shown on the person's own picture. Each is drawn once and kept until something else changes
 seen:{},look(f,pal,sh){if(PIC.blank(f.pics))return posterOf(f.d,pal,sh);const at=this.sel,p=f.pics.l,k=[f.d,sh,pal,at,JSON.stringify([f.o,f.pics.t,p.map(x=>[x.i,x.x,x.y,x.z])])].join('|');if(this.seen[k])return this.seen[k];
  thumb({...f,pal,hue:0,cc:{}},SHAPES3[sh],at).then(u=>{if(Object.keys(this.seen).length>40)this.seen={};this.seen[k]=u;const e=ED.on&&ED.tab==='color'&&$('pane').querySelector(`[data-pal="${pal}"] img`);if(e)e.src=u}).catch(()=>{});return EMPTY},
 /* ---- what of the picture is seen ---- */
 // the pictures on the screen move under the finger without being drawn again
 move(){const L=ED.live,p=this.p;L.dirty=true;const u=PIC.url(p.i),l=[...L.el.querySelectorAll('image[data-b]')].filter(e=>e.getAttribute('href')===u);if(!l.length){L.paint(null);return}for(const e of l){const r=PIC.lay(p,...e.dataset.b.split(' ').map(Number));['x','y','width','height'].forEach((k,i)=>e.setAttribute(k,F2(r[i])))}},
 near(v){const p=this.p;if(!p)return;if(v>1)p.z=v;else delete p.z;this.move();return this.far(v)},far:v=>'×'+v.toFixed(1),
 // where the point that matters can stand in the largest box the picture fills, so that a drag never pulls at nothing
 room(){const p=this.p;let b=null;for(const e of ED.live.el.querySelectorAll('image[data-b]'))if(e.getAttribute('href')===PIC.url(p.i)){const [,,w,h]=e.dataset.b.split(' ').map(Number);if(!b||w*h>b[0]*b[1])b=[w,h]}if(!b)b=[CANVAS.w,CANVAS.h];const [,,W,H]=PIC.lay(p,0,0,...b);return {W,H,x:Math.min(.5,b[0]/2/W),y:Math.min(.5,b[1]/2/H)}},
 to(x,y,r){const p=this.p,c=(v,m)=>+Math.min(1-m,Math.max(m,v)).toFixed(4);p.x=c(x,r.x);p.y=c(y,r.y);this.move()},
 pic:p=>`<img src="${PIC.url(p.i,1)}" alt="" style="object-position:${p.x*100}% ${p.y*100}%" draggable="false">`,
 grid(l){return `<div class="g4 phs" id="ph-in">${l.map((p,i)=>`<button class="tile" data-ph="${i}" ${press(i===this.sel)} aria-label="תמונה ${i+1}">${this.pic(p)}</button>`).join('')}${l.length<PMOST?`<button class="tile add" data-pk="add" ${this.busy?'disabled aria-busy="true"':''} aria-label="הוספת תמונות">${ic('plus')}</button>`:''}</div>`}
};
PANES.pics=(f,a)=>{const q=f.pics||{},l=q.l||[],cap=a.cap?`<button class="card zone" data-pk="cap"><span><b>מה כתוב</b><small>${esc(q.t||a.cap)}</small></span>${ic('chev')}</button>`:'';PICUI.sel=Math.max(0,Math.min(PICUI.sel,l.length-1));
 if(!l.length)return `<button class="cta wide" data-pk="add" ${PICUI.busy?'disabled aria-busy="true"':''}>${PICUI.busy?'מכניס את התמונות':'בחירת תמונות'}</button><p class="hint">אפשר תמונה אחת או עד ${PMOST}. לאפליקציה מגיע רק מה שבוחרים, ומה שמוצג עכשיו הוא דוגמה.</p>${cap}`;
 const p=l[PICUI.sel];return `${PICUI.grid(l)}<div class="phm">${slider('near',['קירוב',1,3,.1,PICUI.far],p.z||1)}<button class="ib danger" data-pk="rm" aria-label="הסרת התמונה">${ic('trash')}</button></div>
 <p class="hint">גרירה על הווידג׳ט מזיזה את התמונה, ושתי אצבעות מקרבות.${l.length>1?' לחיצה ארוכה על תמונה ברשימה משנה את הסדר.':''}</p>
 ${l.length>1?`<h2>מתי מתחלפת</h2><div class="seg">${[[15,'רבע שעה'],[60,'שעה'],[1440,'יום'],[0,'בנגיעה']].map(([v,n])=>`<button data-pk="e:${v}" ${press((q.e??60)===v)}>${n}</button>`).join('')}</div>`:''}${cap}`};
carry('ph',{can:()=>true,done:l=>{const was=PICUI.sel;PICUI.sel=l.indexOf(was);PICUI.edit(q=>{const a=q.l;q.l=l.map(i=>a[i])},true)}});
// One finger on the widget moves the picture that is on it, two bring it nearer
(()=>{const e=$('deck'),at=new Map();let g=null;const can=()=>ED.on&&ED.tab==='pics'&&PICUI.p&&!ED.live.asleep,mid=()=>{const l=[...at.values()];return l.length>1?[(l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2,Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1])]:[...l[0],0]};
 const from=()=>{const p=PICUI.p,r=PICUI.room(),c=(v,m)=>Math.min(1-m,Math.max(m,v));g={m:mid(),x:c(p.x,r.x),y:c(p.y,r.y),z:p.z||1,on:g&&g.on}};
 e.addEventListener('pointerdown',ev=>{if(!can())return;ev.stopPropagation();if(at.size>1)return;at.set(ev.pointerId,ED.live.point(ev));try{e.setPointerCapture(ev.pointerId)}catch(x){}from()},true);
 e.addEventListener('pointermove',ev=>{if(!at.has(ev.pointerId))return;ev.stopPropagation();at.set(ev.pointerId,ED.live.point(ev));if(!g||!PICUI.p)return;const m=mid(),p=PICUI.p;if(!g.on&&Math.hypot(m[0]-g.m[0],m[1]-g.m[1])<8&&Math.abs(m[2]-g.m[2])<8)return;if(!g.on){g.on=true;from();return}
  if(g.m[2]>0&&m[2]>0){const z=Math.min(3,Math.max(1,g.z*m[2]/g.m[2]));if(z>1)p.z=+z.toFixed(3);else delete p.z;const s=$('pane').querySelector('[data-sl=near]');if(s){s.style.setProperty('--v',(z-1)/2);s.setAttribute('aria-valuenow',z);s.lastElementChild.textContent=PICUI.far(z)}}
  const r=PICUI.room();PICUI.to(g.x-(m[0]-g.m[0])/r.W,g.y-(m[1]-g.m[1])/r.H,r)},true);
 const up=ev=>{if(!at.delete(ev.pointerId))return;ev.stopPropagation();if(at.size){from();return}const done=g&&g.on;g=null;if(done&&PICUI.p){ED.live.dirty=true;ED.live.paint(null);ED.commit();ED.pane(true)}};
 e.addEventListener('pointerup',up,true);e.addEventListener('pointercancel',up,true)})();
