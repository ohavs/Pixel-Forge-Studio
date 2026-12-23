// Tiny static server for the studio, shared by the poster and screenshot tools.
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../app/src/main/assets/studio'),T={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2'};
module.exports=()=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain'});fs.createReadStream(f).pipe(a)}).listen(0,()=>r({url:`http://localhost:${s.address().port}/`,root,close:()=>s.close()}))});
