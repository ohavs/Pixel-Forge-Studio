// A real finger that puts the apps of the invisible folder in another order: it rests on one, short or long, and then goes up, aside or down. The WebView has its own plans for a finger
// that rests (a menu, dragging the picture out, scrolling), and only here are they seen: a browser on a computer has none of them. App lab with from: <a run>, script: carry.cjs
const {execFileSync}=require('child_process'),fs=require('fs');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge',shot=n=>fs.writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
(async()=>{const pid=sh('pidof '+P).trim().split(' ')[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);let bad=0;const p=await require('./page.cjs')(9333,()=>bad++);
 for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);await wait(1500);
 await p.evaluate(()=>{APP.setTab('widget')});await wait(1500);await p.evaluate(()=>HALL.design('w-void','wide'));await wait(3000);await p.evaluate(()=>{$('b-edit').click()});await wait(2500);
 console.log('apps',JSON.stringify(await p.evaluate(()=>{VOIDUI.set('c',3);VOIDUI.set('r',2);ED.apply();ED.commit();ED.pane(true);window.EV=[];
  for(const t of ['pointerdown','pointerup','pointercancel','touchcancel','touchend','dragstart','contextmenu','scroll','selectstart'])$('pane').addEventListener(t,e=>EV.push([performance.now()|0,t,carry.on?'up':'']),true);
  let m=0;$('pane').addEventListener('pointermove',()=>{if(performance.now()-m>200){m=performance.now();EV.push([m|0,'move',carry.on?'up':''])}},true);
  return [navigator.userAgent.match(/Chrome\/\d+/)[0],document.querySelectorAll('#fo-in [data-fi]').length,document.querySelectorAll('#fo-in img').length,FUI.q.by||'hand']})));await wait(1200);shot('carry');
 const mid=(i,k)=>p.evaluate(([i,k])=>{const r=document.querySelector(`#fo-in [data-fi="${i}"]`).getBoundingClientRect(),d=devicePixelRatio;return [(r.x+r.width/2)*d|0,(r.y+r.height*k)*d|0]},[i,k]),names=()=>p.evaluate(()=>FOLD.items().map(x=>x.n).join());
 const D='input motionevent';
 for(const [n,from,to] of [['up',4,1],['aside',4,3],['down',1,4]])for(const hold of [.4,.9,1.8]){await p.evaluate(()=>{EV.length=0;$('pane').scrollTop=0});await wait(500);const a=await mid(from,.36),z=await mid(to,.36),o=(await names()).split(',');
  const N=12,go=Array.from({length:N},(_,i)=>`${D} MOVE ${a[0]+(z[0]-a[0])*(i+1)/N|0} ${a[1]+(z[1]-a[1])*(i+1)/N|0}`).join(';');
  sh(`${D} DOWN ${a.join(' ')};sleep ${hold};${go};${D} UP ${z.join(' ')}`);await wait(1500);
  const w=[...o];[w[from],w[to]]=[w[to],w[from]];const good=(await names())===w.join();if(!good)bad++;
  console.log(`${n}, after ${hold} s: ${good?'ok':'FAILED'}`,JSON.stringify(await p.evaluate(()=>EV.map(e=>[e[0]-EV[0][0],e[1]+(e[2]?'*':'')].join(' ')))).slice(0,700));if(!good)shot(`carry-${n}-${hold}`)}
 // and one movement of the system's own, that waits just as long as a long press takes
 {await p.evaluate(()=>{EV.length=0});const a=await mid(4,.36),z=await mid(1,.36),o=await names();sh(`input draganddrop ${a.join(' ')} ${z.join(' ')} 1500`);await wait(1500);const good=o!==await names();if(!good)bad++;console.log(`up, as the system drags: ${good?'ok':'FAILED'}`,JSON.stringify(await p.evaluate(()=>EV.map(e=>[e[0]-EV[0][0],e[1]+(e[2]?'*':'')].join(' ')))).slice(0,700))}
 console.log(bad?bad+' bad':'all good');process.exit(bad?1:0)})().catch(e=>{console.log('FAILED',e.message);process.exit(1)});
