// Makes the pictures of the watches the workshop can start from (kits.js), as shop/kit/*.webp.
// usage: node tools/studio/kits.cjs [id ...]
const {chromium}=require('playwright'),fs=require('fs'),serve=require('./serve.cjs');
(async()=>{const s=await serve(),out=s.root+'/shop/kit';fs.mkdirSync(out,{recursive:true});const only=process.argv.slice(2),b=await chromium.launch();let bytes=0,n=0;
 const pages=await Promise.all([0,1].map(async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(s.url+'dev.html?blank=1');await p.waitForFunction(()=>document.title!=='');return p}));
 const L=(await pages[0].evaluate(()=>KITS.map(k=>k.id))).filter(i=>!only.length||only.includes(i));
 await Promise.all(pages.map(async p=>{let id;while(id=L.shift()){const d=await p.evaluate(async id=>SHOP.glance(kitOf(KITS.find(k=>k.id===id)),340),id),x=Buffer.from(d.split(',')[1],'base64');fs.writeFileSync(`${out}/${id}.webp`,x);bytes+=x.length;n++}}));
 console.log(n+' watches, '+(bytes/1e6).toFixed(2)+' MB');await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
