// Pictures: a person's own photographs on the home screen, one or several that change places.
// face.pics: {v: when it last changed, l: [{i: the name of the file on the phone, w, h, x, y: the point that stays in the middle, z: how much nearer,
//  c: the colours of the picture [deep, pale, bright, second], b: how bright it is, 0-255}], e: minutes until the next one (0: only by a touch),
//  s: the turn in which the list was made, t: words to write on it}
// A picture is an ink: {pic: which one, counted from the one that is on now, x,y,w,h: the box it fills}, so a circle, a flower or the digits of the
// hour can be made of it. widget/Photos.kt reads the same. Without pictures the samples of photos/ stand there, in the studio only.
const PHS=[{i:'s1',w:1201,h:900,x:0.5,y:0.46,c:['#032536','#e6f0f7','#49bdfb','#ada7ee'],b:142},{i:'s2',w:1152,h:900,x:0.5,y:0.46,c:['#331726','#f6ebf0','#f587c3','#9cadf1'],b:78},{i:'s3',w:1350,h:900,x:0.66,y:0.62,c:['#06262c','#e4f1f4','#4fc3d7','#d99cba'],b:183},{i:'s4',w:1350,h:900,x:0.55,y:0.5,c:['#36180f','#f7ece8','#fa906e','#d89dbc'],b:71},{i:'s5',w:1350,h:900,x:0.3,y:0.62,c:['#2e1e01','#f4eee4','#dfa639','#84bbc9'],b:218},{i:'s6',w:1350,h:900,x:0.5,y:0.5,c:['#35180f','#f7ece8','#f79271','#c2a3d9'],b:94}];
const PIC={q:{},on:0,from:0,im:{},cv:new Map(),
 blank:q=>!(q&&q.l&&q.l.length),
 get l(){return this.blank(this.q)?this.samples():this.q.l},
 // every design begins with the sample that shows it best
 samples(){const n=this.from;return [...PHS.slice(n),...PHS.slice(0,n)]},
 at(k=0){const l=this.l,n=l.length;return l[((this.on+k)%n+n)%n]},
 url(i,small){return /^[as]\d$/.test(i)?`photos/${i}.webp`:'/photo/'+i+(small?'.s':'')},
 // the turn a moment belongs to: every so many minutes of the clock on the wall
 turn(e,D=new Date()){return e?Math.floor((Date.UTC(D.getFullYear(),D.getMonth(),D.getDate(),D.getHours(),D.getMinutes())/6e4)/e):0},
 /* ---- a picture in a box: it covers all of it, and the point that matters comes as near to the middle as it can ---- */
 lay(q,x,y,w,h){const s=Math.max(w/q.w,h/q.h)*(q.z||1),W=q.w*s,H=q.h*s,put=(a,b,f)=>Math.min(0,Math.max(a-b,a/2-f*b));return [x+put(w,W,q.x),y+put(h,H,q.y),W,H]},
 box(p,e){return ['x','y','w','h'].map(k=>ex(p[k],e))},
 // who: the photograph of a person of the widget (fold.js), not one of a list
 one(p,e){return p.song?SONG.cover:p.who!==undefined?(FOLD.items()[Math.round(ex(p.who,e))]||{}).p:this.at(Math.round(ex(p.pic,e)))},
 fill(el,p,e){const q=this.one(p,e);return q?this.lie(el,q,this.box(p,e)):''},
 lie(el,q,b){const [x,y,w,h]=this.lay(q,...b),i=uid();return `<clipPath id="${i}">${el}</clipPath><image data-b="${b.map(F2).join(' ')}" href="${this.url(q.i)}" x="${F2(x)}" y="${F2(y)}" width="${F2(w)}" height="${F2(h)}" preserveAspectRatio="none" clip-path="url(#${i})"/>`},
 // the mean colour of every place on a grid over the box
 cells(q,w,h,n,m){const im=this.im[q.i];if(!im){this.load(q.i).then(()=>this.again());return null}const k=[q.i,q.x,q.y,q.z,F2(w/h),n,m].join();const had=this.cv.get(k);if(had)return had;const s=8,c=Object.assign(document.createElement('canvas'),{width:n*s,height:m*s}),g=c.getContext('2d',{willReadFrequently:true}),r=this.lay(q,0,0,w,h),a=n*s/w,b=m*s/h;g.drawImage(im,r[0]*a,r[1]*b,r[2]*a,r[3]*b);
  const d=g.getImageData(0,0,n*s,m*s).data,o=[];for(let j=0;j<m;j++)for(let i=0;i<n;i++){const t=[0,0,0];for(let v=0;v<s;v++)for(let u=0;u<s;u++){const p=((j*s+v)*n*s+i*s+u)*4;t[0]+=d[p];t[1]+=d[p+1];t[2]+=d[p+2]}o.push(t.map(v=>v/s/s))}if(this.cv.size>24)this.cv.clear();this.cv.set(k,o);return o},
 // how large the dot of each place is, 0 to 1, with the darkest places of the picture at 0 and the brightest at 1
 level(o,neg){const l=o.map(t=>t[0]*.3+t[1]*.59+t[2]*.11),s=[...l].sort((a,b)=>a-b),lo=s[Math.floor(s.length*.04)],hi=Math.max(lo+30,s[Math.floor(s.length*.96)]);return l.map(v=>{const t=Math.min(1,Math.max(0,(v-lo)/(hi-lo)));return Math.round((neg?1-t:t)*12)/12})},
 load(i){return this.im[i]?Promise.resolve():(this.wait=this.wait||{})[i]||(this.wait[i]=new Promise(r=>{const im=new Image();im.onload=()=>{this.im[i]=im;r()};im.onerror=()=>r();im.src=this.url(i)}).then(()=>{delete this.wait[i]}))},
 // before a still picture is made of a design that has to look into its photographs
 async stir(f){if(!f||!BY[f.d])return;if(BY[f.d].song){await this.load(SONGS[BY[f.d].song-1].p.i);return}if(!BY[f.d].pics)return;const q=f.pics||{};this.from=BY[f.d].first;await Promise.all((this.blank(q)?this.samples():q.l).slice(0,4).map(p=>this.load(p.i)))},
 again(){const L=typeof DECK!=='undefined'&&DECK.live;if(L&&L.f&&(BY[L.f.d].pics||BY[L.f.d].fold||BY[L.f.d].song)&&L.el.isConnected)L.paint(null,L.asleep?0:1)},
 /* ---- the colours a picture brings ---- */
 ok(r,g,b){const f=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,R=f(r),G=f(g),B=f(b),l=Math.cbrt(.4122214708*R+.5363325363*G+.0514459929*B),m=Math.cbrt(.2119034982*R+.6806995451*G+.1073969566*B),s=Math.cbrt(.0883024619*R+.2817188376*G+.6299787005*B);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]},
 hex(L,C,h){for(;;C*=.92){const a=C*Math.cos(h),b=C*Math.sin(h),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3,v=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
  if(C<.002||v.every(x=>x>-.002&&x<1.002))return '#'+v.map(x=>Math.round(255*Math.min(1,Math.max(0,x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055))).toString(16).padStart(2,'0')).join('')}},
 // the two hues the eye meets first, how strong each is and how bright the whole. grey: a picture without colour. widget/Tones.kt sees the same
 hues(im){const n=48,c=Object.assign(document.createElement('canvas'),{width:n,height:n}),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,n,n);const d=g.getImageData(0,0,n,n).data,H=Array.from({length:36},()=>[0,0,0,0]);let lum=0,all=0;
  for(let i=0;i<d.length;i+=4){lum+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;const [L,a,b]=this.ok(d[i],d[i+1],d[i+2]),C=Math.hypot(a,b),t=(Math.atan2(b,a)/Math.PI*18+36)%36|0,w=C*C*(L>.12&&L<.97?1:.2);all+=C;const q=H[t];q[0]+=w;q[1]+=a*w;q[2]+=b*w;q[3]+=C*w}
  const m=lum/n/n,near=(i,k)=>[-1,0,1].reduce((s,o)=>s+H[(i+o+36)%36][k],0),sc=H.map((_,i)=>near(i,0)),p=sc.indexOf(Math.max(...sc)),hue=i=>Math.atan2(near(i,2),near(i,1)),chroma=i=>near(i,3)/(near(i,0)||1);if(all/n/n<.012)return {grey:1,m};
  let q=-1;sc.forEach((v,i)=>{const far=Math.min((i-p+36)%36,(p-i+36)%36);if(far>=5&&v>sc[p]*.04&&(q<0||v>sc[q]))q=i});const h=hue(p);return {h,h2:q<0?h+.9:hue(q),C:chroma(p),C2:q<0?0:chroma(q),two:q>=0,m}},
 // as four colours: deep, pale, bright, second. A picture without colour gives warm greys
 tones(im){const {grey,h,h2,C,C2,two,m}=this.hues(im),b=Math.round(m);if(grey)return {c:['#1d1b19','#f3f1ed','#dcd3c4','#a9a297'],b};
  return {c:[this.hex(.25,Math.min(.05,.02+C*.3),h),this.hex(.95,.014,h),this.hex(.76,Math.min(.15,.07+C*.6),h),this.hex(.76,two?Math.min(.13,.05+C2*.6):.1,h2)],b}},
 // a set of colours that asks for it takes them from the picture that is on: 1 on its deep colour, 2 on its pale one
 dress(C){if(!C.of)return C;const [d,p,a,b]=this.at().c;return C.of===1?{...C,bg:d,ink:p,a,b}:{...C,bg:p,ink:d,a:mix(a,d,.34),b:mix(b,d,.3)}},
 // what the phone keeps for each picture: the colours stand in the numbers of a design, so it is drawn once for every one of them
 sets(f){const a=BY[f.d],was=this.on;this.q=f.pics||{};this.from=a.first;const l=this.l.map((_,i)=>{this.on=i;return a.x(palOf(f))[0].n()});this.on=was;const J=l.map(x=>JSON.stringify(x));return J.every(x=>x===J[0])?l[0]:l.map((n,i)=>I_('pix=='+i,n))},
 tree(f,C){const q=f.pics||{};this.from=BY[f.d].first;const l=this.blank(q)?this.samples():q.l;return {v:q.v||0,e:q.e??60,s:q.s||0,t:q.t||'',bg:C.bg,ink:C.ink,rtl:hb(),l:l.map(({i,w,h,x,y,z})=>({i,w,h,x,y,...z>1?{z}:{}}))}},
 // words written on it; until there are any, the day or the date
 text(k,h){return this.q.t||homeText(k||'dm',h)}};
Object.assign(EXV,{pix:()=>PIC.on,pno:()=>PIC.l.length});

// a photograph as a grid of dots: n across, as many down as there is room for. neg: the dark places grow. own: every dot in the colour of its place
NODE.vh=(n,e={})=>{const [x,y,w,h]=PIC.box(n,e),c=Math.max(2,Math.round(ex(n.n,e))),s=w/c,m=Math.max(1,Math.floor(h/s+.01)),q=PIC.one(n,e),o=q&&PIC.cells(q,w,m*s,c,m);if(!o)return '';const y0=y+(h-m*s)/2,L=PIC.level(o,n.neg),at=i=>[F2(x+(i%c+.5)*s),F2(y0+((i/c|0)+.5)*s)];
 if(n.own)return o.map((t,i)=>{const [X,Y]=at(i);return `<circle cx="${X}" cy="${Y}" r="${F2(s*(.24+.22*L[i]))}" fill="rgb(${t.map(Math.round)})"/>`}).join('');
 const by={};L.forEach((v,i)=>{(by[v]=by[v]||[]).push('M'+at(i).join(' ')+'h.01')});return `<g fill="none" stroke="${VEC.ink(n.c,e)[0]}" stroke-linecap="round">${Object.entries(by).map(([v,l])=>`<path d="${l.join('')}" stroke-width="${F2(2*s*(.07+.41*v))}"/>`).join('')}</g>`};

/* ---------- the designs ---------- */
const PHP=[['Photo',{bg:'#10222b',ink:'#eef4f6',a:'#4ac0de',b:'#e0a487',of:1}],['Milk',{bg:'#eef4f6',ink:'#10222b',a:'#2b8ca6',b:'#b0705a',of:2}],['White',{bg:'#ffffff',ink:'#14151a',a:'#ff5a2a',b:'#2f74ff'}],['Black',{bg:'#0b0b0d',ink:'#ffffff',a:'#ffb42c',b:'#ff5a6e'}]];
// k: which picture, from the one that is on
const PH=(k=0,x=0,y=0,w='W',h='H')=>({pic:k,x,y,w,h});
const photo=(id,n,shapes,x,o={})=>{const h=fam(id,n,shapes,PHP,(C,sh,q)=>{const c={...C,mute:mix(C.bg,C.ink,.62),on:k=>lumOf(k)>132?'#14151a':'#ffffff'};return x(c,sh,q)},{rn:{bg:'רקע',ink:'כתב',a:'גוון שני',b:'גוון שלישי'},z:()=>[['pic','התמונה','NEXT']],pics:1,...o});h.pics=1;h.cap=o.cap;h.first=o.first||0;return h};
const SHOW=(...l)=>['show','מה כתוב עליה',l.map(k=>[k,{time:'שעה',date:'תאריך',off:'כלום'}[k]])];
// the colour of the ground rises over the picture so that words can be read on it, more of it over a bright one
const veil=(c,x,y,w,h,line)=>{const b=PIC.at().b/255;return R_(x,y,w,h,0,{l:line,c:[[0,c+'00'],[.4,c+hexA(.42+b*.28)],[1,c+hexA(.8+b*.16)]]})},hexA=v=>Math.round(v*255).toString(16).padStart(2,'0');
// a tile of an album: a photograph, or a flat colour as long as there are not enough of them
const tile_=(k,x,y,w,h,r,flat)=>I_('pno>'+k,[R_(x,y,w,h,r,PH(k,x,y,w,h))],[R_(x,y,w,h,r,flat)]);
// round petals side by side: n of them, R to the end of one, q how large a petal is against its distance from the middle
const scallop=(n,R,q)=>{const D=R/(1+q),m=n*12,P=Array.from({length:m},(_,i)=>{const t=((i%12)-(i%12>6?12:0))/12*2*Math.PI/n,k=D*Math.cos(t)+Math.sqrt(Math.max(0,(q*D)**2-(D*Math.sin(t))**2)),v=i/m*2*Math.PI;return [Math.sin(v)*k,-Math.cos(v)*k]}),at=i=>P[(i+m)%m];return `M${P[0].map(F2).join(' ')}`+P.map((b,i)=>{const p=at(i-1),c=at(i+1),d=at(i+2);return `C${[b[0]+(c[0]-p[0])/6,b[1]+(c[1]-p[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1]].map(F2).join(' ')}`}).join('')+'Z'};
const CUTS_={flower:R=>scallop(6,R,.64),clover:R=>scallop(4,R,.86),star:R=>bloom(12,R/1.07,.07),pebble:R=>bloom(3,R/1.09,.09)},PAIR={flower:'clover',clover:'flower',star:'pebble',pebble:'star'};
const blob=(k,n,x,y,R,flat)=>{const d=CUTS_[n](R),t=f=>[P_(d,x,y,1,f)];return I_('pno>'+k,t(PH(k,`${x}-${R}`,`${y}-${R}`,2*R,2*R)),t(flat))};
const timeZones=(...l)=>(sh,o)=>o.show==='off'||!l[0][sh]?[['pic','התמונה','NEXT']]:[['pic','התמונה','NEXT'],[o.show==='date'?'date':'time',o.show==='date'?'התאריך':'השעה',o.show==='date'?'CALENDAR':'ALARM',...l[0][sh]]];
FAMS.push(
photo('cpho','Window',['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const pic=R_(0,0,'W','H',0,PH()),date=q.show==='date';if(q.show==='off'||sh==='mini')return [pic];
 if(sh==='strip'){const w='W*.72';return [pic,veil(c.bg,SB(0,w),0,w,'H',[E_('W*.28'),0,S_(0),0]),...date?[T_('{wd}',S_(46),'H/2-24',58,'geist6',c.ink,{fh:'heebo7',w:'W*.55'}),T_('{dm}',S_(46),'H/2+38',38,'geist5',c.ink,{fh:'heebo5',w:'W*.55'})]:[T_('{time}',S_(46),'H/2+3',118,'geist6',c.ink,{w:'W*.55'})]]}
 const [z,d,p,h]={square:[116,34,40,'H*.62'],wide:[150,38,46,'H*.7'],tall:[140,38,44,'H*.4'],big:[232,58,64,'H*.52']}[sh];
 return [pic,veil(c.bg,0,`H-${h}`,'W',h,[0,`H-${h}`,0,'H']),...date?[T_('{wd}',S_(p),`H-${p+d*1.9}`,z*.62,'geist6',c.ink,{fh:'heebo7',w:`W-${2*p}`}),T_('{dm}',S_(p),`H-${p+d*.35}`,d*1.1,'geist5',c.ink,{fh:'heebo5',w:`W-${2*p}`})]:[T_('{time}',S_(p-3),`H-${p+d*1.5+z*.36}`,z,'geist6',c.ink,{ls:-.03,w:`W-${2*p}`}),T_('{wd}, {dm}',S_(p),`H-${p+d*.35}`,d,'geist5',c.ink,{fh:'heebo5',w:`W-${2*p}`})]]},
 {fam:'clean',look:'wide',first:5,opt:[SHOW('time','date','off')],z:timeZones({square:[0,'H-190','W',190],wide:[0,'H-210','W',210],strip:[0,0,'W*.6','H'],tall:[0,'H-230','W',230],big:[0,'H-370','W',370]})}),
photo('phol','Keyhole',['wide','square','strip','mini','tall','big'],(c,sh)=>{
 // the picture is seen through the digits. Where it is as bright as the ground, a shade of the ink keeps the digits apart from it
 const L=PIC.at().b,g=lumOf(c.bg),o=lumOf(c.ink),need=Math.min(.55,Math.max(0,(112-Math.abs(L-g))/Math.max(40,Math.abs(o-L)))),say=(t,x,y,w,h,k={})=>[W_(t,x,y,w,h,PH(),{...k}),...need>.03?[W_(t,x,y,w,h,c.ink,{...k,a:+need.toFixed(2)})]:[]],base=B_(0,0,'W','H',c.bg);
 if(sh==='strip')return [base,...say('{h2d}:{m2d}',34,26,'W-68','H-52',{al:'c',lo:.6})];if(sh==='wide'){const p=30;return [base,...say('{h2d}',p,p,`W/2-${p+10}`,`H-${2*p}`,{lo:.6}),...say('{m2d}','W/2+10',p,`W/2-${p+10}`,`H-${2*p}`,{lo:.6})]}
 const p=sh==='mini'?20:sh==='big'?54:30,q=sh==='mini'?10:sh==='big'?30:18;return [base,...say('{h2d}',p,p,`W-${2*p}`,`H/2-${p+q/2}`,{lo:.55}),...say('{m2d}',p,`H/2+${q/2}`,`W-${2*p}`,`H/2-${p+q/2}`,{lo:.55})]},
 {fam:'poster',look:'square',z:()=>[['time','השעה','NEXT']]}),
photo('phcut','Cut-out',['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const n=q.cut,m=PAIR[n],tag=(x,y,w,h,r,z)=>q.show==='off'?[]:[pill(x,y,w,h,r,c.a,[T_(q.show==='time'?'{time}':'{wd} {n}',0,2,z,'flex7',c.on(c.a),{fh:'rubik6',al:'c',w:w-44})])];
 if(sh==='mini')return [blob(0,n,'W/2','H/2',103,c.a)];
 if(sh==='strip')return [R_(SB(110,'W-114'),16,'W-114','H-32',89,PH(1,0,0,'W','H')),I_('pno<2',[R_(SB(110,'W-114'),16,'W-114','H-32',89,c.b)]),blob(0,n,S_(108),'H/2',104,c.a),...tag(E_(176),'H/2',270,92,-3,42)];
 if(sh==='wide')return [blob(1,m,'W/2+212','H/2',216,c.b),blob(0,n,'W/2-212','H/2',219,c.a),...tag('W/2','H-70',310,96,-4,46)];
 if(sh==='tall')return [blob(1,m,'W/2','H*.75',219,c.b),blob(0,n,'W/2','H*.25',221,c.a),...tag('W/2','H/2',300,96,-5,46)];
 return [blob(0,n,'W/2','H/2',sh==='big'?444:222,c.a),...sh==='big'?tag('W/2','H-96',470,144,-4,70):tag('W/2','H-52',268,84,-4,40)]},
 {fam:'shapes',bare:1,look:'square',first:1,opt:[['cut','צורה',[['flower','פרח'],['clover','תלתן'],['star','שמש'],['pebble','חלוק']]],SHOW('date','time','off')]}),
photo('phben','Bento',['wide','square','strip','tall','big'],(c,sh)=>{const G=sh==='big'?22:16,r=sh==='big'?64:52,day=(x,y,w,h,z,s)=>[R_(x,y,w,h,r,c.bg),T_('{wd}',`${x}+(${w})/2`,`${y}+(${h})*.24`,s,'geist6',c.a,{fh:'heebo7',al:'c',w:`${w}-30`}),T_('{n}',`${x}+(${w})/2`,`${y}+(${h})*.62`,z,'geist6',c.ink,{al:'c',ls:-.04})];
 // a tile of the grid, from the side where reading begins
 const at=(k,x,y,w,h,flat)=>tile_(k,SB(x,w),y,w,h,r,flat);
 if(sh==='wide'){const a='(W*.44)',b=`((W-${a}-${2*G})/2)`,h=`((H-${G})/2)`,x1=`(${a}+${G})`,x2=`(${a}+${b}+${2*G})`,y2=`(${h}+${G})`;return [at(0,0,0,a,'H',c.a),at(1,x1,0,b,h,c.b),at(2,x1,y2,b,h,c.a),...day(SB(x2,b),0,b,h,112,34),at(3,x2,y2,b,h,c.b)]}
 if(sh==='strip'){const b=`((W-${3*G})/5)`;return [at(0,0,0,`${b}*2`,'H',c.a),at(1,`${b}*2+${G}`,0,b,'H',c.b),...day(SB(`${b}*3+${2*G}`,b),0,b,'H',104,32),at(2,`${b}*4+${3*G}`,0,b,'H',c.b)]}
 const w=`((W-${G})/2)`,X=`(${w}+${G})`;
 if(sh==='tall'){const h='(H*.5)',y=`(${h}+${G})`,b=`((H-${h}-${2*G})/2)`,y3=`(${h}+${b}+${2*G})`;return [at(0,0,0,'W',h,c.a),at(1,0,y,w,b,c.b),...day(SB(X,w),y,w,b,104,32),at(2,0,y3,'W',b,c.a)]}
 if(sh==='big'){const u=`((W-${2*G})/3)`,v=`((H-${2*G})/3)`,x2=`(${u}*2+${2*G})`,y2=`(${v}*2+${2*G})`;return [at(0,0,0,`${u}*2+${G}`,`${v}*2+${G}`,c.a),at(1,x2,0,u,v,c.b),...day(SB(x2,u),`(${v}+${G})`,u,v,150,46),at(2,0,y2,u,v,c.b),at(3,`(${u}+${G})`,y2,`${u}*2+${G}`,v,c.a)]}
 const h=`((H-${G})/2)`,Y=`(${h}+${G})`;return [at(0,0,0,w,h,c.a),at(1,X,0,w,h,c.b),at(2,0,Y,w,h,c.b),...day(SB(X,w),Y,w,h,108,33)]},{fam:'clean',bare:1,look:'wide',first:3}),
photo('phcov','Cover',['wide','square','strip','tall','big'],(c,sh)=>{const word=(x,y,w,h,o)=>W_('{cap:wd}',x,y,w,h,c.ink,o);
 if(sh==='strip')return [B_(0,0,'W','H',c.bg),B_(SB(0,'W*.3'),0,'W*.3','H',PH(0,SB(0,'W*.3'),0,'W*.3','H')),word(SB('W*.3+30','W*.7-62'),34,'W*.7-62','H-68')];
 if(sh==='wide')return [B_(0,0,'W','H',c.bg),B_(SB(0,'W*.5'),0,'W*.5','H',PH(0,SB(0,'W*.5'),0,'W*.5','H')),word(SB('W*.5+34','W*.5-68'),36,'W*.5-68','H-150',{lines:3,gap:14}),B_(SB('W*.5+34','W*.5-68'),'H-94','W*.5-68',8,c.a),T_('{dm}',S_('W*.5+34'),'H-46',46,'anton',c.ink,{fh:'karantina7',w:'W*.5-68'})];
 const [p,h,z]={square:[28,'(H*.46)',36],tall:[32,'(H*.36)',46],big:[52,'(H*.44)',70]}[sh],y=`(H-${h})`;
 return [B_(0,0,'W',y+'+1',PH(0,0,0,'W',y+'+1')),B_(0,y,'W',h,c.bg),B_(0,y,'W',sh==='big'?14:9,c.a),word(p,`${y}+${p+4}`,`W-${2*p}`,`${h}-${p*2+z*1.35}`,{lines:sh==='square'?1:2,gap:sh==='big'?20:12}),T_('{dm}',S_(p+2),`H-${p*.7+z*.45}`,z,'anton',c.a,{fh:'karantina7',w:`W-${2*p}`})]},{fam:'poster',look:'square',first:4,cap:'היום בשבוע'}),
photo('phpri','Prints',['square','wide','tall','big'],(c,sh)=>{
 // white-edged prints lie across each other; what is written stands on a slip under them
 const print=(k,x,y,w,h,rot,e,r)=>G_(x,y,[R_(-w/2,-h/2+6,w,h,r,'#00000026'),R_(-w/2,-h/2,w,h,r,'#ffffff'),R_(-w/2+e,-h/2+e,w-2*e,h-2*e,r-e*.55,PH(k,-w/2+e,-h/2+e,w-2*e,h-2*e))],{rot}),more=(k,...a)=>I_('pno>'+k,[print(k,...a)]),slip=(x,y,w,h,rot,z)=>pill(x,y,w,h,rot,c.a,[T_('{cap:dm}',0,2,z,'flex7',c.on(c.a),{fh:'rubik6',al:'c',w:w-52})]);
 if(sh==='wide')return [more(2,'W/2+262','H/2-8',270,344,9,14,30),more(1,'W/2-262','H/2-8',270,344,-8,14,30),print(0,'W/2','H/2-14',340,366,1.5,16,34),slip('W/2+10','H-50',340,78,-3,38)];
 if(sh==='tall')return [more(1,'W/2+16','H*.71',356,400,6,16,34),print(0,'W/2-8','H*.27',372,430,-5,17,36),slip('W/2','H-58',330,84,-3,40)];
 const s=sh==='big'?2:1;return [more(1,`W/2+${34*s}`,`H/2-${14*s}`,292*s,322*s,8,13*s,30*s),print(0,`W/2-${18*s}`,`H/2-${20*s}`,300*s,330*s,-5,14*s,32*s),slip('W/2',`H-${46*s}`,290*s,74*s,-3,35*s)]},{fam:'shapes',bare:1,look:'square',cap:'התאריך'}),
photo('phdot','Halftone',['square','wide','strip','mini','tall','big'],(c,sh,q)=>{const neg=lumOf(c.bg)>128?1:undefined,dots=(x,y,w,h,n)=>({k:'vh',pic:0,x,y,w,h,n,...q.dots==='own'?{own:1}:{c:c.ink},...neg?{neg}:{}}),g=R_(0,0,'W','H',0,c.bg),none=q.show==='off',big=q.show==='date'?'{n}':'{time}',small=q.show==='date'?'{mon}':'{wd} {n}';
 if(sh==='mini')return [g,dots(12,12,'W-24','H-24','(W-24)/9')];
 if(sh==='strip')return none?[g,dots(20,18,'W-40','H-36','(W-40)/11')]:[g,dots(EB(20,'W*.6-20'),18,'W*.6-20','H-36','(W*.6-20)/11'),D_(big,S_(40),'H/2-18',104,c.ink,{w:'W*.4-72'}),T_(small,S_(44),'H/2+56',33,'rubik6',c.a,{w:'W*.4-66'})];
 if(sh==='wide')return none?[g,dots(24,24,'W-48','H-48','(W-48)/14')]:[g,dots(EB(24,'W*.6-24'),24,'W*.6-24','H-48','(W*.6-24)/14'),D_(big,S_(40),'H/2-20',168,c.ink,{w:'W*.4-78'}),T_(small,S_(46),'H/2+76',40,'rubik6',c.a,{w:'W*.4-66'})];
 const [p,s,b,z,t]={square:[22,13,112,76,31],tall:[24,14,190,150,38],big:[40,19,230,210,58]}[sh];
 return none?[g,dots(p,p,`W-${2*p}`,`H-${2*p}`,`(W-${2*p})/${s}`)]:[g,dots(p,p,`W-${2*p}`,`H-${p+b}`,`(W-${2*p})/${s}`),D_(big,S_(p+12),`H-${b/2+(sh==='tall'?22:0)}`,z,c.ink,{w:sh==='tall'?`W-${2*p+24}`:'W*.6'}),T_(small,sh==='tall'?S_(p+16):E_(p+16),`H-${sh==='tall'?42:b/2}`,t,'rubik6',c.a,{al:sh==='tall'?'s':'e',w:sh==='tall'?'W-80':sh==='big'?'W*.38-104':'W*.38-20'})]},
 {fam:'dots',look:'wide',first:2,opt:[['dots','צבע הנקודות',[['one','אחד'],['own','של התמונה']]],SHOW('time','date','off')],z:timeZones({square:[0,'H-118','W',118],wide:[0,0,'W*.4','H'],strip:[0,0,'W*.4','H'],tall:[0,'H-190','W',190],big:[0,'H-230','W',230]})})
);
