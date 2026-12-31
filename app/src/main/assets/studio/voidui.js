// How the invisible folder is set out, in the editor; and the finger that scrolls it on the stage, as it will on the home screen.
const GRIDT=['grid','סידור','parts'];
const VOIDUI={
 set(k,v){ED.face.fold={...ED.face.fold,g:{...VOID.of(ED.face.fold),[k]:v}}},
 tap(d){const g=VOID.of(ED.face.fold),[k,v]=d.gd.split(':');NATIVE.tick();
  if(k==='c')this.set('c',Math.min(8,Math.max(1,g.c+ +v)));else if(k==='r')this.set('r',Math.min(6,Math.max(1,g.r+ +v)));else if(k==='h')this.set('h',Math.min(6,Math.max(1,VOID.hold(g)+ +v)));
  // it begins with the size they have now
  else if(k==='by'){if(v===g.by)return;if(v==='px'){setCanvas(ED.live.cv);this.set('px',Math.min(120,Math.max(36,Math.round(ex(VOID.sums(g).z)/VOID.U/2)*2)))}this.set(k,v)}else if('t all w'.split(' ').includes(k))this.set(k,g[k]?0:1);else this.set(k,v);
  ED.apply();ED.commit();ED.pane(true)},
 slide(k,v){this.set(k,v);ED.apply();return k==='px'?v+'':Math.round(v*100)+'%'}};
PANES.grid=(f,a)=>{const g=VOID.of(f.fold);g.h=VOID.hold(g);const x=g.dir==='x',seg=(k,l)=>`<div class="seg">${l.map(([v,n])=>`<button data-gd="${k}:${v}" ${press(g[k]===v)}>${n}</button>`).join('')}</div>`,pc=v=>Math.round(v*100)+'%',
  step=(k,n,lo,hi)=>`<div class="step"><span>${n}</span><button class="ib" data-gd="${k}:-1" aria-label="${n}, אחד פחות" ${g[k]<=lo?'disabled':''}>−</button><b>${g[k]}</b><button class="ib" data-gd="${k}:1" aria-label="${n}, אחד יותר" ${g[k]>=hi?'disabled':''}>+</button></div>`,
  tog=(k,n,s)=>`<button class="tog" data-gd="${k}" ${press(g[k])}><span>${n}<small>${s}</small></span><i></i></button>`;
 return `<h2 style="margin-top:0">גלילה</h2>${seg('dir',[['y','למעלה ולמטה'],['x','לצדדים']])}
 <h2>מה קובעים</h2>${seg('by',[['c','כמה בשורה'],['px','גודל האייקונים']])}
 ${g.by==='px'?slider('g:px',['גודל האייקונים',36,120,2,v=>v+''],g.px)+slider('g:s',['מרווח ביניהם',.02,.7,.02,pc],g.s)+`<p class="hint">הם נשארים בגודל הזה גם כשמקטינים את התיקייה במסך הבית: פשוט נכנסים פחות, והשאר בגלילה. שם שאין לו מקום לא מוצג.</p>`
  :step('c',x?'אפליקציות לרוחב':'אפליקציות בשורה',1,8)+(x?step('r','שורות',1,6):'')+slider('g:z',['כמה מהמקום הם ממלאים',.5,1,.02,pc],g.z)}${x?'':tog('w','שורות שלמות','המרווח מסתדר לבד, ושום שורה לא נחתכת בקצה')+(g.w||g.by==='px'?'':slider('g:g',['מרווח בין שורות',0,.6,.02,pc],g.g))}
 <h2>מראה</h2>${seg('as',[['full','אייקונים מלאים'],['ink','סימן בצבע אחד']])}
 ${g.as==='full'?`<div class="g5 vsh">${Object.entries(VSH).map(([k,[n,d]])=>`<button class="tile" data-gd="d:${k}" ${press(g.d===k)}><svg viewBox="-56 -56 112 112" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>${n}</button>`).join('')}</div>`:''}
 ${tog('t','שמות מתחת לאייקונים','בצבע של השמות והסימנים, בלשונית צבע')}
 <h2>נגיעה</h2>${tog('all','מקום ריק פותח את כל התיקייה','נגיעה בין האייקונים פותחת אותה כמו תיקייה רגילה')}
 ${x?`<h2>אחיזה של האצבע</h2>${step('h','כמה מוקדם התיקייה תופסת',1,6)}<p class="hint">קופץ תפריט של לחיצה ארוכה אחרי החלקה? להוריד. מסך הבית מחליף דף במקום לגלול? להעלות.</p>`:''}
 <p class="hint">במסך הבית גוללים ישר בתוך הווידג׳ט, בלי לפתוח כלום. אפשר לנסות כאן, על התצוגה למעלה.</p>${PANES.opts(f,a)}`};
(()=>{const e=$('stage'),can=()=>ED.on&&ED.a&&ED.a.grid&&!SHEET.on;let d=null;
 const hold=p=>Math.min(VOID.lim,Math.max(0,p)),soft=p=>{const q=hold(p);return q+(p-q)*.28},put=p=>VOID.show(p),
  glide=v=>{const go=()=>{if(!can()){VOID.stop();return}let p=VOID.pos;const q=hold(p);if(p!==q){p+=(q-p)*.22;v=0;if(Math.abs(p-q)<.6)p=q}else{p+=v;v*=.955}put(p);VOID.raf=Math.abs(v)>.25||p!==hold(p)?requestAnimationFrame(go):0};VOID.raf=requestAnimationFrame(go)};
 e.addEventListener('pointerdown',ev=>{if(!can())return;const [a,b]=ED.live.point(ev),w=ED.live.cv;if(a<-30||b<-30||a>w.w+30||b>w.h+30)return;ev.stopPropagation();if(d)return;VOID.stop();FOLD.d=ED.a.fold;setCanvas(ED.live.cv);FOLD.q=ED.face.fold||{};VOID.lim=VOID.far();const x=VOID.of(ED.face.fold).dir==='x';d={id:ev.pointerId,x,s:x&&(ED.face.o||{}).lang!=='en'?1:-1,at:x?a:b,p:VOID.pos,h:[]};try{e.setPointerCapture(ev.pointerId)}catch(q){}},true);
 e.addEventListener('pointermove',ev=>{if(!d||ev.pointerId!==d.id)return;ev.stopPropagation();const [a,b]=ED.live.point(ev),m=(d.x?a:b)-d.at;if(!d.on&&Math.abs(m)<10)return;d.on=true;const p=d.p+m*d.s;d.h.push([ev.timeStamp,p]);if(d.h.length>5)d.h.shift();put(soft(p))},true);
 const up=ev=>{if(!d||ev.pointerId!==d.id)return;ev.stopPropagation();const h=d.h,on=d.on;d=null;if(on){const a=h[0],b=h[h.length-1],t=b[0]-a[0];glide(t>0&&ev.timeStamp-b[0]<60?(b[1]-a[1])/t*16:0)}};
 e.addEventListener('pointerup',up,true);e.addEventListener('pointercancel',up,true)})();
