// A real finger that puts the apps of the invisible folder in another order: it rests on one, short or long, and then goes up, aside or down. The WebView has its own plans for a finger
// that rests (a menu, dragging the picture out) and for one that goes up or down (scrolling), and only here are they seen: a browser on a computer has none of them.
// App lab with from: <a run>, script: carry.cjs. WAYS: what was tried on top of 1.0.74 to find what holds the finger; only the last two did. With WAY=1 they are all tried again.
const {execFileSync}=require('child_process'),fs=require('fs');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge',shot=n=>fs.writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
const WAYS={'as it is':()=>0,
 'touches on the button':()=>{const s=document.head.appendChild(document.createElement('style'));s.id='way';s.textContent='#pane .tile>*{pointer-events:none}'},
 'a touchstart that may hold':()=>{$('way')&&$('way').remove();$('pane').addEventListener('touchstart',window.HOLD=()=>{},{passive:false})},
 'touchmove on the window':()=>{$('pane').removeEventListener('touchstart',HOLD);window.addEventListener('touchmove',window.HOLD=e=>{if(carry.on)e.preventDefault()},{passive:false,capture:true})},
 'no scrolling from an app':()=>{window.removeEventListener('touchmove',HOLD,{capture:true});const s=document.head.appendChild(document.createElement('style'));s.id='way';s.textContent='#fo-in [data-fi]{touch-action:none!important}'}};
(async()=>{const pid=sh('pidof '+P).trim().split(' ')[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);let bad=0;const p=await require('./page.cjs')(9333,()=>bad++);
 for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);await wait(1500);
 await p.evaluate(()=>{APP.setTab('widget')});await wait(1500);await p.evaluate(()=>HALL.design('w-void','wide'));await wait(3000);await p.evaluate(()=>{$('b-edit').click()});await wait(2500);
 console.log('apps',JSON.stringify(await p.evaluate(()=>{VOIDUI.set('c',3);VOIDUI.set('r',2);ED.apply();ED.commit();ED.pane(true);window.EV=[];const say=(...a)=>EV.push([performance.now()|0,a.join(' ')]);let m=0;
  for(const t of ['pointerdown','pointerup','pointercancel','touchcancel','touchend','dragstart','contextmenu','scroll','gotpointercapture','lostpointercapture'])window.addEventListener(t,e=>say(t+(carry.on?'*':''),e.target.isConnected===false?'gone':''),true);
  window.addEventListener('touchmove',e=>{if(m++<3||m%6===0)say('touchmove'+(carry.on?'*':''),e.cancelable?'can':'cannot',e.defaultPrevented?'held':'free',e.target.tagName)});window.addEventListener('touchstart',e=>{m=0;const t=e.target;t.addEventListener('touchmove',()=>{if(!t.isConnected)say('its target is gone')},{once:true})});
  new MutationObserver(l=>say('pane drawn anew',l.length)).observe($('pane'),{childList:true});
  return [navigator.userAgent.match(/Chrome\/\d+/)[0],document.querySelectorAll('#fo-in [data-fi]').length,document.querySelectorAll('#fo-in img').length,FUI.q.by||'hand']})));await wait(1200);
 const mid=(i,k)=>p.evaluate(([i,k])=>{const r=document.querySelector(`#fo-in [data-fi="${i}"]`).getBoundingClientRect(),d=devicePixelRatio;return [(r.x+r.width/2)*d|0,(r.y+r.height*k)*d|0]},[i,k]),names=()=>p.evaluate(()=>FOLD.items().map(x=>x.n).join());
 const D='input motionevent',ways=process.env.WAY?Object.keys(WAYS):['as it is'],all=[['up',4,1],['aside',4,3],['down',1,4]];
 for(const w of ways){await p.evaluate(WAYS[w]);console.log('way:',w);
  for(const [n,from,to] of ways.length>1?all.filter(a=>a[0]!=='aside'):all)for(const hold of ways.length>1?[.4,.9]:[.4,.9,1.8]){await p.evaluate(()=>{$('pane').scrollTop=0});await wait(500);await p.evaluate(()=>{EV.length=0});const a=await mid(from,.36),z=await mid(to,.36),o=(await names()).split(',');
   const N=10,go=Array.from({length:N},(_,i)=>`${D} MOVE ${a[0]+(z[0]-a[0])*(i+1)/N|0} ${a[1]+(z[1]-a[1])*(i+1)/N|0}`).join(';');
   sh(`${D} DOWN ${a.join(' ')};sleep ${hold};${go};${D} UP ${z.join(' ')}`);await wait(1200);
   const want=[...o];[want[from],want[to]]=[want[to],want[from]];const good=(await names())===want.join();if(!good)bad++;
   console.log(`${n}, after ${hold} s: ${good?'ok':'FAILED'}`,JSON.stringify(await p.evaluate(()=>EV.map(e=>[e[0]-EV[0][0],e[1]].join(' ').trim()))).slice(0,900));if(!good&&ways.length<2)shot(`carry-${n}-${hold}`)}
  // and one movement of the system's own, that waits just as long as a long press takes
  {await p.evaluate(()=>{$('pane').scrollTop=0});await wait(500);const a=await mid(4,.36),z=await mid(1,.36),o=await names();sh(`input draganddrop ${a.join(' ')} ${z.join(' ')} 1500`);await wait(1200);const good=o!==await names();if(!good)bad++;console.log(`up, as the system drags: ${good?'ok':'FAILED'}`)}}
 // a finger that does not rest still scrolls the panel, and moves nothing
 {await p.evaluate(()=>{$('pane').scrollTop=0});await wait(500);const a=await mid(4,.36),o=await names();sh(`input swipe ${a[0]} ${a[1]} ${a[0]} ${a[1]-300} 260`);await wait(1500);const y=await p.evaluate(()=>$('pane').scrollTop|0),good=y>40&&o===await names();if(!good)bad++;console.log(`a finger that does not rest scrolls: ${good?'ok':'FAILED'}`,y)}
 // a field that is written in keeps the long press of the phone: its menu opens, the one with the pasting. The page hears of it only if the app let it through
 {await p.evaluate(()=>FUI.name());await wait(1500);
  // where a word of it stands now: the keyboard moves the field when it opens, so it is opened first
  const word=()=>p.evaluate(()=>{const i=document.querySelector('#sheetc input'),r=i.getBoundingClientRect(),d=devicePixelRatio;return [(r.x+44)*d|0,(r.y+r.height/2)*d|0]}),press=(x,y,ms)=>sh(`input swipe ${x} ${y} ${x} ${y} ${ms}`);
  await p.evaluate(()=>{const i=document.querySelector('#sheetc input');i.dir='ltr';i.value='rega rega rega';window.EV.length=0});press(...await word(),60);await wait(3000);let n=0,at=[];
  for(let i=0;i<3&&!n;i++){at=await word();press(...at,1000);await wait(1500);n=await p.evaluate(()=>EV.filter(e=>e[1].startsWith('contextmenu')).length)}
  shot('carry-field');if(!n)bad++;console.log(`a field keeps its long press: ${n?'ok':'FAILED'}`,n,at.join(),JSON.stringify(await p.evaluate(()=>EV.map(e=>e[1]))).slice(0,300))}
 console.log(bad?bad+' bad':'all good');process.exit(bad?1:0)})().catch(e=>{console.log('FAILED',e.message);process.exit(1)});
