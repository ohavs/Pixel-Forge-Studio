// The live wallpaper in the settings: its card, the phone's own preview, a phone that has none, and when it already is the wallpaper.
const {chromium}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),O=process.argv[2],c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true}),p=await c.newPage();let bad=0;const t0=Date.now();p.setDefaultTimeout(6000);
const ok=(n,v,x='')=>{if(!v)bad++;console.log(((Date.now()-t0)/1000).toFixed(0).padStart(3)+' '+(v?'ok  ':'BAD '),n,v?'':JSON.stringify(x))},wait=ms=>p.waitForTimeout(ms);p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,400))});
await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');
await p.evaluate(()=>{window.GO=[];window.W={ok:true,on:false};const call=NATIVE.call.bind(NATIVE);NATIVE.call=async(op,a)=>op==='wall'?(GO.push(!!a.go),W):call(op,a)});
const open=async()=>{await p.evaluate(()=>SETS.open());await wait(700);await p.evaluate(()=>$('s-wall').scrollIntoView({block:'center'}));await wait(500)};
await open();ok('its picture is there',await p.evaluate(()=>{const i=$('s-wall').querySelector('img');return i.complete&&i.naturalWidth===900}));await p.screenshot({path:O+'/wall.png'});
const box=await p.evaluate(()=>{const q=e=>e.getBoundingClientRect(),c=q($('s-wall')),b=q($('s-wb')),t=q($('s-wt'));return [b.left>=c.left&&b.right<=c.right,b.right<=t.left||b.left>=t.right||b.top>=t.bottom,document.documentElement.scrollWidth<=412]});ok('nothing over anything',box.every(x=>x),box);
await p.tap('#s-wb');await wait(300);ok('a touch asks the phone',(await p.evaluate(()=>GO)).at(-1)===true);
await p.evaluate(()=>{W={ok:false,on:false}});await p.tap('#s-wb');await wait(500);ok('a phone without a preview is told where to look',await p.evaluate(()=>document.body.innerText.includes('רקעים חיים')));
await p.evaluate(()=>{W={ok:true,on:true};SHEET.close()});await wait(700);await open();ok('it says when it is the wallpaper',await p.evaluate(()=>$('s-wt').textContent.includes('זה הרקע שלך עכשיו')));
await b.close();s.close&&s.close();console.log(bad?bad+' problems':'all good');process.exit(bad?1:0)})();
