// What a person writes into a widget, in the editor: lines to tick off, habits, a day to wait for, a note. The same page opens over the
// home screen too (widget/PageActivity.kt), and whichever of the two wrote last is the one that counts.
const PAGET=['page','תוכן','pen'];
const PUI={
 get kind(){return ED.a.page},get q(){return ED.face.page||{}},
 // one change is one step back
 edit(fn){const q=clone(this.q);if(fn(q)===false)return;for(const k in q)if(q[k]===undefined||q[k]===''||k==='y'&&!q.y)delete q[k];if(q.l)q.l=PAGE.kept(q);q.v=Date.now();ED.face.page=q;ED.apply();ED.commit();ED.pane(true)},
 id:()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5),
 on(x){const t=dayNo();return this.kind==='habit'?(x.on||[]).includes(t):this.q.after==='daily'?x.d===t:x.d!==undefined},
 tap(d){NATIVE.tick();
  if(d.pt!==undefined){const t=dayNo(),on=this.on(this.q.l[d.pt]);this.edit(q=>{const x=q.l[d.pt];if(this.kind==='habit')x.on=on?x.on.filter(n=>n!==t):[...x.on||[],t];else if(on)delete x.d;else x.d=t});return}
  if(d.pl!==undefined){this.line(+d.pl);return}
  const [k,v]=d.pd.split(':');if(k==='add')this.add();else if(k==='note')this.note();else if(k==='name')this.name();else if(k==='y')this.edit(q=>{q.y=q.y?0:1});else if(k==='after')this.edit(q=>{q.after=v||undefined})},
 /* ---- writing ---- */
 field:(id,o)=>`<div class="card man"><label>${o.label}<input id="${id}" maxlength="${o.max}" dir="auto" autocomplete="off" enterkeyhint="${o.key||'done'}" value="${esc(o.v||'')}" placeholder="${esc(o.hint||'')}"></label></div>`,
 ready(i,ok){i.focus();const n=i.value.length;try{i.setSelectionRange(n,n)}catch(e){}i.onkeydown=e=>{if(e.key==='Enter'&&i.tagName==='INPUT'){e.preventDefault();ok()}}},
 // one line after another, without closing: whoever writes a list writes all of it
 add(){const hab=this.kind==='habit',L=[];SHEET.open(`<div class="phead"><b>${hab?'הרגל חדש':'שורה חדשה'}</b><button class="ib" id="pg-x" aria-label="סיום">${ic('check')}</button></div>${this.field('pg-v',{label:hab?'מה עושים כל יום':'מה לרשום',max:80,key:'next',hint:hab?'לשתות מים':'לקנות חלב'})}<div class="btns"><button class="cta" id="pg-ok">הוספה</button></div><div id="pg-l"></div>`);
  const i=$('pg-v'),ok=()=>{const t=i.value.trim();if(!t){if(L.length)SHEET.close();else i.focus();return}NATIVE.tick('pop');this.edit(q=>{q.l=[...q.l||[],{i:this.id(),t}]});L.unshift(t);i.value='';i.placeholder='';i.focus();SHEET.flow(()=>{$('pg-l').innerHTML=L.map(t=>`<p class="pgl">${ic('check')}<span>${esc(t)}</span></p>`).join('')})};
  $('pg-ok').onclick=ok;$('pg-x').onclick=()=>{NATIVE.tick();if(i.value.trim())ok();SHEET.close()};this.ready(i,ok)},
 line(n){const x=this.q.l[n];SHEET.open(`<h1>${this.kind==='habit'?'הרגל':'שורה'}</h1>${this.field('pg-v',{label:'מה כתוב',max:80,v:x.t})}<div class="btns"><button class="cta" id="pg-ok">סיום</button><button class="cta alt" id="pg-rm">מחיקה</button></div>`);
  const i=$('pg-v'),rm=()=>{SHEET.close();this.edit(q=>{q.l.splice(n,1)})},ok=()=>{const t=i.value.trim();if(!t){rm();return}SHEET.close();if(t!==x.t)this.edit(q=>{q.l[n].t=t})};$('pg-ok').onclick=()=>{NATIVE.tick('pop');ok()};$('pg-rm').onclick=()=>{NATIVE.tick('pop');rm()};this.ready(i,ok)},
 name(){PAGE.kind=this.kind;const count=this.kind==='count',q=this.q;SHEET.open(`<h1>${count?'לְמה מחכים':'שם לרשימה'}</h1>${this.field('pg-v',{label:'מה כתוב בווידג׳ט',max:24,v:q.n,hint:PAGE.plain(true,q)})}<div class="btns"><button class="cta" id="pg-ok">סיום</button></div>`);
  const i=$('pg-v'),ok=()=>{const t=i.value.trim();SHEET.close();if(t!==(q.n||''))this.edit(q=>{q.n=t})};$('pg-ok').onclick=()=>{NATIVE.tick('pop');ok()};this.ready(i,ok)},
 note(){const q=this.q;SHEET.open(`<h1>פתק</h1><div class="card man"><label>מה כתוב<textarea id="pg-v" maxlength="400" dir="auto" rows="5" placeholder="כל דבר ששווה לזכור">${esc(q.t||'')}</textarea></label></div><div class="btns"><button class="cta" id="pg-ok">סיום</button></div>`);
  const i=$('pg-v');$('pg-ok').onclick=()=>{NATIVE.tick('pop');const t=i.value.trim();SHEET.close();if(t!==(q.t||''))this.edit(q=>{q.t=t})};this.ready(i)},
 /* ---- a day ---- */
 iso:n=>n===undefined?'':dayOf(n).toISOString().slice(0,10),
 say:n=>{const D=dayOf(n);return `${D.getUTCDate()} ב${HMON.he[D.getUTCMonth()]} ${D.getUTCFullYear()}`},
 date(k,s){const n=s?Math.round(Date.parse(s+'T00:00Z')/864e5):undefined;if(n===undefined||n===this.q[k])return;this.edit(q=>{if(k==='to'&&q.from===undefined)q.from=dayNo();q[k]=n})},
 day:(k,n,v,none)=>`<label class="card zone day"><span><b>${n}</b><small>${v===undefined?none:PUI.say(v)}</small></span>${ic('chev')}<input type="date" data-pday="${k}" value="${PUI.iso(v)}" min="1900-01-01" max="2199-12-31" aria-label="${n}"></label>`,
 row(x,i,many){return `<div class="ln" data-pi="${i}"><button class="tk" data-pt="${i}" ${press(this.on(x))} aria-label="${esc(x.t)}, ${this.kind==='habit'?'נעשה היום':'בוצע'}"><i>${ic('check')}</i></button><button class="lt" data-pl="${i}" dir="auto">${esc(x.t)}</button>${many?'<i class="gp" aria-hidden="true"></i>':''}</div>`}
};
PANES.page=f=>{const q=f.page||{},k=PUI.kind;PAGE.kind=k;const named=(b,s)=>`<button class="card zone" data-pd="name"><span><b>${b}</b><small>${esc(s)}</small></span>${ic('chev')}</button>`,name=q.n||PAGE.plain(true,q);
 if(k==='note')return `<button class="card notec" data-pd="note" dir="auto">${q.t?esc(q.t):'<small>נגיעה כאן פותחת את הכתיבה</small>'}</button><p class="hint">במסך הבית, נגיעה בפתק פותחת אותו לכתיבה.</p>`;
 if(k==='count')return `${named('למה מחכים',name)}${PUI.day('to','באיזה יום',q.to,'עוד לא נבחר. בינתיים סופרים לשנה החדשה')}<button class="tog" data-pd="y" ${press(q.y)}><span>כל שנה מחדש<small>יום הולדת, יום נישואים</small></span><i></i></button>${q.to!==undefined&&!q.y?PUI.day('from','מתי מתחילים לספור',q.from,''):''}`;
 const l=(q.l||[]).map((x,i)=>[x,i]).filter(([x])=>PAGE.kept(q).includes(x));
 return `<div id="pg-in">${l.map(([x,i])=>PUI.row(x,i,l.length>1)).join('')}</div><button class="ln new" data-pd="add"><span class="tk"><i>${ic('plus')}</i></span><span class="lt">${k==='habit'?'הרגל חדש':'שורה חדשה'}</span></button>
 ${k==='todo'?`<h2>מה קורה למה שסומן</h2><div class="seg">${[['','נשאר'],['clear','נעלם למחרת'],['daily','חוזר כל בוקר']].map(([v,n])=>`<button data-pd="after:${v}" ${press((q.after||'')===v)}>${n}</button>`).join('')}</div>`:''}${named('שם',name)}<p class="hint">במסך הבית, נגיעה בסימן מסמנת, ונגיעה במילים פותחת את ${k==='habit'?'השבוע כולו':'הרשימה'}.</p>`};
$('pane').addEventListener('change',e=>{const k=e.target.dataset.pday;if(k)PUI.date(k,e.target.value)});
// on a computer the calendar opens only from its little sign
$('pane').addEventListener('click',e=>{const i=e.target.closest('[data-pday]');if(i&&i.showPicker&&!NATIVE.real())try{i.showPicker()}catch(e){}});
carry('pi',{grip:'.gp',can:()=>true,done:l=>PUI.edit(q=>{const a=q.l,on=new Set(l);q.l=[...l.map(i=>a[i]),...a.filter((_,i)=>!on.has(i))]})});
