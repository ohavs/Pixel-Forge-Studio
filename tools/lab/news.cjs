// A new version is told over the screen: with the app out of sight the hourly look is asked for now, the notification has to come down
// over the home screen by itself, and a touch on it has to open the update. The lab's own version is older than any release.
// By itself: the App lab with script=news.cjs; phone.cjs runs the same step.
const cp=require('child_process'),P='com.ohav.pixelforge',wait=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>cp.execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),shot=n=>require('fs').writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
const told=()=>{const s=sh('dumpsys activity service com.android.systemui/.SystemUIService 2>/dev/null | grep -iE "heads.?up|interruption" | grep -iE "pixelforge|suppress|peek" | tail -12');return s.trim()};
const news=async p=>{const none=await p.evaluate(()=>NATIVE.call('update').then(u=>u.latest?'':'no newer release',e=>String(e.message||e)));if(none){if(/עמוס|אין חיבור/.test(none))return none;throw Error(none)}
 sh('input keyevent KEYCODE_HOME');await wait(3000);sh('cmd jobscheduler run -f '+P+' 41');
 const pics=[];let at=0;for(let i=0;i<60&&(!at||Date.now()-at<4500);i++){if(!at&&sh('dumpsys notification --noredact').includes('pkg='+P))at=Date.now();if(at){pics.push(Date.now()-at);shot('news-'+pics.length)}await wait(250)}
 if(!at)throw Error('no notification');
 // the row that came down belongs to the system's own window, which only shows itself to a look at every window
 const down=told();console.log('decisions:',down||'none kept');console.log(sh('dumpsys notification --noredact | grep -A60 "pkg='+P+'" | grep -E "importance=|mImportance|channel=|intercepted|vis=" | head -8'));
 sh('cmd statusbar expand-notifications');await wait(2500);shot('news-shade');sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');const x=sh('cat /sdcard/ui.xml'),m=x.match(/<node [^>]*?text="([^"]*Rega מוכנה[^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(!m)throw Error('not in the list of notifications');
 sh(`input tap ${(+m[2]+ +m[4])/2|0} ${(+m[3]+ +m[5])/2|0}`);await wait(5000);shot('news-open');const o=await p.evaluate(()=>[!!$('n-no'),SHEET.on,$('s-u')&&$('s-u').textContent]);if(!o[0]||!o[1])throw Error('the update did not open: '+o);await p.evaluate(()=>SHEET.close());return [m[1],o[2],pics]};
module.exports=news;
// on its own it sends its pictures itself
const emit=()=>{for(const f of require('fs').readdirSync('shots').filter(f=>/^s-news.*png$/.test(f))){const w=f.replace('.png','.webp');cp.execFileSync('ffmpeg',['-loglevel','error','-y','-i','shots/'+f,'-vf','scale=540:-1','-q:v','75','shots/'+w]);console.log('@@FILE '+w+'\n'+require('fs').readFileSync('shots/'+w).toString('base64').match(/.{1,3000}/g).map(l=>'@@ '+l).join('\n')+'\n@@END')}};
if(require.main===module)(async()=>{require('fs').mkdirSync('shots',{recursive:true});adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+sh('pidof '+P).trim().split(' ')[0]);const p=await require('./page.cjs')(9333,()=>{});for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(300);await wait(4000);
 console.log('news:',JSON.stringify(await news(p)));emit();process.exit(0)})().catch(e=>{console.log('news: FAILED',e.message);emit();process.exit(1)});
