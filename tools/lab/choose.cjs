// Does the studio freeze when a person comes back to it from the phone's preview of the wallpaper, or from any screen at all?
// By turns: the wallpaper is chosen; and only for comparison, the settings of the phone are opened and closed. App lab with from: <a run>, script: choose.cjs
const {execFileSync}=require('child_process');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:25000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge',end=Date.now()+640000;
const thread=(t,name,n)=>{const l=t.split('\n'),i=l.findIndex(x=>x.startsWith(`"${name}`));if(i<0)return '   no '+name;const o=[];for(const x of l.slice(i,i+90)){if(o.length&&!x.trim())break;if(/^"|^ +(at|native:|- )|state=|utm=/.test(x))o.push('   '+x.trim().slice(0,150))}return o.slice(0,n).join('\n')};
const press=async(re,tries)=>{for(let i=0;i<tries;i++){let x='';try{sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');x=sh('cat /sdcard/ui.xml')}catch(e){await wait(1500);continue}for(const m of x.matchAll(/<node [^>]*?text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g))if(re.test(m[1])){sh(`input tap ${(+m[2]+ +m[4])/2|0} ${(+m[3]+ +m[5])/2|0}`);return m[1]}await wait(1200)}throw Error('no button '+re)};
(async()=>{const sum={wall:[],plain:[]};for(let k=0;Date.now()<end-70000;k++){const kind=k%2?'plain':'wall';try{
 sh(`am force-stop ${P}`);await wait(1500);sh(`am start -W -n ${P}/.MainActivity`);await wait(12000);const id=sh('pidof '+P).trim();sh('rm -f /data/anr/*; logcat -c');
 if(kind==='wall'){sh(`am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT ${P}/.wall.Wall`);await wait(4000);await press(/^set wallpaper$/i,12);await wait(2000);await press(/^home screen and lock screen$/i,5)}
 else{sh('am start -a android.settings.DISPLAY_SETTINGS');await wait(11000);sh('input keyevent KEYCODE_BACK')}
 await wait(1500);const top=(sh('dumpsys activity activities | grep -m1 topResumedActivity || true').match(/u0 (\S+)/)||[])[1];sh('input keyevent KEYCODE_HOME');await wait(9000);
 const l=sh('logcat -d -v time').split('\n'),anr=l.filter(x=>/ANR in/.test(x)&&x.includes(P)),skip=l.filter(x=>/Choreographer.*Skipped/.test(x)).map(x=>(/\((\s*\d+)\).*Skipped (\d+)/.exec(x)||[]).slice(1).join(':').trim());
 sum[kind].push(anr.length?1:0);console.log(`ROUND ${k} ${kind}: ${anr.length?'FROZEN':'fine'}, came back to ${top}, studio ${id}, frames skipped ${skip.join(' ')}; load ${sh('cat /proc/loadavg').trim()}`);
 if(anr.length){const f=sh('ls -t /data/anr | head -1').trim(),t=sh('cat /data/anr/'+f).replace(/\r/g,'');console.log(t.split('\n').filter(x=>/^Subject|CPU usage|^ +[0-9.]+% /.test(x)).slice(0,14).map(x=>'   '+x.slice(0,170)).join('\n'));console.log(thread(t,'main"',40));console.log(thread(t,'RenderThread"',24));console.log(thread(t,'Chrome_InProcGpuThread',16))}
}catch(e){console.log(`ROUND ${k} ${kind}: could not be asked, ${String(e.message||e).slice(0,160)}`)}}
 const s=x=>x.reduce((a,b)=>a+b,0)+' of '+x.length;console.log(`SUM frozen: wallpaper ${s(sum.wall)}, any screen ${s(sum.plain)}`);process.exit(0)})();
