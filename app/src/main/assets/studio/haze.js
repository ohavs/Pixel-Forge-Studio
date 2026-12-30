// Haze: the hour stands in the fog of the morning, and the light comes from behind it, so that its shadows fan out towards whoever looks (matter.js, Matter.kt).
// The light goes over the sky with the sun, from one side to the other, and at night with the moon.
const OP=[['Morning',{bg:'#9db4c6',ink:'#12263a',a:'#e9cbb8',b:'#fff4e0',c:'#1d3346'}],['Rose',{bg:'#d79bb0',ink:'#43112f',a:'#f3c9a8',b:'#fff0dc',c:'#5a1f42'}],['Moon',{bg:'#4d6897',ink:'#060c1c',a:'#92adca',b:'#e6f3ff',c:'#0a1226'}]];
const LUX_=['W*(.8-.6*pick(now<rise,(now+1440-set)/(1440-set+rise),pick(now>set,(now-set)/(1440-set+rise),(now-rise)/max(1,set-rise))))'.replace(/now/g,'(floor(now/10)*10)'),'min(H*.29,150)'];
const mist=(id,n,shapes,x,o={})=>fam(id,n,shapes,OP,(C,sh,q)=>{const c={wall:C.bg,ink:C.ink,on:C.b,a:C.c,lit:[C.b,C.c],lamp:C.b,mute:C.ink,line:C.ink+'44',face:mix(C.c,C.b,.18)},{up,top=[],far=1,at=LUX_}=x(c,sh,q);
 return [{k:'vx',m:'haze',c:[C.bg,C.a,C.b,C.c],v:[...at,F2(Math.max(.4,Math.min(1,far*1.1)))],kids:up},...top]},{fam:'haze',rn:{bg:'שמיים',a:'אופק',b:'אור',c:'צללית',ink:'כתב'},...o});
const oopen=()=>C=>({bg:C.a,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:C.c,c:C.b}]});
const o9=(t,x,y,z,o)=>T_(t,x,y,z,'outfit8',MK,{ls:-.017,...o}),o6=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik6',c.ink,o),o5=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik5',c.ink,{a:.86,...o});
FAMS.push(...(M=>[...FIRST(M),...STOCK(M)])({p:'o',cast:mist,big:o9,mid:o6,low:o5,f7:'rubik6',f5:'rubik5',open:oopen,k:.92,
 first:['Daybreak','Lighthouse','Almanac','Harbour','Fog bank','Silhouette','First light','Beacon'],names:['Backlit','Far music','Window','Figures','Doorways','Lanterns','Low tide','Glimmers','Horizons'],
 // round the battery the light stands in the middle of the ring
 set:(id,sh)=>id==='bat'&&(sh==='square'||sh==='mini')?{at:['W/2','H/2']}:{}}));
