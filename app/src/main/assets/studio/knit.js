// Knit: wool, one stitch after the other, and the figures are knitted into the cloth and not printed on it (matter.js, Matter.kt). A clock has a border above and
// below: flakes in the winter, drops when it rains, if there is room for them. What is white in the mask is knitted out of the other wool.
const KP=[['Wine',{bg:'#8f2036',ink:'#fbeedd',a:'#f7e9d7',b:'#f2a7a0'}],['North',{bg:'#23395d',ink:'#f6f2ea',a:'#f3efe6',b:'#e2574c'}],['Oat',{bg:'#ece0cb',ink:'#23443c',a:'#2f5d50',b:'#d98b3a'}]];
// how wide a stitch is: as fine as the smallest figure asks for
const GAUGE={clk:5.6,tw:4,tc:3.6,all:2.8,wx:3.5,day:5.2,ev:3.6,sun:3.3,bat:3.5,mus:3.4,pho:3.8,ppl:3.3,fold:3.3,key:3.3,list:2.6,hab:2.5,zone:2.4};
const yarn=(id,n,shapes,x,o={})=>fam(id,n,shapes,KP,(C,sh,q)=>{const deep=lumOf(C.bg)>120?mix(C.a,'#000000',.35):mix(C.bg,'#000000',.35),over=h=>lumOf(h)>105?deep:'#ffffff',c={wall:C.bg,ink:C.ink,on:over(C.a),a:C.b,lit:[C.b,over(C.b)],lamp:C.b,mute:C.ink,line:C.ink+'66',face:C.b,deep},{up,top=[]}=x(c,sh,q);
 return [{k:'vx',m:'knit',c:[C.bg,C.a,C.b],v:[F2(GAUGE[id.slice(1)]*(id==='kclk'&&sh==='mini'?.55:{square:.85,strip:.82,mini:.85}[sh]||1)),id==='kclk'&&sh!=='strip'&&sh!=='mini'?(sh==='square'?0:'pick(wx==3,2,pick(mod(mon,12)<3,1,0))'):-1],kids:up},...top]},{fam:'knit',rn:{bg:'הבד',a:'צמר',b:'צמר שני',ink:'כתב'},...o});
const kopen=()=>C=>({bg:C.bg,ink:C.ink,as:'ink',z:.5,cells:[{d:SQUIRCLE,f:C.b,c:lumOf(C.b)>105?mix(C.a,'#000000',.6):'#ffffff'}]});
const k9=(t,x,y,z,o)=>T_(t,x,y,z,'heebo9',MK,o),k7=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo7',c.ink,o),k5=(t,x,y,z,c,o)=>T_(t,x,y,z,'heebo7',c.ink,{a:.82,...o});
// the same nodes out of the other wool
const wool2=l=>JSON.parse(JSON.stringify(l).replaceAll(MK,WHITE)),ups=m=>({...m,up:wool2(m.up)});
const kwx=(x,y,z,q='ic(0)')=>[G_(x,y,[I_(q+'==0',[O_(0,0,13,WHITE),F_(8,[G_(0,0,[R_(-2.5,-25,5,8.5,1,WHITE)],{rot:'i*45'})])]),I_(q+'==4',[P_(MOON,-1,0,1.2,WHITE)]),I_(q+'==1',[O_(10,-10,12,WHITE),P_(CLOUD,-2,5,1.2,MK,{cut:1}),P_(CLOUD,-2,5,1,MK)]),I_(q+'==2',[P_(CLOUD,-1,0,1.15,MK)]),I_(q+'==3',[P_(CLOUD,1,-7,1.05,MK),F_(3,[R_('-12+i*10','11+mod(i,2)*3',4.6,9.5,2,WHITE)])])],{z})];
FAMS.push(...(M=>[...FIRST(M),...STOCK(M)])({p:'k',cast:yarn,big:k9,mid:k7,low:k5,f7:'heebo7',f5:'heebo7',open:kopen,k:.94,corner:.3,
 first:['Pullover','Mittens','Advent','Fireside','First frost','Name tape','Winter sun','Skein'],names:['Coat hook','Humming','Patch','Family jumper','Patchwork','Buttons','Loose ends','Row by row','Two needles'],
 wx:kwx,ring:(...a)=>wool2(rings_(...a)),bars:(...a)=>ups(bars_(...a)),month:(c,...a)=>ups(month_({...c,on:c.lit[1]},...a)),sun:(y,r,ab,X,Y,z,sw)=>[A_('W/2',y,r,...ab,MK,sw),O_(X,Y,z,WHITE)],
 put:(kind,x,y,r,l)=>kind==='key'?[I_('lit(i)',wool2(l),l)]:kind==='lit'?[]:kind==='btn'?wool2(l):l}));
