// Animated WebP writer: wraps still WebP frames (from canvas) into one looping-once file.
const WEBP=(()=>{
const u24=(a,o,v)=>{a[o]=v&255;a[o+1]=v>>8&255;a[o+2]=v>>16&255},u32=(a,o,v)=>{u24(a,o,v);a[o+3]=v>>>24};
const chunk=(id,d)=>{const n=d.length,a=new Uint8Array(8+n+(n&1));for(let i=0;i<4;i++)a[i]=id.charCodeAt(i);u32(a,4,n);a.set(d,8);return a};
const join=l=>{const a=new Uint8Array(l.reduce((t,x)=>t+x.length,0));let o=0;for(const x of l){a.set(x,o);o+=x.length}return a};
// picture chunks of a still file: ALPH, VP8 , VP8L
const body=b=>{const out=[];let o=12;while(o+8<=b.length){const id=String.fromCharCode(...b.subarray(o,o+4)),n=b[o+4]|b[o+5]<<8|b[o+6]<<16|b[o+7]<<24,end=o+8+n+(n&1);if(id==='ALPH'||id==='VP8 '||id==='VP8L')out.push(b.subarray(o,end));o=end}return join(out)};
// frames: [{bytes, ms}] all w by h
const anim=(frames,w,h)=>{const x=new Uint8Array(10);x[0]=0x12;u24(x,4,w-1);u24(x,7,h-1);const an=new Uint8Array(6);an[4]=1;
 const fr=frames.map(f=>{const hd=new Uint8Array(16);u24(hd,6,w-1);u24(hd,9,h-1);u24(hd,12,Math.max(10,Math.round(f.ms)));hd[15]=2;return chunk('ANMF',join([hd,body(f.bytes)]))});
 const inner=join([new Uint8Array([87,69,66,80]),chunk('VP8X',x),chunk('ANIM',an),...fr]);const head=new Uint8Array(8);head.set([82,73,70,70]);u32(head,4,inner.length);return join([head,inner])};
const still=(c,q)=>new Promise((r,j)=>c.toBlob(b=>b?b.arrayBuffer().then(x=>r(new Uint8Array(x))):j(new Error('webp')),'image/webp',q));
// A still picture. The usual packing keeps colour at half the sharpness, which shows on the edges of coloured digits: the exact one is taken
// whenever it costs little, and for flat drawings it often weighs less.
const sharp=async(c,q)=>{const [a,b]=await Promise.all([still(c,q),still(c,1)]);return b.length<=a.length*1.6+3000?b:a};
// One frame of a film, light: colour and see-through part are encoded apart. The see-through part is stored without loss, so it gets sixteen
// steps; the colour runs on under it, so there are no edges to spend bytes on. Equal frames are encoded once, and the work is done by a few
// helpers beside the page, so that a face is ready sooner and the screen stays smooth meanwhile.
const work=()=>{const STEP=new Uint8Array(256).map((_,i)=>Math.round(i/17)*17),find=(b,id)=>{let o=12;while(o+8<=b.length){const n=b[o+4]|b[o+5]<<8|b[o+6]<<16|b[o+7]<<24,e=o+8+n+(n&1);if(String.fromCharCode(...b.subarray(o,o+4))===id)return b.subarray(o,e);o=e}return null};
 const enc=async(d,w,h,q)=>{const c=new OffscreenCanvas(w,h);c.getContext('2d').putImageData(new ImageData(d,w,h),0,0);return new Uint8Array(await(await c.convertToBlob({type:'image/webp',quality:q})).arrayBuffer())};
 return async(a,w,h,q)=>{const b=new Uint8ClampedArray(a.length),keep=a.slice();let r=0,g=0,l=0,n=0;for(let i=0;i<a.length;i+=4){const v=a[i+3];if(v){r+=a[i]*v;g+=a[i+1]*v;l+=a[i+2]*v;n+=v}}if(n){r/=n;g/=n;l/=n}
  for(let i=0;i<a.length;i+=4){const v=a[i+3],m=v>95?1:v/96;b[i]=r+(a[i]-r)*m;b[i+1]=g+(a[i+1]-g)*m;b[i+2]=l+(a[i+2]-l)*m;b[i+3]=255;a[i]=a[i+1]=a[i+2]=0;a[i+3]=STEP[v]}
  const [P,O]=await Promise.all([enc(a,w,h,.1),enc(b,w,h,q)]),al=find(P,'ALPH'),co=find(O,'VP8 ');if(!al||!co)return enc(keep,w,h,q);const o=new Uint8Array(12+al.length+co.length);o.set(al,12);o.set(co,12+al.length);return o}};
let team=null,seen=new Map(),no=0;const wait=new Map();
const hire=()=>{if(team)return team;team=[];try{const u=URL.createObjectURL(new Blob([`const go=(${work})();onmessage=async e=>{const {id,d,w,h,q}=e.data;try{const b=await go(d,w,h,q);postMessage({id,b},[b.buffer])}catch(x){postMessage({id,x:String(x)})}}`],{type:'text/javascript'}));
 const n=Math.max(2,Math.min(5,(navigator.hardwareConcurrency||4)-2));for(let i=0;i<n;i++){const w=new Worker(u);w.load=0;w.onmessage=e=>{const p=wait.get(e.data.id);wait.delete(e.data.id);w.load--;p&&(e.data.b?p[0](e.data.b):p[1](new Error(e.data.x)))};w.onerror=()=>{for(const [k,p] of wait)if(p[2]===w){wait.delete(k);p[1](new Error('helper'))}team=team.filter(x=>x!==w)};team.push(w)}}catch(e){team=[]}return team};
// what a picture is known by: two pictures with the same print look the same
const mark=(d,w,h)=>{const p=new Uint32Array(d.buffer);let a=2166136261,b=5381;for(let i=0;i<p.length;i++){a=Math.imul(a^p[i],16777619);b=Math.imul(b,33)+p[i]|0}return `${w}:${h}:${a}:${b}`},print=c=>mark(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height);
const light=(c,q)=>{const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,k=mark(d,w,h)+':'+q;if(seen.has(k))return seen.get(k);if(seen.size>4000)seen.clear();
 const t=hire().slice().sort((x,y)=>x.load-y.load)[0],r=t?new Promise((ok,bad)=>{const id=++no;wait.set(id,[ok,bad,t]);t.load++;t.postMessage({id,d,w,h,q},[d.buffer])}).catch(()=>still(c,q)):still(c,q);r.no=++no;seen.set(k,r);return r};
return {anim,still,sharp,light,print};
})();
