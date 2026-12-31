// "New": a tag on everything the person has not met yet. What the app holds is compared with what it held the last time it was opened,
// so whatever is added later gets its tag by itself: a design (d:), a part (p:), a form of the digital time (t:), a motion (m:), a wallpaper (w:), a row in the settings (s:).
// Something that was there and became better is written in BETTER, with the few words its tag says. A tag goes once its owner was really seen.
const FRESH={
 // rows and places that are not in any list of the studio: a new one is added here and carries data-new="s:…"
 SPOTS:['s:navs','s:look','s:24','s:hands','s:work','s:digits','s:walls','s:areas','s:bits','s:suit','s:air'],
 // only ever added to, at the end: [key, what the tag says]
 BETTER:[
  // 1.0.45: these are moved by the watch itself and not played as a film
  ...['hop','jelly','wave','flip','magnet','swing','breath'].map(m=>['m:wake:'+m,'חלק יותר']),
  ...['reverse','climate','deco','needle','hairline','instrument','fold','overprint','bits','neon'].map(d=>['d:'+d,'תנועה חלקה']),
  // 1.0.46: the counters of a running stopwatch stay in sight while the watch sleeps
  ...['r-dayt','o-speed','i-por','b-nav'].map(d=>['d:'+d,'סטופר ב־AOD']),
  // 1.0.51: the workshop left the dock and is a category of the watches
  ['s:work','עברה לכאן'],
  // 1.0.64: the subjects of the widgets are crossed like the watches
  ['s:navs','גם בווידג׳טים'],
  // 1.0.73: the icons of the invisible folder may keep their size
  ['d:w-void','גודל אייקונים']],
 // what version 1.0.43 brought. For those who had the app before the tags came
 FIRST:['d:v-pat','d:k-any','d:a-open','d:w-light','d:w-alarm'],
 // the wallpapers get tags from 1.0.73 on. Whoever had the app before that had seen all but those that 1.0.72 brought, which came without one
 WALLS:['bubbles','crystal','domes','halo','arches','casa','ember','wedge','flux','leaves','pleats','satin','contour','ridges','scraps','wells'],
 // every key with a number that grows when the thing itself grew: the colours of a design, of a wallpaper
 all(){const k={};for(const a of ALL)if(!GONE.includes(a.id))k['d:'+a.id]=a.p.length;for(const [,,l] of WALLS)for(const [id,,,,,,o] of l)k['w:'+id]=Object.keys(o&&o.sky||{}).length||1;for(const p in DATA)k['p:'+p]=1;for(const t of FORMS.time)k['t:'+t]=1;for(const [s,n] of [['wake',MOTION.WAKE],['tap',MOTION.TAP]])for(const m in n)k[`m:${s}:${m}`]=1;for(const s of this.SPOTS)k[s]=1;return k},
 // before the first screen. A phone that opens Rega for the first time has nothing to catch up with
 start(){const all=this.all(),old=S.known,had=!!(S.at.watch||S.recent.length||S.wid.length);S.fresh=S.fresh||{};
  if(old&&!Object.keys(old).some(k=>k[0]==='w'))for(const k in all)if(k[0]==='w'&&!this.WALLS.includes(k.slice(2)))old[k]=all[k];
  if(old){for(const k in all)if(!old[k])S.fresh[k]='חדש';else if(all[k]>old[k])S.fresh[k]='צבע חדש';for(const [k,t] of this.BETTER.slice(S.better||0))if(!S.fresh[k])S.fresh[k]=t||'מעודכן'}
  else if(had)for(const k of this.FIRST)S.fresh[k]='חדש';
  for(const k in S.fresh)if(!all[k])delete S.fresh[k];S.known=all;S.better=this.BETTER.length;save();this.dots()},
 has(k){return !!(k&&S.fresh&&S.fresh[k])},any(f){return Object.keys(S.fresh||{}).some(f)},
 of(it){return it&&it.id?'d:'+it.id:it&&it.w?'w:'+it.w:''},
 // the tag itself; short: only that there is something new, for small pictures
 tag(k,short){return this.has(k)?`<em class="nw">${short?'חדש':esc(S.fresh[k])}</em>`:''},
 cat(c){return c.make?this.has('s:work')||this.has('s:digits'):c.items.some(i=>this.has(this.of(i)))},
 // seen: it is not new any more, but its tag stays where it is until the person turns away
 see(k){if(!this.has(k))return;delete S.fresh[k];save();this.dots()},
 /* ---- lists: whatever carries data-new and stood in sight for a moment ---- */
 watch(root){if(!this.eye){const t=new Map();this.eye=new IntersectionObserver(l=>{for(const e of l){const k=e.target.dataset.new;clearTimeout(t.get(e.target));if(e.isIntersecting)t.set(e.target,setTimeout(()=>{if(e.target.isConnected&&!document.hidden){this.see(k);this.eye.unobserve(e.target)}},1400))}},{threshold:.7})}
  root.querySelectorAll('[data-new]').forEach(e=>{const k=e.dataset.new;if(!this.has(k))return;if(!e.querySelector('.nw'))e.insertAdjacentHTML('beforeend',this.tag(k,true));if(!('keep' in e.dataset))this.eye.observe(e)})},
 /* ---- the deck: the watch in front, once it stands still ---- */
 front(it){clearTimeout(this.t);const k=this.of(it);if(this.has(k))this.t=setTimeout(()=>{if(DECK.still&&APP.cur===it&&!document.hidden)this.see(k)},1200)},
 // tags of what was seen leave together with the watch
 sweep(el,but){el.querySelectorAll('.nw').forEach(e=>{const n=e.parentNode;if(n===but||this.has(n.dataset.k))return;e.remove()})},
 /* ---- a dot shows the way ---- */
 dots(){const d=k=>k.startsWith('d:'),home=k=>d(k)&&(BY[k.slice(2)]||{}).g==='home',set=(e,on)=>e&&e.classList.toggle('dotted',!!on),tab=k=>document.querySelector(`#dock [data-tab=${k}]`);
  set(tab('watch'),APP.tab!=='watch'&&this.any(k=>d(k)&&!home(k)||/^s:(work|digits)$/.test(k)));set(tab('widget'),APP.tab!=='widget'&&this.any(home));set($('b-new'),this.has('s:digits'));set(tab('wall'),APP.tab!=='wall'&&this.any(k=>k[0]==='w'||/^s:(walls|bits|air)$/.test(k)));set($('wv-edit'),WV.mode==='lock'&&this.has('s:bits')||this.has('s:air'));set($('b-set'),this.any(k=>k[0]==='s'&&!/^s:(work|digits|walls|areas|bits|air)$/.test(k)));
  const tool={parts:k=>/^[pt]:/.test(k),motion:k=>k[0]==='m',taps:k=>k==='s:areas'};set($('b-edit'),APP.tab==='watch'&&this.any(k=>/^[ptm]:/.test(k))||APP.tab==='widget'&&this.has('s:areas'));for(const t in tool)set(document.querySelector(`#etabs [data-tool=${t}]`),this.any(tool[t]));NAV.fresh()}
};
