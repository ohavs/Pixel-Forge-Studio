// Canyon: sheets of coloured paper, cut one under the other, down to the hour that lies at the bottom (matter.js, Matter.kt). The edges of the paper are cut a little
// otherwise every hour. What is written lies on the top sheet, and the paper keeps clear of it.
const YP=[['Desert',{bg:'#ffe9cf',ink:'#8f2a45',a:'#ffc48f',b:'#f98e5c',c:'#d95345',d:'#8f2a45',e:'#ffe9cf'}],['Reef',{bg:'#e6fbf3',ink:'#174f86',a:'#a4ebdc',b:'#4fc9c9',c:'#1e8fb0',d:'#174f86',e:'#ffe27a'}],['Forest',{bg:'#f2f1dc',ink:'#1f5047',a:'#cfdc9c',b:'#8fb765',c:'#4b8a55',d:'#1f5047',e:'#fbf6d8'}]];
const gorge=(id,n,shapes,x,o={})=>fam(id,n,shapes,YP,(C,sh,q)=>{const c={wall:C.bg,ink:C.ink,on:lumOf(C.e)>120?C.d:'#ffffff',a:C.c,lit:[C.c,'#ffffff'],lamp:C.b,mute:C.ink,line:C.ink+'40',disc:C.c,face:C.a},{up,top=[],far=1}=x(c,sh,q);
 return [{k:'vx',m:'canyon',c:[C.bg,C.a,C.b,C.c,C.d,C.e],v:[F2(far*(/^y(clk|day)$/.test(id)?8:/^y(list|hab)$/.test(id)?3.4:id==='ymus'?3.8:/^y(tw|tc|all|wx|bat|sun)$/.test(id)?6:5)),'floor(now/60)'],kids:up,...top.length?{keep:top}:{}},...top]},{fam:'canyon',rn:{bg:'הגיליון העליון',a:'גיליון שני',b:'גיליון שלישי',c:'גיליון רביעי',d:'הקיר',e:'הרצפה',ink:'כתב'},...o});
const yopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:C.c,c:'#ffffff'}]});
const y9=(t,x,y,z,o)=>T_(t,x,y,/zt/.test(t)?z*.92:z,'rubik9',MK,{ls:-.01,...o}),y6=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik6',c.ink,o),y5=(t,x,y,z,c,o)=>T_(t,x,y,z,'rubik5',c.ink,{a:.78,...o});
// today, and the coming hours, are pieces of paper that lie on the top sheet
const onTop=(c,m)=>({up:[],top:[{k:'vg',drop:[5,5,'#3a12204d'],kids:JSON.parse(JSON.stringify(m.up).replaceAll(MK,c.disc))},...m.top]});
FAMS.push(...(M=>[...FIRST(M),...STOCK(M)])({p:'y',cast:gorge,big:y9,mid:y6,low:y5,f7:'rubik6',f5:'rubik5',open:yopen,k:.8,month:(c,...o)=>onTop(c,month_({...c,on:'#ffffff'},...o)),bars:(c,...o)=>onTop(c,bars_(c,...o)),
 first:['Mesa','Rim trail','Strata','Outcrop','Weather front','Bedrock','Switchback','Basin'],names:['Overlook','Echo','Cut-out','Cliff dwellers','Terraces','Footholds','Trail markers','Cairns','Far ridges']}));
