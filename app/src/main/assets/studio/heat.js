// Heat: the figures are warm, and the warmth leaks out of them (matter.js, Matter.kt). No line and no frame, only the way from glowing to cold, with the grain of a film.
// Where the weather is told, the colours are as warm as it is outside.
const EP=[['Embers',{bg:'#0c0722',ink:'#fff3ea',a:'#5a1a9c',b:'#d42a86',c:'#ff5a3a',d:'#ffb43a',e:'#fff4d6'}],['Cold sea',{bg:'#04121f',ink:'#eafcff',a:'#0a5f8c',b:'#12a7b5',c:'#58e0b0',d:'#d6f58a',e:'#fffff0'}],['Morning',{bg:'#f7f1ea',ink:'#3a2030',a:'#ffc3a6',b:'#ff8f8a',c:'#e8559a',d:'#8a3fc0',e:'#2b1a70'}]];
const warmth=(id,n,shapes,x,o={})=>fam(id,n,shapes,EP,(C,sh,q)=>{const pale=lumOf(C.e)>130,over=h=>lumOf(h)>120?mix(C.bg,'#000000',lumOf(C.bg)>120?.8:.2):'#ffffff',c={wall:C.bg,ink:C.ink,on:over(C.e),a:C.c,lit:[pale?C.c:C.b,over(pale?C.c:C.b)],lamp:C.d,mute:C.ink,line:C.ink+'40'},{up,top=[],far=1}=x(c,sh,q);
 return [{k:'vx',m:'heat',c:[C.bg,mix(C.bg,C.a,.3),C.a,C.b,C.c,C.d,C.e],v:[Math.max(.34,/^e(clk|day)$/.test(id)?far:far*.74),o.sky?'1+clamp((temp-20)/160,-0.1,0.1)':1],kids:up},...top]},{fam:'heat',rn:{bg:'קור',a:'פושר',b:'חמים',c:'חם',d:'לוהט',e:'לבן',ink:'כתב'},...o});
const hopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:C.c,c:lumOf(C.c)>150?'#0c0722':'#ffffff'}]});
const h9=(t,x,y,z,o)=>T_(t,x,y,/zt/.test(t)?z*.92:z,'rubik7',MK,{ls:-.02,...o}),h6=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik5',c.ink,o),h4=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik5',c.ink,{a:.74,...o});
FAMS.push(...(M=>[...FIRST(M),...STOCK(M)])({p:'e',cast:warmth,big:h9,mid:h6,low:h4,f7:'rubik5',f5:'rubik5',open:hopen,k:.9,
 first:['Afterglow','Thermal','Slow burn','Hearth','Heatwave','Branding','Solar flare','Filament'],names:['Hot plate','Valve sound','Lightbox','Body heat','Coals','Hot spots','To cool down','Kindling','Night vision']}));
