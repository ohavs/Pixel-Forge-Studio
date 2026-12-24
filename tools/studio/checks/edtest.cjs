const {chromium}=require('playwright'),serve=require('../serve.cjs'),O=process.argv[2];(async()=>{const s=await serve(),b=await chromium.launch(),c=await b.newContext({viewport:{width:412,height:883}}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));
await p.goto(s.url+'index.html');await p.waitForFunction(()=>document.title==='ready');await p.waitForTimeout(1300);
const st=()=>p.evaluate(()=>({parts:ED.face&&ED.face.parts.map(q=>[q.k,q.f,Math.round(q.x),Math.round(q.y)]),T:ED.face&&ED.face.T,hi:ED.hi,n:ED.hist&&ED.hist.length,sel:ED.sel}));
const ck=(n,v,x='')=>console.log(v?'ok  ':'BAD ',n,x);
const at=(x,y)=>p.evaluate(([x,y])=>{const r=ED.live.cg.ownerSVGElement?ED.live.cg.ownerSVGElement.getBoundingClientRect():null;return [r.left+x/450*r.width,r.top+y/450*r.height]},[x,y]);
const drag=async(a,z,up=true)=>{const A=await at(...a),Z=await at(...z);await p.mouse.move(...A);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(A[0]+(Z[0]-A[0])*i/8,A[1]+(Z[1]-A[1])*i/8);await p.waitForTimeout(16)}if(up)await p.mouse.up()};
await p.click('#b-edit');await p.waitForTimeout(900);await p.click('[data-tool=parts]');await p.waitForTimeout(500);
await p.evaluate(()=>ED.add('date','date0'));await p.waitForTimeout(600);let a=await st();ck('add',a.parts.length===1,JSON.stringify(a));await p.screenshot({path:O+'/1.png'});
let q=a.parts[0];await drag([q[2],q[3]],[229,60],false);await p.screenshot({path:O+'/2.png'});await p.mouse.up();a=await st();ck('snap to centre line',a.parts[0][2]===225,JSON.stringify(a.parts));
await p.evaluate(()=>ED.add('battery','gauge'));await p.waitForTimeout(300);await p.evaluate(()=>ED.add('steps','gauge'));await p.waitForTimeout(500);a=await st();const i=a.parts.length-1,was=JSON.stringify(a.parts);await drag([a.parts[i][2],a.parts[i][3]],[450-a.parts[i-1][2]+6,a.parts[i-1][3]+5],false);await p.screenshot({path:O+'/3.png'});await p.mouse.up();a=await st();ck('dropped on its twin = swap',a.parts[i][2]===450-a.parts[i-1][2]||a.parts[i][3]!==a.parts[i-1][3],was+' -> '+JSON.stringify(a.parts));await p.screenshot({path:O+'/3b.png'});
const n=a.parts.length;await drag([a.parts[i][2],a.parts[i][3]],[225,520]);await p.waitForTimeout(300);a=await st();ck('dragged out = removed',a.parts.length===n-1);
await p.click('#e-undo');await p.waitForTimeout(300);a=await st();ck('undo',a.parts.length===n);await p.click('#e-redo');await p.waitForTimeout(300);a=await st();ck('redo',a.parts.length===n-1);
await drag([225,225],[225,250]);await p.waitForTimeout(300);a=await st();ck('time moved',!!a.T,JSON.stringify(a.T));await p.screenshot({path:O+'/4.png'});
for(const t of ['motion','aod']){await p.click(`[data-tool=${t}]`);await p.waitForTimeout(1200);await p.screenshot({path:`${O}/${t}.png`})}
await p.click('#e-back');await p.waitForTimeout(1200);await p.screenshot({path:O+'/5.png'});console.log(await p.evaluate(()=>JSON.stringify(Object.keys(localStorage).map(k=>[k,localStorage[k].length]))));
await p.reload();await p.waitForFunction(()=>document.title==='ready');await p.waitForTimeout(1500);await p.screenshot({path:O+'/6.png'});ck('kept after restart',await p.evaluate(()=>DECK.items.some(i=>i.face.parts.length>=2)),await p.evaluate(()=>[...document.querySelectorAll('#secs button')].map(b=>b.textContent).join('|')));
await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)})
