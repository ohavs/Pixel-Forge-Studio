// Folders: what is inside is chosen in the editor (by hand, by kind, by age), put in order with a finger, changed by the hour and locked;
// a person, a site and a place are added; and the tree the phone gets says all of it.
const {chromium,devices}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),O=process.argv[2],c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true}),p=await c.newPage();let bad=0;
const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'BAD ',n,v?'':JSON.stringify(x))},wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${O}/${n}.png`});p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,400))});
await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');await p.evaluate(()=>{MOCK.fold=1});await p.tap('#dock [data-tab=widget]');await wait(700);
const names=()=>p.evaluate(()=>[...document.querySelectorAll('#fo-in [data-fi]>span:last-child')].map(e=>e.textContent)),fold=()=>p.evaluate(()=>ED.face.fold||{}),tap=async q=>{await p.locator(q).first().scrollIntoViewIfNeeded();await p.tap(q);await wait(350)};
await p.evaluate(()=>HALL.design('w-cfold','square'));await wait(1100);await shot('design');
ok('a new folder shows the apps of the phone',await p.evaluate(()=>FOLD.items().length===6&&document.querySelectorAll('.live image').length===6),await p.evaluate(()=>[FOLD.items().length,document.querySelectorAll('.live image').length]));
await p.tap('#b-edit');await wait(1000);await shot('edit');ok('the editor opens on what is inside',(await names()).join()==='Calculator,Camera,Chrome,Gmail,Maps,Notes',await names());
// apps
await tap('[data-fd=add]');await wait(500);await shot('add');await p.tap('[data-p="com.x/Spotify"]');await wait(150);await p.tap('[data-p="com.x/Camera"]');await wait(150);await p.tap('#fo-x');await wait(500);
ok('an app joins, another leaves',(await names()).join()==='Calculator,Chrome,Gmail,Maps,Notes,Spotify',await names());
// a site, a place, a person
await tap('[data-fd=add]');await wait(450);await p.tap('#fo-s [data-v=url]');await p.fill('#fo-v','nothing');await p.tap('#fo-ok');await wait(100);ok('what is no address is not taken',await p.evaluate(()=>SHEET.on));await p.fill('#fo-v','www.example.com/news');await shot('site');await p.tap('#fo-ok');await wait(500);
await tap('[data-fd=add]');await wait(450);await p.tap('#fo-s [data-v=geo]');await p.fill('#fo-v','הרצל 10, תל אביב');await p.fill('#fo-n','הבית');await shot('place');await p.tap('#fo-ok');await wait(500);
await tap('[data-fd=add]');await wait(450);await p.tap('#fo-s [data-v=tel]');await p.tap('#fo-c');await wait(300);await shot('person');await p.tap('[data-t=wa]');await wait(600);
let l=(await fold()).l.slice(-3);ok('a site, a place and a person',JSON.stringify(l)===JSON.stringify([{t:'url',v:'https://www.example.com/news',n:'example'},{t:'geo',v:'הרצל 10, תל אביב',n:'הבית',g:'home'},{t:'wa',v:'+972501234567',n:'נועה'}]),l);
// order, by a long press
const box=async i=>{const r=await p.locator(`#fo-in [data-fi="${i}"]`).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};await p.evaluate(()=>{$('pane').scrollTop=0});await wait(200);const [x0,y0]=await box(0),[x1,y1]=await box(2),cdp=await c.newCDPSession(p),T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
await T('touchStart',x0,y0);await wait(420);for(let i=1;i<=8;i++){await T('touchMove',x0+(x1-x0)*i/8,y0+(y1-y0)*i/8);await wait(30)}await shot('drag');await T('touchEnd');await wait(500);
ok('a long press puts one in the place of another',(await names()).slice(0,3).join()==='Gmail,Chrome,Calculator'&&!await p.evaluate(()=>SHEET.on),await names());
await T('touchStart',x0,y0);await wait(60);for(let i=1;i<=6;i++){await T('touchMove',x0,y0-i*14);await wait(16)}await T('touchEnd');await wait(300);ok('a quick pull only scrolls',(await names())[0]==='Gmail');
// taken out by its own sheet, and back with undo
await tap('#fo-in [data-fi="0"]');await wait(350);await shot('item');await p.tap('#fo-rm');await wait(500);ok('one is taken out',(await names())[0]==='Chrome',await names());await p.tap('#e-undo');await wait(400);ok('and comes back',(await names())[0]==='Gmail');
// another content by the hour
await tap('[data-fd=hours]');await wait(300);await tap('[data-fd="part:2"]');await tap('#fo-in [data-fi="0"]');await wait(350);await p.tap('#fo-rm');await wait(450);await tap('[data-fd="h:1"]');await shot('hours');let q=await fold();
ok('the evening is another folder',q.hours.length===3&&q.hours[2].h===19&&q.hours[2].l.length===q.hours[0].l.length-1&&q.hours[0].l[0].n==='Gmail',q.hours.map(h=>[h.h,h.l.length]));
// what it does by itself
await tap('[data-fd=learn]');await tap('[data-fd=lock]');await p.evaluate(()=>{$('pane').scrollTop=0});await shot('lock');q=await fold();ok('it learns and is locked',q.learn===1&&q.lock===1&&await p.evaluate(()=>!document.querySelector('.live image')),q);
await tap('[data-fd="by:kind"]');await tap('[data-fd="kind:media"]');ok('by kind',(await names()).join()==='Spotify,YouTube',await names());await shot('kind');await tap('#fo-in [data-fi="0"]');await wait(350);await p.tap('#fo-rm');await wait(450);ok('one of the kind is hidden',(await names()).join()==='YouTube',await names());
await tap('[data-fd=lock]');await tap('[data-fd="by:new"]');ok('the newest first',(await names())[0]==='מצלמה'&&(await names()).length===9,await names());await shot('new');
await tap('[data-fd=name]');await wait(400);await p.fill('#fo-n','שלי');await p.tap('#fo-ok');await wait(500);
const t=await p.evaluate(async()=>{return BAKER.turn(()=>WIDGET.bake(clone(ED.face),'square'))});ok('the phone gets all of it',t.open==='FOLDER'&&t.fold.by==='new'&&t.fold.name==='שלי'&&t.fold.learn===1&&!t.fold.lock&&t.fold.as==='full'&&JSON.stringify(t.nodes).includes('"k":"vk"'),t.fold);
await p.evaluate(()=>window.goBack());await wait(900);ok('it is kept among my widgets',await p.evaluate(()=>S.wid.length===1&&S.wid[0].face.fold.n==='שלי'));await shot('kept');
// a folder that is not on this phone yet still has something to show
for(const [d,sh] of [['w-sfold','wide'],['w-pfold','wide'],['w-dfold','square']]){await p.evaluate(([d,sh])=>{HALL.close(true);HALL.design(d,sh)},[d,sh]);await wait(1000);await shot(d)}
console.log(bad?'BAD '+bad:'all good');await b.close();s.close()})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exit(1)});
