// SVG to bitmap. A picture cannot see the page's fonts, so the ones it uses travel inside it.
const RASTER=(()=>{
// decode() waits for the screen to draw, and the room where faces are baked (BakeService) has no screen
const here=(img,u)=>new Promise((r,j)=>{img.onload=r;img.onerror=()=>j(new Error('picture'));img.src=u});
const files={};let faces=null;
// a picture of the person's own that is gone must not become an empty watch face
const b64=async u=>files[u]||(files[u]=fetch(u).then(r=>{if(!r.ok&&u.startsWith('/own/')){delete files[u];throw new Error('no '+u)}return r.arrayBuffer()}).then(b=>{const a=new Uint8Array(b);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}));
const load=async()=>faces||(faces=(await(await fetch('fonts.css')).text()).match(/@font-face\s*{[^}]+}/g).map(t=>({t,n:(t.match(/font-family:\s*'?([^';]+)'?/)||[])[1].trim(),w:+(t.match(/font-weight:\s*(\d+)/)||[0,0])[1],u:t.match(/url\(([^)]+)\)/)[1],he:/U\+0590/.test(t)})));
const css=async svg=>{const all=await load(),he=/[\u0590-\u05ff]/.test(svg),pairs=new Set();
 for(const m of svg.matchAll(/font-family[:=]["']?([^;"]+)/g))for(const n of m[1].split(','))pairs.add(n.replace(/['"&;]|quot/g,'').trim());
 const use=all.filter(f=>pairs.has(f.n)&&(f.n!=='Rubik'||he||/font-family="Rubik|font-family:'Rubik/.test(svg))&&(!f.he||he));
 const css=await Promise.all(use.map(async f=>f.t.replace(/url\([^)]+\)/,`url(data:font/woff2;base64,${await b64(f.u)})`)));
 await Promise.all(use.map((f,i)=>warm(f,css[i])));return css.join('')};
// A font starts loading only when a picture first draws with it, and that first picture comes out without its words.
// So each font draws a letter on the side until the ink shows; the picture is kept, and the font with it.
const hot={};
const warm=(f,css)=>hot[css.length+f.t]||(hot[css.length+f.t]=(async()=>{const u=URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><style>${css}</style><text x="4" y="32" font-size="30" font-family="'${f.n}'" font-weight="${f.w||400}">${f.he?'אבש':'A8'}</text></svg>`],{type:'image/svg+xml'})),img=new Image();
 try{await here(img,u);const c=document.createElement('canvas');c.width=60;c.height=40;const x=c.getContext('2d',{willReadFrequently:true});for(let i=0;i<60;i++){x.clearRect(0,0,60,40);x.drawImage(img,0,0);if(x.getImageData(0,0,60,40).data.some((v,j)=>j%4===3&&v>60))break;await new Promise(r=>setTimeout(r,16))}return img}finally{URL.revokeObjectURL(u)}})());
// svg: markup of one <svg>; w,h: pixels
// photographs travel inside the picture too
const inl=async s=>{const l=[...new Set([...s.matchAll(/href="((?:lux|house|home|shop|photos|walls|\.\.\/wall)\/[^"]+|\/(?:photo|own)\/[^"]+|blob:[^"]+)"/g)].map(m=>m[1]))];for(const u of l){const d=await b64(u);s=s.replaceAll(`href="${u}"`,`href="data:image/webp;base64,${d}"`)}return s};
const canvas=async(svg,w,h,o={})=>{const st=await css(svg);svg=await inl(svg);let s=svg.replace(/^<svg/,`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"`);const i=s.indexOf('>')+1;s=s.slice(0,i)+`<style>${st}</style>`+s.slice(i);
 const img=new Image();const u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));try{await here(img,u);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:!!o.read});x.drawImage(img,0,0,w,h);return c}finally{URL.revokeObjectURL(u)}};
return {canvas,css};
})();
