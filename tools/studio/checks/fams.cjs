// The families of widgets (fam.js): every design in every shape, as drawn and stretched, in both languages, on an ordinary moment and on an
// extreme one (frost, a full battery, long titles, the longest names). No word may leave the widget, run into another word or become too small.
const {chromium}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),O=process.argv[2];require('fs').mkdirSync(O,{recursive:true});
const p=await b.newPage({viewport:{width:1500,height:1100}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));await p.goto(s.url+'dev.html?blank=1');await p.waitForFunction(()=>document.title==='ready');await p.evaluate(()=>TYPE.all());
const r=await p.evaluate(async()=>{document.body.style.cssText='display:block;direction:ltr;margin:0;background:#777;overflow:visible;height:auto';const bad=[],shots=[];let n=0;const box=document.createElement('div');document.body.append(box);
 const ST=(w,h)=>[[w,h],[Math.round(w*1.36),h],[w,Math.round(h*1.36)]];
 const worst=()=>{Object.assign(HNOW,{temp:-12,wx:2,rain:100});HNOW.hours=HNOW.hours.map((_,i)=>-12+i%5);HNOW.days=HNOW.days.map((d,i)=>[-10+i,-22+i,i%4]);DATA.battery.v=100;HNOW.store=100;HNOW.mem=100;HEV.forEach((e,i)=>{e.he[0]='פגישת תכנון שנתית עם צוות המוצר והעיצוב מחיפה';e.en[0]='Yearly planning with the product and design teams';e.he[1]='יום '+HDAYS.he[3];e.en[1]='Wednesday'});setClock(23,58,0)};
 for(const hard of [0,1]){if(hard)worst();else setClock(10,8,36);
  for(const a of FAMS)for(const sh of a.shapes)for(const lang of ['he','en'])ST(SHAPE_[sh][0],SHAPE_[sh][1]).forEach(([w,h],k)=>{n++;const f=newFace(a.id);f.o={lang};const cv=canvasOf(sh);setCanvas(cv);const l=a.x({...palOf(f),o:f.o})[0].n();setCanvas({...cv,w,h});const id=[a.id,sh,lang,['','wider','higher'][k],hard?'hard':''].filter(Boolean).join(' ');
   box.innerHTML=`<svg viewBox="0 0 ${w} ${h}" direction="ltr" style="position:static;display:block;width:${w}px;height:${h}px;border-radius:0;max-width:none;overflow:visible">${drawNodes(l)}</svg>`;const o=box.firstChild.getBoundingClientRect();
   // the ink of a line of digits and letters is about seven tenths of its box
   const T=[...box.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect(),m=r.height*.2;return {s:t.textContent,l:r.left-o.left,r:r.right-o.left,t:r.top-o.top+m,b:r.bottom-o.top-m,z:+t.getAttribute('font-size'),tilt:!!t.closest('g[transform*="rotate"]')}});
   for(const t of T)if(t.l<8||t.r>w-8||t.t<0||t.b>h)bad.push(`${id}: "${t.s}" leaves the widget (${[t.l,t.t,t.r,t.b].map(Math.round)} of ${w}x${h})`);
   for(const t of T)if(t.z<20)bad.push(`${id}: "${t.s}" is too small to read (${t.z})`);
   for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const A=T[i],B=T[j];if(A.tilt||B.tilt)continue;const x=Math.min(A.r,B.r)-Math.max(A.l,B.l),y=Math.min(A.b,B.b)-Math.max(A.t,B.t);if(x>2&&y>2)bad.push(`${id}: "${A.s}" touches "${B.s}" (${x|0}x${y|0})`)}
   if(!k&&lang==='he'&&hard)shots.push(faceSVG(f,{canvas:cv}).replace('<svg ',`<svg style="width:${cv.w*.4}px;height:${cv.h*.4}px;border-radius:0;position:static;margin:5px" `))})}
 box.remove();document.body.innerHTML=shots.join('');return {n,bad}});
for(const x of r.bad.slice(0,60))console.log('BAD ',x);console.log(r.bad.length?r.bad.length+' of '+r.n:'ok   '+r.n+' widgets, every word in its place');await p.waitForTimeout(300);await p.screenshot({path:O+'/hard.png',fullPage:true});await b.close();s.close()})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
