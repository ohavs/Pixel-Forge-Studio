// Areas that a person draws on a widget: drawn, moved, pulled, chosen, taken back and thrown away; the buttons of a player; and the tree that the phone gets.
const {chromium}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),O=process.argv[2],c=await b.newContext({viewport:{width:412,height:883},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
const wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${O}/${n}.png`}),ok=(n,v,m='')=>console.log(v?'ok  ':'BAD ',n,v?'':JSON.stringify(m)),near=(a,b,t=.02)=>Math.abs(a-b)<=t;
await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');await p.tap('#dock [data-tab=widget]');await wait(600);
let box;const open=async(id,sh)=>{await p.evaluate(([a,b])=>HALL.design(a,b),[id,sh]);await wait(1000);await p.tap('#b-edit');await wait(800);await p.tap('#etabs [data-tool=taps]');await wait(800);box=await p.evaluate(()=>{const r=ED.live.el.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})},
 xy=([x,y])=>[box[0]+x*box[2],box[1]+y*box[3]],drag=async(a,z,name)=>{const [x,y]=xy(a),[X,Y]=xy(z);await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=6;i++)await p.mouse.move(x+(X-x)*i/6,y+(Y-y)*i/6);if(name)await shot(name);await p.mouse.up();await wait(60)},tap=async a=>{await p.mouse.click(...xy(a));await wait(350)},
 ar=()=>p.evaluate(()=>JSON.parse(JSON.stringify(ED.face.ar||[]))),tree=()=>p.evaluate(()=>{ED.home();return ZONES.tree(ED.face)}),choose=async a=>{await p.waitForFunction(()=>SHEET.on);await wait(150);await p.evaluate(a=>document.querySelector(`#sheetc [data-act^="${a}"]`).click(),a);await p.waitForFunction(()=>!SHEET.on);await wait(350)},done=()=>p.evaluate(()=>document.querySelector('[data-ar=done]')?.click()),back=async()=>{await p.evaluate(()=>ED.close());await wait(700)};
await open('w-mful','wide');
ok('the whole widget can be reached with a finger',box[2]>340&&box[0]>=10&&box[0]+box[2]<=402,box);
let t=await tree();ok('by itself it opens the player and changes no button',t.open==='SONG'&&!t.nodes.length&&!t.swap,t);
{const r=await p.evaluate(()=>{const was=ZONES.reach,all=(id,sh)=>{const f=newFace(id);forPhone(f);setCanvas(SHAPES3[sh]);const l=ZONES.btns(f);ZONES.reach=l=>l;const q=ZONES.btns(f);ZONES.reach=was;return l.map((b,i)=>({...b,was:q[i],H:CANVAS.h}))},keep=CANVAS,o=ALL.filter(a=>a.song).flatMap(a=>Object.keys(SHAPES3).map(s=>[a.id,s,all(a.id,s)]));setCanvas(keep);return o});
 const every=r.flatMap(([id,sh,l])=>l.map(b=>({id,sh,...b}))),cross=r.filter(([,,l])=>l.some((a,i)=>l.some((b,j)=>j>i&&a.x+a.w>b.x+6&&b.x+b.w>a.x+6&&a.y+a.h>b.y+1&&b.y+b.h>a.y+1&&!(a.was.y+a.was.h>b.was.y+1&&b.was.y+b.was.h>a.was.y+1))));
 ok('a button takes more of the height and never of the width',every.length>60&&every.every(b=>b.x===b.was.x&&b.w===b.was.w&&b.y<=b.was.y&&b.y+b.h>=b.was.y+b.was.h&&b.y>=Math.min(0,b.was.y)&&b.y+b.h<=Math.max(b.H,b.was.y+b.was.h)+.01),every.filter(b=>!(b.x===b.was.x&&b.w===b.was.w&&b.y<=b.was.y&&b.y+b.h>=b.was.y+b.was.h&&b.y>=Math.min(0,b.was.y)&&b.y+b.h<=Math.max(b.H,b.was.y+b.was.h)+.01)).slice(0,3));
 ok('in a strip all of it',every.filter(b=>b.H<=300).length>10&&every.filter(b=>b.H<=300).every(b=>b.h>b.H-1));ok('and never into the one under it',!cross.length,cross.map(c=>c.slice(0,2)))}
ok('the buttons of the player are told',(await p.evaluate(()=>ZONES.btns(ED.face).map(z=>z.k)))+''==='PREV,PLAY,NEXT');
// a drag draws, and asks what it does
await drag([.52,.06],[.94,.6],'draw');await choose('app:com.x/Spotify');let l=await ar();ok('drawn where the finger went',l.length===1&&near(l[0].x,.52)&&near(l[0].y,.06,.05)&&near(l[0].x+l[0].w,.94)&&near(l[0].y+l[0].h,.6,.05)&&l[0].a==='app:com.x/Spotify|Spotify',l);await shot('drawn');
t=await tree();ok('the phone gets it by the size it will have',t.nodes.length===1&&t.nodes[0].launch==='app:com.x/Spotify'&&t.nodes[0].floor===2&&/^W\*0\.5/.test(t.nodes[0].x),t);
ok('one step back takes all of it',await p.evaluate(()=>ED.hist.length)===2);
// moved: it stays inside, and sticks to the edge
await drag([.8,.3],[.99,.02]);l=await ar();ok('moved to the corner',near(l[0].x+l[0].w,1,.001)&&l[0].y===0&&near(l[0].w,.42),l);
await drag([.9,.2],[1.4,-.6]);l=await ar();ok('never leaves the widget',near(l[0].x+l[0].w,1,.001)&&l[0].y===0,l);
// a corner pulls it, no smaller than a finger
const X=l[0].x,Y=l[0].h;await drag([X,Y],[.5,.98]);l=await ar();ok('a corner pulls it, to the middle and to the end',near(l[0].x,.5,.001)&&near(l[0].h,1,.001),l);
await drag([.5,1],[.98,.02]);l=await ar();ok('no smaller than a finger',l[0].w*900>=89&&l[0].h*440>=89&&near(l[0].x+l[0].w,1,.001),l);
await done();await wait(250);
// the small buttons stay above, and can be given something else
await tap([.115,.79]);ok('a touch on a button of the player asks about it',await p.evaluate(()=>SHEET.on&&document.querySelector('#sheetc h1').textContent)==='השיר הקודם');await choose('KEY:TORCH');t=await tree();ok('a button does something else',t.swap&&t.swap['SONG:PREV']==='KEY:TORCH'&&Object.keys(t.swap).length===1,t);
// what is written for the phone, and not only what the editor knows
t=await p.evaluate(async()=>{const t=await WIDGET.bake(clone(ED.face),'wide');return {swap:t.swap,open:t.open,last:t.nodes.at(-1)}});ok('the phone is told of the button and of the area',t.swap&&t.swap['SONG:PREV']==='KEY:TORCH'&&t.open==='SONG'&&t.last.launch==='app:com.x/Spotify'&&t.last.floor===2,t);
await p.tap('#e-undo');await wait(200);t=await tree();ok('taken back',!t.swap,t);
// a button of the panel, moving by hand from there, and throwing away
await p.tap('[data-ar=add]');await wait(400);l=await ar();ok('added by the button, away from the others',l.length===2&&!l[1].a,l);t=await tree();ok('without a choice it does nothing on the phone',t.nodes.length===1,t);await shot('added');
await p.tap('[data-ar=del]');await wait(400);l=await ar();ok('thrown away',l.length===1&&await p.evaluate(()=>!document.querySelector('[data-ar=del]')),l);
await tap([.97,.05]);ok('a touch takes an area in hand',await p.evaluate(()=>ED.sel==='ar:0'&&!SHEET.on));await tap([.97,.05]);ok('another one asks what it does',await p.evaluate(()=>SHEET.on));await shot('pick');
await p.fill('#o-q','you');await wait(200);ok('an app is found by its name',await p.evaluate(()=>[...document.querySelectorAll('#o-f [data-act]')].map(e=>e.dataset.act).join()==='app:com.x/YouTube|YouTube'&&document.querySelector('#o-a').hidden));await p.evaluate(()=>SHEET.close());await wait(500);
await p.evaluate(()=>{ED.pick(null);for(let i=0;i<12;i++)TAPUI.fresh()});l=await ar();ok('no more than there is room for',l.length===8,l.length);await wait(200);await shot('many');
const kept=await p.evaluate(()=>{const f=clone(ED.face);ED.close();return f.ar.length});await wait(900);ok('they are kept with the design',kept===8&&await p.evaluate(()=>JSON.stringify(S).includes('"ar":[')));
// the other kinds of widgets
for(const [id,sh,open_] of [['w-cfold','square','FOLDER'],['w-clist','square','PAGE'],['w-board','wide','EDIT']]){if(!await p.evaluate(i=>!!BY[i],id)){console.log('BAD ',id,'is not there');continue}await open(id,sh);await drag([.1,.1],[.6,.6]);await choose('SONG:NEXT');const t=await tree(),n=t.nodes.at(-1);ok(`${id}: an area over what it opens by itself`,t.open===open_&&n.launch==='SONG:NEXT'&&n.floor===2,t);await shot(id);await back()}
await b.close();s.close()})().catch(e=>{console.log('ERR',e.stack.slice(0,600));process.exit(1)});
