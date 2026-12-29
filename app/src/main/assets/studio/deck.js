// The big swipeable deck: one watch in the middle, its neighbours at the edges, one spring that moves them all.
const sizeOf=(shape,D)=>shape==='wide'?[D*1.02,D*.5]:shape==='square'?[D*.72,D*.72]:shape==='strip'?[D*1.02,D*.238]:shape==='mini'?[D*.36,D*.36]:shape==='tall'?[D*.53,D*1.0836]:shape==='big'?[D*1.02,D*1.02]:[D,D];
// Sideways are the watches of one category; above and below it are the other categories, each at the watch it was left on.
class Deck{
 constructor(el,{D,gap,onNear,onSettle}){Object.assign(this,{el,D,gap,onNear,onSettle});this.rows=[];this.at=[];this.left={};this.row=0;this.pos=this.v=this.to=0;this.y=this.yv=this.yto=0;this.nodes=new Map();this.near='';this.live=new Live();this.locked=false;this.tick=this.tick.bind(this);this.wire()}
 get items(){return this.rows.length?this.rows[this.row].items:[]}
 get rowH(){return this.D*1.34}
 // fresh: every picture is laid out anew, as after a change of size. Otherwise what is already on the screen stays there.
 load(rows,r=0,i=0,fresh=true){const c=this.rows[this.row],stay=!fresh&&c&&this.items[this.to]&&rows[r]&&c.k===rows[r].k&&this.items[this.to].key===(rows[r].items[i]||{}).key;this.keep();
  this.rows=rows;this.row=this.y=this.yto=r;this.yv=0;this.at=rows.map((q,k)=>k===r?i:Math.max(0,q.items.findIndex(x=>x.key===this.left[q.k])));this.pos=this.to=i;this.v=0;this.fl=undefined;
  const have=new Map();rows.forEach((q,k)=>q.items.forEach((x,n)=>have.set(q.k+'|'+x.key,x)));for(const [k,n] of this.nodes){const x=have.get(k);if(fresh||!x){if(n.contains(this.live.el))this.live.off=true;n.remove();this.nodes.delete(k)}else{const im=n.querySelector('img'),u=x.poster();if(im&&im.getAttribute('src')!==u)im.src=u}}
  this.el.style.setProperty('--D',this.D+'px');if(stay&&this.live.el.isConnected){this.draw(true);return}this.near='';this.live.off=true;this.draw();this.settle()}
 keep(){const c=this.rows[this.row],x=c&&c.items[this.to];if(x){this.left[c.k]=x.key;this.at[this.row]=this.to}}
 key(r,i){return this.rows[r].k+'|'+this.rows[r].items[i].key}
 node(i,r=this.row){const k=this.key(r,i);let n=this.nodes.get(k);if(n)return n;const it=this.rows[r].items[i];n=document.createElement('div');n.className='it'+bareOf(it);const [w,h]=sizeOf(it.shape,this.D),R=SHAPE_[it.shape];n.style.cssText=`--w:${w}px;--h:${h}px;--r:${it.shape==='round'||!it.shape?'50%':Math.round(['square','wide'].includes(it.shape)?this.D*.12:R[2]/R[0]*w)+'px'}`;
  if(it.isNew){n.classList.add('new');n.innerHTML=`<div>${ic('plus')}${it.name}</div>`;this.nodes.set(k,n);this.el.append(n);return n}const im=new Image();im.decoding='async';im.draggable=false;im.src=it.poster();im.alt=it.name;n.append(im);n.dataset.k=FRESH.of(it);n.insertAdjacentHTML('beforeend',FRESH.tag(n.dataset.k));this.nodes.set(k,n);this.el.append(n);return n}
 repaint(){const n=this.nodes.get(this.key(this.row,this.to)),im=n&&n.querySelector('img');if(im){im.src=this.items[this.to].poster();this.unmark(n);this.marks()}}
 // What lies over a picture because it was chosen after the picture was made. It is laid while the deck rests, one watch at a time:
 // the one in front first, then its neighbours. Never under a moving finger.
 marks(ms=1300){clearTimeout(this.mt);this.mt=setTimeout(()=>{if(!this.still||this.locked)return;for(const d of [0,1,-1]){const x=this.items[this.to+d],n=x&&x.mark&&this.nodes.get(this.key(this.row,this.to+d));if(!n||n.mk)continue;n.mk=1;const s=x.mark();if(s){n.querySelector('img').insertAdjacentHTML('afterend',s);this.marks(160);return}}},ms)}
 unmark(n){n.mk=0;const o=n.querySelector('svg.ontop');o&&o.remove()}
 remark(){for(const n of this.nodes.values())this.unmark(n);this.marks(300)}
 draw(quiet){const R=this.rows,r=Math.max(0,Math.min(R.length-1,Math.round(this.y)));if(!R.length)return;
  if(r!==this.row){this.keep();this.row=r;this.pos=this.to=Math.max(0,Math.min(this.items.length-1,this.at[r]||0));this.v=0}
  const c=Math.max(0,Math.min(this.items.length-1,Math.round(this.pos))),want=new Set();
  for(let q=Math.max(0,r-1);q<=Math.min(R.length-1,r+1);q++){const here=q===r,o=q-this.y,b=Math.abs(o),L=R[q].items,p=here?this.pos:this.at[q],k=Math.round(p),w=here?2:1;if(!here&&b>=.8&&!this.vert)continue;
   for(let i=Math.max(0,k-w);i<=Math.min(L.length-1,k+w);i++){want.add(this.key(q,i));const n=this.node(i,q),d=i-p,a=Math.abs(d),m=Math.min(1,a),s=(1-.3*m*(2-m)-.05*Math.max(0,a-1))*(1-.2*Math.min(1,b)),x=-Math.sign(d)*(this.gap*m+this.gap*.8*Math.max(0,a-1)),op=(this.lock?(here&&a<.5?1:0):1-.45*m-.3*Math.max(0,a-1))*Math.max(0,1-1.25*b);
    n.style.transform=`translate3d(${x.toFixed(2)}px,${(10*a*a+o*this.rowH).toFixed(2)}px,0) rotate(${(-d*3.5).toFixed(2)}deg) scale(${s.toFixed(4)})`;n.style.opacity=op.toFixed(3);n.style.visibility=op<=.001?'hidden':'';n.style.zIndex=10-Math.round(a*2+b*4)}}
  for(const [k,n] of this.nodes)if(!want.has(k)){const far=k.slice(0,k.indexOf('|'))!==R[r].k||Math.abs(this.items.findIndex(x=>this.rows[r].k+'|'+x.key===k)-this.pos)>3.2;if(far){if(n.contains(this.live.el))this.live.off=true;n.remove();this.nodes.delete(k)}}
  const off=Math.max(Math.abs(this.pos-c),Math.abs(this.y-r));$('case').style.opacity=Math.max(0,1-off*3.4).toFixed(3);$('case').style.transform=`scale(${(1-off*.16).toFixed(4)})`;
  const io=Math.max(0,1-Math.abs(this.y-r)*2.6);if(io!==this.io){this.io=io;$('name').style.opacity=$('dots').style.opacity=io}
  const it=this.items[c],key=R[r].k+'|'+it.key;if(quiet){this.near=key;this.ni=c;this.nr=r;this.onNear(it,0,0);return}
  if(key!==this.near){const first=!this.near,turn=r!==this.nr,dir=turn?0:Math.sign(c-this.ni),dy=first||!turn?0:Math.sign(r-this.nr);this.near=key;this.ni=c;this.nr=r;if(!first&&!this.hush)NATIVE.tick();this.onNear(it,first?0:dir,dy,first||turn)}}
 // one loop for the finger and for the springs: whoever asked for the frame, a deck that was let go always runs home
 tick(now){this.raf=0;const dt=Math.max(.001,Math.min(.3,(now-this.ft)/1000||.016)),n=Math.ceil(dt/.008),h=dt/n,X=!this.held||this.axis==='y',Y=!this.held||this.axis==='x';this.ft=now; // small steps, but all of the time that passed: a slow frame must not slow the watch down
  const K=150,C=2*Math.sqrt(K)*.82;for(let j=0;j<n;j++){if(X){this.v+=(-K*(this.pos-this.to)-C*this.v)*h;this.pos+=this.v*h}if(Y){this.yv+=(-K*(this.y-this.yto)-C*this.yv)*h;this.y+=this.yv*h}}
  const rx=Math.abs(this.v)<.012&&Math.abs(this.pos-this.to)<.0012,ry=Math.abs(this.yv)<.012&&Math.abs(this.y-this.yto)<.0012;if(X&&rx){this.pos=this.to;this.v=0}if(Y&&ry){this.y=this.yto;this.yv=0}
  if(this.held){this.draw();if(X&&!rx||Y&&!ry)this.go();return}if(rx&&ry){this.draw();this.settle();return}
  this.draw();this.go()}
 go(){if(!this.raf){this.raf=requestAnimationFrame(this.tick)}}
 get still(){return !this.held&&this.pos===this.to&&this.y===this.yto&&Number.isInteger(this.pos)}
 // a button pressed while the deck is still moving means the design it is moving to
 land(){if(this.yto!==this.row){this.y=this.yto;this.yv=0;this.draw()}this.y=this.yto;this.yv=0;const i=this.fl??this.to;this.fl=undefined;this.to=this.pos=i;this.v=0;this.draw();return this.items[i]}
 aim(i,v){this.fl=undefined;this.to=Math.max(0,Math.min(this.items.length-1,i));if(v!==undefined)this.v=v;this.ft=performance.now();if(this.to!==Math.round(this.pos)||this.pos!==this.to)this.unlive();this.go()}
 // another category; a far one starts half a step away, so nothing rushes past
 rise(r,v){r=Math.max(0,Math.min(this.rows.length-1,r));this.fl=undefined;if(r!==this.row||this.y!==r)this.unlive();if(Math.abs(r-this.y)>1.4){this.y=r-Math.sign(r-this.y)*.49;this.yv=0}this.yto=r;if(v!==undefined)this.yv=v;this.ft=performance.now();this.go()}
 // far jumps start two steps away, so the deck arrives instead of rushing past everything
 fly(i,r=this.row){if(r!==this.row){this.at[r]=i;this.rise(r);return}this.fl=i;const d=i-this.pos;if(Math.abs(d)>3){this.unlive();this.el.animate([{opacity:1},{opacity:0}],{duration:130,fill:'forwards'}).onfinish=a=>{a.target.cancel();if(this.fl!==i)return;this.pos=i-Math.sign(d)*2;this.v=0;this.draw();this.el.animate([{opacity:0},{opacity:1}],{duration:220});this.aim(i,Math.sign(d)*5)}}else this.aim(i)}
 unlive(){if(this.live.el.isConnected){this.live.stop();this.live.off=true;this.live.el.remove()}}
 settle(){const it=this.items[this.to];this.keep();this.show();this.marks();FRESH.sweep(this.el,this.node(this.to));FRESH.front(it);this.onSettle(it,this.to)}
 // now: whoever opens the editor does not wait for a font, the watch is drawn again when it comes
 show(quiet,now){const it=this.items[this.to],n=this.node(this.to);if(it.isNew||!SHOP.has(it.face)){this.unlive();if(!it.isNew)SHOP.ready(it.face).then(()=>{if(this.still&&!this.locked&&this.items[this.to]&&this.items[this.to].key===it.key&&SHOP.has(it.face)&&!this.live.el.isConnected)this.show(quiet)}).catch(e=>fault('shop',e));return}
  // its fonts are not in yet: the picture stays until they are
  const w=now?null:TYPE.wait(()=>{faceSVG(it.face,{canvas:it.canvas||WATCH});setCanvas(this.live.cv||WATCH)});if(w){this.unlive();w.then(()=>{if(this.still&&!this.locked&&this.items[this.to]&&this.items[this.to].key===it.key&&!this.live.el.isConnected)this.show(quiet)});return}this.live.off=false;this.live.asleep=false;n.append(this.live.el);this.live.set(it.face,it.canvas||WATCH);if(BY[it.face.d]&&BY[it.face.d].fold)FOLD.show();if(!quiet)this.live.run('wake')}
 wire(){const e=this.el;let x0,y0,p0,id=null,moved,hist,rest=0;const home=()=>{this.held=false;this.axis='';this.rise(Math.round(this.y),0);this.aim(Math.round(this.pos),0)};
  // whatever became of the finger, no watch stays between two places: after a second and a half without a move the nearest one comes home
  const wait=()=>{clearTimeout(rest);rest=setTimeout(()=>{if(id===null||!this.held)return;id=null;home()},1500)};
  e.onpointerdown=ev=>{if(this.locked||id!==null&&!ev.isPrimary)return;id=ev.pointerId;x0=ev.clientX;y0=ev.clientY;p0=this.pos;moved=false;this.axis='';hist=[[ev.timeStamp,x0]];this.wasMoving=this.held||Math.abs(this.v)>.4||Math.abs(this.pos-this.to)>.04||Math.abs(this.yv)>.4||Math.abs(this.y-this.yto)>.04;this.held=this.wasMoving;if(this.held)this.v=this.yv=0;wait()};
  e.onpointermove=ev=>{if(ev.pointerId!==id)return;wait();const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!moved){const up=this.vert&&Math.abs(dy)>Math.abs(dx)*1.1,d=up?dy:dx;if(Math.abs(d)<7)return;moved=true;this.held=true;this.axis=up?'y':'x';this.fl=undefined;
     if(up){this.to=Math.max(0,Math.min(this.items.length-1,Math.round(this.pos)));y0+=Math.sign(d)*7;p0=this.y}else{this.yto=this.row;x0+=Math.sign(d)*7;p0=this.pos}hist=[[hist[0][0],up?y0:x0]];e.setPointerCapture(id);this.unlive()} // a busy page gets a whole flick as one move: none of it may be lost
   const up=this.axis==='y';let p=up?p0-(ev.clientY-y0)/this.rowH:p0+(ev.clientX-x0)/this.gap;const m=(up?this.rows:this.items).length-1;if(p<0)p*=.3;if(p>m)p=m+(p-m)*.3;if(up)this.y=p;else this.pos=p;hist.push([ev.timeStamp,up?ev.clientY:ev.clientX]);if(hist.length>6)hist.shift();this.go()};
  const end=ev=>{if(ev.pointerId!==id)return;if(!moved&&ev.type==='pointerup')e.onpointermove(ev);clearTimeout(rest);id=null;const up=this.axis==='y';this.held=false;if(!moved){if(this.wasMoving){home();return}this.onTap&&this.onTap(ev);return}
   const h=hist[0],l=hist[hist.length-1],dt=(ev.timeStamp-h[0])/1000||.016,v=ev.timeStamp-l[0]>90?0:(l[1]-h[1])/dt/(up?-this.rowH:this.gap),from=Math.round(p0),far=up?1:4,now=up?this.y:this.pos;let t=Math.round(now+v*.16);if(Math.abs(v)>.7&&t===from)t+=Math.sign(v);t=Math.max(from-far,Math.min(from+far,t));this.axis='';
   if(up)this.rise(t,Math.max(-9,Math.min(9,v)));else this.aim(t,Math.max(-14,Math.min(14,v)))};
  e.onpointerup=end;e.onpointercancel=end;e.addEventListener('lostpointercapture',ev=>{if(ev.target===e)end(ev)});
  // the finger left the glass and nobody said so to the pointer: the deck is let go all the same
  const late=ev=>{const t=ev.changedTouches[0];if(id!==null&&!ev.touches.length)end({pointerId:id,timeStamp:ev.timeStamp,clientX:t.clientX,clientY:t.clientY})};e.addEventListener('touchend',late,{passive:true});e.addEventListener('touchcancel',late,{passive:true})}
}
const WATCH={w:450,h:450,round:true};
const CASE=()=>`<svg viewBox="-67.500 -130 585 710"><defs><linearGradient id="cs" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8b8e94"/><stop offset=".3" stop-color="#4c4e53"/><stop offset=".62" stop-color="#232427"/><stop offset="1" stop-color="#5a5c62"/></linearGradient><linearGradient id="fd" x1="0" x2="0" y1="-130" y2="580" gradientUnits="userSpaceOnUse"><stop stop-color="#000"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fdm" maskUnits="userSpaceOnUse" x="-20" y="-130" width="500" height="710"><rect x="-20" y="-130" width="500" height="710" fill="url(#fd)"/></mask></defs>
<g mask="url(#fdm)"><path class="strap" d="M60 40C70 -30 78 -90 82 -140H368C372 -90 380 -30 390 40Z"/><path class="strap" d="M60 410C70 480 78 540 82 590H368C372 540 380 480 390 410Z"/><path d="M60 40C66 -4 70 -34 73 -64H377C380 -34 384 -4 390 40ZM60 410C66 454 70 484 73 514H377C380 484 384 454 390 410Z" fill="#000" opacity=".2"/></g>
<rect x="482" y="196" width="24" height="58" rx="9" fill="#34363a"/><rect x="482" y="206" width="24" height="38" rx="4" fill="#ff7a2e" opacity=".85"/>
<path d="M225 -34C380 -34 484 60 484 225S380 484 225 484-34 390-34 225 70-34 225-34Z" fill="url(#cs)"/><path d="M225 -33C379 -33 483 61 483 225" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.600"/><path d="M225 -23C372 -23 473 66 473 225S372 473 225 473-23 384-23 225 78-23 225-23Z" fill="#0b0b0c"/><circle cx="225" cy="225" r="237" fill="#000"/></svg>`;
