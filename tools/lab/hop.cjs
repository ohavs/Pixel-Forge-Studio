// From one app straight to another: home, and a finger on the next thing while the first one is still on its way out. What stands in front in the end is asked of the system.
// Three grounds: a pane of glass with an area of its own, two things of the invisible folder, and two icons of the home screen itself, to tell our mistakes from those of the phone.
// App lab with script: hop.cjs
const {execFileSync}=require('child_process'),fs=require('fs');
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8,timeout:60000}),sh=c=>adb('shell',c).toString(),wait=ms=>new Promise(r=>setTimeout(r,ms)),P='com.ohav.pixelforge',shot=n=>fs.writeFileSync(`shots/s-${n}.png`,adb('exec-out','screencap','-p'));
const dump=()=>{for(let i=0;i<4;i++)try{sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');return sh('cat /sdcard/ui.xml')}catch(e){}return ''};
const nodes=x=>[...x.matchAll(/<node [^>]*>/g)].map(([t])=>{const g=k=>(t.match(new RegExp(` ${k}="([^"]*)"`))||[])[1]||'',b=g('bounds').match(/-?\d+/g).map(Number);return {id:g('resource-id'),says:g('content-desc'),text:g('text'),pkg:g('package'),x:(b[0]+b[2])/2|0,y:(b[1]+b[3])/2|0,b}});
const press=async re=>{for(let i=0;i<40;i++){const n=nodes(dump()).find(n=>re.test(n.text));if(n){sh(`input tap ${n.x} ${n.y}`);return n.text}await wait(700)}throw Error('no button '+re)};
const top=()=>(sh('dumpsys activity activities | grep -E "topResumedActivity" || true').match(/u0 ([\w.]+)\/(\S+)/)||[]).slice(1).join('/');
(async()=>{let bad=0;
 const pid=sh('pidof '+P).trim().split(' ')[0];adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);const p=await require('./page.cjs')(9333,()=>bad++);for(let i=0;i<60&&!await p.evaluate(()=>document.title==='ready');i++)await wait(400);
 sh('cmd overlay enable com.android.internal.systemui.navbar.gestural');await wait(2500);
 sh('wm size 540x1200; wm density 210');await wait(5000);const [W,H]=[540,1200];
 const place=async(id,shape)=>{sh(`am start -n ${P}/.MainActivity`);await wait(2500);await p.evaluate(([id,shape])=>{HALL.close(true);APP.setTab('widget');HALL.design(id,shape)},[id,shape]);await wait(1800);await p.evaluate(()=>{$('b-send').click()});await press(/^(add|הוספ)/i);await wait(5000)};
 const glass='w-gclk';
 await place('w-void','wide');await place(glass,'wide');
 const apps=await p.evaluate(async id=>{await HALL.sync();const m=S.wid.find(m=>m.on&&m.face.d===id),l=await ZONES.load(),q=['com.android.settings/','com.google.android.deskclock/'].map(k=>l.find(a=>a.p.startsWith(k))),go=q=>'app:'+q.p+'|'+q.n;m.face.go={all:go(q[0])};m.face.ar=[{x:.5,y:0,w:.5,h:1,a:go(q[1])}];await WIDGET.refresh(m);return q.map(q=>q.p)},glass);console.log('glass',glass,apps.join(' '),await p.evaluate(()=>JSON.stringify(VOID.of(S.wid.find(m=>m.on&&m.face.d==='w-void').face.fold))));
 const grounds={},look=()=>{const l=nodes(dump());for(const k in grounds)delete grounds[k];
 const w=l.find(n=>/:id\/tap\dgo$/.test(n.id)),w0=w&&l.filter(n=>/:id\/face$/.test(n.id)&&n.b[0]<w.b[0]&&n.b[1]<=w.b[1]+4&&n.b[3]>=w.b[3]-4)[0];if(w0)grounds.glass=[{...w0,says:'the widget',x:w0.b[0]+(w0.b[2]-w0.b[0])*.25|0},{...w,says:'its area'}];
 const f=l.filter(n=>/:id\/thing\d$/.test(n.id)&&n.says);if(f.length>1)grounds.folder=f.slice(0,2);
 const ic=l.filter(n=>/launcher/i.test(n.pkg)&&/^(Phone|Messages|Chrome|Camera|Photos|YouTube|Gmail|Settings)$/.test(n.text||n.says)).sort((a,b)=>b.y-a.y);if(ic.length>1)grounds.icons=ic.slice(0,2);
  return grounds.folder&&grounds.glass};
 // the home screen may stand on another page
 const find=async()=>{for(let i=0;i<5&&!look();i++){sh('input swipe 470 640 70 640 200');await wait(1800)}shot('hop')};
 sh('input keyevent KEYCODE_HOME');await wait(3000);await find();
 console.log(Object.entries(grounds).map(([k,v])=>k+': '+v.map(n=>`${n.says||n.text||n.id}@${n.x},${n.y}`).join(' | ')).join('\n'));
 const home={swipe:'input swipe 270 1197 270 180 200',key:'input keyevent KEYCODE_HOME'},only=(process.env.GROUNDS||'folder,icons,glass').split(',');
 // who got the screen, one after the other, in milliseconds from the moment the finger fell
 const tale=()=>{const l=[...sh('logcat -d -b main,system,events -v epoch | grep -E "HOPTAP|Rega .*way:|wm_set_resumed_activity|wm_task_to_front|START u0|ecents.*(cancel|finishInner)|wm_create_activity|wm_finish_activity|ackground activity|BAL_BLOCK" || true').matchAll(/^\s*(\d+\.\d+)\s.*?(HOPTAP|way:|wm_set_resumed_activity|wm_task_to_front|wm_create_activity|wm_finish_activity|START u0|ackground activity|cancel|finishInner)(.*)$/gm)].filter(m=>!/calling|Queuing|Completing/.test(m[3])),z=l.find(m=>m[2]==='HOPTAP'),t0=z?+z[1]:+(l[0]||[0,0])[1];
  return l.filter(m=>m[2]!=='HOPTAP').map(m=>`${Math.round((m[1]-t0)*1000)} ${m[2].replace('wm_','').replace('_activity','')} ${((m[3].match(/cmp=([^ }]+)/)||m[3].match(/([\w.]+\/[\w.$]+)/)||[0,m[3].slice(0,70)])[1]).replace(/^.*\//,'')}`).join(' > ').slice(0,1300)};
 try{sh('wm shell protolog enable-text WM_SHELL_RECENTS_TRANSITION; wm shell protolog enable-logcat WM_SHELL_RECENTS_TRANSITION')}catch(e){}
 const launcher=()=>/launcher/i.test(top()),back=async()=>{if(!launcher()){sh('input keyevent KEYCODE_HOME');await wait(2000)}};
 // into one of them from a quiet home screen. HOME or a swipe on the home screen itself would turn its page, so a touch that was not heard is given again
 const enter=async n=>{await back();for(let i=0;i<4;i++){sh(`input tap ${n.x} ${n.y}; sleep 2`);if(!launcher())return;await wait(800)}throw Error('nothing opens from '+n.says)};
 const round=async(ours)=>{for(const k of only){if(ours&&k==='icons')continue;const two=grounds[k];if(!two){console.log(k+': not found');bad++;continue}
  // what each of them opens when nobody hurries. HOME on the home screen itself would turn to its first page
  const own=[];for(const n of two){await enter(n);await wait(1000);own.push(top())}
  console.log(`${k}: ${own.join('  |  ')}`);if(own[0].split('/')[0]===own[1].split('/')[0]||own.some(o=>/launcher/i.test(o))){console.log('not two apps');shot('hop-'+k);bad++;continue}
  // when nobody hurries: from the touch until the phone begins to open
  {const t=[];for(let i=0;i<8;i++){await back();await wait(1200);const n=two[i%2];sh(`logcat -b all -c; log -t HOPTAP x; input tap ${n.x} ${n.y}; sleep 1.5`);const m=tale().match(/(?:^|> )(\d+) (?:task_to_front|create|START u0) (?!\[0,\d+,0\] > \d+ set_resumed \.Nexus)/);if(m)t.push(+m[1])}t.sort((a,b)=>a-b);console.log(`${k}${ours?' under our wallpaper':''}, quiet: opens after ${t[t.length>>1]} ms (${t.join(' ')})`);await enter(two[1])}
  // three things can go wrong, and only the last is about who opens what: the swipe did not leave the app, the touch fell on a home screen that hears nothing yet, or it was heard and something else stands there
  if(process.env.LAG)continue;const sum={right:0,wrong:0,unheard:0,noswipe:0};let at=1;
  if(k===only[0]&&!ours){let stays=0;const n=8;for(let i=0;i<n;i++){sh(`logcat -b all -c; ${home.swipe}; sleep 1.6`);if(!launcher()){stays++;console.log('  alone: still in the app  '+tale())}else await enter(two[1])}await enter(two[1]);console.log(`the swipe alone: ${stays} of ${n} did not leave the app`)}
  for(const [how,go] of Object.entries(home))for(const d of (process.env.WAITS||(ours?(how==='key'?'0.5,0.8':'0.2,0.3,0.4,0.5,0.7'):how==='key'?'0.5,0.8,1.2':k!=='glass'?'0.15,0.3,0.45,0.6,0.8,1,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1.1':'0.15,0.3,0.45,0.6,0.8,0.3,0.45,0.6')).split(',')){const to=1-at,n=two[to];
   sh(`logcat -b all -c; ${go}; sleep ${d}; log -t HOPTAP x; input swipe ${n.x} ${n.y} ${n.x} ${n.y} 60; sleep 2`);const t=top(),now=t.split('/')[0],ok=now===own[to].split('/')[0],same=now===own[at].split('/')[0],l=tale(),heard=/(^|> )-?\d+ (START u0|create) (?!\.NexusLauncher)/.test(l)&&!(same&&/toHome=false/.test(l)&&!/\.widget\./.test(l)),what=ok?'right':heard?'wrong':same?'noswipe':'unheard';sum[what]++;
   console.log(`  ${k} ${how} +${d}s: ${what}${ok?'':same?' (the same app again)':' ('+t+')'}  ${what==='right'?(l.match(/way: [^>]*/)||[l.slice(0,90)])[0]:l}`);if(ok)at=to;else if(!same){await enter(n);at=to}}
  console.log(`${k}: ${JSON.stringify(sum)}`);bad+=sum.wrong;await back();
  // the phone brings the old app back over the new one: played here by asking for it a moment after the touch. Under our wallpaper a touch knows that it came right after going home, and without it only that another app was opened before
  if(k!=='icons'){at=1;const got=[];for(const [i,late] of [200,350,600].entries()){const to=i%2?1:0,n=two[to],old=own[1-to];await enter(two[1-to]);sh(`logcat -b all -c; ${home.swipe}; sleep 0.5; log -t HOPTAP x; input tap ${n.x} ${n.y}; sleep ${late/1000}; am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${old.replace('/.','/'+old.split('/')[0]+'.')} >/dev/null 2>&1 || monkey -p ${old.split('/')[0]} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 2.5`);const ok=top().split('/')[0]===own[to].split('/')[0],heard=+sh(`logcat -d -b system | grep "START u0" | grep -c "cmp=${own[to].split('/')[0]}/" || true`)>0;if(heard)got.push(ok);console.log(`  ${k}, the old one comes back after ${late} ms: ${ok?'and goes again':heard?'WRONG '+top():'the touch was not heard'}  ${tale()}`)}if(got.includes(false))bad++}}};
 await round(false);
 if(!process.env.BARE){await back();sh(`am start -n ${P}/.MainActivity`);await wait(2500);await p.evaluate(()=>{HALL.close(true);APP.tab==='wall'||APP.setTab('wall');0});await wait(5000);await p.evaluate(()=>WV.open('cliff','home'));await wait(1800);await p.evaluate(()=>$('wv-set').click());await wait(900);await p.evaluate(()=>$('wv-go').click());await wait(5000);await press(/^(set wallpaper|apply|set)$/i);await wait(2500);{const n=nodes(dump()).find(n=>/^(home screen and lock screen|home (screen )?(and|&(amp;)?) lock.*|both.*)$/i.test(n.text));if(n)sh(`input tap ${n.x} ${n.y}`)}await wait(4000);await back();
  const on=+sh('dumpsys wallpaper | grep -c "pixelforge.wall.Wall" || true');console.log('== our wallpaper: '+on);if(!on){bad++;shot('hop-wall')}else{await p.evaluate(async()=>{await WIDGET.refresh(S.wid.find(m=>m.on))}).catch(()=>{});await wait(61000-Date.now()%60000+4000);await back();await find();await round(true)}}
 console.log(bad?bad+' bad':'all good');process.exit(bad?1:0)})().catch(e=>{console.log('FAILED',e.message);process.exit(1)});
