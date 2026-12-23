// Bakes phone widgets to folders (tree.json + pictures) as the app stores them, plus the editor's own picture at 13:47 to compare with.
// usage: node tools/studio/widgets.cjs <outdir> <shape> [id[+part[.form]...] ...]
const fs=require('fs'),path=require('path'),serve=require('./serve.cjs'),pw=require('playwright');
(async()=>{const [out,shape,...ids]=process.argv.slice(2),s=await serve(),b=await pw.chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));await p.goto(s.url+'dev.html?blank=1');await p.waitForFunction(()=>document.title==='ready');
await p.evaluate(()=>{window.b64=a=>{let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}});
const all=await p.evaluate(sh=>ALL.filter(a=>sh==='round'||a.g!=='info'&&(sh==='square'||a.g!=='hand')).map(a=>a.id),shape);
for(const id of ids.length?ids:all){const r=await p.evaluate(async({id:spec,shape})=>{const [id,...more]=spec.split('+');const cv={round:{w:450,h:450,round:true},square:{w:450,h:450,r:76},wide:{w:900,h:440,r:76}}[shape];const f=newFace(id);if(shape!=='round')f.parts=[];else forPhone(f);setCanvas(cv);for(const k of more)addPart(f,...k.split('.'));setClock(10,8,36);const e=await EXPORT.build(f,{still:true,canvas:cv});
  setClock(13,47,0);const pic=await RASTER.canvas(faceSVG(f,{canvas:cv}).replace(/<g class="sec">/g,'<g display="none">'),cv.w,cv.h);setClock(10,8,36);
  return {tree:{w:e.w,h:e.h,k:e.k,round:!!cv.round,r:cv.r||60,back:e.back,nodes:e.nodes},images:e.images.map(x=>[x.n,b64(x.b)]),bytes:e.bytes,pic:pic.toDataURL('image/png').split(',')[1]}},{id,shape});
 const d=path.join(out,shape,id);fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});fs.writeFileSync(d+'/tree.json',JSON.stringify(r.tree));for(const [n,x] of r.images)fs.writeFileSync(`${d}/${n}`,Buffer.from(x,'base64'));fs.mkdirSync(path.join(out,shape+'-want'),{recursive:true});fs.writeFileSync(path.join(out,shape+'-want',id+'.png'),Buffer.from(r.pic,'base64'));process.stdout.write(`${id} ${r.images.length} ${(r.bytes/1024)|0}KB; `)}
await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
