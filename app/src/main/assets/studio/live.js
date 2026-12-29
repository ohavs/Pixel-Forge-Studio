// The live face: paints one face into an <svg>, plays its reactions, sleeps and wakes.
class Live{
 constructor(){const e=this.el=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox','0 0 450 450');e.setAttribute('direction','ltr');e.setAttribute('class','live');const c=uid();e.innerHTML=`<defs>${SOFT}<clipPath id="${c}"></clipPath></defs><g clip-path="url(#${c})"><g class="fg"></g><g class="cg"></g><g class="hg"></g><rect class="dk" width="900" height="450" opacity="0"/></g><g class="ov"></g>`;
  this.clip=e.querySelector('clipPath');this.fg=e.querySelector('.fg');this.cg=e.querySelector('.cg');this.hg=e.querySelector('.hg');this.ov=e.querySelector('.ov');this.dk=e.querySelector('.dk');
  this.t0=performance.now();this.CE={};this.tl={x:0,y:0,gx:0,gy:0,demo:0};this.raf=0;this.asleep=false;this.loop=this.loop.bind(this);this.hide=null}
 set(f,canvas=CANVAS){this.f=f;this.cv=canvas;setCanvas(canvas);this.el.setAttribute('viewBox',`0 0 ${canvas.w} ${canvas.h}`);this.clip.innerHTML=frameClip();this.stop(false);this.dirty=true;this.paint(null,this.asleep?0:1);this.kick();return this}
 stop(p=true){clearTimeout(this.timer);this.anim=null;if(p&&this.f)this.paint(null,this.asleep?0:1)}
 pal(k){const C=palOf(this.f);return k>=1?C:C.lx?{...C,nt:this.f.aod.look==='same'?0:1-k}:mixPal(aodOf(this.f,C),C,k)}
 paint(q,k=1){const f=this.f,a=BY[f.d],P=this.pal(k),rest=!q,tl=this.tl;if(this.cv!==CANVAS)setCanvas(this.cv);
  Q=q||{};Q.m=Q.m||(()=>null);if(tl.x||tl.y){Q.tx=tl.x*f.tilt*20;Q.ty=tl.y*f.tilt*20;Q.v={...Q.v,tl:tl.x*f.tilt*80}}
  if(rest){this.CE={};Q.at=(i,x,y,h)=>{if(i<4&&!this.CE[i])this.CE[i]={x,y,h}}}
  if(rest&&k<1){const E=MOTION.get(MOTION.WAKE,a,f.wake.id);if(E&&E.pose)Q.vp=x=>E.pose(f.wake.P,x)}
  AS=216+(performance.now()-this.t0)*.006;if(k<.5)this.el.classList.add('aod');else this.el.classList.remove('aod');
  const ring=q&&q.over?`<g transform="translate(${this.cv.w/2} ${this.cv.h/2})">${MOTION.overlay(q.over,P,f.tap.P.st)}</g>`:'';
  this.fg.innerHTML=bodySVG(f,P,0)+ring;this.hg.innerHTML=bodySVG(f,P,1);Q=null;
  if(this.k!==k||this.dirty){this.cg.innerHTML=k<.5&&!f.aod.parts?'':partsSVG(f,P,this.hide);this.dirty=false}this.k=k;
  this.dk.setAttribute('opacity',k<1&&f.aod.dim?F2(f.aod.dim*(1-k)):0)}
 sec(){const a=BY[this.f.d];return kindOf(a)==='h'||a.id==='hairline'||this.f.d==='f-quartz-83'}
 // a face whose wheels swing is painted more often than one with a second hand
 get beat(){const a=BY[this.f.d];return a.g==='lux'&&a.p[0][1].lx.over?33:120}
 kick(){if(!this.raf&&!this.off)this.raf=requestAnimationFrame(this.loop)}
 loop(now){this.raf=0;if(!this.f||!this.el.isConnected)return;const tl=this.tl;let busy=false;
  if(tl.demo){const u=(now-tl.demo)/2600;if(u>=1){tl.demo=0;tl.gx=tl.gy=0}else{tl.gx=Math.sin(u*6.283)*Math.sin(u*Math.PI);tl.gy=Math.sin(u*12.566)*.6*Math.sin(u*Math.PI)}busy=true}
  tl.x+=(tl.gx-tl.x)*.16;tl.y+=(tl.gy-tl.y)*.16;const mv=Math.abs(tl.gx-tl.x)+Math.abs(tl.gy-tl.y)>.004;if(mv)busy=true;else{if(tl.x!==tl.gx)busy=true;tl.x=tl.gx;tl.y=tl.gy}
  const n=this.anim;
  if(n){const t=(now-n.t0)/1000*n.P.sp;if(t<0)busy=true;else if(t<n.D){const q=n.E.b(t,n.P,n.H);q.H=n.H;q.tap=!n.wake&&!!n.H;this.paint(q,n.wake?Math.min(1,t/.34):1);busy=true}else{this.anim=null;this.paint(null);n.done&&n.done();busy=busy||this.sec()}}
  else if(!this.asleep&&(busy||this.sec()&&now-(this.ls||0)>this.beat)){this.ls=now;this.paint(null)}
  if(busy)this.kick();else if(!this.asleep&&this.sec()){clearTimeout(this.tk);this.tk=setTimeout(()=>this.kick(),this.beat+10)}}
 run(w,H,done){const f=this.f,a=BY[f.d],M=f[w],E=MOTION.get(w==='wake'?MOTION.WAKE:MOTION.TAP,a,M.id);clearTimeout(this.timer);if(!E)return;AS=216;this.anim={E,P:M.P,H,D:E.d(M.P),t0:performance.now()+(w==='wake'?60:0),wake:w==='wake'&&this.asleep,done};this.kick()}
 sleep(){this.stop(false);this.asleep=true;this.tl.gx=this.tl.gy=this.tl.x=this.tl.y=this.tl.demo=0;this.dirty=true;this.paint(null,0)}
 wake(done){this.run('wake',null,done);this.asleep=false}
 replay(w){if(w==='tap'){this.asleep&&this.wakeQuiet();this.tapAny()}else{this.sleep();this.timer=setTimeout(()=>this.wake(),420)}}
 wakeQuiet(){this.asleep=false;this.stop()}
 hit(x,y){const e=Object.entries(this.CE);if(!e.length)return {i:0,cx:0,cy:0,x,y};const [i,c]=e.sort((p,q)=>Math.hypot(p[1].x-x,p[1].y-y)-Math.hypot(q[1].x-x,q[1].y-y))[0];return {i:+i,cx:c.x,cy:c.y,x,y}}
 tapAny(){const k=Object.keys(this.CE),c=this.CE[k[Math.random()*k.length|0]];if(this.anim)this.stop();this.run('tap',c?this.hit(c.x,c.y):this.hit(0,0))}
 point(e){const b=this.el.getBoundingClientRect();return [(e.clientX-b.left)/b.width*this.cv.w,(e.clientY-b.top)/b.height*this.cv.h]}
 tapAt(e){if(this.asleep)return this.wake();const [x,y]=this.point(e),L=flow(this.f);if(this.f.ch&&luxCan(BY[this.f.d],this.f).ch){const p=PUSH.find(([,X,Y,r])=>Math.hypot(x-225-X,y-225-Y)<r);if(p){CHR[p[0]]();NATIVE.tick('pop');this.paint(null);this.kick();return}}if(this.anim)this.stop();this.run('tap',this.hit((x-L.x)/L.z,(y-L.y)/L.z))}
}
