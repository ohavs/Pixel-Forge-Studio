// What a tap on a phone widget opens. Every widget is cut into places by what is written there; each place has something it opens
// by itself, and the person can give it another app, or give one app to the whole widget.
// face.go: {all:action} or {<place>:action}. An action is a name from ACTS or 'app:<package>/<activity>|<name to show>'.
const ACTS={ALARM:['שעון מעורר','alarm'],CALENDAR:['יומן','calendar'],EVENT:['האירוע הבא','bell'],PLACE:['ניווט למקום','map'],WEATHER:['מזג אוויר','partly'],MUSIC_PLAYER:['מוזיקה','music'],PHONE:['חייגן','phone'],MESSAGE:['הודעות','message'],BATTERY_STATUS:['סוללה','battery'],STORAGE:['אחסון','<path d="M6.500 5h11l3 8.500V18a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 18v-4.500zM3.500 13.500h17M16.500 16.500h.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'],FOLDER:['כל התיקייה','<rect x="3.500" y="3.500" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="9" r="1.700"/><circle cx="15" cy="9" r="1.700"/><circle cx="9" cy="15" r="1.700"/><circle cx="15" cy="15" r="1.700"/>'],PAGE:['פתיחת הדף','pen'],SONG:['הנגן','music'],NEXT:['התמונה הבאה','<rect x="3" y="5.500" width="12.500" height="13" rx="3.200" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 8v8M22 10v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'],VIEW:['התמונה על כל המסך','<path d="M9 4H6.500A2.500 2.500 0 0 0 4 6.500V9M15 4h2.500A2.500 2.500 0 0 1 20 6.500V9M9 20H6.500A2.500 2.500 0 0 1 4 17.500V15M15 20h2.500a2.500 2.500 0 0 0 2.500-2.500V15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'],SETTINGS:['הגדרות','<path d="M4 7h9m6 0h1M4 17h1m6 0h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="7" r="2.600" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="17" r="2.600" fill="none" stroke="currentColor" stroke-width="2"/>'],EDIT:['עריכה ב־Rega','spark'],NONE:['כלום','']};
// an event of the list is EVENT:<its place in the list>
// KEY:<one of KEYS> does something at once
const actOf=a=>a.startsWith('KEY:')?[KEY.name(a.slice(4),1),KEY.sign(a.slice(4))]:ACTS[a.split(':')[0]];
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
 at(f,x,y){return this.list(f).filter(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h).pop()},
 set(f,z,a){if(z==='all'){f.go={...f.go,all:a};return}if(z.part)z.part.open=a===z.d?undefined:a;else{f.go={...f.go};if(a===z.d)delete f.go[z.k];else f.go[z.k]=a}},
 // for the phone: one action for the whole picture, or a node for every place that opens something of its own
 tree(f){const all=f.go&&f.go.all,app=a=>a.split('|')[0];if(all)return {open:app(all),nodes:[]};const l=this.list(f),one=l.length===1||l.every(z=>z.a===l[0].a);return one?{open:app(l[0].a),nodes:[]}:{open:'EDIT',nodes:l.filter(z=>z.a!=='EDIT').map(z=>({k:'g',...z.raw||{x:z.x,y:z.y,w:z.w,h:z.h},kids:[],launch:app(z.a)}))}},
 name:a=>a.startsWith('app:')?a.split('|')[1]||'אפליקציה':actOf(a)[0],
 icon(a){if(a.startsWith('app:')){const p=a.slice(4).split('|')[0],q=(this.apps||[]).find(x=>x.p===p);return q&&q.i?`<img class="aic" src="${q.i}" alt="">`:`<span class="aic none">${esc(this.name(a).slice(0,1))}</span>`}
  const i=actOf(a)[1];if(a==='EDIT')return `<span class="aic rg">${MARK.icon(44)}</span>`;return `<span class="aic none">${i?`<svg viewBox="0 0 24 24" aria-hidden="true">${i[0]==='<'?i:ICONS.r[i][0]}</svg>`:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 18L18 6" stroke="currentColor" stroke-width="2"/></svg>'}</span>`},
 async load(){if(!this.apps)this.apps=(await NATIVE.call('apps').catch(()=>({list:[]}))).list||[];return this.apps}};

/* ---------- the tool in the editor ---------- */
// all: a design can open one thing wherever it is touched
PANES.taps=f=>{ED.home();const all=f.go&&f.go.all,l=ZONES.list(f),row=(k,n,a)=>`<button class="card zone" data-zone="${esc(k)}">${ZONES.icon(a)}<span><b>${esc(n)}</b><small>${esc(ZONES.name(a))}</small></span>${ic('chev')}</button>`;
 return (l.length>1?`<button class="tog" data-one="1" ${press(all)}><span>אותו דבר לכל הווידג׳ט<small>פותח אפליקציה אחת</small></span><i></i></button>`:'')+(all||l.length===1?row('all',l.length===1?l[0].n:'כל הווידג׳ט',all||l[0].a):l.map(z=>row(z.k,z.n,z.a)).join(''))};
const OPENS={async pick(k){const f=ED.face,l=ZONES.list(f),z=k==='all'?(l.length===1&&!(f.go&&f.go.all)?l[0]:'all'):l.find(z=>z.k===k),now=z==='all'?f.go.all:z.a,tile=(a,n)=>`<button class="tile act" data-act="${esc(a)}" ${press(a===now)}>${ZONES.icon(a)}<span>${esc(n)}</span></button>`;ED.sel=k;ED.over();
  const smart=[...BY[f.d].pics?['NEXT','VIEW']:[],'ALARM','CALENDAR',...f.d==='w-next'?['EVENT','PLACE']:[z.d&&z.d.startsWith('EVENT:')?z.d:'EVENT'],'WEATHER','MUSIC_PLAYER','PHONE','MESSAGE','BATTERY_STATUS','STORAGE','SETTINGS','EDIT','NONE'];
  SHEET.open(`<h1>${esc(z==='all'?'כל הווידג׳ט':z.n)}</h1><div class="g4 acts">${smart.map(a=>tile(a,ZONES.name(a))).join('')}</div><h2>פעולות מהירות</h2><div class="g4 acts">${Object.keys(KEYS).filter(KEY.there).map(v=>tile('KEY:'+v,KEY.name(v,1))).join('')}</div><div><h2>האפליקציות שלך</h2><label class="find2"><input id="o-q" type="search" placeholder="חיפוש" autocomplete="off"></label><div class="g4 acts" id="o-l"></div></div>`,true);
  $('sheetc').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;ZONES.set(f,z,b.dataset.act);NATIVE.tick('pop');ED.commit();SHEET.close()};
  if(!KEY.asked)KEY.ask();const done=()=>{$('sheetc').onclick=null;ED.sel=null;ED.over();ED.pane(true)};SHEET.done=done;const apps=await ZONES.load();if(!SHEET.on||!$('o-l'))return;const draw=()=>{const q=$('o-q').value.trim().toLowerCase();$('o-l').innerHTML=apps.filter(x=>!q||x.n.toLowerCase().includes(q)).map(x=>tile(`app:${x.p}|${x.n}`,x.n)).join('')||'<p class="hint">לא נמצאה אפליקציה בשם הזה</p>'};draw();$('o-q').oninput=draw}};
