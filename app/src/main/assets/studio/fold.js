// Folders: a widget that holds apps. The icon of an app is a node of its own (vk), because only the phone has the real one:
// 'full' keeps its colours inside the shape of the family, 'ink' is its bare sign in one colour, 'dots' the sign in a grid of dots.
const CAMERA='<path fill="currentColor" d="M9 3.500h6l1.600 2.500H20a2 2 0 0 1 2 2v10.500a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.400zM12 8.300a4.700 4.700 0 1 0 0 9.400 4.700 4.700 0 0 0 0-9.400zm0 2a2.700 2.700 0 1 1 0 5.400 2.700 2.700 0 0 1 0-5.400z"/>';
// what stands in a folder nobody filled yet, in the studio and in the pictures of the hall
const FSHOW=[['phone','טלפון','Phone','#22b35e'],['message','הודעות','Messages','#2f74ff'],['@','מצלמה','Camera','#ff5a3c'],['music','מוזיקה','Music','#ff3d77'],['map','ניווט','Maps','#ffb21e'],['calendar','יומן','Calendar','#7a5cff'],['wallet','ארנק','Wallet','#14a3a8'],['run','אימון','Training','#ff7a1a'],['globe','דפדפן','Browser','#2a8cff'],['heart','בריאות','Health','#f0386b'],['alarm','שעון','Clock','#3a3f4d'],['bell','תזכורות','Reminders','#d9a400'],['flash','פנס','Torch','#5b6270'],['spark','תמונות','Gallery','#a04bff'],['sun','מזג אוויר','Weather','#39a7ff'],['moon','שינה','Sleep','#4a47c9']];
// what a person can put in a folder besides an app, and the sign each one can carry instead of its first letter
const FGLY={tel:'phone',sms:'message',wa:'message',url:'globe',geo:'map'},FTINT={tel:'#22b35e',sms:'#2f74ff',wa:'#1faa59',url:'#2a8cff',geo:'#ffb21e',app:'#5b6270',act:'#5b6270'};
const HOUSE='<path fill="currentColor" d="M12 3.200L2.800 11.200c-.7.600-.3 1.800.7 1.800H5v6.500A1.500 1.500 0 0 0 6.500 21h3.300v-5.500h4.400V21h3.300a1.500 1.500 0 0 0 1.500-1.500V13h1.500c1 0 1.400-1.200.7-1.800z"/>',CASEG='<path fill="currentColor" d="M9 3.500h6A2 2 0 0 1 17 5.500V7h3a2 2 0 0 1 2 2v9.500a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3V5.500a2 2 0 0 1 2-2zM9.200 5.600V7h5.600V5.600z"/>',
 LOCKG='<path fill="currentColor" d="M12 2.200a4.800 4.800 0 0 1 4.800 4.800v2.500h.7A2 2 0 0 1 19.500 11.500v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h.7V7A4.800 4.800 0 0 1 12 2.200zM9.500 9.500h5V7a2.500 2.500 0 0 0-5 0z"/>';
const FSIGNS={home:HOUSE,work:CASEG,pin:ICONS.r.map[0],heart:ICONS.r.heart[0],spark:ICONS.r.spark[0],globe:ICONS.r.globe[0],phone:ICONS.r.phone[0],message:ICONS.r.message[0]};
// the kinds an app can be of; the phone says which (widget/Apps.kt)
const FKINDS={social:'תקשורת',media:'מוזיקה ווידאו',photo:'צילום',play:'משחקים',way:'דרכים',money:'כסף',shop:'קניות',work:'עבודה',news:'חדשות'};
// face.fold: {n: its name, l: [what is inside], by: 'new' or 'kind:<one of FKINDS>' when it fills itself, not: [what was taken out of that],
//  hours: [{h, l}] another content from that hour on, learn: what is opened most comes first, lock: a finger before it opens}
// Something inside is {t: app tel sms wa url geo act, v: what to open, n: its name, g: a sign of FSIGNS, p: a photograph, as in pics.js}. widget/Folder.kt reads the same.
// d: what the design wants of it. d.kind is 'people' or 'keys' (keys.js); one that has none is a folder of apps
const FOLD={q:{},d:{},apps:null,part:null,pics:{},ver:0,
 id:x=>x.t+':'+x.v,
 get kind(){return this.d.kind},
 name(h){return this.q.n||(this.kind?KINDN[this.kind][h?0:1]:this.q.by&&this.q.by.startsWith('kind:')?FKINDS[this.q.by.slice(5)]:this.q.by==='new'?(h?'חדשות':'New'):h?'כל יום':'Daily')},
 now(q){const l=q.hours;if(!l)return null;if(this.part!==null)return l[this.part]||null;const s=[...l].sort((a,b)=>a.h-b.h);return s.filter(p=>p.h<=HR).pop()||s[s.length-1]},
 app:a=>({t:'app',v:a.p,n:a.n}),
 // what a folder is made of, before anything is drawn. null: nobody knows yet, so the samples stand there
 raw(q){const A=this.apps;if(this.kind==='people')return q.l&&q.l.length?q.l:null;if(this.kind==='keys')return (q.l||KEY.first()).filter(x=>x.t!=='act'||KEY.there(x.v));if(q.by){if(!A)return null;const out=new Set(q.not||[]);return (q.by==='new'?[...A].filter(a=>a.t).sort((a,b)=>b.t-a.t).slice(0,16):A.filter(a=>a.k===q.by.slice(5))).map(this.app).filter(x=>!out.has(this.id(x)))}
  const p=this.now(q);if(p&&p.l&&p.l.length)return p.l;if(q.l)return q.l;return A?A.filter(a=>a.b!==undefined).sort((a,b)=>a.b-b.b).map(this.app):null},
 items(){const q=this.q,mk=(this.kind||'')+shapeOf()+(this.d.one||'');if(this.mk===mk&&this.mq===q&&this.mv===this.ver&&this.mp===this.part&&this.mh===HR)return this.ml;const r=this.raw(q);[this.mk,this.mq,this.mv,this.mp,this.mh]=[mk,q,this.ver,this.part,HR];
  return this.ml=!r&&this.kind==='people'?PEOPLE():r?r.map(x=>({...x,...x.t==='act'?KEY.look(x):{},id:this.id(x),c:x.t==='act'?KEY.of(x.v).c:FTINT[x.t],s:x.g?FSIGNS[x.g]:x.t==='act'?KEY.sign(x.v):undefined,pic:this.pics[this.id(x)]})):FSHOW.map(([g,h,e,c])=>({id:'show:'+e,s:g==='@'?CAMERA:ICONS.r[g][0],n:h,en:e,c}))},
 letter:x=>([...(x.n||'?').trim()][0]||'?').toUpperCase(),
 // the sign of a thing as a canvas of 90 x 90: drawn, a letter, or the ink of the icon of an app
 mask(x,c='#000'){const n=90,k=Object.assign(document.createElement('canvas'),{width:n,height:n}),g=k.getContext('2d',{willReadFrequently:true});g.fillStyle=c;if(x.pic&&x.pic.ink){g.drawImage(x.pic.ink,5,5,80,80);g.globalCompositeOperation='source-in';g.fillRect(0,0,n,n)}
  else if(x.s){g.scale(n/24,n/24);for(const m of x.s.matchAll(/ d="([^"]+)"/g))g.fill(new Path2D(m[1]))}else{g.font=`700 90px ${HF.heebo7.ff}`;g.textAlign='center';const t=this.letter(x),m=g.measureText(t);g.fillText(t,n/2+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,n/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)}return k},
 memo:new Map(),
 keep(k,f){if(!this.memo.has(k)){if(this.memo.size>400)this.memo.clear();this.memo.set(k,f())}return this.memo.get(k)},
 // how much ink every one of 15 x 15 places of a sign has
 cells(x){return this.keep('c'+x.id+(x.pic?1:0)+(x.g||'')+x.n+(x.s||'').length,()=>{const n=15,k=6,d=this.mask(x).getContext('2d').getImageData(0,0,n*k,n*k).data,o=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(let b=0;b<k;b++)for(let a=0;a<k;a++)s+=d[((j*k+b)*n*k+i*k+a)*4+3];o.push(s/k/k/255)}return o})},
 tint(x,c){return this.keep('t'+c+x.id,()=>this.mask(x,c).toDataURL())},
 /* ---- what only the phone knows ---- */
 // true when something new came and the folder has to be drawn again
 async stir(f){const a=f&&BY[f.d];if(!a||!a.fold)return false;if(a.fold.kind){const l=f.fold&&f.fold.l||[];await Promise.all((l.length?l:PEOPLE(1)).filter(x=>x.p).map(x=>PIC.load(x.p.i)))}if(!NATIVE.real()&&!MOCK.fold)return false;this.d=a.fold;let new1=false;if(this.kind==='keys'&&!KEY.asked&&await KEY.ask())new1=true;if(!this.apps&&(!this.kind||(f.fold&&f.fold.l||[]).some(x=>x.t==='app'))){await this.load();new1=true}
  this.q=f.fold||{};const l=(this.raw(this.q)||[]).filter(x=>x.t==='app'&&!this.pics[this.id(x)]).map(x=>x.v);if(l.length){await this.fetch(l);new1=true}return new1},
 load(){return this.loading||(this.loading=ZONES.load().then(l=>{if(l.length){this.apps=l;this.ver++}else this.loading=null}))},
 async fetch(l){const r=await NATIVE.call('icons',{l}).catch(()=>({l:[]}));await Promise.all((r.l||[]).map(async([v,full,ink])=>{const im=new Image();im.src=ink;await im.decode().catch(()=>{});this.pics['app:'+v]={full,ink:im.naturalWidth?im:null}}));for(const v of l)this.pics['app:'+v]=this.pics['app:'+v]||{};this.ver++},
 // for widget/Folder.kt: what is inside, and how one thing looks when the whole folder is open
 tree(f,look){const q=f.fold||{},rtl=(f.o||{}).lang!=='en',one=x=>({t:x.t,v:x.v,n:x.n,...x.t==='act'?KEY.tree(x,rtl):{},...x.g?{d:this.path(FSIGNS[x.g])}:{},...x.p?{p:(({i,w,h,x,y,z})=>({i,w,h,x,y,...z>1?{z}:{}}))(x.p)}:{}});
  if(this.d=BY[f.d].fold,this.kind)return {...look,...rtl?{}:{rtl:false},kind:this.kind,name:this.name(rtl),l:(this.raw(q)||[]).map(one),how:HOWS,key:this.path(LOCKG),tint:FTINT};
  return {...look,...rtl?{}:{rtl:false},name:q.n||'',...q.by?{by:q.by,not:q.not||[]}:{},...q.l?{l:q.l.map(one)}:{},...q.hours?{hours:q.hours.map(p=>({h:p.h,l:p.l.map(one)}))}:{},...q.learn?{learn:1}:{},...q.lock?{lock:1}:{},key:this.path(LOCKG),names:Object.fromEntries(Object.entries(FKINDS)),tint:FTINT}},
 path:g=>[...g.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]).join('')};
EXV.cnt=()=>FOLD.items().length;EXV.more=()=>+!(FOLD.q.lock||!FOLD.raw(FOLD.q));
// is the thing i switched on, and is there a photograph of it
EXF.lit=i=>+!!(FOLD.items()[i]||{}).on;EXF.pho=i=>+!!(FOLD.items()[i]||{}).p;EXF.len=i=>homeText('it:'+i,hb()).length;
const SQUIRCLE='M0 -50C38 -50 50 -38 50 0C50 38 38 50 0 50C-38 50 -50 38 -50 0C-50 -38 -38 -50 0 -50Z',TILEP='M-50 -50H50V50H-50Z';
NODE.vk=(n,e={})=>{const i=Math.round(ex(n.i,e)),shut=FOLD.q.lock,it=shut?{id:'lock',s:LOCKG,c:'#8a8f9c'}:FOLD.items()[i];if(!it||i>=FOLD.items().length)return '';const x=F2(ex(n.x,e)),y=F2(ex(n.y,e)),z=ex(n.z,e),g=s=>`<g transform="translate(${x} ${y})">${s}</g>`,c=VEC.ink(n.c||'#ffffff',e)[0],bare=shut&&i>0;
 const sign=(c,k)=>bare?`<circle r="${F2(z*k*.13)}" fill="${c}"/>`:it.pic&&it.pic.ink?`<image href="${FOLD.tint(it,c)}" x="${F2(-z*k/2)}" y="${F2(-z*k/2)}" width="${F2(z*k)}" height="${F2(z*k)}"/>`:it.s?`<svg x="${F2(-z*k/2)}" y="${F2(-z*k/2)}" width="${F2(z*k)}" height="${F2(z*k)}" viewBox="0 0 24 24" color="${c}" style="position:static;border-radius:0;overflow:visible">${it.s}</svg>`
  :(()=>{const t=FOLD.letter(it),m=lineInk(t,HF.heebo7),Z=z*k;return `<text x="${F2(-(m.l+m.w/2)*Z)}" y="${F2((m.t-m.b)/2*Z)}" font-size="${F2(Z)}" fill="${c}" direction="ltr" font-family="${HF.heebo7.ff}" font-weight="700" style="unicode-bidi:plaintext">${t.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`})();
 if(n.as==='ink')return g(sign(c,1));
 // how a touch reaches a person; and a shape in a colour of the design with the sign on it, or with the photograph in it
 if(n.as==='how')return g(HOWS[it.t]?`<path d="${HOWS[it.t]}" fill="${c}" transform="scale(${(z/24).toFixed(4)}) translate(-12 -12)"/>`:'');
 if(n.as==='face'){const p=`<path d="${n.d||DISC}" transform="scale(${(z/100).toFixed(4)})"`;return g(it.p?PIC.lie(p+'/>',it.p,[-z/2,-z/2,z,z]):`${p} fill="${VEC.ink(n.f,e)[0]}"/>${sign(c,n.in||.5)}`)}
 if(n.as==='dots'){const l=bare?[]:FOLD.cells(it),s=z/15,by=['','','',''];for(let q=0;q<225;q++){const v=l[q]||0,r=v<.12?3:v<.38?0:v<.7?1:2;by[r]+=`M${F2((q%15-7)*s)} ${F2(((q/15|0)-7)*s)}h.01`}return `<g transform="translate(${x} ${y})" fill="none" stroke-linecap="round">${n.off?`<path d="${by[3]}" stroke="${VEC.ink(n.off,e)[0]}" stroke-width="${F2(s*.24)}"/>`:''}${[.42,.66,.86].map((k,i)=>by[i]?`<path d="${by[i]}" stroke="${c}" stroke-width="${F2(s*k)}"/>`:'').join('')}</g>`}
 const u=uid(),d=n.d||SQUIRCLE;return g(it.pic&&it.pic.full?`<clipPath id="${u}"><path d="${d}" transform="scale(${F2(z/100)})"/></clipPath><image clip-path="url(#${u})" href="${it.pic.full}" x="${F2(-z/2)}" y="${F2(-z/2)}" width="${F2(z)}" height="${F2(z)}"/>`:`<path d="${d}" fill="${it.c}"${bare?' fill-opacity=".45"':''} transform="scale(${F2(z/100)})"/>${bare?'':sign('#ffffff',it.s?.52:.54)}`)};
// places of a grid: cols across, from the side where reading begins. tw, th: how far around a sign a touch still means it
const K_=(i,x,y,z,as,c,o)=>({k:'vk',i,x,y,z,as,...c?{c}:{},...o});
const PUTS={square:[2,2],wide:[4,2],strip:[5,1],tall:[2,4],big:[4,4],mini:[2,2]};
// cols x rows places in a box, each with its thing. kids: (put, x, y) => nodes, where put(z, as, colour) is the thing itself.
// more: what stands in the last place when the folder holds more than that. A small widget is one touch, which opens it all.
const places=(sh,[cols,rows],[x0,y0,w,h],kids,more)=>{const x=S_(`${x0}+(${w})/${cols}*(mod(i,${cols})+.5)`),y=`${y0}+(${h})/${rows}*(floor(i/${cols})+.5)`,n=cols*rows,put=(z,as,c,o)=>K_('i',x,y,z,as,c,{...sh==='mini'?{}:{tw:`(${w})/${cols}`,th:`(${h})/${rows}`},...o}),l=kids(put,x,y);
 return F_(n,[I_('i<cnt',more&&sh!=='mini'?[I_(`(i==${n-1})*(cnt>${n})*more`,more(`+{=cnt-${n-1}}`,x,y),l)]:l)])};
const folder=(o,look)=>({look:o,z:()=>[['all','התיקייה','FOLDER']],fold:look});
const BLOOMS=[[8,.08],[5,.1],[12,.07],[4,.13,.785]],petals=c=>[c.b,c.a,c.c,c.bg];
FAMS.push(
clean('cfold','Shelf',['square','wide','strip','mini','tall','big'],(c,sh)=>{const head=(x,y,z)=>[T_('{fold}',S_(x),y,z,'geist6',c.ink,{fh:'heebo7',w:'W-150'}),P_('M-7 -13L7 0L-7 13',E_(x+8),y,z/34,null,{s:c.mute,sw:5,rot:hb()?180:0})],full=z=>put=>[put(z,'full')];
 if(sh==='mini')return [places(sh,[2,2],[24,24,'W-48','H-48'],full(66))];
 if(sh==='strip')return [places(sh,[6,1],[30,0,'W-60','H'],full(112),(t,x,y)=>[P_(SQUIRCLE,x,y,1.12,c.line),T_(t,x,y,40,'geist6',c.ink,{al:'c'})])];
 if(sh==='square')return [...head(46,64,40),places(sh,[3,2],[24,104,'W-48','H-128'],full(108))];
 if(sh==='wide')return [...head(48,68,42),places(sh,[6,2],[30,108,'W-60','H-130'],full(112))];
 if(sh==='tall')return [...head(46,70,44),places(sh,[3,5],[24,120,'W-48','H-150'],full(112))];
 return [...head(50,84,58),places(sh,[4,4],[30,136,'W-60','H-160'],(put,x,y)=>[{...put(116,'full'),y:y+'-18'},T_('{it:i}',x,y+'+64',27,'geist5',c.mute,{fh:'heebo5',al:'c',w:'(W-60)/4-14'})])]},folder('square',C=>({bg:C.bg,ink:C.ink,as:'full'}))),
shapes('sfold','Petals',['square','wide','strip','mini','tall','big'],(c,sh)=>{const g=sh==='strip'?[4,1]:PUTS[sh],R=sh==='mini'?46:sh==='strip'?93:sh==='square'||sh==='tall'?106:104,q=`mod(mod(i,${g[0]})+2*floor(i/${g[0]}),4)`,on=(x,y,kid)=>petals(c).map((f,k)=>I_(`${q}==${k}`,[P_(bloom(BLOOMS[k][0],R,BLOOMS[k][1],BLOOMS[k][2]),x,y,1,f),kid(c.on(f))]));
 return [places(sh,g,[2,2,'W-4','H-4'],(put,x,y)=>on(x,y,k=>put(R*1.02,'ink',k)),(t,x,y)=>on(x,y,k=>T_(t,x,y,R*.62,'flex8',k,{al:'c'})))]},folder('wide',C=>{const c=SPC(C);return {bg:mix(C.bg,'#ffffff',.74),ink:C.ink,as:'ink',z:.5,cells:petals(c).map((f,k)=>({d:bloom(BLOOMS[k][0],46,BLOOMS[k][1],BLOOMS[k][2]),f,c:c.on(f)}))}})),
poster('pfold','Blocks',['square','wide','strip','mini','tall','big'],(c,sh)=>{const [cols,rows]=PUTS[sh],F=petals(c),skip=sh==='strip'||sh==='mini'?0:sh==='square'?1:2,n=cols*rows-skip,u=`W/${cols}`,v=`H/${rows}`,at='(i+'+skip+')',col=`mod(${at},${cols})`,row=`floor(${at}/${cols})`,X=S_(`${u}*(${col}+.5)`),Y=`${v}*(${row}+.5)`,hue=`mod(${col}+2*${row},4)`,z=sh==='mini'?62:sh==='square'||sh==='tall'?124:sh==='strip'?100:126;
 return [B_(0,0,'W','H',c.ink),...skip?[W_('{fold}',SB(30,`${u}*${skip}-54`),34,`${u}*${skip}-54`,`${v}-60`,lumOf(c.ink)>128?c.b:c.a,{lines:sh==='square'?2:1,gap:12})]:[],F_(n,F.map((f,k)=>I_(`${hue}==${k}`,[B_(SB(`${u}*${col}`,u),`${v}*${row}`,`${u}+1`,`${v}+1`,f),
  I_('i<cnt',(l=>sh==='mini'?l:[I_(`(i==${n-1})*(cnt>${n})*more`,[T_(`+{=cnt-${n-1}}`,X,Y,z*.62,'anton',c.on(f),{al:'c'})],l)])([K_('i',X,Y,z,'ink',c.on(f),sh==='mini'?{}:{tw:u,th:v})]))])))]},folder('wide',C=>{const c=PO(C);return {bg:C.ink,ink:lumOf(C.ink)>128?C.b:C.a,as:'ink',z:.56,cells:petals(c).map(f=>({d:TILEP,f,c:c.on(f)}))}})),
dotted('dfold','Punched',['square','wide','strip','mini','tall','big'],(c,sh)=>{const p=sh==='mini'?22:26,z=sh==='mini'?72:sh==='strip'?138:sh==='square'||sh==='tall'?170:176;return [places(sh,PUTS[sh],[p,p,`W-${2*p}`,`H-${2*p}`],put=>[put(z,'dots',{q:'i==0',a:c.a,b:c.ink},{off:c.off})],(t,x,y)=>[D_(t,x,y,z*.5,c.ink,{al:'c'})])]},folder('square',C=>({bg:C.bg,ink:C.ink,as:'dots',z:1,a:C.a,off:mix(C.bg,C.ink,.2)})))
);
