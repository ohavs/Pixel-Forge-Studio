// Watches to start from in the workshop: the known ones, taken apart into the pieces of shop.js. A line is a piece, or [piece, where it stands and its colours].
// Their pictures (shop/kit/*.webp) are made from these lines by tools/studio/kits.cjs.
const KITS=(()=>{const at=(x,y,o={})=>({x,y,...o}),Ha=(k,s=k,c)=>[['H-'+k,c?{c}:{}],['M-'+k,c?{c}:{}],['S-'+s,c?{c}:{}]],date=(x,o={})=>['w-date',at(x,0,{k:.95,...o})],lens=x=>['w-lens',at(x,0,{k:.92})],eye=(e,x,y,k,h,o={})=>[e,at(x,y,{k,h,...o})];
return [
 {id:'sub',n:'Submariner',l:['p-lac','t-sport','h-sport','b-sub',date(103),lens(103),['l-crown',at(0,-76,{k:.6})],['l-rolex',at(0,-54,{k:.66})],...Ha('sub')]},
 {id:'gmt',n:'GMT',l:['p-lac','t-sport','h-sport','b-gmt',date(103),lens(103),['l-crown',at(0,-76,{k:.6})],['l-rolex',at(0,-54,{k:.66})],'G-gmt',...Ha('sub')]},
 {id:'dayt',n:'Daytona',ch:1,l:[['p-lac',{c:['#f1f1ee']}],['t-chr',{c:['#15171a']}],'h-chr','b-dayt',eye('d-ring-S',0,72,.98,'s-dayt'),eye('d-ring-Z',-72,0,.98,'s-dayt'),eye('d-ring-Q',72,0,.98,'s-dayt'),['l-crown',at(0,-98,{k:.6,c:['gold']})],...Ha('dayt')]},
 {id:'dj',n:'Datejust',l:[['p-sun',{c:['#1d4f86/#0a2444']}],'t-thin','h-bar','b-flu',date(118),lens(118),['l-crown',at(0,-94,{k:.72})],['l-rolex',at(0,-68,{k:.8})],...Ha('dj')]},
 {id:'dd',n:'Day-Date',l:[['p-sun',{c:['#d9ae5c/#a9782c']}],['t-thin',{c:['#3a2a10']}],'h-fac',['b-flu',{c:['gold']}],date(118,{c:['gold']}),lens(118),['w-dow',at(0,-126,{k:1.05,c:['gold']})],['l-crown',at(0,-92,{k:.62,c:['gold']})],...Ha('dd','dj',['gold'])]},
 {id:'exp',n:'Explorer',l:['p-lac','t-bold','h-exp','b-rnd',['l-crown',at(0,-101,{k:.74})],['l-rolex',at(0,-75,{k:.78})],...Ha('exp','sub')]},
 {id:'op',n:'Oyster',l:[['p-lac',{c:['#8ed6cf']}],['t-bold',{c:['#1c3a3a']}],'h-op','b-rnd',['l-crown',at(0,-100,{k:.74})],...Ha('dj')]},
 {id:'land',n:'Land-Dweller',l:['p-hex',['t-thin',{c:['#15171a']}],'h-land','b-flu',date(118),lens(118),['l-crown',at(0,-88,{k:.7})],...Ha('land')]},
 {id:'smp',n:'Seamaster',l:['p-wave','h-smp','b-smp',['w-round',at(0,104,{k:.95})],['l-osign',at(0,-80,{k:.72})],['l-omega',at(0,-57,{k:.7})],...Ha('smp')]},
 {id:'moon',n:'Speedmaster',ch:1,l:['p-mat','t-fine','h-moon','b-speed',eye('d-eye-S',-76,0,.96,'s-moon'),eye('d-eye-Q',76,0,.96,'s-moon'),eye('d-eye-Z',0,76,.96,'s-moon'),['l-osign',at(0,-104,{k:.8,c:['white']})],['l-omega',at(0,-80,{k:.72})],...Ha('moon')]},
 {id:'aqua',n:'Aqua Terra',l:['p-teak','t-num','h-aqua','b-aqua',['w-date',at(0,128,{k:.7})],['l-osign',at(0,-88,{k:.95})],['l-omega',at(0,-60,{k:.8})],...Ha('aqua')]},
 {id:'ro',n:'Royal Oak',l:['p-tap','h-ro','b-ro',['w-slim',at(126,0,{k:.95})],['l-ap',at(0,-90,{k:.85})],...Ha('ro')]},
 {id:'naut',n:'Nautilus',l:['p-band','t-dot','h-naut','b-naut',['w-slim',at(116,0,{k:1})],['l-pp',at(0,-62,{k:.8})],...Ha('naut')]},
 {id:'aqn',n:'Aquanaut',l:['p-grid','h-aqn','b-aqn',['w-slim',at(112,0,{k:.95})],['l-pp',at(0,-60,{k:.78})],...Ha('naut')]},
 {id:'perp',n:'Calatrava',l:[['p-silk',{c:['#d0a78a/#b98c6f']}],['t-bead',{c:['white']}],['h-perp',{c:['#17120e']}],'b-perp',['d-date',at(0,84,{k:.86,h:'s-perp',c:['#c69c7f/#b98c6f']})],['l-pp',at(0,-74,{k:.9,c:['dark']})],...Ha('perp')]},
 {id:'por',n:'Portugieser',ch:1,l:[['p-lac',{c:['#f2f2ee']}],'h-por','b-por',eye('d-snail-Q',0,-84,.94,'s-por'),eye('d-snail-S',0,84,.94,'s-por'),['l-iwc',at(94,0,{k:.72,c:['blue']})],...Ha('por')]},
 {id:'pil',n:'Pilot',l:['p-mat','h-pil','b-pil',['w-slim',at(118,0,{k:1})],['l-iwc',at(0,-74,{k:.8})],...Ha('pil')]},
 {id:'nav',n:'Navitimer',ch:1,l:['p-lac','h-nav','b-nav',eye('d-soft-S',-84,0,1.02,'s-nav'),eye('d-soft-Q',84,0,1.02,'s-nav'),eye('d-soft-Z',0,84,1.02,'s-nav'),['l-wings',at(0,-92,{k:.95,c:['gold']})],...Ha('nav')]},
 {id:'bal',n:'Ballon Bleu',l:['p-gui',['t-chem',{c:['#15171a']}],'h-bal','b-bal',['w-slim',at(96,0,{k:.95})],['l-cart',at(0,-56,{k:.6,c:['dark']})],...Ha('bal')]},
 {id:'pan',n:'Luminor',l:['p-mat','h-pan','b-pan',eye('d-luma',-84,0,.86,'s-pan'),['l-pan',at(0,-60,{k:.9})],['H-pan'],['M-pan']]},
 {id:'pat',n:'Patrimony',l:['p-silk',['t-bead',{c:['rose']}],'h-pat','b-pat',['l-cross',at(0,-104,{k:.72,c:['rose']})],['l-vc',at(0,-76,{k:.8,c:['rose']})],['H-pat'],['M-pat']]},
 {id:'ov',n:'Overseas',l:[['p-sun',{c:['#17479a/#081f52']}],'t-wide','h-ov','b-ov',['w-slim',at(114,0,{k:.95})],['l-cross',at(0,-90,{k:.62})],...Ha('ov')]},
 {id:'kray',n:'Krayon',l:['p-lin','h-kray','b-kray',['l-kray',at(0,62,{k:.8})],['H-kray'],['M-kray']]},
 {id:'div',n:'Rega Diver',l:['p-step','t-wide','h-div','b-div',['l-rega',at(0,-70,{k:.8})],'G-div',...Ha('div')]}
].filter(k=>k.l.every(x=>SHOP.D[Array.isArray(x)?x[0]:x]))})();
const kitOf=k=>({v:1,g:'blue',l:k.l.map(x=>{const [e,o={}]=Array.isArray(x)?x:[x];return wlay(e,JSON.parse(JSON.stringify(o)))})});
// A combination nobody asked for, but one that holds: a metal, a dial and an ink that go together, and pieces that were made for each other's size.
const SURPRISE=(rnd=Math.random)=>{const one=l=>l[rnd()*l.length|0],D=SHOP.D,has=l=>l.filter(i=>D[i]),
 [pl,m,ink,acc]=one([['#0f3f8f','white','#eef0ee','#f2a516'],['#0b4a2c','gold','#f3e6c0','gold'],['#0b0c0e','steel','#eef0ee','#e2542b'],['#7d1020','rose','#f6dfd6','rose'],['#f1efe8','blue','#15171a','#123f8c'],['#efe3c4','rose','#3b2616','#7a4b2a'],['#8ed6cf','steel','#17383a','#e2542b'],['#3c2a20','rose','#f1ddbb','gold'],['#33373d','platinum','#eef0ee','#8ed6cf'],['#d0a78a','dark','#17120e','#17120e'],['#0f6f6c','gold','#f3e6c0','gold'],['#5a3a9a','white','#f4f0fa','#e58fb0'],['#c9ccd0','blue','#15171a','#c4152f'],['#0a1c46','rose','#f3ddcf','rose']]);
 const l=[],put=(e,o={})=>D[e]&&l.push(wlay(e,o)),kind=(e,by)=>D[e].p.map(p=>by[p[0]]||null),w={v:1,g:one(['blue','blue','green','orange']),l},dark=lumOf(pl)<140;
 const p=one(has(['p-sun','p-sun','p-lac','p-mat','p-silk','p-wave','p-teak','p-tap','p-band','p-gui','p-step','p-lin','p-ring']));put(p,{c:kind(p,{s:pl,p:pl})});
 const b=one(has(['b-rnd','b-flu','b-aqua','b-ro','b-naut','b-perp','b-pil','b-kray','b-pat','b-ov','b-lan','b-smp','b-sub','b-div','b-speed','b-dayt','b-exp2']));put(b,{c:kind(b,{m:m==='blue'||m==='dark'?'steel':m,p:null})});
 const h=one(has(['h-bar','h-op','h-moon','h-aqua','h-ro','h-naut','h-perp','h-kray','h-ov','h-smp','h-chr','h-dots','h-exp','h-land','h-pil','h-aqn','h-pan','h-lan','h-sport']));put(h,{c:kind(h,{m,i:ink,p:ink,l:dark?null:'#efe3c4'})});const t=one(has(['t-thin','t-sport','t-bold','t-dot','t-cal','t-chr','t-wide']));if(rnd()<.8)put(t,{c:kind(t,{i:ink,p:ink,m})});
 const set=one(['sub','dj','mil','land','smp','moon','ro','naut','perp','por','pil','nav','ov','div','bal'].filter(k=>D['M-'+k]&&D['S-'+k]));for(const q of ['H-','M-'])put(q+set,{c:kind(q+set,{m,p:ink,i:ink})});const small=rnd()<.42;
 if(!small)put('S-'+set,{c:kind('S-'+set,{m:acc,p:acc,i:acc})});const R=SHOP.open(w),free=(e,x,y,o)=>{if(!D[e])return;const q=wlay(e,o);q.x=Math.round(x*R);q.y=Math.round(y*R);l.push(q)};
 if(small){const e=one(has(['d-ring-S','d-eye-S','d-snail-S','d-soft-S']));if(e){
  // the small dial is of the dial's own colour, a little deeper; now and then its opposite. Its hand is the hands' metal or the ink
  const opp=rnd()<.25,sp=opp?(dark?'#eceae4':'#15171a'):mix(pl,'#000000',dark?.28:.1),si=opp?(dark?'#15171a':'#eef0ee'):ink,hd=one(has(['s-dayt','s-moon','s-por'])),pc=D[e].p.filter(q=>q[0]==='p').length>1?[sp,mix(sp,dark!==opp?'#ffffff':'#000000',.12)]:[sp];
  free(e,...one([[0,.47],[-.47,0]]),{k:+(.31*R/((D[e].box[2]-D[e].box[0])/2-3)).toFixed(3),h:hd,hc:kind(hd,opp?{m:null,p:si,i:si}:{m,p:si,i:si}),c:D[e].p.map(q=>q[0]==='p'?pc.shift():q[0]==='s'?sp:q[0]==='i'?si:null)})}}
 if(rnd()<.55)free(one(has(['w-date','w-slim','w-round'])),.66,0,{k:+(R/185).toFixed(3),c:null});free('l-rega',0,-.45,{k:+(R/190).toFixed(3),c:[dark?(m==='blue'?'white':m):'dark']});for(const q of l)for(const k of ['c','hc'])if(q[k]===null||q[k]&&!q[k].some(Boolean))delete q[k];return w};
