// Bakes faces to Watch Face Format folders (watchface.xml, drawable/, font/), the same code the app runs.
// usage: node tools/studio/export.cjs <outdir> <spec>...   spec: id[,pal=2][,wake=roll][,tap=spin][,aod=black][,add=battery.arc+any.round][,tilt=0][,cut=1][,time=tprint][,ch=1][,kit=dayt][,at=Asia/Tokyo][,rest=5]
const fs=require('fs'),path=require('path'),serve=require('./serve.cjs');let pw;try{pw=require('playwright')}catch(e){pw=require('playwright-core')}
(async()=>{const [out,...specs]=process.argv.slice(2),s=await serve();const b=await pw.chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto(s.url+'dev.html?blank=1');await p.waitForFunction(()=>document.title!=='');
await p.evaluate(()=>{window.b64=a=>{let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}});
for(const sp of specs){const [id,...o]=sp.split(','),q=Object.fromEntries(o.map(x=>x.split('=')));const t0=Date.now();
 const r=await p.evaluate(async({id,q})=>{const kit=q.kit&&KITS.find(k=>k.id===q.kit),f=kit?wface(kitOf(kit)):newFace(id),a=BY[id];if(kit&&kit.ch)f.ch=1;setClock(10,8,36);if(q.pal)f.pal=+q.pal;if(q.wake)f.wake.id=q.wake;if(q.tap)f.tap.id=q.tap;if(q.aod)f.aod.look=q.aod;if(q.tilt)f.tilt=+q.tilt;if(q.time)putTime(f,q.time);if(q.ch)f.ch=1;if(q.at)f.at=CITIES.find(c=>c.z===q.at);if(q.cut){const [r,,b]=luxCuts(id)[+q.cut];zoomTime(f,r,b)}for(const k of (q.add||'').split('+').filter(Boolean)){const [d,fo]=k.split('.');addPart(f,d,fo)}
  await SHOP.ready(f);const e=await EXPORT.build(f,{glide:q.glide});return {xml:WFF.xml(e,{rest:+q.rest||0}),mem:e.mem,bytes:e.bytes,images:e.images.map(x=>[x.n,b64(x.b)]),pic:faceSVG(f)}},{id,q});
 const name=(q.name||sp.replace(/[^a-z0-9]+/gi,'_')).toLowerCase(),d=path.join(out,name);fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d+'/drawable',{recursive:true});fs.mkdirSync(d+'/font',{recursive:true});
 fs.writeFileSync(d+'/watchface.xml',r.xml);for(const [n,x] of r.images)fs.writeFileSync(`${d}/drawable/${n}.webp`,Buffer.from(x,'base64'));for(const f of new Set([...r.xml.matchAll(/family="([^"]+)"/g)].map(m=>m[1])))fs.copyFileSync(path.join(s.root,'ttf',f+'.ttf'),`${d}/font/${f}.ttf`);
 console.log(name,r.images.length+' pictures',(r.bytes/1e6).toFixed(2)+' MB',(r.mem/1048576).toFixed(0)+' MB in memory',(r.xml.length/1024|0)+' KB xml',((Date.now()-t0)/1000).toFixed(1)+' s')}
await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
