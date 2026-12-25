// A new version is told over the screen: with the app out of sight the hourly look is asked for now, the notification has to come down
// over the home screen by itself, and a touch on it has to open the update. The lab's own version is older than any release.
// By itself: the App lab with script=news.cjs; phone.cjs runs the same step.
const cp=require('child_process'),P='com.ohav.pixelforge',wait=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>cp.execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),shot=n=>require('fs').writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
// what the system's own window says of rows that come down: the emulator does not always draw that window in a picture
const told=()=>{const l=sh('dumpsys activity service com.android.systemui/.SystemUIService 2>/dev/null').split('\n');const near=[];l.forEach((x,i)=>{if(/pixelforge/i.test(x)&&/heads|interrupt|peek|suppress|decision|alert|hun/i.test(l.slice(Math.max(0,i-3),i+1).join(' ')))near.push(x.trim().slice(0,260))});return near};
const news=async p=>{const none=await p.evaluate(()=>NATIVE.call('update').then(u=>u.latest?'':'no newer release',e=>String(e.message||e)));if(none){if(/עמוס|אין חיבור/.test(none))return none;throw Error(none)}
 sh('input keyevent KEYCODE_HOME');await wait(3000);const film=cp.spawn('adb',['shell','screenrecord','--time-limit','14','/sdcard/news.mp4']),ended=new Promise(r=>film.on('exit',r));await wait(1000);sh('cmd jobscheduler run -f '+P+' 41');
 let at=0;for(let i=0;i<60&&!at;i++){if(sh('dumpsys notification --noredact').includes('pkg='+P))at=Date.now();else await wait(150)}
 if(!at)throw Error('no notification');
 const said=told();console.log('the system window says:\n '+[...new Set(said)].slice(-14).join('\n '));await ended;try{adb('pull','/sdcard/news.mp4','shots/news.mp4');cp.execFileSync('ffmpeg',['-loglevel','error','-y','-i','shots/news.mp4','-vf','fps=2,scale=200:-1,tile=9x3','-frames:v','1','shots/s-newsfilm.png'])}catch(e){console.log('film:',e.message.slice(0,200))}
 sh('cmd statusbar expand-notifications');await wait(2500);sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');shot('news-shade');const x=sh('cat /sdcard/ui.xml'),m=x.match(/<node [^>]*?text="([^"]*Rega מוכנה[^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(!m)throw Error('not in the list of notifications');
 sh(`input tap ${(+m[2]+ +m[4])/2|0} ${(+m[3]+ +m[5])/2|0}`);await wait(4000);for(const n of [1,2,3]){shot('news-open'+n);console.log('drawn',await p.evaluate(()=>new Promise(r=>{const t=performance.now();setTimeout(()=>r('no frame in 3 s, hidden='+document.hidden),3000);requestAnimationFrame(()=>requestAnimationFrame(()=>r((performance.now()-t|0)+' ms')))})));await wait(2500)}
 const o=await p.evaluate(()=>[!!$('n-no'),SHEET.on,$('s-u')&&$('s-u').textContent]);if(!o[0]||!o[1])throw Error('the update did not open: '+o);await p.evaluate(()=>SHEET.close());return [m[1],o[2],said.length]};
module.exports=news;
// on its own it sends its pictures itself
const emit=()=>{for(const f of require('fs').readdirSync('shots').filter(f=>/^s-news.*png$/.test(f))){const w=f.replace('.png','.webp');cp.execFileSync('ffmpeg',['-loglevel','error','-y','-i','shots/'+f,'-vf','scale=540:-1','-q:v','75','shots/'+w]);console.log('@@FILE '+w+'\n'+require('fs').readFileSync('shots/'+w).toString('base64').match(/.{1,3000}/g).map(l=>'@@ '+l).join('\n')+'\n@@END')}};
if(require.main===module)(async()=>{require('fs').mkdirSync('shots',{recursive:true});adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+sh('pidof '+P).trim().split(' ')[0]);const p=await require('./page.cjs')(9333,()=>{});for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(300);await wait(4000);
 console.log('news:',JSON.stringify(await news(p)));emit();process.exit(0)})().catch(e=>{console.log('news: FAILED',e.message);emit();process.exit(1)});
