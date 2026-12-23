// Bakes the still pictures of every design, so the deck and the grid open instantly.
// usage: node tools/studio/posters.cjs [id ...]
const {chromium}=require('playwright'),fs=require('fs'),serve=require('./serve.cjs');
(async()=>{const s=await serve(),out=s.root+'/posters';fs.mkdirSync(out,{recursive:true});const only=process.argv.slice(2),b=await chromium.launch(),N=4;
 const pages=await Promise.all(Array.from({length:N},async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(s.url+'dev.html?blank=1');await p.waitForFunction(()=>document.title!=='');return p}));
 const jobs=await pages[0].evaluate(()=>ALL.flatMap(a=>a.p.flatMap((_,i)=>[['round',a,i],...(a.g==='info'||a.g==='hand'?[['phone',a,i]]:[]),...(a.g!=='info'?[['square',a,i]]:[]),...(a.g!=='info'&&a.g!=='hand'?[['wide',a,i]]:[])])).map(([s,a,i])=>[a.id,i,s]));
 const q=jobs.filter(j=>!only.length||only.includes(j[0]));let n=0,bytes=0;
 await Promise.all(pages.map(async p=>{let j;while(j=q.shift()){const [id,i,sh]=j,d=await p.evaluate(async([id,i,sh])=>{setClock(10,8,36);const f=newFace(id);f.pal=i;if(sh==='phone')forPhone(f);else if(sh!=='round')f.parts=[];const cv={round:{w:450,h:450,round:true},phone:{w:450,h:450,round:true},square:{w:450,h:450,r:76},wide:{w:900,h:440,r:76}}[sh],W=sh==='wide'?560:400;let svg=faceSVG(f,{canvas:cv});if(sh==='phone')svg=svg.replace(/<g class="sec">/g,'<g display="none">');const c=await RASTER.canvas(svg,W,Math.round(W*cv.h/cv.w));return c.toDataURL('image/webp',.84)},[id,i,sh]);const buf=Buffer.from(d.split(',')[1],'base64');bytes+=buf.length;fs.writeFileSync(`${out}/${id}-${i}${sh==='round'?'':'-'+sh[0]}.webp`,buf);n++}}));
 console.log(n+' posters, '+(bytes/1e6).toFixed(2)+' MB');await b.close();s.close()})();
