// Many quick swipes on the deck, with every touch the page heard. Counts the ones after which the deck does not come home.
// "as is" is the app; the other rounds change one thing in the open page, to tell causes apart.
const {execFileSync}=require('child_process'),P='com.ohav.pixelforge';
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const ROUNDS=[['as is',''],['children deaf','#deck *{pointer-events:none!important}'],['as is, again','']];
(async()=>{adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+sh('pidof '+P).trim().split(' ')[0]);const p=await require('./page.cjs')(9333,()=>{});
 for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);await wait(1500);
 await p.evaluate(()=>{window.TR=[];const s=document.createElement('style');s.id='lab';document.head.append(s);let m=0;for(const t of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchend','touchcancel'])window.addEventListener(t,e=>{if(t==='pointermove'){m++;return}if(m){TR.push('move×'+m);m=0}TR.push(`${performance.now()|0} ${t} ${e.pointerId??''} ${e.target.id||e.target.className?.baseVal||e.target.className||e.target.nodeName}`.slice(0,70))},true)});
 let bad=0;for(const [name,css] of ROUNDS){await p.evaluate(c=>{$('lab').textContent=c},css);let n=0;const N=16;
  for(let i=0;i<N;i++){const r=i%2,x1=r?860:220,x2=r?[300,560,200][i%3]:[820,520,900][i%3],ms=[40,60,120,250][i%4];await p.evaluate(()=>{TR.length=0});sh(`input swipe ${x1} 1000 ${x2} 1000 ${ms}`);
   const s=await p.evaluate(()=>new Promise(ok=>{const t=performance.now(),f=()=>{const D=DECK,q=performance.now()-t;if(q>250&&!D.held&&!D.raf&&Number.isInteger(D.pos)&&D.live.el.isConnected)return ok(null);if(q>3500)return ok({pos:D.pos,to:D.to,held:!!D.held,raf:!!D.raf,live:D.live.el.isConnected,trace:TR.slice(0,14)});setTimeout(f,40)};f()}));
   if(s){n++;if(n<3)console.log(name,`swipe ${i} (${x1}→${x2} in ${ms})`,JSON.stringify(s));await p.evaluate(()=>{DECK.held=false;DECK.aim(Math.round(DECK.pos),0)});await wait(900)}}
  console.log(`SWIPES ${name}: ${n} of ${N} did not come home`);if(name.startsWith('as is'))bad+=n}
 process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
