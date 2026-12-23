// The published apps, one over the other: Orbit Studio (1.0.26) and then the latest Rega. Pictures of the list of apps before and after.
const {execFileSync}=require('child_process'),fs=require('fs'),P='com.ohav.pixelforge',G='https://github.com/ohavs/Pixel-Forge-Studio/releases/';
const run=(c,a)=>execFileSync(c,a,{maxBuffer:1e8,timeout:90000}),sh=c=>run('adb',['shell',c]).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=n=>{fs.writeFileSync(`shots/${n}.png`,run('adb',['exec-out','screencap','-p']));run('ffmpeg',['-loglevel','error','-y','-i',`shots/${n}.png`,'-vf','scale=540:-1','-q:v','75',`shots/${n}.webp`]);const b=fs.readFileSync(`shots/${n}.webp`).toString('base64');console.log('@@FILE '+n+'.webp');for(let i=0;i<b.length;i+=3000)console.log('@@ '+b.slice(i,i+3000));console.log('@@END')};
const drawer=async n=>{sh('input keyevent KEYCODE_HOME');await wait(2500);sh('input swipe 540 2000 540 500 250');await wait(4000);shot(n)};
(async()=>{for(const [n,u] of [['old',G+'download/v1.0.26/pixel-forge.apk'],['new',G+'download/v1.0.29/pixel-forge.apk']])run('curl',['-sSL','-o',n+'.apk',u]);
 run('adb',['uninstall',P]);console.log(run('adb',['install','--abi','arm64-v8a','old.apk']).toString().trim());await drawer('icon-before');
 console.log(run('adb',['install','-r','--abi','arm64-v8a','new.apk']).toString().trim(),sh(`dumpsys package ${P} | grep versionName`).trim());await wait(3000);await drawer('icon-after');
 sh(`am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:${P}`);await wait(4000);shot('icon-info')})().catch(e=>{console.error(e);process.exit(1)});
