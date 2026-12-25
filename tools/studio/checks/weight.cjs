// Every photographed watch is baked once: a picture that stands still is never larger than the screen, and the whole face stays light.
// An hour hand once came in a frame of 512x644, nearly all of it empty, twenty five times over: the watch kept it in memory and the check of the face read it dot by dot.
const {chromium}=require('playwright'),serve=require('../serve.cjs');(async()=>{const s=await serve(),b=await chromium.launch(),open=async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));await p.goto(s.url+'dev.html?blank=1');await p.waitForFunction(()=>document.title==='ready');return p};
const ps=await Promise.all([open(),open(),open()]),ids=await ps[0].evaluate(()=>LUX_DATA.lux.map(a=>a.id));let top=0;
await Promise.all(ps.map(async p=>{for(let id;id=ids.shift();){const r=await p.evaluate(async id=>{const e=await EXPORT.build(newFace(id)),L=[];
  for(const x of e.images){const d=new DataView(x.b.buffer,x.b.byteOffset),t=String.fromCharCode(...x.b.subarray(12,16));if(t==='VP8X'&&x.b[20]&2)continue;const im=await createImageBitmap(new Blob([x.b],{type:'image/webp'}));if(im.width*im.height>480*480*1.02)L.push(x.n+' '+im.width+'x'+im.height)}
  return {mem:Math.round(e.mem/1048576),L}},id);top=Math.max(top,r.mem);if(r.L.length||r.mem>60)console.log('BAD ',id,r.mem+' MB',r.L.slice(0,4).join(', '),r.L.length)}}));
console.log('ok   heaviest',top,'MB');await b.close();s.close()})().catch(e=>{console.log('ERR',e);process.exit(1)});
