// The big swipeable deck: one watch in the middle, its neighbours at the edges, one spring that moves them all.
const sizeOf=(shape,D)=>shape==='wide'?[D*1.02,D*.5]:shape==='square'?[D*.72,D*.72]:[D,D];
class Deck{
 constructor(el,{D,gap,onNear,onSettle,onGrab}){Object.assign(this,{el,D,gap,onNear,onSettle,onGrab});this.items=[];this.pos=0;this.v=0;this.to=0;this.nodes=new Map();this.near=-1;this.live=new Live();this.locked=false;this.tick=this.tick.bind(this);this.wire()}
 load(items,at=0){this.items=items;this.nodes.forEach(n=>n.remove());this.nodes.clear();this.pos=this.to=Math.max(0,Math.min(items.length-1,at));this.v=0;this.near=-1;this.live.off=true;this.el.style.setProperty('--D',this.D+'px');this.draw();this.settle()}
 node(i){let n=this.nodes.get(i);if(n)return n;const it=this.items[i];n=document.createElement('div');n.className='it'+(it.isNew?' new':'');const [w,h]=sizeOf(it.shape,this.D);n.style.cssText=`--w:${w}px;--h:${h}px;--r:${it.shape==='round'||!it.shape?'50%':Math.round(this.D*.12)+'px'}`;
  if(it.isNew)n.innerHTML=`<div>${ic('plus')}${it.isNew}</div>`;else{const im=new Image();im.decoding='async';im.draggable=false;im.src=it.poster();im.alt=it.name;n.append(im)}
  this.nodes.set(i,n);this.el.append(n);return n}
 repaint(i){const n=this.nodes.get(i);if(n&&!this.items[i].isNew){const im=n.querySelector('img');im&&(im.src=this.items[i].poster())}}
 draw(){const c=Math.round(this.pos);for(const [i,n] of this.nodes)if(Math.abs(i-this.pos)>3.2){if(n.contains(this.live.el))this.live.off=true;n.remove();this.nodes.delete(i)}
  for(let i=Math.max(0,c-2);i<=Math.min(this.items.length-1,c+2);i++){const n=this.node(i),d=i-this.pos,a=Math.abs(d),m=Math.min(1,a),s=1-.3*m*(2-m)-.05*Math.max(0,a-1),x=-Math.sign(d)*(this.gap*m+this.gap*.8*Math.max(0,a-1));
   n.style.transform=`translate3d(${x.toFixed(2)}px,${(10*a*a).toFixed(2)}px,0) rotate(${(-d*3.5).toFixed(2)}deg) scale(${s.toFixed(4)})`;n.style.opacity=this.lock?(a<.5?1:0):(1-.45*m-.3*Math.max(0,a-1)).toFixed(3);n.style.zIndex=10-Math.round(a*2)}
  const off=Math.abs(this.pos-c);$('case').style.opacity=Math.max(0,1-off*3.4).toFixed(3);$('case').style.transform=`scale(${(1-off*.16).toFixed(4)})`;
  const k=Math.max(0,Math.min(this.items.length-1,c));if(k!==this.near){const dir=k-this.near;const first=this.near<0;this.near=k;if(!first)NATIVE.tick();this.onNear(this.items[k],k,first?0:dir)}}
 // one loop for the finger and for the spring: whoever asked for the frame, a deck that was let go always runs home
 tick(now){this.raf=0;if(this.held){this.draw();return}const dt=Math.max(.001,Math.min(.3,(now-this.ft)/1000||.016)),n=Math.ceil(dt/.008),h=dt/n;this.ft=now; // small steps, but all of the time that passed: a slow frame must not slow the watch down
  const K=150,C=2*Math.sqrt(K)*.82;for(let j=0;j<n;j++){const f=-K*(this.pos-this.to)-C*this.v;this.v+=f*h;this.pos+=this.v*h}
   if(Math.abs(this.v)<.012&&Math.abs(this.pos-this.to)<.0012){this.pos=this.to;this.v=0;this.draw();this.settle();return}
  this.draw();this.go()}
 go(){if(!this.raf){this.raf=requestAnimationFrame(this.tick)}}
 // a button pressed while the deck is still moving means the design it is moving to
 land(){const i=this.fl??this.to;this.fl=undefined;this.to=this.pos=i;this.v=0;this.draw();return this.items[i]}
 aim(i,v){this.fl=undefined;this.to=Math.max(0,Math.min(this.items.length-1,i));if(v!==undefined)this.v=v;this.ft=performance.now();if(this.to!==Math.round(this.pos)||this.pos!==this.to)this.unlive();this.go()}
 // far jumps start two steps away, so the deck arrives instead of rushing past everything
 fly(i){this.fl=i;const d=i-this.pos;if(Math.abs(d)>3){this.unlive();this.el.animate([{opacity:1},{opacity:0}],{duration:130,fill:'forwards'}).onfinish=a=>{a.target.cancel();if(this.fl!==i)return;this.pos=i-Math.sign(d)*2;this.v=0;this.draw();this.el.animate([{opacity:0},{opacity:1}],{duration:220});this.aim(i,Math.sign(d)*5)}}else this.aim(i)}
 unlive(){if(this.live.el.isConnected){this.live.stop();this.live.off=true;this.live.el.remove()}}
 settle(){const it=this.items[this.to];if(!it||it.isNew){this.onSettle(it,this.to);return}this.show();this.onSettle(it,this.to)}
 show(quiet){const it=this.items[this.to],n=this.node(this.to);this.live.off=false;this.live.asleep=false;n.append(this.live.el);this.live.set(it.face,it.canvas||WATCH);if(!quiet)this.live.run('wake')}
 wire(){const e=this.el;let x0,y0,p0,id=null,moved,hist,rest=0;
  // whatever became of the finger, no watch stays between two places: after a second and a half without a move the nearest one comes home
  const wait=()=>{clearTimeout(rest);rest=setTimeout(()=>{if(id===null||!this.held)return;id=null;this.held=false;this.aim(Math.round(this.pos),0)},1500)};
  e.onpointerdown=ev=>{if(this.locked||id!==null&&!ev.isPrimary)return;id=ev.pointerId;x0=ev.clientX;y0=ev.clientY;p0=this.pos;moved=false;hist=[[ev.timeStamp,x0]];this.wasMoving=this.held||Math.abs(this.v)>.4||Math.abs(this.pos-this.to)>.04;this.held=this.wasMoving;if(this.held)this.v=0;wait()};
  e.onpointermove=ev=>{if(ev.pointerId!==id)return;wait();const dx=ev.clientX-x0;if(!moved){if(Math.abs(dx)<7)return;moved=true;this.held=true;x0+=Math.sign(dx)*7;p0=this.pos;e.setPointerCapture(id);this.unlive()} // a busy page gets a whole flick as one move: none of it may be lost
   let p=p0+(ev.clientX-x0)/this.gap;const m=this.items.length-1;if(p<0)p*=.3;if(p>m)p=m+(p-m)*.3;this.pos=p;hist.push([ev.timeStamp,ev.clientX]);if(hist.length>6)hist.shift();this.go()};
  const end=ev=>{if(ev.pointerId!==id)return;if(!moved&&ev.type==='pointerup')e.onpointermove(ev);clearTimeout(rest);id=null;this.held=false;if(!moved){if(this.wasMoving){this.aim(Math.round(this.pos),0);return}this.onTap&&this.onTap(ev);return}
   const h=hist[0],l=hist[hist.length-1],dt=(ev.timeStamp-h[0])/1000||.016,v=ev.timeStamp-l[0]>90?0:(l[1]-h[1])/dt/this.gap,from=Math.round(p0);let t=Math.round(this.pos+v*.16);if(Math.abs(v)>.7&&t===from)t+=Math.sign(v);t=Math.max(from-4,Math.min(from+4,t));this.aim(t,Math.max(-14,Math.min(14,v)))};
  e.onpointerup=end;e.onpointercancel=end;e.addEventListener('lostpointercapture',ev=>{if(ev.target===e)end(ev)});
  // the finger left the glass and nobody said so to the pointer: the deck is let go all the same
  const late=ev=>{const t=ev.changedTouches[0];if(id!==null&&!ev.touches.length)end({pointerId:id,timeStamp:ev.timeStamp,clientX:t.clientX,clientY:t.clientY})};e.addEventListener('touchend',late,{passive:true});e.addEventListener('touchcancel',late,{passive:true})}
}
const WATCH={w:450,h:450,round:true};
const CASE=()=>`<svg viewBox="-67.500 -130 585 710"><defs><linearGradient id="cs" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8b8e94"/><stop offset=".3" stop-color="#4c4e53"/><stop offset=".62" stop-color="#232427"/><stop offset="1" stop-color="#5a5c62"/></linearGradient><linearGradient id="fd" x1="0" x2="0" y1="-130" y2="580" gradientUnits="userSpaceOnUse"><stop stop-color="#000"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fdm" maskUnits="userSpaceOnUse" x="-20" y="-130" width="500" height="710"><rect x="-20" y="-130" width="500" height="710" fill="url(#fd)"/></mask></defs>
<g mask="url(#fdm)"><path class="strap" d="M60 40C70 -30 78 -90 82 -140H368C372 -90 380 -30 390 40Z"/><path class="strap" d="M60 410C70 480 78 540 82 590H368C372 540 380 480 390 410Z"/><path d="M60 40C66 -4 70 -34 73 -64H377C380 -34 384 -4 390 40ZM60 410C66 454 70 484 73 514H377C380 484 384 454 390 410Z" fill="#000" opacity=".2"/></g>
<rect x="482" y="196" width="24" height="58" rx="9" fill="#34363a"/><rect x="482" y="206" width="24" height="38" rx="4" fill="#ff7a2e" opacity=".85"/>
<path d="M225 -34C380 -34 484 60 484 225S380 484 225 484-34 390-34 225 70-34 225-34Z" fill="url(#cs)"/><path d="M225 -33C379 -33 483 61 483 225" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.600"/><path d="M225 -23C372 -23 473 66 473 225S372 473 225 473-23 384-23 225 78-23 225-23Z" fill="#0b0b0c"/><circle cx="225" cy="225" r="237" fill="#000"/></svg>`;
