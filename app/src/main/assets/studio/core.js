// Drawing core shared by the live preview, the watch export and the phone widgets.
// A design is a list of passes (background, digits, hands, values), so the same code that paints the
// preview can also hand each moving piece to the watch on its own.
const fn=(n,w=400,st='')=>({ff:`'${n}',Rubik,sans-serif`,w,st});
let MSV;
const measure=(s,f,ls=0)=>{if(!MSV){MSV=document.createElementNS('http://www.w3.org/2000/svg','svg');MSV.style.cssText='direction:ltr;position:absolute;width:0;height:0;overflow:hidden';document.body.append(MSV)}
 const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('style',`font-family:${f.ff};font-weight:${f.w};font-size:100px;${f.st||''};letter-spacing:${ls}em`);t.textContent=s;MSV.append(t);const w=t.getComputedTextLength()/100;t.remove();return w};
const WID={},wid=(s,f,ls=0)=>{const k=[s,f.ff,f.w,f.st,ls].join('|');if(WID[k]!==undefined)return WID[k];const w=measure(s,f,ls);return TYPE.has(f)?WID[k]=w:w};

/* ---------- time ---------- */
// DG holds the four digits; index 4 is the colon.
let DG=['1','0','0','8'],H24=true,HR=10;
const setClock=(h,m,s=0)=>{HR=h;setTime(H24?h:(h%12)||12,m,Math.floor(s));AS=s*6;AM=m*6+s/10;AH=(h%12)*30+m/2;DG=[HH[0],HH[1],MM[0],MM[1]]};
const ROW={H:[0,1],M:[2,3],HM:[0,1,2,3],'H:M':[0,1,4,2,3]};
const ADV={},adv=(f,ls)=>{const k=[f.ff,f.w,f.st,ls].join('|');if(ADV[k])return ADV[k];const a={};let m=0;for(const c of '0123456789'){a[c]=wid(c,f,ls);m=Math.max(m,a[c])}a[':']=wid(':',f,ls);a.max=m;return TYPE.has(f)?ADV[k]=a:a};

/* ---------- motion frame ---------- */
// A pass can report where its digits really land: Q.row may leave a marker that locate() reads back.
const locate=(draw,o={})=>{const keep=Q,rows=[];Q={...o,m:()=>null,only:-1,row:(i,r)=>{rows.push({i,...r});return `<g data-q="${rows.length-1}"/>`}};let s='';try{s=draw()}finally{Q=keep}measure('8',{ff:'sans-serif',w:400});const G=document.createElementNS('http://www.w3.org/2000/svg','g');G.innerHTML=s;MSV.append(G);G.querySelectorAll('[data-q]').forEach(e=>{const m=e.getCTM(),r=rows[+e.dataset.q];Object.assign(r,{X:m.a*r.x+m.e,Y:m.d*r.y+m.f,k:m.a})});G.remove();return rows.filter(r=>r.k)};
// Q=null draws the face at rest. Q.m(i,layer,cx,cy,h) poses digit i, Q.v feeds the design's own reaction,
// Q.only keeps a single digit (export), Q.at / Q.row report where digits sit.
let Q=null;
const V=(k,d)=>Q&&Q.v&&Q.v[k]!==undefined?Q.v[k]:d,VF=(k,i,d)=>Q&&Q.v&&Q.v[k]?Q.v[k](i):d;
const dgw=(i,cx,cy,h,draw)=>{
 if(!Q)return draw(0);
 Q.at&&Q.at(i,cx,cy,h);
 if(Q.only!==undefined&&Q.only!==i)return '';
 Q.cd=i;let m=Q.m&&!(Q.hl&&Q.tap)&&Q.m(i,Q.L||0,cx,cy,h);
 if(Q.tx||Q.ty){const d=(i===4?.75:i%4<2?.55:1)*(1-Math.min(1.5,(Q.L||0)*.16));m={...m,x:((m&&m.x)||0)+Q.tx*d,y:((m&&m.y)||0)+Q.ty*d}}
 if(!m)return draw(0);
 let b;
 if(m.roll<0&&!Q.nr)b=g(0,F2(m.roll*h*1.12),draw(0));
 else if(m.roll&&!Q.nr){const v=m.roll,n=Math.floor(v),q=v-n,cell=h*1.12,one=(k,o)=>{const a=Math.abs(o);return a>.97?'':`<g transform="translate(${F2(cx)} ${F2(cy+Math.sin(o*Math.PI/2)*cell*.8)}) scale(1 ${F2(Math.cos(o*Math.PI/2))}) translate(${F2(-cx)} ${F2(-cy)})" opacity="${F2(Math.min(1,(1-a)*1.7))}">${draw(k)}</g>`};b=clipT(`<rect x="${F2(cx-h*1.6)}" y="${F2(cy-h*.57)}" width="${F2(h*3.2)}" height="${F2(h*1.14)}"/>`,one(n,q)+one(n+1,q-1))}
 else b=draw(0);
 const py=cy+(m.p||0)*h;
 return `<g transform="translate(${F2(cx+(m.x||0))} ${F2(py+(m.y||0))})${m.r?` rotate(${F2(m.r)})`:''}${m.k?` skewX(${F2(m.k)})`:''} scale(${(m.sx??1).toFixed(4)} ${(m.sy??1).toFixed(4)}) translate(${F2(-cx)} ${F2(-py)})"${m.o!==undefined&&m.o<1?` opacity="${F2(Math.max(0,m.o))}"`:''}>${b}</g>`};
// X: text by real digit height h. 'H','M','HM','H:M' are live rows: their size comes from the widest digits, so
// the clock never changes size from one minute to the next, and every digit is its own piece.
const X=(s,x,y,f,h,cc,o={})=>{const ls=o.ls||0,ids=ROW[s];let z=h/met(f).h;
 if(!ids){if(o.w){const W=wid(s,f,ls)*z;if(W>o.w)z*=o.w/W}return T(s,x+ls*z/2,y,F2(z),cc,f,{num:1,ls,k:o.k,a:o.a,x:o.x,st:o.st})}
 const A=adv(f,ls),worst=ids.reduce((t,i)=>t+(i===4?A[':']:A.max),0)*z;if(o.w&&worst>o.w)z*=o.w/worst;
 const ch=ids.map(i=>i===4?':':DG[i]),W=ch.map(c=>A[c]*z),hh=z*met(f).h;let px=x-W.reduce((a,b)=>a+b,0)/2;
 const mk=Q&&Q.row?ids.map((i,j)=>Q.row(i,{ids,j,x,y,z,h:hh,A})||'').join(''):'';
 return mk+ids.map((i,j)=>{const cx=px+W[j]/2;px+=W[j];return dgw(i,cx,y,hh,k=>{const c=ch[j],q=k&&i!==4?String((+c-k%10+10)%10):c;return T(q,cx,y,F2(z),o.c2&&(i===2||i===3)?o.c2:cc,f,{num:1,ls:0,x:o.x,st:o.st})})}).join('')};
// Hours over minutes on a watch or a square widget, side by side on a wide one.
let WIDE=false,OWN=null; // OWN: letters and places of a watch made from nothing (digi.js)
const both=(f,h,gap,c,o={})=>{if(OWN)return OWN(f,h,gap,c,o);const c2=o.c2||c;if(!WIDE)return X('H',o.dx?-o.dx:0,-(h+gap)/2,f,h,c,o)+X('M',o.dx||0,(h+gap)/2,f,h,c2,o);
 const A=adv(f,o.ls||0);let z=h/met(f).h,w=A.max*2*z;if(o.w&&w>o.w){z*=o.w/w;w=o.w}const d=w/2+gap*.9;return X('H',-d,0,f,z*met(f).h,c,{...o,w:0})+X('M',d,0,f,z*met(f).h,c2,{...o,w:0})};
const clipT=(inner,body)=>{const i=uid();return `<clipPath id="${i}">${inner}</clipPath><g clip-path="url(#${i})">${body}</g>`};
let DR=227;const disk=f=>circ(F2(DR),f);
const LIGHT=(id,o)=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${o.b}" result="b"/><feDiffuseLighting in="b" surfaceScale="${o.s}" diffuseConstant="1.05" lighting-color="#fff" result="d"><feDistantLight azimuth="${F2(o.az||235)}" elevation="${o.e||52}"/></feDiffuseLighting>${o.lift?`<feComponentTransfer in="d" result="d"><feFuncR type="table" tableValues="${o.lift}"/><feFuncG type="table" tableValues="${o.lift}"/><feFuncB type="table" tableValues="${o.lift}"/></feComponentTransfer>`:''}${o.tab?`<feComponentTransfer in="d" result="d"><feFuncR type="table" tableValues="${o.tab}"/><feFuncG type="table" tableValues="${o.tabG||o.tab}"/><feFuncB type="table" tableValues="${o.tabB||o.tab}"/></feComponentTransfer>`:''}<feComposite in="d" in2="SourceAlpha" operator="in" result="d"/><feSpecularLighting in="b" surfaceScale="${o.s}" specularConstant="${o.sc||1}" specularExponent="${o.se||28}" lighting-color="#fff" result="s"><feDistantLight azimuth="${F2(o.az||235)}" elevation="48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s"/>${o.tab?'<feMerge><feMergeNode in="d"/><feMergeNode in="s"/></feMerge>':'<feBlend in="SourceGraphic" in2="d" mode="multiply" result="m"/><feComposite in="m" in2="s" operator="arithmetic" k2="1" k3="1"/>'}</filter>`;
const GRAIN=(id,a=.35)=>`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${a*3} ${-a}"/></filter>`;
const DROP=(id,dy=5,b=5,o=.45)=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${b}" flood-color="#000" flood-opacity="${o}"/></filter>`;

/* ---------- passes ---------- */
const bg=(s,nm)=>({t:'bg',s,nm});                                 // still picture (may react as a whole)
const dg=(s,o={})=>({t:'dg',s,...o});                     // digits. L: depth for lag and tilt, nr: no rolling, blend, res
const hand=(w,s,o={})=>({t:'hand',w,s,...o});             // drawn pointing at 12, turned by H, M, S or R (jumping minute ring)
const val=(key,s,o={})=>({t:'val',key,s,...o});           // one picture per value. orbit {w,r} rides on a hand
const cut=o=>({t:'cut',...o});                            // paper sheet with digit-shaped holes
const ANG={H:()=>AH,M:()=>AM,S:()=>AS,R:()=>-6*(+MM+V('jm',0))};
const VAL={h12:()=>String(+HH%12||12),hh:()=>HH,mm:()=>MM,dom:()=>TODAY.d,dow:()=>TODAY.w,mon:()=>TODAY.m,moon:()=>TODAY.moon,leap:()=>TODAY.leap,night:()=>TODAY.night};
// A resting pose while the watch sleeps. Pieces have names: hands H M S R, word halves h m, paper sheets c0.., rings e1.., fan, or the nm of a pass.
const posed=(k,s)=>{const p=Q&&Q.vp&&Q.vp(k);return p?`<g transform="translate(${F2(p.x||0)} ${F2(p.y||0)}) rotate(${F2(p.r||0)}) scale(${(p.s??1).toFixed(4)})">${s}</g>`:s};
const spin=k=>{const p=Q&&Q.vp&&Q.vp(k);return p?p.r||0:0},only=(k,f)=>{const v=Q&&Q.vp;if(!v)return f();const p=v(k);return p&&(p.x||p.y||(p.s??1)!==1)?`<g transform="translate(${F2(p.x||0)} ${F2(p.y||0)}) scale(${(p.s??1).toFixed(4)})">${f()}</g>`:f()};
const drawPass=p=>p.nm?posed(p.nm,drawOne(p)):drawOne(p);
const drawOne=p=>{
 if(p.t==='bg')return p.s();
 if(p.t==='dg'){if(Q){Q.L=p.L||0;Q.nr=!!p.nr;Q.hl=!!p.halo}const s=p.s();if(Q){Q.L=0;Q.nr=Q.hl=false}return p.blend?`<g style="mix-blend-mode:${p.blend}">${s}</g>`:p.L>=1&&p.nr?posed('e'+p.L,s):s}
 if(p.t==='hand')return only(p.w,()=>{const s=rot(ANG[p.w]()+spin(p.w),p.s());return p.w==='S'?`<g class="sec">${s}</g>`:p.dy?g(0,p.dy,s):s});
 if(p.t==='val')return only('v',()=>{const s=p.s(VAL[p.key]());return p.orbit?g(...pt(p.orbit.r,ANG[p.orbit.w]()+spin(p.orbit.w)),s):g(p.x||0,p.y||0,s)});
 if(p.t==='cut'){const m=uid(),i=uid(),R=DR+13;if(Q){Q.L=p.n;Q.nr=true}const h=posed('c'+p.n,p.holes(p.w()));if(Q){Q.L=0;Q.nr=false}return DROP(i,p.dy,p.b,p.o)+`<mask id="${m}" maskUnits="userSpaceOnUse" x="${F2(-R)}" y="${F2(-R)}" width="${F2(2*R)}" height="${F2(2*R)}"><rect x="${F2(-R)}" y="${F2(-R)}" width="${F2(2*R)}" height="${F2(2*R)}" fill="#fff"/>${h}</mask><g filter="url(#${i})"><g mask="url(#${m})">${circ(F2(DR+9),p.c)}</g></g>`}
 if(p.t==='lh'){const a=luxTurn(p.w)+spin(p.w),t=s=>s&&`<g transform="rotate(${F2(a)})">${s}</g>`;return only(p.w,()=>{const s=g(p.x+1.4,p.y+3,t(p.sh()))+g(p.x,p.y,t(p.s(a)));return p.w==='S'&&!p.x&&!p.y?`<g class="sec">${s}</g>`:s})}
 if(p.t==='fan')return posed('fan',p.s());
 return p.s()};
const drawArt=(a,C)=>`<g style="isolation:isolate">${a.x(C).map(drawPass).join('')}</g>`;
