// Drives the app on an emulator through its WebView's debugging port. Prints what the phone answered.
const {chromium}=require('playwright-core'),{execSync,execFileSync}=require('child_process');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge';
const shot=n=>require('fs').writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
let bad=0;const step=async(n,f)=>{const t=Date.now();try{const r=await f();console.log(`${n}: ok ${Date.now()-t} ms`,r===undefined?'':JSON.stringify(r).slice(0,600))}catch(e){bad++;console.log(`${n}: FAILED ${Date.now()-t} ms`,String(e.message||e).slice(0,900))}};
// taps a button of the system by its text
const press=async(re,tries=8)=>{for(let i=0;i<tries;i++){sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');const x=sh('cat /sdcard/ui.xml');for(const m of x.matchAll(/<node [^>]*?text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g))if(re.test(m[1])){sh(`input tap ${(+m[2]+ +m[4])/2|0} ${(+m[3]+ +m[5])/2|0}`);return m[1]}await wait(700)}throw new Error('no button '+re)};
(async()=>{const pid=sh('pidof '+P).trim().split(' ')[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);
 const v=await (await fetch('http://127.0.0.1:9333/json/version')).json();console.log(v.Browser,v['User-Agent']);
 const b=await chromium.connectOverCDP('http://127.0.0.1:9333'),p=b.contexts()[0].pages()[0];p.on('pageerror',e=>{bad++;console.log('PAGE ERROR',e.stack.slice(0,500))});
 await step('ready',()=>p.waitForFunction(()=>document.title==='ready',{timeout:20000}).then(()=>p.evaluate(()=>[ENV,innerWidth,innerHeight,devicePixelRatio])));await wait(1500);shot('home');
 await step('watch',()=>p.evaluate(()=>NATIVE.call('watch')));await step('update',()=>p.evaluate(()=>NATIVE.call('update')));
 await step('frames while swiping',async()=>{const r=p.evaluate(()=>new Promise(r=>{const l=[];let a=performance.now();const f=n=>{l.push(n-a);a=n;l.length<150?requestAnimationFrame(f):r(l)};requestAnimationFrame(f)}));for(let i=0;i<4;i++){sh('input swipe 250 1000 850 1000 160');await wait(420)}const l=(await r).slice(1).sort((x,y)=>x-y);return {median:l[l.length>>1].toFixed(1),p95:l[l.length*.95|0].toFixed(1)}});
 for(const id of ['papercut','hebrew','reverse','balloon'])await step('bake '+id,()=>p.evaluate(async id=>{const f=newFace(id);if(id==='hebrew')f.aod.look='black';if(id==='reverse')for(const k of ['any','event','battery']){const q=addIds(BY[id],[{k,f:FORMS[k][0],s:1,x:0,y:0,skin:'meridian'}])[0];[q.x,q.y]=autoPlace(f,q);f.parts.push(q)}const t=performance.now(),e=await BAKER.run(f,{}),a=performance.now();await BAKER.give(e.images);const t2=performance.now(),r=await NATIVE.call('build',{xml:e.xml});return {bake:a-t|0,give:t2-a|0,build:performance.now()-t2|0,...r}},id));
 try{require('fs').writeFileSync('shots/face.apk',adb('exec-out',`run-as ${P} cat cache/face.apk`))}catch(e){console.log('no face.apk',e.message)}
 await step('edit',async()=>{await p.evaluate(()=>{$('b-edit').click()});await wait(1300);shot('edit');await p.evaluate(()=>window.goBack());await wait(900)});
 await step('widget tab',async()=>{await p.evaluate(()=>APP.setTab('widget'));await wait(1800);shot('widgets')});
 for(const sec of ['wide','square','round'])await step('pin '+sec,async()=>{await p.evaluate(s=>{DECK.fly(DECK.items.findIndex(i=>i.sec===s&&(s!=='round'||i.id==='f-daily')))},sec);await wait(1500);await p.evaluate(()=>{$('b-send').click()});if(sec==='round')await press(/while using|only this time/i).catch(e=>console.log(e.message));await wait(2500);shot('pin-'+sec);const t=await press(/add|הוספ/i,14);await wait(1500);return t});
 sh('input keyevent KEYCODE_HOME');await wait(2500);shot('launcher');await wait(62000);shot('launcher-later');console.log(sh('date'));
 console.log(sh(`dumpsys alarm | grep -A3 "${P}" | grep -iE "RTC|window|when=" | head -6`));console.log(sh(`dumpsys appwidget | grep -E "views=|provider=.*${P}" | head -12`));
 console.log(bad?bad+' problems':'all good');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
