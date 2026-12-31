// The app brings itself up to date by the very road of the button in its settings: no window asks again, and a notification opens the new version. The labs are signed with a key of
// their own, so what is installed is the same build once more, laid where Bridge looks for it. App lab with script: renew.cjs
const {execFileSync}=require('child_process'),fs=require('fs');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:60000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge',shot=n=>fs.writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
const at=()=>(sh(`dumpsys package ${P}`).match(/lastUpdateTime=(.+)/)||[])[1],front=()=>sh('dumpsys window | grep -E "mCurrentFocus|topResumedActivity" || true').replace(/\s+/g,' ').trim();
const dump=()=>{try{sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');return sh('cat /sdcard/ui.xml')}catch(e){return ''}};
(async()=>{let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(`${n}: ${v?'ok':'FAILED'}`,x)};
 const pid=sh('pidof '+P).trim().split(' ')[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);const p=await require('./page.cjs')(9333,()=>bad++);for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);
 const F=`/data/data/${P}/files`;adb('push','-q','apks/app-debug.apk','/data/local/tmp/lab.apk');sh(`mkdir -p ${F}; cp /data/local/tmp/lab.apk ${F}/lab.apk; chown $(stat -c %u:%g ${F}) ${F}/lab.apk; restorecon ${F}/lab.apk; appops set ${P} REQUEST_INSTALL_PACKAGES allow`);
 ok('the phone gives the app the right',/UPDATE_PACKAGES_WITHOUT_USER_ACTION: granted=true/.test(sh(`dumpsys package ${P}`)),sh('getprop ro.build.version.sdk').trim());
 const was=at();await wait(1100);await p.evaluate(()=>{NATIVE.call('install').catch(e=>console.log(e.message))}).catch(()=>0);
 let asked='',now=was;for(let i=0;i<60&&now===was;i++){await wait(1000);const f=front();if(/packageinstaller/i.test(f)&&!asked){asked=f;shot('renew-asked')}now=at()}
 ok('it is installed',now!==was,`${was} -> ${now}`);ok('and nothing was asked',!asked,asked);await wait(4000);shot('renew');
 const n=sh('dumpsys notification --noredact').split('NotificationRecord').find(r=>r.includes('pkg='+P)&&/android\.title=.*עודכנה/.test(r));ok('a notification tells of it',!!n,((n||'').match(/android\.title=.*/)||[''])[0]);
 // the finger on it opens the app
 sh('input keyevent KEYCODE_HOME');await wait(1500);sh('cmd statusbar expand-notifications');await wait(2500);shot('renew-shade');const m=dump().match(/text="[^"]*עודכנה[^"]*"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(m)sh(`input tap ${(+m[1]+ +m[3])/2|0} ${(+m[2]+ +m[4])/2|0}`);await wait(6000);const f=front();ok('which opens it',!!m&&f.includes(P+'/.MainActivity')||!!m&&f.includes(P),f.slice(0,200));shot('renew-open');
 sh(`rm -f ${F}/lab.apk /data/local/tmp/lab.apk`);console.log(bad?bad+' bad':'all good');process.exit(bad?1:0)})().catch(e=>{console.log('FAILED',e.message);process.exit(1)});
