// People and quick actions in the editor: who is in the widget, what a touch on them does and which photograph they have, and which buttons stand in which order.
const HOWN=[['tel','שיחה'],['sms','הודעה'],['wa','WhatsApp']];
const KUI={
 /* ---- one person ---- */
 // only the one that was touched in the phone's own list arrives
 async contact(){const r=await NATIVE.call('contact').catch(()=>({}));if(!r.v)return null;const v=r.v.replace(/[^\d+*#]/g,'');if(!v){toast('לאיש הקשר הזה אין מספר');return null}return {t:'tel',v,n:(r.n||r.v).trim().slice(0,24)}},
 round:x=>x.p?`<img class="aic man" src="${PIC.url(x.p.i,1)}" alt="" style="object-position:${x.p.x*100}% ${x.p.y*100}%" draggable="false">`:`<span class="aic man" style="background:${FTINT[x.t]}">${esc(FOLD.letter(x))}</span>`,
 // everything about them on one sheet. ok gets them as they are now, null when they are to go
 person(x,{ok,rm,one,cta='סיום'}){x=clone(x);const draw=()=>{SHEET.open(`<div class="phead fo">${this.round(x)}<b>${esc(x.n)}</b></div><div class="card man"><label>שם<input id="kp-n" maxlength="24" dir="auto" autocomplete="off" enterkeyhint="done" value="${esc(x.n)}"></label></div>
   <h2>${one?'נגיעה בתמונה':'מה עושה נגיעה'}</h2><div class="seg" id="kp-t">${HOWN.map(([k,n])=>`<button data-v="${k}" ${press(x.t===k)}>${n}</button>`).join('')}</div>
   <h2>תמונה</h2>${x.p?`<div class="kpf"><div class="kpw" id="kp-p"><img alt="" src="${PIC.url(x.p.i)}" draggable="false"></div><div class="kpb">${slider('near',['קירוב',1,3,.1,PICUI.far],x.p.z||1)}<button class="cta alt sm" id="kp-c">תמונה אחרת</button><button class="cta alt sm" id="kp-x">בלי תמונה</button></div></div>`
    :'<button class="cta alt wide" id="kp-c">בחירה מהגלריה</button><p class="hint">התמונה ששמורה באנשי הקשר דורשת גישה לכולם, ולכן היא נבחרת מהגלריה.</p>'}
   <div class="btns"><button class="cta" id="kp-ok">${cta}</button>${rm?'<button class="cta alt" id="kp-rm">הסרה</button>':''}</div>`,true);
   const name=()=>{x.n=$('kp-n').value.trim()||x.n};$('kp-n').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
   $('kp-t').onclick=e=>{const b=e.target.closest('button');if(!b)return;NATIVE.tick();x.t=b.dataset.v;[...$('kp-t').children].forEach(c=>c.setAttribute('aria-pressed',c===b))};
   $('kp-c').onclick=async e=>{const b=e.currentTarget;if(b.disabled)return;NATIVE.tick('pop');name();b.disabled=true;b.setAttribute('aria-busy','true');const l=await PICUI.pick(1).catch(e=>{oops(e,'התמונה לא נכנסה. אפשר לנסות שוב');return []});if(!b.isConnected)return;if(l.length){const {i,w,h,x:X,y:Y}=l[0];x.p={i,w,h,x:X,y:Y}}draw()};
   if(x.p){$('kp-x').onclick=()=>{NATIVE.tick();name();delete x.p;draw()};this.frame($('kp-p'),x.p)}
   if(rm)$('kp-rm').onclick=()=>{NATIVE.tick('pop');SHEET.done=null;SHEET.close();rm()};
   $('kp-ok').onclick=()=>{NATIVE.tick('pop');name();SHEET.done=null;SHEET.close();ok(x)}};const was=SHEET.done;draw();SHEET.done=was},
 // the photograph moves under one finger and comes nearer under two
 frame(box,p){const im=box.firstElementChild,n=box.clientWidth,at=new Map();let g=null;const sl=box.parentNode.querySelector('.sl'),lay=()=>{const [x,y,w,h]=PIC.lay(p,0,0,n,n);im.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`},near=v=>{if(v>1)p.z=+v.toFixed(3);else delete p.z;lay()},
   mid=()=>{const l=[...at.values()];return l.length>1?[(l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2,Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1])]:[...l[0],0]},hold=(v,b,s)=>+Math.min(1-Math.min(.5,b/2/s),Math.max(Math.min(.5,b/2/s),v)).toFixed(4),from=()=>{const [,,w,h]=PIC.lay(p,0,0,n,n);g={m:mid(),x:hold(p.x,n,w),y:hold(p.y,n,h),z:p.z||1}};
  lay();wireSliders(box.parentNode,(id,v)=>{near(v);return PICUI.far(v)},()=>{});for(const t of ['touchstart','touchmove'])box.addEventListener(t,e=>{e.stopPropagation();e.cancelable&&e.preventDefault()},{passive:false});
  box.onpointerdown=e=>{if(at.size>1)return;at.set(e.pointerId,[e.clientX,e.clientY]);box.setPointerCapture(e.pointerId);from()};
  box.onpointermove=e=>{if(!at.has(e.pointerId))return;at.set(e.pointerId,[e.clientX,e.clientY]);const m=mid();if(g.m[2]>0&&m[2]>0){const z=Math.min(3,Math.max(1,g.z*m[2]/g.m[2]));near(z);sl.style.setProperty('--v',(z-1)/2);sl.setAttribute('aria-valuenow',z);sl.lastElementChild.textContent=PICUI.far(z)}
   const [,,w,h]=PIC.lay(p,0,0,n,n);p.x=hold(g.x-(m[0]-g.m[0])/w,n,w);p.y=hold(g.y-(m[1]-g.m[1])/h,n,h);lay()};
  box.onpointerup=box.onpointercancel=e=>{if(at.delete(e.pointerId)&&at.size)from()}},
 /* ---- in the editor ---- */
 // the same person can stand there twice only when a touch does something else
 twice(l,x){const on=l.some(y=>FOLD.id(y)===FOLD.id(x));if(on)toast(`${x.n} כבר בווידג׳ט`);return on},
 async add(){const one=FOLD.d.one,x=await this.contact();if(!x||!ED.on||!ED.a.fold)return;const q=FUI.q;
  if(one&&q.l&&q.l[0]){const {p,t}=q.l[0];x.t=t}this.person(x,{one,cta:one?'סיום':'הוספה',ok:x=>{if(!one&&this.twice(q.l||[],x))return;FUI.edit(q=>{q.l=one?[x]:[...q.l||[],x]})}})},
 item(i){const x=FUI.list(FUI.q)[i],one=FOLD.d.one;if(!x)return;if(x.t==='act'){this.act(i,x);return}if(!HOWS[x.t]||FOLD.kind!=='people'){FUI.item(i);return}
  this.person(x,{one,ok:y=>FUI.edit(q=>{q.l=q.l.map((z,k)=>k===i?y:z)}),rm:()=>FUI.edit(q=>{q.l=q.l.filter((_,k)=>k!==i);if(!q.l.length)delete q.l})})},
 // a button: its name, how long the timer runs, or out
 act(i,x){const [k,m]=x.v.split(':'),timer=k==='TIMER',put=y=>FUI.edit(q=>{FUI.put(q,FUI.list(q).map((z,n)=>n===i?FUI.bare(y):z))});let v=x.v;
  SHEET.open(`<div class="phead fo">${FUI.pic(x)}<b>${esc(KEY.look(x).n)}</b></div>${timer?`<h2>כמה זמן</h2><div class="chips" id="ka-m">${['',1,3,5,10,15,20,30,45,60].map(n=>`<button data-m="${n}" ${press((m||'')===String(n))}>${n?n+' דק׳':'לבחור בכל פעם'}</button>`).join('')}</div>`:''}<div class="card man"><label>שם<input id="ka-n" maxlength="18" dir="rtl" autocomplete="off" enterkeyhint="done" value="${esc(x.n||'')}" placeholder="${esc(KEY.name(x.v,1))}"></label></div><div class="btns"><button class="cta" id="ka-ok">סיום</button><button class="cta alt" id="ka-rm">הסרה</button></div>`);
  if(timer)$('ka-m').onclick=e=>{const b=e.target.closest('button');if(!b)return;NATIVE.tick();v='TIMER'+(b.dataset.m?':'+b.dataset.m:'');$('ka-n').placeholder=KEY.name(v,1);[...$('ka-m').children].forEach(c=>c.setAttribute('aria-pressed',c===b))};
  $('ka-ok').onclick=()=>{NATIVE.tick('pop');const n=$('ka-n').value.trim();SHEET.close();if(n!==(x.n||'')||v!==x.v)put({t:'act',v,n})};$('ka-rm').onclick=()=>{NATIVE.tick('pop');SHEET.close();FUI.edit(q=>{FUI.put(q,FUI.list(q).filter((_,n)=>n!==i))})}},
 // a touch puts a button in, a second one takes it out
 acts(b){const on=v=>FUI.list(FUI.q).some(x=>x.t==='act'&&x.v.split(':')[0]===v);b.innerHTML=`<div class="g4 acts" id="ka-l">${Object.keys(KEYS).filter(KEY.there).map(v=>`<button class="tile act" data-v="${v}" ${press(on(v))}>${FUI.pic({t:'act',v})}<span>${esc(KEY.name(v,1))}</span></button>`).join('')}</div>`;
  $('ka-l').onclick=e=>{const t=e.target.closest('[data-v]');if(!t)return;const v=t.dataset.v,was=on(v);NATIVE.tick(was?'tick':'pop');FUI.edit(q=>{const l=FUI.list(q);FUI.put(q,was?l.filter(x=>x.t!=='act'||x.v.split(':')[0]!==v):[...l,{t:'act',v}])});t.setAttribute('aria-pressed',!was)}},
 pane(f,a){const q=f.fold||{},{kind,one}=a.fold,l=FOLD.items(),own=!!(q.l&&q.l.length),row=`<button class="card zone" data-fd="name"><span><b>שם</b><small>${esc(FOLD.name(true))}</small></span>${ic('chev')}</button>`;
  if(kind==='people'&&!own)return `<button class="cta wide" data-fd="who">בחירה מאנשי הקשר</button><p class="hint">לווידג׳ט מגיע רק מי שבוחרים, ומי שמוצג עכשיו הוא דוגמה.</p>`;
  if(one)return `<button class="card zone" data-fi="0">${this.round(q.l[0])}<span><b>${esc(q.l[0].n)}</b><small>שם, תמונה ומה עושה נגיעה</small></span>${ic('chev')}</button><button class="cta alt wide" data-fd="who">מישהו אחר</button>`;
  return `<div class="g4 acts" id="fo-in">${l.map((x,i)=>`<button class="tile act" data-fi="${i}">${kind==='people'?this.round(x):FUI.pic(x)}<span>${esc(x.n)}</span></button>`).join('')}<button class="tile act add" data-fd="${kind==='people'?'who':'add'}"><span class="aic none">${ic('plus')}</span><span>הוספה</span></button></div>${l.length>1?'<p class="hint">לחיצה ארוכה וגרירה משנות את הסדר.</p>':''}${kind==='keys'?'<p class="hint">פנס וצליל מראים מה המצב שלהם עכשיו. כאן הם מוצגים דולקים.</p>':''}${row}`},
 /* ---- before it goes to the home screen ---- */
 // a widget of people has nobody in it until they are chosen, so that comes first. null when the person thought better of it
 who(f){const one=BY[f.d].fold.one;return new Promise(ok=>{const l=[];
  const sheet=()=>{SHEET.open(`<h1>מי יהיה בווידג׳ט</h1><div class="g4 acts" id="kw-l">${l.map((x,i)=>`<button class="tile act" data-i="${i}">${this.round(x)}<span>${esc(x.n)}</span></button>`).join('')}<button class="tile act add" id="kw-a"><span class="aic none">${ic('plus')}</span><span>הוספה</span></button></div><p class="hint">לווידג׳ט מגיע רק מי שבוחרים. נגיעה במי שנבחר משנה תמונה, שם ומה קורה בנגיעה.</p><div class="btns"><button class="cta" id="kw-ok">הוספה למסך הבית</button></div>`,true);SHEET.done=()=>ok(null);
   $('kw-l').onclick=e=>{const b=e.target.closest('button');if(!b)return;NATIVE.tick();if(b.id==='kw-a')more();else{const i=+b.dataset.i;edit(l[i],x=>{l[i]=x;sheet()},()=>{l.splice(i,1);l.length?sheet():ok(null)})}};$('kw-ok').onclick=()=>{NATIVE.tick('pop');SHEET.done=null;SHEET.close();ok(l)}};
  // to leave the sheet of one person is to go back to all of them
  const edit=(x,done,rm)=>{this.person(x,{one,rm,cta:one?'הוספה למסך הבית':'סיום',ok:done});SHEET.done=()=>setTimeout(()=>l.length?sheet():ok(null))},
   more=async()=>{const x=await this.contact();if(!x){if(!l.length&&!SHEET.on)ok(null);return}edit(x,y=>{if(!this.twice(l,y))l.push(y);one?ok(l):sheet()})};more()})}
};
FUI.add_act=b=>KUI.acts(b);
