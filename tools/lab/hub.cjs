// Rega's own screen on a phone emulator installs the watch app on the watch emulator beside it, like a person would:
// the address and the code are typed in, first a wrong code and then the right one. usage: hub.cjs <pairing port> <port> <code>
const {execFileSync}=require('child_process'),fs=require('fs'),[,,PAIR,PORT,CODE]=process.argv,P='com.ohav.pixelforge';
const adb=(...a)=>execFileSync('adb',['-s','emulator-5556',...a],{maxBuffer:1e8,timeout:60000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=n=>{try{fs.writeFileSync(`out/hub-${n}.png`,adb('exec-out','screencap','-p'))}catch(e){console.log('no picture',n)}};
let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'HUB ok ':'HUB BAD',n,x)};
(async()=>{for(let i=0;i<40&&!sh('pidof '+P+' || true').trim();i++)await wait(500);adb('forward','tcp:9334','localabstract:webview_devtools_remote_'+sh('pidof '+P).trim().split(' ')[0]);
 const p=await require('./page.cjs')(9334,()=>bad++),say=()=>p.evaluate(()=>$('l-find')?$('l-find').innerText.replace(/\n/g,' / '):'closed'),err=()=>p.evaluate(()=>$('l-err')&&!$('l-err').hidden?$('l-err').textContent:'');
 for(let i=0;i<100&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);
 console.log('HUB watch state:',JSON.stringify(await p.evaluate(()=>NATIVE.call('watch'))));
 await p.evaluate(()=>HELP({state:'noapp'}));await wait(1500);shot('open');ck('looks for the watch',/מחפש/.test(await say()),await say());
 await p.evaluate(a=>{$('l-more').click();$('l-p').value='10.0.2.2:'+a[0];$('l-l').value='10.0.2.2:'+a[1];$('l-l').oninput()},[PAIR,PORT]);await wait(500);ck('address accepted',/מחכה לקוד/.test(await say()),await say());
 const type=c=>p.evaluate(c=>{$('l-in').value=c;$('l-in').oninput()},c);
 await type(CODE==='000000'?'111111':'000000');let e='';for(let i=0;i<60&&!(e=await err());i++)await wait(500);ck('a wrong code is explained',/לא התאים/.test(e),e);shot('wrong');
 await type(CODE);const t=Date.now(),seen=[];let s='';while(Date.now()-t<120000){s=await say();if(seen[seen.length-1]!==s){seen.push(s);if(/מתקין|מסיים/.test(s))shot('install')}e=await err();if(e||/Rega בשעון|closed/.test(s))break;await wait(150)}
 console.log('HUB steps:',seen.join(' > '),`| ${Date.now()-t} ms`);ck('installed',!e&&/Rega בשעון/.test(s),e||s);shot('done');
 await wait(2500);ck('closes by itself',await say()==='closed');ck('remembers the watch',await p.evaluate(()=>!!S.linked));process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
