// Quick swipes on the deck right after the app opens, when the phone is busiest, again and again. Every touch the page heard is
// written down, with the longest time the screen was not drawn: a lost touch and a screen that stands still look the same from outside.
const {execFileSync}=require('child_process'),P='com.ohav.pixelforge';
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const SW=[[250,850,160],[250,850,160],[250,850,160],[250,850,160],[250,850,60],[850,300,90],[300,560,40],[800,500,300],[200,900,45]];
(async()=>{let bad=0,all=0,still=0;for(let k=0;k<5;k++){if(k){sh('am force-stop '+P);await wait(800);sh(`am start -W -n ${P}/.MainActivity`);await wait(3500)}
 adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+sh('pidof '+P).trim().split(' ')[0]);const p=await require('./page.cjs')(9333,()=>{});for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(300);
 await p.evaluate(()=>{window.TR=[];window.BT=performance.now();window.GAP=0;const hb=()=>{const n=performance.now();GAP=Math.max(GAP,n-BT);BT=n;requestAnimationFrame(hb)};requestAnimationFrame(hb);
  let m=0;for(const t of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','touchend','touchcancel'])window.addEventListener(t,e=>{if(t==='pointermove'){m++;return}if(m){TR.push('move×'+m);m=0}TR.push(`${performance.now()|0} ${t} ${e.target.id||e.target.className?.baseVal||e.target.className||e.target.nodeName}`.slice(0,60))},true)});
 for(const [i,[a,b,ms]] of SW.entries()){await p.evaluate(()=>{TR.length=0;GAP=0});sh(`input swipe ${a} 1000 ${b} 1000 ${ms}`);all++;if(i<3){await wait(420);continue}
  const s=await p.evaluate(()=>new Promise(ok=>{const t=performance.now(),f=()=>{const D=DECK,q=performance.now()-t;if(q>250&&!D.held&&!D.raf&&Number.isInteger(D.pos)&&D.live.el.isConnected)return ok({ms:q|0,gap:GAP|0});if(q>4000)return ok({stuck:1,pos:D.pos,to:D.to,held:!!D.held,raf:!!D.raf,live:D.live.el.isConnected,sinceFrame:performance.now()-BT|0,gap:GAP|0,trace:TR.slice(0,14)});setTimeout(f,40)};f()}));
  if(s.stuck){if(s.sinceFrame>1000||s.gap>2500)still++;else bad++;console.log(`opening ${k} swipe ${i}`,JSON.stringify(s));await wait(6000);console.log('  later:',JSON.stringify(await p.evaluate(()=>({pos:DECK.pos,held:!!DECK.held,gap:GAP|0,trace:TR.slice(0,14)}))))}}}
 console.log(`SWIPES ${all}: stuck ${bad}, screen stood still ${still}`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
