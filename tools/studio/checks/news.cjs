// A new version shows itself over the screen, waits while a sheet or the editor is open, comes back only after half a day, and installs with one press.
const {chromium}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),O=process.argv[2];require('fs').mkdirSync(O,{recursive:true});const p=await b.newPage({viewport:{width:412,height:915},hasTouch:true});p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
const ck=(n,v,x='')=>console.log(v?'ok  ':'BAD ',n,x),wait=n=>p.waitForTimeout(n),up=()=>p.evaluate(()=>SHEET.on&&!!$('n-no'));
await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');await wait(1000);
await p.evaluate(()=>{window.LT={calls:[],latest:false};const o=NATIVE.call;NATIVE.call=async(k,q)=>{LT.calls.push(k);if(k==='news')return {latest:LT.latest,version:'1.0.99'};if(k==='install'){if(LT.deny)throw new Error('צריך לאשר התקנה מהאפליקציה הזו, ואז לחזור וללחוץ שוב');NATIVE.on.dl(.4);return new Promise(()=>{})}return o.call(NATIVE,k,q)}});
await wait(4600);ck('looks by itself, nothing new, nothing shown',await p.evaluate(()=>LT.calls.includes('news'))&&!await up());
await p.evaluate(()=>{LT.latest=true;NEWS.t=-1e9;SETS.open()});await wait(700);await p.evaluate(()=>NEWS.look());await wait(1900);ck('waits for an open sheet',!await up());
await p.evaluate(()=>SHEET.close());await wait(2300);ck('then shows itself',await up());await wait(500);await p.screenshot({path:O+'/1.png'});ck('and the notification goes',await p.evaluate(()=>LT.calls.includes('newsseen')));
await p.click('#n-no');await wait(600);ck('later',!await up());await p.evaluate(()=>{NEWS.t=-1e9;NEWS.look()});await wait(700);ck('not again right away',!await up());
await p.evaluate(()=>{S.later.t-=13*36e5;NEWS.t=-1e9;NEWS.look()});await wait(900);ck('again after half a day',await up());await p.click('#n-no');await wait(500);
await p.evaluate(()=>goOpen('update'));await wait(900);ck('a touched notification always opens it',await up());
await p.evaluate(()=>{LT.deny=true});await p.click('#s-ub');await wait(400);ck('says what is missing, one press away from trying again',await p.evaluate(()=>/צריך לאשר/.test($('s-us').textContent)&&!$('s-ub').disabled&&$('s-ub').textContent==='התקנה'));
await p.evaluate(()=>{LT.deny=false});await p.click('#s-ub');await wait(500);ck('installs with one press',await p.evaluate(()=>$('s-ub').textContent==='40%'&&!$('s-ubar').hidden));await p.screenshot({path:O+'/2.png'});
await b.close();s.close()})().catch(e=>{console.log('ERR',e);process.exit(1)});
