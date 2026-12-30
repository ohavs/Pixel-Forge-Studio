// What a tap on a phone widget opens. Every widget is cut into places by what is written there; each place has something it opens
// by itself, and the person can give it another app, or give one app to the whole widget.
// face.go: {all:action} or {<place>:action}. An action is a name from ACTS or 'app:<package>/<activity>|<name to show>'.
// face.ar: areas that the person drew by hand, [{x,y,w,h,a}] in parts of the width and of the height, the last one on top. They lie over the places
// of the design and over what stands in a folder; the small buttons of a design (a player's, the ticks of a list) stay above them.
const ACTS={ALARM:['שעון מעורר','alarm'],CALENDAR:['יומן','calendar'],EVENT:['האירוע הבא','bell'],PLACE:['ניווט למקום','map'],WEATHER:['מזג אוויר','partly'],MUSIC_PLAYER:['מוזיקה','music'],PHONE:['חייגן','phone'],MESSAGE:['הודעות','message'],BATTERY_STATUS:['סוללה','battery'],STORAGE:['אחסון','<path d="M6.500 5h11l3 8.500V18a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 18v-4.500zM3.500 13.500h17M16.500 16.500h.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'],FOLDER:['כל התיקייה','<rect x="3.500" y="3.500" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="9" r="1.700"/><circle cx="15" cy="9" r="1.700"/><circle cx="9" cy="15" r="1.700"/><circle cx="15" cy="15" r="1.700"/>'],PAGE:['פתיחת הדף','pen'],SONG:['הנגן שמתנגן','music'],NEXT:['התמונה הבאה','<rect x="3" y="5.500" width="12.500" height="13" rx="3.200" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 8v8M22 10v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'],VIEW:['התמונה על כל המסך','<path d="M9 4H6.500A2.500 2.500 0 0 0 4 6.500V9M15 4h2.500A2.500 2.500 0 0 1 20 6.500V9M9 20H6.500A2.500 2.500 0 0 1 4 17.500V15M15 20h2.500a2.500 2.500 0 0 0 2.500-2.500V15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'],SETTINGS:['הגדרות','<path d="M4 7h9m6 0h1M4 17h1m6 0h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="7" r="2.600" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="17" r="2.600" fill="none" stroke="currentColor" stroke-width="2"/>'],EDIT:['עריכה ב־Rega','spark'],NONE:['כלום','']};
// an event of the list is EVENT:<its place in the list>
// KEY:<one of KEYS> does something at once
const PLAYS={'SONG:PLAY':['נגינה ועצירה','<path d="M4.500 6.200v11.600L13 12zM16 6v12M20 6v12" fill="currentColor" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'],'SONG:NEXT':['השיר הבא','<path d="M6 6.500v11L15 12zM18.500 6v12" fill="currentColor" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'],'SONG:PREV':['השיר הקודם','<path d="M18 6.500v11L9 12zM5.500 6v12" fill="currentColor" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>']};
const actOf=a=>a.startsWith('KEY:')?[KEY.name(a.slice(4),1),KEY.sign(a.slice(4))]:PLAYS[a]||ACTS[a.split(':')[0]];
const PLACES={
 'w-sky':{wide:[['temp','הטמפרטורה','WEATHER',0,0,450,256],['sky','השמיים','WEATHER',450,0,450,256],['hours','השעות','WEATHER',0,256,900,184]],square:[['temp','הטמפרטורה','WEATHER',0,0,450,250],['hours','השעות','WEATHER',0,250,450,200]]},
 'w-earth':{wide:[['time','השעה','ALARM',0,0,900,160],['globe','כדור הארץ','ALARM',0,160,900,280]],square:[['time','השעה','ALARM',0,0,450,160],['globe','כדור הארץ','ALARM',0,160,450,290]],round:[['globe','כדור הארץ','ALARM']],bare:[['globe','כדור הארץ','ALARM']]},
 'w-board':{wide:[['h','השעות','ALARM',0,0,450,280,1],['m','הדקות','ALARM',450,0,450,280,1],['date','התאריך','CALENDAR',0,280,900,160]],square:[['h','השעות','ALARM',0,0,450,225],['m','הדקות','ALARM',0,225,450,225]]},
 'w-nixie':{wide:[['h','השעות','ALARM',0,0,450,440,1],['m','הדקות','ALARM',450,0,450,440,1]]},
 'w-baro':{round:[['press','לחץ האוויר','WEATHER']]},'w-meter':{wide:[['bat','הסוללה','BATTERY_STATUS']],square:[['bat','הסוללה','BATTERY_STATUS']]},
 'w-next':{wide:[['ev','האירוע','EVENT',0,0,900,330],['when','מתי','CALENDAR',0,330,450,110],['where','איפה','PLACE',450,330,450,110]],square:[['ev','האירוע','EVENT',0,0,450,350],['when','מתי','CALENDAR',0,350,450,100]]},
 'w-year':{wide:[['dots','ימי השנה','CALENDAR',0,0,900,350],['left','כמה נשאר','CALENDAR',0,350,900,90]],square:[['dots','ימי השנה','CALENDAR',0,0,450,370],['left','כמה נשאר','CALENDAR',0,370,450,80]]},
 'w-luna':{wide:[['text','הכיתוב','EDIT',0,0,440,440],['moon','הירח','EDIT',440,0,460,440]],square:[['text','הכיתוב','EDIT',0,0,450,140],['moon','הירח','EDIT',0,140,450,310]],round:[['moon','הירח','EDIT']],bare:[['moon','הירח','EDIT']]},
 'w-folio':{wide:[['n','התאריך','CALENDAR',0,0,470,440],['wd','היום והחודש','CALENDAR',470,0,430,440]],square:[['n','התאריך','CALENDAR',0,0,450,350],['wd','היום והחודש','CALENDAR',0,350,450,100]]},
 'w-headline':{wide:[['wd','היום בשבוע','CALENDAR',0,0,900,330],['dm','התאריך','CALENDAR',0,330,900,110]],square:[['wd','היום בשבוע','CALENDAR',0,0,450,325],['dm','התאריך','CALENDAR',0,325,450,125]]},
 'w-month':{wide:[['n','התאריך','CALENDAR',0,0,370,440],['month','החודש','CALENDAR',370,0,530,440]],square:[['mon','שם החודש','CALENDAR',0,0,450,88],['month','ימי החודש','CALENDAR',0,88,450,362]]},
 'w-light':{wide:[['arc','דרך השמש','WEATHER']],square:[['arc','דרך השמש','WEATHER']],round:[['arc','דרך השמש','WEATHER']]},'w-alarm':{wide:[['al','השעון המעורר','ALARM']],square:[['al','השעון המעורר','ALARM']],round:[['al','השעון המעורר','ALARM']]},
 'w-week':{wide:[['week','השבוע','WEATHER']]}};
const PARTTAP={music:'MUSIC_PLAYER',phone:'PHONE',message:'MESSAGE',clock:'ALARM',calendar:'CALENDAR',battery:'BATTERY_STATUS',date:'CALENDAR',weather:'WEATHER',rain:'WEATHER',uv:'WEATHER'};
const ZONES={rows:{},
 shape:()=>shapeOf(),
 // are the minutes under the hours?
 stacked(a){const k=a.id+WIDE;if(k in this.rows)return this.rows[k];const ps=a.x(a.p[0][1]).filter(p=>p.t==='dg'&&!p.at||p.t==='cut'),l=locate(()=>ps.map(p=>p.t==='cut'?p.holes(p.w()):p.s()).join('')),y=i=>(l.find(r=>(r.ids||[r.i]).includes(i))||{}).Y;return this.rows[k]=y(0)!==undefined&&y(2)!==undefined&&Math.abs(y(0)-y(2))>30},
 // every place of the widget on the current canvas, the small ones last: they lie on top
 list(f){const a=BY[f.d],W=CANVAS.w,H=CANVAS.h,t=f.go||{},sh=this.shape(),k=kindOf(a);let l;
  if(a.g==='home'){const o=(f.o||{}),P=PLACES[a.id],mir=(o.lang||'he')!=='he';
   // a design that stretches says its places in sums, from the side where reading begins
   if(a.zones)l=a.zones(sh,{...Object.fromEntries(a.opt.map(q=>[q[0],q[2][0][0]])),...o}).map(([k,n,d,x=0,y=0,w='W',h='H'])=>{const raw={x:mir?x:`W-(${x})-(${w})`,y,w,h};return {k,n,d,raw,x:ex(raw.x),y:ex(y),w:ex(w),h:ex(h)}});
   else l=(o.text==='off'&&P.bare||P[sh]).map(([k,n,d,x=0,y=0,w=W,h=H,fix])=>({k,n,d,x:mir||fix?x:W-x-w,y,w,h}))}
  else if(k==='h'||k==='w')l=[{k:'clock',n:'השעון',d:'ALARM',x:0,y:0,w:W,h:H}];
  else{const s=!WIDE&&this.stacked(a);l=[['h','השעות'],['m','הדקות']].map(([k,n],i)=>({k,n,d:'ALARM',...s?{x:0,y:i*H/2,w:W,h:H/2}:{x:i*W/2,y:0,w:W/2,h:H}}))}
  if(a.g!=='home')for(const p of f.parts)if(!RIM(p.f)){const [w,h]=partBox(p),c=4;l.push({k:p.id,part:p,n:DATA[p.k].he,d:PARTTAP[p.k]||'EDIT',x:Math.max(0,p.x-w-c),y:Math.max(0,p.y-h-c),w:2*w+2*c,h:2*h+2*c})}
  for(const z of l)z.a=t.all||(z.part?z.part.open:t[z.k])||z.d;return l},
 // the buttons of the player that the design has in this shape
 btns(f){const a=BY[f.d],out=[];if(!a.song)return out;const walk=l=>{for(const n of l||[]){if(n.k==='vm'&&!out.some(b=>b.k===n.t)){const d='SONG:'+n.t;out.push({k:n.t,btn:1,n:PLAYS[d][0],d,a:(f.go||{})[n.t]||d,x:ex(n.x),y:ex(n.y),w:ex(n.w),h:ex(n.h)})}walk(n.kids);walk(n.other)}};for(const p of a.x(palOf(f)))if(p.n)walk(p.n());return this.reach(out)},
 // a finger easily falls a little above or below a small button: it takes more of the height, never of the width. All of it in a strip, and elsewhere about half
 // of its own height on both sides, and what is left when it stands near an edge. A large one is not missed. The same sums as in Scene.kt
 reach(l){const H=CANVAS.h;return l.map(b=>{if(H>300&&b.h>160)return b;const near=l.filter(o=>o!==b&&o.x<b.x+b.w-1&&o.x+o.w>b.x+1),more=(left,other)=>{const free=Math.max(0,Math.min(left,...other));return H<=300||!other.length&&left<=b.h*.9?free:Math.min(free,b.h*.55)},
   up=more(b.y,near.filter(o=>o.y+o.h<=b.y+1).map(o=>(b.y-o.y-o.h)/2)),down=more(H-b.y-b.h,near.filter(o=>o.y>=b.y+b.h-1).map(o=>(o.y-b.y-b.h)/2));return {...b,y:b.y-up,h:b.h+up+down}})},
 areas:f=>(f.ar||[]).map((r,i)=>({k:'ar:'+i,area:r,n:'אזור '+(i+1),d:'',a:r.a||'',x:r.x*CANVAS.w,y:r.y*CANVAS.h,w:r.w*CANVAS.w,h:r.h*CANVAS.h})),
 // all that takes a touch, the highest last
 every(f){const all=f.go&&f.go.all,l=this.list(f);return [...all?[{...l[0],k:'all',n:'כל הווידג׳ט',a:all,x:0,y:0,w:CANVAS.w,h:CANVAS.h,part:0}]:l.length===1?[{...l[0],k:'all'}]:l,...this.areas(f),...this.btns(f)]},
 at(f,x,y){return this.every(f).filter(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h).pop()},
 set(f,z,a){if(z.area){z.area.a=a;return}if(z==='all'){f.go={...f.go,all:a};return}if(z.part)z.part.open=a===z.d?undefined:a;else{f.go={...f.go};if(a===z.d)delete f.go[z.k];else f.go[z.k]=a}},
 // for the phone: one action for the whole picture, or a node for every place that opens something of its own; the areas over them; and what a button does instead
 tree(f){const all=f.go&&f.go.all,app=a=>a.split('|')[0],l=this.list(f),one=all||l.length===1||l.every(z=>z.a===l[0].a),q=v=>+v.toFixed(4),swap=Object.fromEntries(this.btns(f).filter(b=>b.a!==b.d).map(b=>[b.d,app(b.a)]));
  return {open:one?app(all||l[0].a):'EDIT',nodes:[...one?[]:l.filter(z=>z.a!=='EDIT').map(z=>({k:'g',...z.raw||{x:z.x,y:z.y,w:z.w,h:z.h},kids:[],launch:app(z.a)})),...(f.ar||[]).filter(r=>r.a).map(r=>({k:'g',x:q(r.x*CANVAS.w)&&`W*${q(r.x)}`,y:q(r.y*CANVAS.h)&&`H*${q(r.y)}`,w:`W*${q(r.w)}`,h:`H*${q(r.h)}`,kids:[],launch:app(r.a),floor:2}))],...Object.keys(swap).length?{swap}:{}}},
 name:a=>a.startsWith('app:')?a.split('|')[1]||'אפליקציה':actOf(a)[0],
 glyph:i=>i[0]==='<'?i:ICONS.r[i]?ICONS.r[i][0]:`<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[i]||''}</g>`,
 icon(a){if(a.startsWith('app:')){const p=a.slice(4).split('|')[0],q=(this.apps||[]).find(x=>x.p===p);return q&&q.i?`<img class="aic" src="${q.i}" alt="">`:`<span class="aic none">${esc(this.name(a).slice(0,1))}</span>`}
  const i=actOf(a)[1];if(a==='EDIT')return `<span class="aic rg">${MARK.icon(44)}</span>`;return `<span class="aic none">${i?`<svg viewBox="0 0 24 24" aria-hidden="true">${this.glyph(i)}</svg>`:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 18L18 6" stroke="currentColor" stroke-width="2"/></svg>'}</span>`},
 async load(){if(!this.apps)this.apps=(await NATIVE.call('apps').catch(()=>({list:[]}))).list||[];return this.apps}};
