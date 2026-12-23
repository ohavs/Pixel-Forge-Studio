// Small interface kit: icons, sliders, sheet, toast, storage and the bridge to the phone.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const IC={grid:'<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2"/>',
gear:'<circle cx="12" cy="12" r="3.200"/><path d="M12 3.500v2.300M12 18.200v2.300M3.500 12h2.300M18.200 12h2.300M6 6l1.600 1.600M16.400 16.400L18 18M18 6l-1.600 1.600M7.600 16.400L6 18"/>',
watch:'<rect x="6" y="6" width="12" height="12" rx="4"/><path d="M8.500 6l.6-3h5.800l.6 3M8.500 18l.6 3h5.800l.6-3M12 9.500V12l1.700 1"/>',widget:'<rect x="4" y="4" width="16" height="7.500" rx="2.500"/><rect x="4" y="14.500" width="6.500" height="5.500" rx="2"/><rect x="13.500" y="14.500" width="6.500" height="5.500" rx="2"/>',
back:'<path d="M9.500 5.500L16 12l-6.500 6.500"/>',undo:'<path d="M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2"/>',redo:'<path d="M15 7l4 4-4 4M19 11h-9a5 5 0 0 0 0 10h2"/>',
color:'<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.700-2.200-.4-1.500.4-2.800 2-2.800h2.200c1.700 0 2.600-1.300 2.600-3 0-5-3.800-9-8.500-9z"/><circle cx="8" cy="10" r=".8"/><circle cx="12" cy="7.500" r=".8"/><circle cx="16" cy="10" r=".8"/>',parts:'<circle cx="8" cy="8" r="4"/><rect x="14" y="4.500" width="6.500" height="7" rx="2.200"/><path d="M4.500 17.500h15"/><path d="M4.500 17.500h9" stroke-width="4"/>',
motion:'<path d="M4 15c2-8 5-8 6.500-3s4 5 5 0 2.500-5 4.500-4"/><path d="M4 20h16"/>',moon:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',trash:'<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',plus:'<path d="M12 5v14M5 12h14"/>',down:'<path d="M12 4v11M7.500 11L12 15.500 16.500 11M5 20h14"/>',play:'<path d="M8 5.500v13l10.500-6.500z"/>',home:'<path d="M4.500 11L12 4.500l7.500 6.500M7 9.500V19h10V9.500"/>',info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>',reset:'<path d="M5 12a7 7 0 1 0 2.200-5.100L5 9M5 4.500V9h4.500"/>',clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.200 2"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const press=on=>`aria-pressed="${!!on}"`;

/* ---------- phone bridge ---------- */
const NATIVE=(()=>{const w=new Map();let n=0;const on={};window.__native=(id,o)=>{if(typeof id==='string'){on[id]&&on[id](o);return}const f=w.get(id);if(f){w.delete(id);o&&o.error?f[1](Object.assign(new Error(o.error),{why:o.why})):f[0](o)}};
 const real=()=>window.Phone,mock={init:()=>({version:'1.0.0',h24:true}),watch:()=>({state:'ok',name:'Galaxy Watch Ultra'}),update:()=>({latest:false}),push:()=>({ok:true}),file:()=>({}),widget:()=>({ok:true}),pin:()=>({ok:true}),widgets:()=>({list:[]}),weather:()=>({ok:true}),begin:()=>({}),files:()=>({}),ready:()=>({})};
 return {on,real:()=>!!real(),call(op,a={}){if(!real())return new Promise(r=>setTimeout(()=>r((mock[op]||(()=>({})))(a)),op==='push'?1200:60));const id=++n;return new Promise((a1,b)=>{w.set(id,[a1,b]);real().post(id,op,JSON.stringify(a))})},
 tick(k='tick'){try{real()?real().haptic(k):navigator.vibrate&&navigator.userActivation?.hasBeenActive&&navigator.vibrate(k==='tick'?6:14)}catch(e){}}}})();

/* ---------- storage ---------- */
const S=(()=>{let s={pal:{},mine:[],wid:[],h24:null,at:{}};try{s={...s,...JSON.parse(localStorage.getItem('studio')||'{}')}}catch(e){}return s})();
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('studio',JSON.stringify(S))}catch(e){toast('אין מקום לשמור עוד עיצובים. כדאי למחוק כמה ישנים.')}},150)};
const clone=o=>structuredClone(o);

/* ---------- toast and sheet ---------- */
let toastT=0;const toast=(m,ms=2600)=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)};
const SHEET={open(html,full){const c=$('sheetc');c.className=full?'full':'';c.innerHTML=html;[...c.children].forEach((e,i)=>e.style.setProperty('--i',Math.min(i,8)));c.scrollTop=0;$('sheet').style.setProperty('--dy','0px');document.body.classList.add('sheet-on');this.on=true},close(){this.on=false;document.body.classList.remove('sheet-on');this.done&&this.done();this.done=null}};
(()=>{const s=$('sheet'),g=s.querySelector('.grab');let y0,t0,dy=0;g.onpointerdown=e=>{y0=e.clientY;t0=e.timeStamp;dy=0;g.setPointerCapture(e.pointerId);s.classList.add('drag')};g.onpointermove=e=>{if(y0===undefined)return;dy=Math.max(-20,e.clientY-y0);s.style.setProperty('--dy',dy+'px')};g.onpointerup=g.onpointercancel=e=>{if(y0===undefined)return;const v=dy/(e.timeStamp-t0+1);y0=undefined;s.classList.remove('drag');if(dy>120||v>.5&&dy>20)SHEET.close();else s.style.setProperty('--dy','0px')};$('scrim').onclick=()=>SHEET.close()})();

/* ---------- slider: the whole bar is the handle ---------- */
const slider=(id,[n,a,b,st,f],v,cls='')=>`<div class="sl ${cls}" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="${a}" aria-valuemax="${b}" aria-valuenow="${v}" data-sl="${id}" data-a="${a}" data-b="${b}" data-s="${st}" style="--v:${(v-a)/(b-a)}"><i></i><b>${n}</b><span>${f(v)}</span></div>`;
const wireSliders=(root,onInput,onDone)=>root.querySelectorAll('.sl').forEach(e=>{const a=+e.dataset.a,b=+e.dataset.b,s=+e.dataset.s;let v0,x0,y0,on=false,last;
 const put=(v,fin)=>{v=Math.min(b,Math.max(a,Math.round(v/s)*s));if(v!==last){last=v;e.style.setProperty('--v',(v-a)/(b-a));e.setAttribute('aria-valuenow',v);const t=onInput(e.dataset.sl,v);if(t!==undefined)e.lastElementChild.textContent=t;if(v===a||v===b)NATIVE.tick()}if(fin)onDone&&onDone(e.dataset.sl,v)};
 e.onpointerdown=ev=>{x0=ev.clientX;y0=ev.clientY;v0=+e.getAttribute('aria-valuenow');last=v0;on=true;e.setPointerCapture(ev.pointerId)};
 e.onpointermove=ev=>{if(!on)return;const dx=x0-ev.clientX;if(Math.abs(dx)<4&&last===v0)return;put(v0+dx/e.offsetWidth*(b-a))};
 e.onpointerup=ev=>{if(!on)return;on=false;if(Math.abs(ev.clientX-x0)<4&&Math.abs(ev.clientY-y0)<4){const r=e.getBoundingClientRect();put(a+(r.right-ev.clientX)/r.width*(b-a),true)}else put(last,true)};
 e.onpointercancel=()=>{if(on){on=false;put(v0,true)}};
 e.onkeydown=ev=>{const d={ArrowLeft:1,ArrowUp:1,ArrowRight:-1,ArrowDown:-1}[ev.key];if(d){ev.preventDefault();last=undefined;put(+e.getAttribute('aria-valuenow')+d*s*2,true)}}});
