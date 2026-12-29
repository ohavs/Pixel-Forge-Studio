// The cities of a world clock, in the editor: which, in what order, and what each is called here.
IC.globe='<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.600 2.300 3.900 5.100 3.900 8.500s-1.300 6.200-3.900 8.500c-2.600-2.300-3.900-5.100-3.900-8.500s1.300-6.200 3.900-8.500z"/>';
const WORLDT=['world','ערים','globe'];
const WUI={
 // how many cities this size of this design has room for
 get fit(){return ED.a.fit[ED.item.shape]||1},
 // the list under the finger; one that nobody touched begins as what it already shows
 get l(){WORLD.set(ED.face.world,ED.a.world);return WORLD.q?WORLD.l:WORLD.l.slice(0,this.fit)},
 is:(a,b)=>a.z===b.z&&a.a===b.a&&a.o===b.o,
 // one change is one step back
 edit(fn){const l=clone(this.l),r=fn(l)||l;ED.face.world=r;ED.apply();ED.commit();ED.pane(true)},
 tap(d){NATIVE.tick();if(d.wl!==undefined)this.city(+d.wl);else this.pick()},
 say(i){return WORLD.text('zg',i,true)},
 row(c,i,many){return `<div class="ln wo${i<this.fit?'':' off'}" data-wi="${i}"><button class="lt" data-wl="${i}"><b dir="auto">${esc(c.t||c.n)}</b><small>${c.t?esc(c.n)+', ':''}${this.say(i)}</small></button><time>${WORLD.text('zt',i,true)}</time>${many?'<i class="gp" aria-hidden="true"></i>':'<i></i>'}</div>`},
 // a touch puts a city in, a second one takes it out. Where there is room for one only, a touch chooses it
 pick(){const one=this.fit===1,u=new Date(),utc=u.getUTCHours()*60+u.getUTCMinutes(),mine=-u.getTimezoneOffset(),on=c=>(one?this.l.slice(0,1):this.l).some(x=>this.is(x,c));
  const far=c=>{const d=PLACE.off(c.z)-mine,a=Math.abs(d),h=a/60;return d?`${({1:'שעה',2:'שעתיים'})[h]||(a%60?PLACE.hm(h):h)+' שעות'} ${d>0?'קדימה':'אחורה'}`:'אותה שעה כמו כאן'};
  SHEET.open(`<div class="phead"><b>${one?'איזו עיר?':'אילו ערים?'}</b><button class="ib" id="wo-x" aria-label="סיום">${ic('check')}</button></div><label class="find2"><input id="wo-q" type="search" placeholder="חיפוש עיר" autocomplete="off"></label><div id="wo-l"></div>`,true);
  const L=CITIES.map((c,i)=>[c,i]),draw=()=>{const q=$('wo-q').value.trim(),Q=q.toLowerCase(),hit=c=>c.n.includes(q)||c.e.toLowerCase().includes(Q),first=c=>+(c.n.startsWith(q)||c.e.toLowerCase().startsWith(Q));
   $('wo-l').innerHTML=(q?L.filter(([c])=>hit(c)).sort(([a],[b])=>first(b)-first(a)):[...L.filter(([c])=>on(c)),...L.filter(([c])=>!on(c))]).map(([c,i])=>`<button class="tog go town" data-city2="${i}" ${press(on(c))}><span>${esc(c.n)}<small>${far(c)}</small></span><b>${PLACE.hm((utc+PLACE.off(c.z))/60)}</b></button>`).join('')||'<p class="hint">אין עיר כזאת ברשימה. אפשר לבחור עיר אחרת באותה מדינה, ולתת לה שם אחר.</p>'};draw();$('wo-q').oninput=draw;
  $('wo-x').onclick=()=>{NATIVE.tick();SHEET.close()};
  $('wo-l').onclick=e=>{const b=e.target.closest('[data-city2]');if(!b)return;const c=CITIES[+b.dataset.city2],was=on(c);
   if(one){NATIVE.tick('pop');SHEET.close();if(!was)this.edit(()=>[{...c}]);return}
   if(was&&this.l.length<2){toast('צריכה להישאר לפחות עיר אחת');return}if(!was&&this.l.length>=WORLD.MOST){toast(`אפשר עד ${WORLD.MOST} ערים`);return}
   NATIVE.tick(was?'tick':'pop');this.edit(l=>was?l.filter(x=>!this.is(x,c)):[...l,{...c}]);b.setAttribute('aria-pressed',!was);if(!was&&this.l.length>this.fit)toast(`בגודל הזה נכנסות ${this.fit} ערים. הסדר קובע מי`)}},
 // a name of one's own, or out
 city(i){const c=this.l[i];if(!c)return;const many=this.l.length>1;SHEET.open(`<h1>${esc(c.n)}</h1><p class="hint">${WORLD.text('zt',i,true)}, ${this.say(i)}</p><div class="card man"><label>איך לקרוא לה<input id="wo-n" maxlength="20" dir="auto" autocomplete="off" enterkeyhint="done" value="${esc(c.t||'')}" placeholder="${esc(c.n)}"></label></div><p class="hint">אפשר גם שם של מי שגר שם.</p><div class="btns"><button class="cta" id="wo-ok">סיום</button>${many?'<button class="cta alt" id="wo-rm">הסרה</button>':''}</div>`);
  const n=$('wo-n'),ok=()=>{const t=n.value.trim();SHEET.close();if(t!==(c.t||''))this.edit(l=>{if(t&&t!==c.n)l[i].t=t;else delete l[i].t})};n.onkeydown=e=>{if(e.key==='Enter')ok()};$('wo-ok').onclick=()=>{NATIVE.tick('pop');ok()};if(many)$('wo-rm').onclick=()=>{NATIVE.tick('pop');SHEET.close();this.edit(l=>{l.splice(i,1)})}}
};
PANES.world=()=>{const one=WUI.fit===1,l=one?WUI.l.slice(0,1):WUI.l;
 return `<div id="pg-in">${l.map((c,i)=>WUI.row(c,i,l.length>1)).join('')}</div><button class="ln new" data-wa="1"><span class="tk"><i>${ic(one?'globe':'plus')}</i></span><span class="lt">${one?'עיר אחרת':'הוספת עיר'}</span></button><p class="hint">${one?'נגיעה בעיר נותנת לה שם אחר, למשל של מי שגר שם.':l.length>WUI.fit?`בגודל הזה נכנסות ${WUI.fit} ערים, הראשונות ברשימה. גרירה משנה את הסדר.`:'גרירה משנה את הסדר. נגיעה בעיר נותנת לה שם אחר או מסירה אותה.'}</p>`};
carry('wi',{grip:'.gp',can:()=>true,done:l=>WUI.edit(a=>l.map(i=>a[i]))});
