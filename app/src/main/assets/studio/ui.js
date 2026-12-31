// Small interface kit: icons, sliders, sheet, toast, storage and the bridge to the phone.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const IC={layers:'<path d="m12 4 8 4.500-8 4.500-8-4.500z"/><path d="m4 12.500 8 4.500 8-4.500"/><path d="m4 16.200 8 4.300 8-4.300"/>',grid:'<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2"/>',
gear:'<path d="M12.220 2h-.440a2 2 0 0 0-2 2v.180a2 2 0 0 1-1 1.730l-.430.250a2 2 0 0 1-2 0l-.150-.080a2 2 0 0 0-2.730.730l-.220.380a2 2 0 0 0 .730 2.730l.150.100a2 2 0 0 1 1 1.720v.510a2 2 0 0 1-1 1.740l-.150.090a2 2 0 0 0-.730 2.730l.220.380a2 2 0 0 0 2.730.730l.150-.080a2 2 0 0 1 2 0l.430.250a2 2 0 0 1 1 1.730V20a2 2 0 0 0 2 2h.440a2 2 0 0 0 2-2v-.180a2 2 0 0 1 1-1.730l.430-.250a2 2 0 0 1 2 0l.150.080a2 2 0 0 0 2.730-.730l.220-.390a2 2 0 0 0-.730-2.730l-.150-.080a2 2 0 0 1-1-1.740v-.500a2 2 0 0 1 1-1.740l.150-.090a2 2 0 0 0 .730-2.730l-.220-.380a2 2 0 0 0-2.730-.730l-.150.080a2 2 0 0 1-2 0l-.430-.250a2 2 0 0 1-1-1.730V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',sun:'<circle cx="12" cy="12" r="3.200"/><path d="M12 3.500v2.300M12 18.200v2.300M3.500 12h2.300M18.200 12h2.300M6 6l1.600 1.600M16.400 16.400L18 18M18 6l-1.600 1.600M7.600 16.400L6 18"/>',
watch:'<rect x="6" y="6" width="12" height="12" rx="4"/><path d="M8.500 6l.6-3h5.800l.6 3M8.500 18l.6 3h5.800l.6-3M12 9.500V12l1.700 1"/>',widget:'<rect x="4" y="4" width="16" height="7.500" rx="2.500"/><rect x="4" y="14.500" width="6.500" height="5.500" rx="2"/><rect x="13.500" y="14.500" width="6.500" height="5.500" rx="2"/>',
back:'<path d="M9.500 5.500L16 12l-6.500 6.500"/>',num:'<path d="M6 7.500L8.500 6v12"/><rect x="12.500" y="6" width="6.500" height="12" rx="3.250"/>',ground:'<circle cx="12" cy="12" r="8.500"/><path d="M6 18L18 6M4 14l10-10M10 20l10-10"/>',pen:'<path d="M5 19l1-4.200L15.800 5a2 2 0 0 1 2.900 0l.3.300a2 2 0 0 1 0 2.900L9.200 18 5 19z"/>',bench:'<circle cx="12" cy="12" r="8.500"/><path d="M12 12V6.800"/><path d="M12 12l3.400 2.200"/><path d="M18.500 17.500v5M16 20h5"/>',undo:'<path d="M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2"/>',redo:'<path d="M15 7l4 4-4 4M19 11h-9a5 5 0 0 0 0 10h2"/>',
color:'<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.700-2.200-.4-1.500.4-2.800 2-2.800h2.200c1.700 0 2.600-1.300 2.600-3 0-5-3.800-9-8.500-9z"/><circle cx="8" cy="10" r=".8"/><circle cx="12" cy="7.500" r=".8"/><circle cx="16" cy="10" r=".8"/>',parts:'<circle cx="8" cy="8" r="4"/><rect x="14" y="4.500" width="6.500" height="7" rx="2.200"/><path d="M4.500 17.500h15"/><path d="M4.500 17.500h9" stroke-width="4"/>',
motion:'<path d="M4 15c2-8 5-8 6.500-3s4 5 5 0 2.500-5 4.500-4"/><path d="M4 20h16"/>',moon:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',chev:'<path d="M6 9.500l6 6 6-6"/>',touch:'<path d="M9 11.500V5.500a1.700 1.700 0 0 1 3.400 0v5l4.300.9a2.300 2.300 0 0 1 1.800 2.600l-.8 4.300A3 3 0 0 1 14.800 21h-2.600a3 3 0 0 1-2.300-1.100L5.800 15a1.600 1.600 0 0 1 2.300-2.200L9 13.700z"/><path d="M6 7a4.900 4.900 0 0 1 9.300-1.700"/>',heart:'<path d="M12 20S3.500 14.800 3.500 8.900A4.700 4.700 0 0 1 12 6.200a4.700 4.700 0 0 1 8.500 2.700C20.500 14.800 12 20 12 20Z"/>',trash:'<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',plus:'<path d="M12 5v14M5 12h14"/>',copy:'<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="3"/><path d="M15.500 5.500A2.500 2.500 0 0 0 13 4H7a3 3 0 0 0-3 3v6a2.500 2.500 0 0 0 1.500 2.500"/>',down:'<path d="M12 4v11M7.500 11L12 15.500 16.500 11M5 20h14"/>',play:'<path d="M8 5.500v13l10.500-6.500z"/>',home:'<path d="M4.500 11L12 4.500l7.500 6.500M7 9.500V19h10V9.500"/>',info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>',reset:'<path d="M5 12a7 7 0 1 0 2.200-5.100L5 9M5 4.500V9h4.500"/>',clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.200 2"/>'};
IC.image='<rect x="3.500" y="5" width="17" height="14" rx="4"/><circle cx="8.500" cy="10" r="1.600"/><path d="M4 17l4.500-3.800 3 2.300 4.200-4 4.800 4.300"/>';IC.dice='<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M8.700 8.700h.01M15.300 8.700h.01M12 12h.01M8.700 15.300h.01M15.300 15.300h.01" stroke-width="2.600"/>';IC.scene='<rect x="6" y="2.800" width="12" height="18.400" rx="3.400"/><path d="M6.300 16.500l3.700-4.300 2.700 2.900 1.800-1.900 3.200 3.300"/><path d="M14.300 7.600h.01" stroke-width="2.800"/>';
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const press=on=>`aria-pressed="${!!on}"`;

/* ---------- phone bridge ---------- */
const MOCK={placed:[],
 // the apps of a phone that is not there: a colour and a letter each
 apps:()=>[['Calculator','work'],['Camera','photo'],['Chrome'],['Gmail','social'],['Maps','way'],['Notes','work'],['Spotify','media'],['WhatsApp','social'],['YouTube','media'],['מצלמה','photo']].map(([n,k],i)=>({p:'com.x/'+n,n,i:'',t:i*1000,...k?{k}:{},...i<6?{b:i}:{}})),
 icon(v,i){const p=(c,f)=>{const k=Object.assign(document.createElement('canvas'),{width:96,height:96}),g=k.getContext('2d');if(f){g.fillStyle=f;g.fillRect(0,0,96,96)}g.fillStyle=c;g.font='700 84px Heebo';g.textAlign='center';g.fillText(v.split('/')[1][0],48,78);return k.toDataURL()};return [v,p('#fff',`hsl(${v.length*67%360} 70% 45%)`),p('#fff')]}};
const NATIVE=(()=>{const w=new Map();let n=0;const on={};window.__native=(id,o)=>{if(typeof id==='string'){on[id]&&on[id](o);return}const f=w.get(id);if(f){w.delete(id);o&&o.error?f[1](Object.assign(new Error(o.error),{why:o.why,log:!!o.log,said:true})):f[0](o)}};
 const real=()=>window.Phone,mock={noclock:()=>({ok:true}),bits:()=>({alarm:new Date().setHours(new Date().getHours()<7?7:31,0,0,0),watch:MOCK.watch??64,ears:MOCK.near?MOCK.ears??-1:-1,near:!!MOCK.near,mic:MOCK.mic||'ask',touch:!!MOCK.touch,rec:!!MOCK.rec,tapes:MOCK.tapes||[],torch:true,sky:MOCK.sky===undefined?{s:'partly',t:24,hi:29,lo:18}:MOCK.sky}),ears:()=>({near:MOCK.near=!MOCK.nonear}),tape:()=>({rec:MOCK.rec=MOCK.recno?false:true}),tapego:q=>{if(q.how==='drop')MOCK.tapes=MOCK.tapes.filter(t=>t.id!==q.id);return {}},finger:()=>{setTimeout(()=>MOCK.touch=true,900);return {ok:true}},mic:()=>({mic:MOCK.mic='now'}),wall:()=>({on:!!MOCK.wall,lock:MOCK.lock||0,both:!!MOCK.wall&&!!MOCK.both}),wallhome:()=>{const on=!!MOCK.wall;MOCK.wall=true;return {on,asked:!on}},walllock:q=>q.how==='live'?{live:!!MOCK.wall&&(MOCK.lock=0,MOCK.both=true)}:q.how==='ask'?(MOCK.wall=MOCK.both=true,MOCK.lock=0,{asked:true}):(MOCK.both=false,{id:MOCK.lock=(MOCK.seq=(MOCK.seq||0)+1)}),init:()=>({version:'1.0.0',h24:true}),watch:()=>({state:'ok',name:'Galaxy Watch Ultra'}),update:()=>({latest:false}),push:()=>({ok:true}),file:()=>({}),widget:()=>({ok:true}),pin:()=>({ok:true}),widgets:()=>({list:MOCK.placed}),apps:()=>({list:MOCK.apps()}),icons:q=>({l:q.l.map(MOCK.icon)}),canlock:()=>({ok:true}),keys:()=>({gone:[]}),song:()=>({ok:!!MOCK.song}),songask:()=>{setTimeout(()=>MOCK.song=true,900);return {}},contact:()=>({n:'נועה',v:'+972 50-123-4567'}),photos:q=>({l:[2,5,1,4,3,6].slice(0,q.max).map(n=>({i:'s'+n,w:n===2?1152:n===1?1201:1350,h:900,x:.5,y:.5}))}),weather:()=>({ok:true}),begin:()=>({}),files:()=>({}),ready:()=>({}),ahead:()=>({}),known:()=>({known:false}),hello:()=>({}),stop:()=>({})};
 return {on,real:()=>!!real(),call(op,a={}){if(!real())return new Promise(r=>setTimeout(()=>r((mock[op]||(()=>({})))(a)),op==='push'?1200:60));const id=++n;return new Promise((a1,b)=>{w.set(id,[a1,b]);real().post(id,op,JSON.stringify(a))})},
 tick(k='tick'){try{real()?real().haptic(k):navigator.vibrate&&navigator.userActivation?.hasBeenActive&&navigator.vibrate(k==='tick'?6:14)}catch(e){}}}})();

/* ---------- storage ---------- */
const S=(()=>{let s={pal:{},mine:[],wid:[],recent:[],like:{watch:[],widget:[]},h24:null,hands:null,rest:0,at:{},row:{}};try{s={...s,...JSON.parse(localStorage.getItem('studio')||'{}')}}catch(e){}return s})();
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{for(;;)try{localStorage.setItem('studio',JSON.stringify(S));return}catch(e){if(!BOOK.trim()){toast('אין מקום לשמור עוד עיצובים. כדאי למחוק כמה ישנים.');return}}},150)};
const clone=o=>structuredClone(o);

/* ---------- when something goes wrong ---------- */
// A plain sentence for the person. What really happened goes to the log on the phone, one press away.
const fault=(where,e)=>{NATIVE.call('log',{where:'page · '+where,what:String(e&&(e.stack||e.message)||e)}).catch(()=>{})};
const oops=(e,plain)=>{if(e&&e.said){toast(e.message,e.log?9000:4200,e.log);return}fault(plain,e);toast(plain,9000,true)};
addEventListener('error',e=>fault((e.filename||'').split('/').pop()+':'+e.lineno,e.error||e.message));addEventListener('unhandledrejection',e=>fault('promise',e.reason));

/* ---------- toast and sheet ---------- */
// The look of the studio itself: night, paper, or whatever the phone is in. What is made in it keeps its own colours.
const LOOKS3=[['dark','כהה'],['light','בהיר'],['auto','כמו הטלפון']];
const LOOK={get on(){return S.look||'dark'},get light(){return this.on==='light'||this.on==='auto'&&ENV.night===false},
 apply(){const l=this.light,b=$('b-look'),e=document.documentElement;e.classList.add('turn');e.dataset.look=l?'light':'dark';b.innerHTML=ic(l?'moon':'sun');b.setAttribute('aria-label',l?'למראה כהה':'למראה בהיר');NATIVE.call('look',{light:l}).catch(()=>{});APP.tc=null;if(APP.cur)APP.tint(ED.on?ED.face:APP.cur.face);getComputedStyle($('dock').firstElementChild).color;void e.offsetWidth;e.classList.remove('turn')},
 // the new look spreads in a circle from the button that was touched
 set(v,from){S.look=v;save();const was=document.documentElement.dataset.look,go=()=>this.apply();if(was===(this.light?'light':'dark')||!from||!document.startViewTransition||matchMedia('(prefers-reduced-motion:reduce)').matches){go();return}
  const r=from.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));document.startViewTransition(go).ready.then(()=>document.documentElement.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:560,easing:'cubic-bezier(.45,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})},
 choice(){return `<div class="card" data-new="s:look"><div class="hd"><b>מראה</b><div class="seg sm">${LOOKS3.map(([k,n])=>`<button data-look3="${k}" ${press(this.on===k)}>${n}</button>`).join('')}</div></div></div>`}};
const copyLog=async()=>{NATIVE.tick('ok');try{await NATIVE.call('copylog');toast('הלוג הועתק. אפשר להדביק אותו בשיחה')}catch(e){toast('ההעתקה לא הצליחה')}};
let toastT=0;const toast=(m,ms=2600,log)=>{const t=$('toast');t.textContent=m;t.classList.toggle('act',!!log);if(log){const [n,f]=log===true?['העתקת לוג',copyLog]:log,b=document.createElement('button');b.textContent=n;b.onclick=()=>{f();if(log!==true)t.classList.remove('on')};t.append(b)}t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)};
const SHEET={open(html,full){const c=$('sheetc');c.className=full?'full':'';c.innerHTML=html;[...c.children].forEach((e,i)=>e.style.setProperty('--i',Math.min(i,8)));c.scrollTop=0;this.free();document.body.classList.add('sheet-on');this.on=true},
 close(t){const f=document.activeElement;f&&$('sheet').contains(f)&&f.blur();this.free(t);this.on=false;document.body.classList.remove('sheet-on');this.done&&this.done();this.done=null},
 free(t){const s=$('sheet');s.classList.remove('drag');$('scrim').style.cssText='';s.style.cssText=t?`transition-duration:${t.toFixed(2)}s,0s;transition-delay:0s,${t.toFixed(2)}s`:''},
 // whatever changes inside, every row glides from where it was to where it is now
 flow(fn){const k=[...$('sheetc').children],y=k.map(e=>e.offsetHeight?e.getBoundingClientRect().top:null);fn();k.forEach((e,i)=>{if(!e.offsetHeight)return;if(y[i]===null){e.animate([{opacity:0},{opacity:1}],{duration:260});return}const d=y[i]-e.getBoundingClientRect().top;if(Math.abs(d)>1)e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'})})},
 // brings a row into sight together with as much as possible of what stands above it
 aim(e){const c=$('sheetc');if(!e)return;let y=e.offsetHeight+14;for(let n=e;n&&n!==c;n=n.offsetParent)y+=n.offsetTop;c.scrollTop=Math.max(0,y-c.clientHeight)},
 row(){const f=document.activeElement;return f&&f.matches('input,textarea')&&$('sheetc').contains(f)?f.closest('label,.code')||f:null},
 keyboard(h){if(h===this.kb)return;this.kb=h;this.flow(()=>{document.documentElement.style.setProperty('--kb',h+'px');$('sheetc').classList.toggle('typing',h>0);this.aim(this.row())})}};
NATIVE.on.kb=h=>SHEET.keyboard(Math.round(h));
// a tap that just misses the field leaves the keyboard where it is
$('sheetc').addEventListener('mousedown',e=>{if(!e.target.closest('input,textarea,button,label'))e.preventDefault()});
// A pull down anywhere on the sheet: the list first comes back to its top, then the sheet itself follows the finger, in one movement.
// A busy page hears of a whole flick as one late move, or only of its end: so everything is counted from the first touch.
(()=>{const s=$('sheet'),c=$('sheetc');let id=null,mode,x0,y0,t0,sc,dy,H,hist,run=0;const mine=l=>[...l].find(t=>t.identifier===id);
 const place=t=>{const max=c.scrollHeight-c.clientHeight,over=t-max;c.scrollTop=Math.max(0,Math.min(max,t));dy=t<0?-t:over>0?-18*(1-Math.exp(-over/70)):0;s.style.transform=`translate3d(0,${dy.toFixed(1)}px,0)`;$('scrim').style.opacity=(1-Math.max(0,dy)/H).toFixed(3)};
 const coast=v=>{let t=performance.now(),p=c.scrollTop;const f=n=>{const d=Math.min(40,n-t);t=n;p+=v*d;v*=Math.exp(-d/325);c.scrollTop=p;run=Math.abs(v)>.03&&p>0&&p<c.scrollHeight-c.clientHeight?requestAnimationFrame(f):0};run=requestAnimationFrame(f)};
 // deep inside a long list, and on the way up, the system's own scrolling is the better one
 const grip=(e,X,Y)=>{const long=c.scrollHeight-c.clientHeight>1,grab=!c.contains(e.target);mode=Math.abs(X)>Math.abs(Y)||!e.cancelable?'no':grab||!long||Y>0&&c.scrollTop<=c.clientHeight?'pull':'no';if(mode==='pull'){sc=c.scrollTop;hist=[[t0,y0]];y0+=Math.sign(Y)*Math.min(3,Math.abs(Y));H=s.offsetHeight;s.classList.add('drag');$('scrim').style.transition='none'}};
 s.addEventListener('touchstart',e=>{cancelAnimationFrame(run);if(id!==null&&mine(e.touches))return;const t=e.changedTouches[0];id=t.identifier;x0=t.clientX;y0=t.clientY;t0=e.timeStamp;mode='';dy=0},{passive:true});
 s.addEventListener('touchmove',e=>{const t=mine(e.changedTouches);if(!t||!SHEET.on)return;const X=t.clientX-x0,Y=t.clientY-y0;
  if(!mode){if(Math.hypot(X,Y)<3)return;grip(e,X,Y)}
  if(mode!=='pull')return;if(e.cancelable)e.preventDefault();hist.push([e.timeStamp,t.clientY]);if(hist.length>6)hist.shift();place(sc-(t.clientY-y0))},{passive:false});
 const end=e=>{const last=mine(e.changedTouches);if(!last)return;id=null;if(!mode&&SHEET.on&&e.type==='touchend'&&last.clientY-y0>30)grip(e,last.clientX-x0,last.clientY-y0);if(mode!=='pull')return;mode='';const z=last.clientY,l=hist[hist.length-1];if(e.type==='touchend'&&Math.abs(z-l[1])>1){hist.push([e.timeStamp,z]);if(hist.length>6)hist.shift();if(SHEET.on)place(sc-(z-y0))}const a=hist[0],b=hist[hist.length-1],v=e.type==='touchcancel'||e.timeStamp-b[0]>90||b[0]===a[0]?0:(b[1]-a[1])/(b[0]-a[0]);
  if(!SHEET.on)return;
  if(dy>8&&dy+v*200>Math.min(H*.25,120)){NATIVE.tick();SHEET.close(Math.max(.22,Math.min(.42,(H-dy)/Math.max(v,.9)/760)))}else{SHEET.free();if(!dy&&Math.abs(v)>.12)coast(-v)}};
 s.addEventListener('touchend',end);s.addEventListener('touchcancel',end);
 // The click that ends the very touch which opened the sheet falls on the scrim too: only a touch that began on it closes the sheet.
 let on=false;$('scrim').onpointerdown=()=>{on=true};$('scrim').onclick=e=>{const mine=on||!e.detail;on=false;if(mine)SHEET.close()}})();

/* ---------- slider: the whole bar is the handle ---------- */
const slider=(id,[n,a,b,st,f],v,cls='')=>`<div class="sl ${cls}" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="${a}" aria-valuemax="${b}" aria-valuenow="${v}" data-sl="${id}" data-a="${a}" data-b="${b}" data-s="${st}" style="--v:${(v-a)/(b-a)}"><i></i><b>${n}</b><span>${f(v)}</span></div>`;
const wireSliders=(root,onInput,onDone)=>root.querySelectorAll('.sl').forEach(e=>{const a=+e.dataset.a,b=+e.dataset.b,s=+e.dataset.s;let v0,x0,y0,on=false,last;
 const put=(v,fin)=>{v=Math.min(b,Math.max(a,Math.round(v/s)*s));if(v!==last){last=v;e.style.setProperty('--v',(v-a)/(b-a));e.setAttribute('aria-valuenow',v);const t=onInput(e.dataset.sl,v);if(t!==undefined)e.lastElementChild.textContent=t;if(v===a||v===b)NATIVE.tick()}if(fin)onDone&&onDone(e.dataset.sl,v)};
 e.onpointerdown=ev=>{x0=ev.clientX;y0=ev.clientY;v0=+e.getAttribute('aria-valuenow');last=v0;on=true;e.setPointerCapture(ev.pointerId)};
 e.onpointermove=ev=>{if(!on)return;const dx=x0-ev.clientX;if(Math.abs(dx)<4&&last===v0)return;put(v0+dx/e.offsetWidth*(b-a))};
 e.onpointerup=ev=>{if(!on)return;on=false;if(Math.abs(ev.clientX-x0)<4&&Math.abs(ev.clientY-y0)<4){const r=e.getBoundingClientRect();put(a+(r.right-ev.clientX)/r.width*(b-a),true)}else put(last,true)};
 e.onpointercancel=()=>{if(on){on=false;put(v0,true)}};
 e.onkeydown=ev=>{const d={ArrowLeft:1,ArrowUp:1,ArrowRight:-1,ArrowDown:-1}[ev.key];if(d){ev.preventDefault();last=undefined;put(+e.getAttribute('aria-valuenow')+d*s*2,true)}}});
// Things in the editor's panel that a finger puts in another order: a long press lifts one, a touch on its grip lifts it at once. key: the data-… that holds the
// number of each. In a list the others make room as it moves; with swap it changes places with the one it is put on, and all the rest stay where they are.
// done: gets the numbers in their new order. Where each stands is measured once, when one is lifted, and nothing is moved in the page until it is let go:
// what slides aside under the finger is never taken for the place the finger is on.
// From the moment one is lifted the finger is its own, whichever way it goes. The WebView of Android asks only the window whether a finger that goes up or down may be held,
// and otherwise scrolls the panel with it: so the window holds it (guard), the panel stands still meanwhile, and a finger that was taken all the same is followed by its touches.
const carry=(key,{grip,swap,can,done})=>{const p=$('pane'),sel=`[data-${key}]`;let t=0,d=null,moved=false;const cards=()=>[...p.querySelectorAll(sel)];
 const lift=()=>{if(!d)return;const l=cards(),b=d.el=d.el.isConnected?d.el:l.find(c=>c.dataset[key]===d.el.dataset[key]);if(!b){d=null;return}d.up=carry.on=true;p.style.overflowY='hidden';d.l=l;d.s=l.map(c=>({x:c.offsetLeft,y:c.offsetTop,w:c.offsetWidth,h:c.offsetHeight}));d.i=d.to=l.indexOf(b);d.x0=d.x;d.y0=d.y;d.top=p.scrollTop;b.classList.add('up');NATIVE.tick('pop');put();requestAnimationFrame(pull)},
  // the numbers in the order they have now, and how far each stands from its place because of it
  order=()=>{const l=d.s.map((_,k)=>k);if(swap)[l[d.i],l[d.to]]=[l[d.to],l[d.i]];else l.splice(d.to,0,...l.splice(d.i,1));return l},
  away=()=>{const l=order(),out=[];if(grip){const gap=d.s.length>1?d.s[1].y-d.s[0].y-d.s[0].h:0;let y=d.s[0].y;for(const k of l){out[k]=[0,y-d.s[k].y];y+=d.s[k].h+gap}}else l.forEach((k,n)=>{out[k]=[d.s[n].x-d.s[k].x,d.s[n].y-d.s[k].y]});return out},
  put=()=>{const s=d.s[d.i],x=d.dx=grip?0:d.x-d.x0,y=d.dy=d.y-d.y0+p.scrollTop-d.top,cx=s.x+s.w/2+x,cy=s.y+s.h/2+y,far=k=>Math.hypot(d.s[k].x+d.s[k].w/2-cx,d.s[k].y+d.s[k].h/2-cy);
   // the nearest place, and another one only when it is clearly nearer
   let to=d.s.reduce((a,_,k)=>far(k)<far(a)?k:a,d.to);if(to!==d.to&&far(to)>far(d.to)*.8)to=d.to;
   if(to!==d.to){d.to=to;NATIVE.tick();const a=away();d.l.forEach((c,k)=>{if(k===d.i)return;c.style.transition='transform .2s cubic-bezier(.2,.8,.2,1)';c.style.transform=a[k][0]||a[k][1]?`translate(${a[k][0]}px,${a[k][1]}px)`:''})}
   d.el.style.transform=`translate(${x}px,${y}px) scale(${grip?1.02:1.08})`},
  // near the end of what is seen the panel goes on by itself
  pull=()=>{if(!d||!d.up)return;const r=p.getBoundingClientRect(),b=Math.min(r.bottom,$('etabs').getBoundingClientRect().top||r.bottom),v=Math.hypot(d.x-d.x0,d.y-d.y0)<12?0:d.y<r.top+44?-1:d.y>b-34?1:0;if(v){const was=p.scrollTop;p.scrollTop+=v*6;if(p.scrollTop!==was)put()}requestAnimationFrame(pull)},
  drop=ok=>{clearTimeout(t);const g=d;if(!g||!g.up){d=null;return}const l=order(),to=ok?g.to:g.i,x=g.s[g.i].x+g.dx-g.s[to].x,y=g.s[g.i].y+g.dy-g.s[to].y;d=null;carry.on=false;p.style.overflowY='';const nums=g.l.map(e=>+e.dataset[key]);
   if(ok&&g.to!==g.i){NATIVE.tick('pop');done(l.map(k=>nums[k]))}else ED.pane(true);
   // from the finger to its place
   const e=cards()[to];if(e)e.animate([{transform:`translate(${x}px,${y}px) scale(${grip?1.02:1.08})`,zIndex:3},{transform:'none',zIndex:3}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'})};
 p.addEventListener('pointerdown',e=>{if(d&&d.up){if(d.far)drop(false);return}const b=e.target.closest(sel),g=grip&&e.target.closest(grip);clearTimeout(t);d=null;if(!b||!can()||cards().length<2)return;d={el:b,id:e.pointerId,x:e.clientX,y:e.clientY};if(g)lift();else t=setTimeout(lift,300)});
 p.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;if(!d.up){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){clearTimeout(t);d=null}return}d.x=e.clientX;d.y=e.clientY;put()});
 const mine=e=>d&&d.far&&[...e.changedTouches].find(f=>f.identifier===d.t);
 p.addEventListener('touchstart',e=>{if(d&&d.t===undefined)d.t=e.changedTouches[0].identifier},{passive:true});
 p.addEventListener('touchmove',e=>{if(d&&d.up&&e.cancelable)e.preventDefault();const f=mine(e);if(f){d.x=f.clientX;d.y=f.clientY;put()}},{passive:false});
 p.addEventListener('touchend',e=>{if(mine(e))drop(true)});p.addEventListener('touchcancel',()=>{if(d&&d.up)drop(false)});p.addEventListener('dragstart',e=>e.preventDefault());
 // the click that ends a move is not a touch on what was moved
 p.addEventListener('click',e=>{if(moved){moved=false;e.stopImmediatePropagation();e.preventDefault()}},true);
 p.addEventListener('pointerup',e=>{if(d&&e.pointerId!==d.id)return;if(d&&d.up){moved=true;setTimeout(()=>{moved=false},60)}drop(true)});p.addEventListener('pointercancel',e=>{if(d&&e.pointerId!==d.id)return;if(d&&d.up&&d.t!==undefined)d.far=true;else drop(false)});p.addEventListener('contextmenu',e=>{if(e.target.closest(sel))e.preventDefault()})};
carry.keep=e=>{if(carry.on&&e.cancelable)e.preventDefault()};
// only while something is edited: elsewhere a page scrolls without asking anybody
carry.guard=on=>window[on?'addEventListener':'removeEventListener']('touchmove',carry.keep,{passive:false,capture:true});
