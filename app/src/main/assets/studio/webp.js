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
// One frame of a film, light: colour and see-through part are encoded apart. The see-through part is stored without loss, so it gets sixteen
// steps; the colour runs on under it, so there are no edges to spend bytes on (a digit of one colour is a few hundred bytes).
const STEP=new Uint8Array(256).map((_,i)=>Math.round(i/17)*17),find=(b,id)=>{let o=12;while(o+8<=b.length){const n=b[o+4]|b[o+5]<<8|b[o+6]<<16|b[o+7]<<24,e=o+8+n+(n&1);if(String.fromCharCode(...b.subarray(o,o+4))===id)return b.subarray(o,e);o=e}return null};
const light=async(c,q)=>{const w=c.width,h=c.height,x=c.getContext('2d'),A=x.getImageData(0,0,w,h),a=A.data,B=new ImageData(w,h),b=B.data;let r=0,g=0,l=0,n=0;for(let i=0;i<a.length;i+=4){const v=a[i+3];if(v){r+=a[i]*v;g+=a[i+1]*v;l+=a[i+2]*v;n+=v}}if(n){r/=n;g/=n;l/=n}
 for(let i=0;i<a.length;i+=4){const v=a[i+3],m=v>95?1:v/96;b[i]=r+(a[i]-r)*m;b[i+1]=g+(a[i+1]-g)*m;b[i+2]=l+(a[i+2]-l)*m;b[i+3]=255;a[i]=a[i+1]=a[i+2]=0;a[i+3]=STEP[v]}
 const mk=d=>{const y=document.createElement('canvas');y.width=w;y.height=h;y.getContext('2d').putImageData(d,0,0);return y},[P,O]=await Promise.all([still(mk(A),.1),still(mk(B),q)]),al=find(P,'ALPH'),co=find(O,'VP8 ');
 return al&&co?join([new Uint8Array(12),al,co]):still(c,q)};
return {anim,still,light};
})();
