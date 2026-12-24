// Drives the studio like a finger would and saves screenshots. usage: node tools/studio/shots.cjs <outdir> [step ...]
const {chromium}=require('playwright'),fs=require('fs'),serve=require('./serve.cjs');
(async()=>{const s=await serve(),[out,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();
 const steps={
  home:async p=>{await p.waitForTimeout(2600)},
  swipe:async p=>{await p.waitForTimeout(800);await p.mouse.move(110,400);await p.mouse.down();for(let i=0;i<8;i++)await p.mouse.move(110+i*16,400);},
  home2:async p=>{await p.evaluate(()=>NAV.go('info'));await p.waitForTimeout(3600)},
  color:async p=>{await p.waitForTimeout(900);await p.click('#b-edit');await p.waitForTimeout(1300)},
  colorpick:async p=>{await p.waitForTimeout(900);await p.click('#b-edit');await p.waitForTimeout(900);await p.click('[data-role=a]');await p.waitForTimeout(700)},
  parts:async p=>{await p.waitForTimeout(900);await p.click('#b-edit');await p.waitForTimeout(700);await p.click('[data-tool=parts]');await p.waitForTimeout(900)},
  part:async p=>{await p.waitForTimeout(900);await p.click('#b-edit');await p.waitForTimeout(700);await p.click('[data-tool=parts]');await p.waitForTimeout(500);await p.click('[data-add=steps]');await p.waitForTimeout(500);await p.click('[data-done]');await p.waitForTimeout(300);await p.click('[data-add=date]');await p.waitForTimeout(900)},
  motion:async p=>{await p.waitForTimeout(900);await p.click('#b-edit');await p.waitForTimeout(700);await p.click('[data-tool=motion]');await p.waitForTimeout(1500)},
  aod:async p=>{await p.waitForTimeout(900);await p.click('#b-edit');await p.waitForTimeout(700);await p.click('[data-tool=aod]');await p.waitForTimeout(900)},
  set:async p=>{await p.waitForTimeout(900);await p.click('#b-set');await p.waitForTimeout(1000)},
  grid:async p=>{await p.waitForTimeout(900);await p.click('#title');await p.waitForTimeout(1300)},
  widget:async p=>{await p.waitForTimeout(600);await p.click('#dock [data-tab=widget]');await p.waitForTimeout(2600)},
  wedit:async p=>{await p.waitForTimeout(600);await p.click('#dock [data-tab=widget]');await p.waitForTimeout(1600);await p.click('#b-edit');await p.waitForTimeout(1200)}
 };
 await Promise.all(Object.keys(steps).filter(k=>!only.length||only.includes(k)).map(async k=>{const c=await b.newContext({viewport:{width:412,height:883},deviceScaleFactor:+process.env.X||1,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>console.log(k,'ERR',e.stack.slice(0,400)));p.on('console',m=>m.type()==='error'&&console.log(k,'LOG',m.text().slice(0,200)));
  await p.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.setProperty('--st','34px');document.documentElement.style.setProperty('--sb','16px')}));
  await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');try{await steps[k](p)}catch(e){console.log(k,'FAIL',e.message.slice(0,300))}await p.screenshot({path:`${out}/${k}.png`})}));
 await b.close();s.close()})();
