// Wind: thousands of short strokes that flow. Nobody wrote the hour: it is the place where the wind turns (matter.js, Matter.kt). It blows as hard as it does
// outside, and in a clock the field moves on with every minute. What has to be small is written over it.
const WP=[['Bay',{bg:'#0c2a2c',ink:'#eaf7f4',a:'#113c3e',b:'#2f7f78',c:'#ff7e5a',d:'#ffe3cf'}],['Meadow',{bg:'#e9dfc6',ink:'#241f10',a:'#c4ad78',b:'#efe5cb',c:'#14281e',d:'#4b7a52'}],['Starry',{bg:'#0b1030',ink:'#eef1ff',a:'#141d4d',b:'#3a4cad',c:'#ffd257',d:'#ffffff'}]];
const gust=(id,n,shapes,x,o={})=>fam(id,n,shapes,WP,(C,sh,q)=>{const light=lumOf(C.c)>120,c={wall:C.bg,ink:C.ink,on:light?mix(C.bg,'#000000',lumOf(C.bg)>120?.8:.45):C.b,a:C.c,lit:[light?C.d:C.c,light?mix(C.bg,'#000000',.45):C.b],lamp:C.d,mute:C.ink,line:C.ink+'55'},{up,top=[],far=1,fine=far<.5?.5:far<.95?.62:1,seed=8,on=0,calm=.35}=x(c,sh,q);
 return [{k:'vx',m:'wind',c:[C.bg,C.a,C.b,C.c,C.d],v:[fine,seed,on,'floor(wind/8)*8',calm],kids:up},...top]},{fam:'wind',rn:{bg:'קרקע',a:'רוח',b:'משב',c:'כתם',d:'אור',ink:'כתב'},...o});
const wopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:C.b,c:lumOf(C.b)>130?'#1b1a14':'#ffffff'}]});
const w9=(t,x,y,z,o)=>T_(t,x,y,z,'heebo9',MK,{ls:-.02,...o}),w7=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo7',c.ink,o),w5=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo7',c.ink,{a:.8,...o});
FAMS.push(...(M=>[...FIRST(M),...STOCK(M)])({p:'w',cast:gust,big:w9,mid:w7,low:w5,f7:'heebo7',f5:'heebo7',open:wopen,k:.9,
 first:['Crosswind','Front','Seasons','Weathervane','Breeze','Sheaf','Sundial grass','Spiral'],names:['Rendezvous','Refrain','Clearing','Gathering','Tufts','Gusts','Furrows','Seven sheaves','Trade winds'],
 set:(id,sh)=>({seed:{clk:8,tw:12,tc:27,all:15,wx:12,day:21,sun:33,bat:19}[id],calm:/clk|bat|day/.test(id)?0:.4,...{clk:1,tw:1,tc:1,all:1}[id]?{on:'now*.05'}:{}})}));
