// From one app straight to another: home, and a finger on the next thing while the first one is still on its way out. What stands in front in the end is asked of the system.
// Three grounds: icons of the home screen itself (what the phone does without us), two areas of one widget, and two things of the invisible folder.
// App lab with script: hop.cjs
const {execFileSync}=require('child_process'),fs=require('fs');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:60000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge',shot=n=>fs.writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
const dump=()=>{for(let i=0;i<4;i++)try{sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');return sh('cat /sdcard/ui.xml')}catch(e){}return ''};
const nodes=x=>[...x.matchAll(/<node [^>]*>/g)].map(([t])=>{const g=k=>(t.match(new RegExp(` ${k}="([^"]*)"`))||[])[1]||'',b=g('bounds').match(/-?\d+/g).map(Number);return {id:g('resource-id'),says:g('content-desc'),text:g('text'),pkg:g('package'),x:(b[0]+b[2])/2|0,y:(b[1]+b[3])/2|0,b}});
const press=async re=>{for(let i=0;i<40;i++){const n=nodes(dump()).find(n=>re.test(n.text));if(n){sh(`input tap ${n.x} ${n.y}`);return n.text}await wait(700)}throw Error('no button '+re)};
const top=()=>(sh('dumpsys activity activities | grep -m1 -E "topResumedActivity"').match(/u0 ([\w.]+)\/(\S+)/)||[]).slice(1).join('/');
(async()=>{let bad=0;
 const pid=sh('pidof '+P).trim().split(' ')[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);const p=await require('./page.cjs')(9333,()=>bad++);for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);
 sh('cmd overlay enable com.android.internal.systemui.navbar.gestural');await wait(2500);
 const place=async(id,shape)=>{sh(`am start -n ${P}/.MainActivity`);await wait(2500);await p.evaluate(([id,shape])=>{HALL.close(true);APP.setTab('widget');HALL.design(id,shape)},[id,shape]);await wait(1800);await p.evaluate(()=>{$('b-send').click()});await press(/^(add|הוספ)/i);await wait(5000)};
 await place('w-void','wide');await place('w-dwx','wide');
 const apps=await p.evaluate(async()=>{await HALL.sync();const m=S.wid.find(m=>m.on&&m.face.d==='w-dwx'),l=await ZONES.load(),q=['com.android.settings/','com.google.android.deskclock/'].map(k=>l.find(a=>a.p.startsWith(k)));m.face.ar=q.map((q,i)=>({x:i*.5,y:0,w:.5,h:1,a:'app:'+q.p+'|'+q.n}));await WIDGET.refresh(m);return q.map(q=>q.p)});console.log('areas',apps.join(' '));
 sh('input keyevent KEYCODE_HOME');await wait(3000);shot('hop');const l=nodes(dump()),grounds={};
 const hot=l.filter(n=>/launcher/.test(n.pkg)&&n.text&&n.y>1700&&n.b[3]-n.b[1]<400);if(hot.length>1)grounds.icons=hot.slice(0,2);
 const w=l.filter(n=>/:id\/tap\dgo$/.test(n.id));if(w.length>1)grounds.areas=w.slice(0,2);
 const f=l.filter(n=>/:id\/thing\d$/.test(n.id)&&n.says);if(f.length>1)grounds.folder=f.slice(0,2);
 console.log(Object.entries(grounds).map(([k,v])=>k+': '+v.map(n=>`${n.says||n.text||n.id}@${n.x},${n.y}`).join(' | ')).join('\n'));
 const home={swipe:'input swipe 540 2390 540 1300 110',key:'input keyevent KEYCODE_HOME'};
 for(const [k,two] of Object.entries(grounds)){
  // what each of them opens when nobody hurries
  const own=[];for(const n of two){sh(`input keyevent KEYCODE_HOME; sleep 2; input tap ${n.x} ${n.y}; sleep 3`);own.push(top())}
  console.log(`${k}: ${own.join('  |  ')}`);if(own[0].split('/')[0]===own[1].split('/')[0]||own.some(o=>/launcher/i.test(o))){console.log('not two apps');bad++;continue}
  let at=1;for(const [how,go] of Object.entries(home))for(const d of (process.env.WAITS||'0,0.1,0.2,0.35,0.6,1').split(',')){const to=1-at,n=two[to];sh('logcat -c');sh(`${go}; sleep ${d}; input tap ${n.x} ${n.y}; sleep 2.2`);const t=top(),ok=t.split('/')[0]===own[to].split('/')[0];
   console.log(`  ${k} ${how} +${d}s: ${ok?'ok':'WRONG, '+(t.split('/')[0]===own[at].split('/')[0]?'the same app again':t)}`);if(!ok){bad++;console.log(sh('logcat -d -v time | grep -E "START u0|wm_task_to_front|ecents.*(ancel|merge)|Background activity|ActivityTaskManager" | tail -8 | cut -c1-260 || true'));if(t.split('/')[0]!==own[at].split('/')[0]){sh(`input keyevent KEYCODE_HOME; sleep 2; input tap ${n.x} ${n.y}; sleep 2.5`)}else continue}at=to}}
 console.log(bad?bad+' bad':'all good');process.exit(bad?1:0)})().catch(e=>{console.log('FAILED',e.message);process.exit(1)});
