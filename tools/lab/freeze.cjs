// The very first opening of the app, ten times over: nothing kept from before, nothing of it in memory, the screen being filmed as in the full tour.
// Where it is closed as not responding: what its main thread and the thread that draws were doing. Every third time they are asked in the middle of the opening.
const {execFileSync,spawn}=require('child_process'),P='com.ohav.pixelforge';
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:3e8,timeout:40000}).toString(),sh=c=>{try{return adb('shell',c).trim()}catch(e){return ''}},wait=ms=>new Promise(r=>setTimeout(r,ms));
const thread=(t,name,n)=>{const l=t.split('\n'),i=l.findIndex(x=>x.startsWith(`"${name}"`));if(i<0)return '   no '+name;const o=[];for(const x of l.slice(i,i+90)){if(o.length&&!x.trim())break;if(/^"|^ +(at|native:|- )|state=|utm=/.test(x))o.push('   '+x.trim().slice(0,150))}return o.slice(0,n).join('\n')};
(async()=>{sh('settings put global hide_error_dialogs 1');const all=[];
 for(let k=0;k<10;k++){sh(`am force-stop ${P}; pm clear ${P}; input keyevent KEYCODE_HOME`);await wait(4000);sh('sync; echo 3 > /proc/sys/vm/drop_caches; logcat -c; rm -f /data/anr/*');
  const film=spawn('adb',['shell','screenrecord --time-limit 7 /sdcard/f.mp4'],{stdio:'ignore'});await wait(1000);const at=Date.now(),said=sh(`am start -W -n ${P}/.MainActivity | grep -E "TotalTime"`),took=Date.now()-at;
  if(k%3===2){const id=sh('pidof '+P);const t=sh(`debuggerd -b ${id}`);const l=t.split('\n'),i=l.findIndex(x=>x.includes('sysTid='+id));console.log('   in the middle, '+(Date.now()-at)+' ms:\n'+l.slice(i,i+26).map(x=>'   '+x.trim().slice(0,150)).join('\n'))}
  await wait(13000);film.kill();const log=adb('logcat','-d','-v','time').split('\n'),anr=log.filter(l=>/ANR in/.test(l)&&l.includes(P));all.push(anr.length?1:0);
  console.log(`OPENING ${k}: ${said} ${took} ms ${anr.length?'FROZEN':'fine'}; load ${sh('cat /proc/loadavg')}`);console.log(log.filter(l=>/Choreographer.*Skipped|Davey!/.test(l)).slice(0,6).map(l=>'   '+l.slice(0,130)).join('\n'));
  if(anr.length){const f=sh('ls -t /data/anr | head -1'),t=sh('cat /data/anr/'+f);console.log(t.split('\n').filter(l=>/^Subject|CPU usage|^ +[0-9.]+% /.test(l)).slice(0,14).map(l=>'   '+l.slice(0,170)).join('\n'));console.log(thread(t,'main',46));console.log(thread(t,'RenderThread',26));console.log(thread(t,'Chrome_InProcGpuThread',20))}}
 console.log('OPENINGS frozen',all.filter(Boolean).length,'of',all.length);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
