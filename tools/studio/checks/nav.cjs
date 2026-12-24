// screenshots of the three ways, the sheet, the settings, recents
const {chromium}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),O=process.argv[2];require('fs').mkdirSync(O,{recursive:true});
const W=+process.env.W||412,H=+process.env.H||915;const p=await b.newPage({viewport:{width:W,height:H},hasTouch:true,isMobile:true});p.setDefaultTimeout(6000);p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.setProperty('--st','34px');document.documentElement.style.setProperty('--sb','16px')}));
const wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${O}/${n}.png`});await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');await wait(2600);await shot('1-home');
await p.click('#catb');await wait(900);await shot('2-shelf');await p.evaluate(()=>{NAV.go(DECK.rows.at(-1).k);SHEET.close()});await wait(1500);await shot('3-lux');
await p.click('#title');await wait(900);await shot('4-grid');await p.evaluate(()=>SHEET.close());await wait(500);await p.click('#b-set');await wait(1500);await shot('5-settings');await p.click('[data-way=floors]');await wait(500);await p.evaluate(()=>SHEET.close());await wait(900);await shot('6-floors');
await p.evaluate(()=>NAV.set('wheel'));await wait(400);await p.evaluate(()=>NAV.open());await wait(800);await shot('7-wheel');await p.evaluate(()=>WHEEL.close());
await p.evaluate(()=>APP.setTab('widget'));await wait(1200);await p.evaluate(()=>NAV.set('shelf'));await p.click('#catb');await wait(900);await shot('8-wshelf');await b.close();s.close()})()
