// The editor: the same watch, moved up, with four big tools under it.
const TOOLS=[['color','צבע','color'],['parts','חלקים','parts'],['motion','תנועה','motion'],['aod','AOD','moon']];
const TAPT=['taps','לחיצה','touch'];
const SLD={sp:['מהירות',.4,2,.05,v=>'×'+v.toFixed(2)],st:['עוצמה',.2,2,.05,v=>Math.round(v*100)+'%'],bo:['קפיציות',0,1,.05,v=>Math.round(v*100)+'%'],sg:['הפרש בין הספרות',0,.25,.01,v=>Math.round(v*1000)+' ms'],lg:['פיגור השכבות',0,.12,.005,v=>Math.round(v*1000)+' ms']};
const ORDN=[['seq','ברצף'],['rev','מהסוף'],['rand','מעורב'],['all','יחד']];
const CURATED=['#ffffff','#ff5a36','#ff9f0a','#ffd21f','#9be15d','#30d158','#2fd6c4','#4aa8ff','#5b6cff','#a78bfa','#ff5c9e','#141414'];
const ED={on:false,tab:'color',sel:null,mo:'wake',cp:null,
 get f(){return this.face},get a(){return BY[this.face.d]},get live(){return DECK.live},
 tools(){return this.a.grid?[FOLDT,GRIDT,TOOLS[0]]:this.a.dig?[...DTOOLS,...TOOLS]:APP.tab!=='widget'?TOOLS:this.a.pics||this.a.world?[this.a.pics?PICT:WORLDT,TOOLS[0],['opts','אפשרויות','parts'],TAPT]:this.a.fold||this.a.page?[this.a.fold?FOLDT:PAGET,TOOLS[0],['opts','אפשרויות','parts'],TAPT]:this.a.g==='home'?[TOOLS[0],['opts','אפשרויות','parts'],TAPT]:[...TOOLS.slice(0,2),TAPT]},
 open(item){this.item=item;this.face=clone(item.face);this.hist=[this.had=JSON.stringify(this.face)];this.hi=0;this.out=false;this.on=true;this.tab=this.tools()[0][0];this.sel=this.cp=null;DECK.locked=true;DECK.lock=true;DECK.draw();this.h0=JSON.stringify(S.hands);document.body.dataset.mode='edit';APP.layout();this.live.set(this.face,item.canvas||WATCH);this.dock();this.pane();sendLabel();if(this.a.fold)FOLD.show()},
 // what the home screen has of it is this from now on
 told(){this.had=JSON.stringify(this.face);this.out=true},
 async close(){carry.guard(false);document.body.classList.remove('tapping');if(this.a.fold)FOLD.part=null;if(this.a.pics)PICUI.leave();const own=this.item.mine,changed=own&&own.on?JSON.stringify(this.face)!==this.had:this.hi>0||this.hist.length>1&&this.hist[this.hi]!==this.hist[0];MINI.stop();this.sel=null;this.on=false;this.over();if(this.live.asleep)this.live.wake();document.body.dataset.mode='home';DECK.locked=false;DECK.lock=false;APP.layout();if(changed)await APP.keep(this.item,clone(this.face));else if(own&&this.out)HALL.again(own.key);else if(this.item.work&&this.item.work.raw){WORKS.drop(this.item.work);APP.reload('new','shop')}else{DECK.draw();if(this.h0!==JSON.stringify(S.hands))DECK.show(true);DECK.marks();if(APP.stale)APP.refresh()}},
 // every finished change is one undo step
 commit(){const j=JSON.stringify(this.face);if(j===this.hist[this.hi])return;this.hist.length=this.hi+1;this.hist.push(j);this.hi++;this.btns()},
 go(d){const n=this.hi+d;if(n<0||n>=this.hist.length)return;this.hi=n;this.face=JSON.parse(this.hist[n]);if(!this.face.parts.some(p=>p.id===this.sel))this.sel=this.sel==='time'?'time':null;NATIVE.tick();this.apply();this.pane(true);this.btns()},
 btns(){$('e-undo').disabled=this.hi===0;$('e-redo').disabled=this.hi>=this.hist.length-1},
 apply(){const s=this.live.asleep;this.live.set(this.face,this.item.canvas||WATCH);if(s)this.live.sleep();APP.tint(this.face);this.over()},
 dock(){const T=this.tools();$('etabs').innerHTML='<i id="etabp"></i>'+T.map(([k,n,i])=>`<button data-tool="${k}" ${press(this.tab===k)}>${ic(i)}${n}</button>`).join('');const i=T.findIndex(t=>t[0]===this.tab);$('etabp').style.width=`calc((100% - 10px)/${T.length})`;$('etabp').style.transform=`translateX(${-100*i}%)`;this.btns();FRESH.dots()},
 // the tab beside this one, by a finger that goes sideways on the tools
 beside(d){const T=this.tools();return T[T.findIndex(t=>t[0]===this.tab)+d]},
 tool(k){if(k===this.tab)return;const was=this.tab;this.tab=k;this.sel=this.cp=null;NATIVE.tick();if(k==='taps'||was==='taps')APP.place();document.body.classList.toggle('tapping',k==='taps');[...$('etabs').querySelectorAll('button')].forEach((b,i)=>{const on=b.dataset.tool===k;b.setAttribute('aria-pressed',on);if(on)$('etabp').style.transform=`translateX(${-100*i}%)`});this.over();if(k==='aod')this.live.sleep();else if(was==='aod')this.live.wake();this.pane()},
 pane(still){MINI.stop();carry.guard(true);const p=$('pane'),y=p.scrollTop;p.classList.toggle('still',!!still);p.innerHTML=PANES[this.tab](this.face,this.a);[...p.children].forEach((e,i)=>e.style.setProperty('--i',Math.min(i,8)));p.scrollTop=still?y:0;p.querySelectorAll('.rowx').forEach(r=>{const t=r.querySelector('[aria-pressed=true]');if(t)r.scrollLeft+=t.getBoundingClientRect().left+t.offsetWidth/2-innerWidth/2});wireSliders(p,(id,v)=>this.slide(id,v),()=>this.commit());if(this.tab==='motion'&&this.mo!=='tilt')MINI.start(p,this.mo);FRESH.watch(p)},
 slide(id,v){const f=this.face;if(id==='near')return PICUI.near(v);if(id[0]==='g'&&id[1]===':')return VOIDUI.slide(id.slice(2),v);if(id==='hue'){f.hue=v===0?0:v;this.live.dirty=true;this.live.stop();this.swatches();APP.tint(f)}
  else if(id[0]==='c'&&id[1]===':'){const c=this.cp,k=id[2];c.v['hsl'.indexOf(k)]=v;f.cc={...f.cc,[c.k]:h3(...c.v)};delete f.wl;this.live.dirty=true;this.live.stop();this.swatches();APP.tint(f)}
  else if(id==='size'){if(this.sel==='time'){const L=flow(f);f.T={x:L.x,y:L.y,z:v*this.z0}}else this.part().s=v*this.base();this.live.dirty=true;this.live.stop();this.over();return Math.round(v*100)+'%'}
  else if(id==='dim'){f.aod.dim=v;this.live.paint(null,0);return Math.round(v*100)+'%'}
  else if(id==='rest'){S.rest=RESTS[v][0];save();return RESTS[v][1]}
  else if(id==='tilt'){f.tilt=v;this.live.tl.demo=this.live.tl.demo||performance.now();this.live.kick();return Math.round(v*100)+'%'}
  else{f[this.mo].P[id]=v;clearTimeout(this.rt);this.rt=setTimeout(()=>this.live.replay(this.mo),260);return SLD[id][4](v)}},
 // the size a part starts from: the time is as large as its dial made it
 base(){const p=this.part(),s=p&&p.k==='time'&&seatOf(this.face);return s?s.s:1},
 swatches(){const C=palOf(this.face);$('pane').querySelectorAll('[data-role]').forEach(e=>e.style.background=roleVal(C,e.dataset.role));if(this.cp)$('pane').querySelectorAll('.sl.pick').forEach(e=>pickBg(e,this.cp.v))},
 part(){return this.face.parts.find(p=>p.id===this.sel)},
 add(k,form){if(DATA[k].src==='slot'&&this.face.parts.filter(p=>DATA[p.k].src==='slot').length>=8){toast('בשעון אחד יש מקום לשמונה חלקים מאפליקציות');return}this.home();const {p,out}=addPart(this.face,k,form);if(out)toast(`${DATA[k].he} במקום ${DATA[out.k].he}`);NATIVE.tick('pop');this.sel=p.id;this.live.dirty=true;this.live.stop();this.pop(p.id);this.over();this.commit();this.pane()},
 pop(id){const e=this.live.cg.querySelector(`[data-p="${id}"]>g`);if(!e)return;const t=e.getAttribute('transform')||'';e.animate([{opacity:0,scale:.3},{opacity:1,scale:1.12,offset:.6},{opacity:1,scale:1}],{duration:460,easing:'cubic-bezier(.2,.9,.3,1)'});e.style.transformBox='fill-box';e.style.transformOrigin='center'},
 // previews draw on other canvases; placing must measure the one being edited
 home(){setCanvas(this.live.cv||WATCH)},
 del(id=this.sel){this.home();this.face.parts=this.face.parts.filter(p=>p.id!==id);this.sel=null;tidy(this.face);NATIVE.tick('pop');this.live.dirty=true;this.live.stop();this.over();this.commit();this.pane()},
 pick(id){if(this.sel===id)return;this.sel=id;NATIVE.tick();this.over();this.pane()},
 over(g=''){const ov=this.live.ov;if(!ov)return;let s=g;if(this.on&&this.tab==='parts'&&this.sel){const p=this.part();if(p){if(p.f==='arc'){const [m]=ARCMID(p),q=pt(206,m);s+=`<circle class="selr" cx="${225+q[0]}" cy="${225+q[1]}" r="17"/>`}else if(RIM(p.f))s+=`<circle class="selr" cx="225" cy="225" r="188"/>`;else{const [w,h]=partBox(p);s+=`<rect class="selr" x="${p.x-w-7}" y="${p.y-h-7}" width="${2*w+14}" height="${2*h+14}" rx="${Math.min(w,h)+7>40?26:h+7}"/>`}}
  else if(this.sel==='time'){const d=digitBox(this.face);if(d)s+=`<rect class="selr" x="${d[0]-d[2]-8}" y="${d[1]-d[3]-8}" width="${2*d[2]+16}" height="${2*d[3]+16}" rx="26"/>`}}
  if(this.on&&this.tab==='taps')s=TAPUI.over()+s;ov.innerHTML=s}
};
const roleVal=(C,k)=>{const [q,i]=k.split('.');return i===undefined?C[q]:C[q][i]};
const pickBg=(e,[h,s,l])=>{const k=e.dataset.sl[2];if(k==='s')e.style.background=`linear-gradient(to left,${h3(h,0,l)},${h3(h,1,l)})`;if(k==='l')e.style.background=`linear-gradient(to left,#000,${h3(h,s,.5)},#fff)`};
// which part set speaks the language of each design
/* ---------- pictures inside the tiles ---------- */
const partPic=(f,p,C)=>{const a=BY[f.d],q={...p,x:0,y:0,s:1};let vb;if(p.f==='arc'){q.x=371;q.y=79;vb='215 -8 240 192'}else if(RIM(p.f))vb='-15 -15 480 480';else{const [w,h]=partBox(q),W=Math.max(w+8,h*1.3,54),H=Math.max(W/1.25,h+6);vb=`${-W} ${-H} ${2*W} ${2*H}`}setCanvas(WATCH);return `<svg viewBox="${vb}" direction="ltr" aria-hidden="true"><defs>${SOFT}</defs>${partSVG(f,q,C)}</svg>`};
const underOf=(f,C)=>{const a=BY[f.d],c=a.id==='dunes'?C.bg:(UNDER[a.id]||(x=>x.ms?x.ms[2]:x.bg))(C);return isHex(c)?c:'#111113'};
// A widget offers what the phone knows by itself.
const partList=()=>APP.tab!=='widget'?PARTS:PARTS.map(([n,l])=>[n,l.filter(k=>PHONE.includes(k))]).filter(x=>x[1].length);
// how much of a photographed watch fills the screen
const CUTS=(f,a)=>{const l=luxCuts(a.id);if(l.length<2)return '';LUXQ.low=true;const as=(r,b)=>{const q=clone(f);zoomTime(q,r,b);return q},s=`<div class="g3">${l.map(([r,n,b])=>`<button class="tile" data-cut="${r}" data-bare="${b}" ${press((f.cut||0)===r&&luxBare(f)===!!b)}>${faceSVG(as(r,b),{canvas:WATCH})}${n}</button>`).join('')}</div><h2>גרסאות</h2>`;LUXQ.low=false;setCanvas(DECK.live.cv||WATCH);return s};
// after how long a sleeping watch goes dark: [minutes, how it is said]
const RESTS=[[0,'אף פעם'],[1,'אחרי דקה'],[5,'אחרי 5 דקות'],[15,'אחרי רבע שעה'],[30,'אחרי חצי שעה'],[60,'אחרי שעה']];
// What the hands of this very watch can do: measure, follow another city, know when the sun rises.
const EXTRA=(f,a)=>{const can=luxCan(a,f),at=can.sun?luxPlace(f):f.at,s=at&&can.sun?PLACE.today(at):null,row=(n,m)=>`<button class="tog go" data-city="1"><span>${n}<small>${m}</small></span>${ic('chev')}</button>`;
 return (can.ch?`<button class="tog" data-ch="1" ${press(!!f.ch)}><span>סטופר אמיתי<small>${f.ch?'נגיעה ליד 2 מתחילה ועוצרת, ליד 4 מאפסת':'המחוג הגדול מודד במקום להראות שניות'}</small></span><i></i></button>`:'')
  +(can.tz?row(f.at?'המחוג השני: '+esc(f.at.n):'אזור זמן שני',f.at?'עכשיו שם '+PLACE.hm(new Date().getUTCHours()+(new Date().getUTCMinutes()+PLACE.off(f.at.z))/60):'היום הוא מראה את השעה כאן'):'')
  +(can.sun?row('השמש מעל '+esc(at.n),`זריחה ${PLACE.hm(s.rise)}, שקיעה ${PLACE.hm(s.set)}`):'')};
const TOWN={open(){const f=ED.face,can=luxCan(BY[f.d],f),now=can.sun?luxPlace(f):f.at,u=new Date(),utc=u.getUTCHours()+u.getUTCMinutes()/60,mine=-u.getTimezoneOffset();
 SHEET.open(`<h1>${can.sun?'השמש מעל איזו עיר?':'אזור זמן שני'}</h1><label class="find2"><input id="t-q" type="search" placeholder="חיפוש עיר" autocomplete="off"></label>${can.sun?'<p class="hint">הזמנים לפי השעון שלך כאן</p>':''}<div id="t-l"></div>`,true);
 const row=(c,i)=>{const s=can.sun?PLACE.today(c):null,d=PLACE.off(c.z)-mine,h=d/60;return `<button class="tog go town" data-town="${i}" ${press(!!now&&now.n===c.n)}><span>${esc(c.n)}<small>${s?`זריחה ${PLACE.hm(s.rise)}, שקיעה ${PLACE.hm(s.set)}`:d?`${({1:'שעה',2:'שעתיים'})[Math.abs(h)]||+Math.abs(h).toFixed(2)+' שעות'} ${d>0?'קדימה':'אחורה'}`:'אותה שעה כמו כאן'}</small></span>${s?'':`<b>${PLACE.hm(utc+PLACE.off(c.z)/60)}</b>`}</button>`};
 const seen=new Set(),L=CITIES.map((c,i)=>[c,i]).filter(([c])=>can.sun||c.z!=='Asia/Jerusalem'||!seen.has(c.z)&&seen.add(c.z)),draw=()=>{const q=$('t-q').value.trim();$('t-l').innerHTML=(can.tz&&!q?`<button class="tog go town" data-town="-1" ${press(!now)}><span>כמו כאן<small>המחוג מראה את השעה המקומית</small></span></button>`:'')+(L.filter(([c])=>!q||c.n.includes(q)).sort(([a],[b])=>q?b.n.startsWith(q)-a.n.startsWith(q):0).map(([c,i])=>row(c,i)).join('')||'<p class="hint">אין עיר כזאת ברשימה</p>')};draw();$('t-q').oninput=draw;
 const on=$('t-l').querySelector('[aria-pressed=true]');if(on&&on.offsetTop>300)$('sheetc').scrollTop=on.offsetTop-260;
 $('sheetc').onclick=e=>{const b=e.target.closest('[data-town]');if(!b)return;const c=CITIES[+b.dataset.town];if(c)f.at={...c};else delete f.at;NATIVE.tick('pop');ED.apply();ED.commit();SHEET.close()};SHEET.done=()=>{$('sheetc').onclick=null;ED.pane(true)}}};
// The digital time of a watch with hands: every look on a slice of this very watch.
const TIMES5=f=>{const p=timeOf(f),t=(k,n)=>`<button class="tile" data-time="${k}" data-new="t:${k}" ${press(p?p.f===k:!k)}><div class="pv">${timePic(f,k)}</div>${n}</button>`,on=EVERY.same(p),s=`<h2>שעה דיגיטלית</h2><div class="g3 tms">${t('','בלי')}${FORMS.time.map(k=>t(k,FORMN[k])).join('')}${p?`<button class="tile" data-more="1"><div class="pv none">${ic('color')}</div>צבע וגודל</button>`:''}</div>
  <button class="tog" data-hands="1" ${press(on)}><span>בכל השעונים עם מחוגים<small>${on||!S.hands?'כל שעון כזה ייפתח עם שעה דיגיטלית':`עכשיו: ${FORMN[S.hands.f]}`}</small></span><i></i></button>`;ED.home();return s};
const TIMEP=(f,a,C,p)=>{const lux=!!C.lx,s=seatOf(f),fixed=!!(s&&s.in&&seated(f,p)),own=lux?QUIET.tone[C.lx.dir.split('/').pop()]||[]:[],cols=[...new Set([C.ink,own[1],C.a,C.b,C.c].filter(isHex).concat(CURATED))].slice(0,14),out=`<div class="phead"><b>${DATA.time.he}</b><button class="ib danger" data-del="1" aria-label="הסרה">${ic('trash')}</button><button class="ib" data-done="1" aria-label="סיום">${ic('check')}</button></div>
  <div class="rowx tms">${FORMS.time.map(k=>`<button class="tile" style="width:128px" data-form="${k}" ${press(p.f===k)}><div class="pv">${timePic(f,k)}</div>${FORMN[k]}</button>`).join('')}</div>
  <h2>צבע</h2><div class="sws"><button class="sw" data-col="auto" ${press(!p.col||p.col==='auto')} style="background:conic-gradient(${[C.ink,own[1]||C.a,own[2]||C.b,C.ink].filter(isHex).join(',')})" aria-label="לפי השעון"></button>${cols.map(c=>`<button class="sw" data-col="${c}" ${press(p.col===c)} style="background:${c}" aria-label="צבע ${c}"></button>`).join('')}</div>
  ${fixed?'<p class="hint" style="margin-top:20px">השעה יושבת בחלונות של השעון, בגודל שלהם. גרירה מוציאה אותה למקום אחר.</p>':`<h2>גודל</h2>${slider('size',['גודל',.6,1.4,.02,v=>Math.round(v*100)+'%'],p.s/ED.base())}`}`;ED.home();return out};
// colours that change by themselves, said in a line under them
const tintNote=(a,f)=>{const t=a.glass?f.pal===0?'הזכוכית מקבלת את הצבעים של הטפט שלך, ומתחלפת איתו.':f.pal===1?'זכוכית שקופה: רואים דרכה את הטפט עצמו.':'':f.pal?'':a.view?'הנוף הולך עם השעה: זריחה, יום, שקיעה ולילה. שאר הצבעים נשארים תמיד באותה שעה.':a.song?'הצבעים נלקחים מהעטיפה של השיר שמתנגן, ומתחלפים איתו.':'';return t&&`<p class="hint" style="margin-top:14px">${t}</p>`};
const PANES={
 color(f,a){if(a.g==='lux')return `${EXTRA(f,a)}${CUTS(f,a)}<div class="g2">${a.p.map((q,i)=>`<button class="tile look big" data-pal="${i}" ${press(f.pal===i)}><img src="${posterOf(a.id,i)}" alt="">${q[0]}</button>`).join('')}</div>`;const C=palOf(f),rot=a.id!=='chrome'&&!a.flat,cp=ED.cp;
  const sh=ED.item.shape&&ED.item.shape!=='round'?a.shapes&&!a.shapes.includes('square')?'wide':'square':'round';
  return `${a.g==='home'&&SUIT.can(f)&&S.wall&&S.wall.home?`<button class="tog" data-wear="1" ${press(!!f.wl)}><span>הצבעים של הרקע<small>מתחלפים יחד עם הרקע של מסך הבית</small></span><i></i></button>`:''}${f.sc?'':`<div class="${sh==='wide'?'g2 wd':'g4'} ${sh!=='round'?'sq':''}">${a.dig?a.p.map((q,i)=>DIG.swatch(q,i,f.pal===i&&!f.hue&&!Object.keys(f.cc).length)).join(''):a.p.map((q,i)=>`<button class="tile look" data-pal="${i}" ${press(f.pal===i&&!f.hue&&!Object.keys(f.cc).length)} style="padding:8px" aria-label="${q[0]}"><img src="${a.pics?PICUI.look(f,i,sh):posterOf(a.id,i,sh)}" alt=""></button>`).join('')}</div>`}
  ${rot?`<h2>כל הצבעים יחד</h2>${slider('hue',['גוון',-180,180,2,v=>''],f.hue||0,'hue pick')}`:''}
  ${rolesOf(a).length?`<h2>צבעים בודדים<span class="grow"></span>${f.hue||Object.keys(f.cc).length?'<button data-reset="color">איפוס</button>':''}</h2><div class="sws">${rolesOf(a).map(([k,n])=>`<label><button class="sw" data-role="${k}" ${press(cp&&cp.k===k)} style="background:${roleVal(C,k)}" aria-label="${n}"></button>${n}</label>`).join('')}</div>`:''}${tintNote(a,f)}
  ${cp?`<div id="cpick" style="margin-top:18px">${slider('c:h',['גוון',0,359,1,()=>''],Math.round(cp.v[0]),'hue pick')}${slider('c:s',['עוצמת צבע',0,1,.01,()=>''],cp.v[1],'sat pick')}${slider('c:l',['בהירות',0,1,.01,()=>''],cp.v[2],'lum pick')}</div>`:''}`},
 parts(f,a){const C=palOf(f),U=underOf(f,C),p=ED.part(),tile=(q,at,on,n)=>`<button class="tile" ${at} ${press(on)} style="background:${U};color:${lumOf(U)>140?'#141414':'#fff'}"><div class="pv">${partPic(f,q,C)}</div>${n}</button>`;
  if(ED.sel==='time'){const L=flow(f);ED.z0=ED.z0||L.z;return `<div class="phead"><b>השעה</b>${f.T?`<button class="ib" data-reset="time" aria-label="איפוס המיקום">${ic('reset')}</button>`:''}<button class="ib" data-done="1" aria-label="סיום">${ic('check')}</button></div>${slider('size',['גודל',.4,1.3,.02,v=>Math.round(v*100)+'%'],Math.min(1.3,L.z/ED.z0))}<p class="hint">גרירה על השעון מזיזה את הספרות. הן נצמדות לאמצע.</p>`}
  if(p&&p.k==='time')return TIMEP(f,a,C,p);
  if(p){const forms=FORMS[p.k].filter(x=>CANVAS.round||!RIM(x)),D=DATA[p.k];return `<div class="phead"><b>${D.he}</b><button class="ib danger" data-del="1" aria-label="הסרה">${ic('trash')}</button><button class="ib" data-done="1" aria-label="סיום">${ic('check')}</button></div>
   ${forms.length>1?`<div class="rowx">${forms.map(x=>tile({...p,f:x},`data-form="${x}"`,p.f===x,FORMN[x])).join('')}</div>`:''}
   <h2>סגנון</h2><div class="rowx">${Object.entries(SKINS).map(([k,s])=>tile({...p,skin:k},`data-skin="${k}"`,(p.skin||'meridian')===k,s.he)).join('')}</div>
   <h2>צבע</h2><div class="sws"><button class="sw" data-col="auto" ${press(!p.col||p.col==='auto')} style="background:conic-gradient(${[C.a,C.b,C.ink,C.a].filter(isHex).join(',')})" aria-label="לפי השעון"></button>${[...new Set([C.a,C.b,C.c,C.ink].filter(isHex).concat(CURATED))].slice(0,14).map(c=>`<button class="sw" data-col="${c}" ${press(p.col===c)} style="background:${c}" aria-label="צבע ${c}"></button>`).join('')}</div>
   ${RIM(p.f)?'':`<h2>גודל</h2>${slider('size',['גודל',.6,1.4,.02,v=>Math.round(v*100)+'%'],p.s/ED.base())}`}`}
  const sk=f.parts.find(q=>q.skin)?.skin||a.sk||SKINFOR[a.id]||'meridian';
  const tm=APP.tab!=='widget'&&hasHands(f)?TIMES5(f):'',rest=f.parts.length||tm;
  return tm+(f.parts.length?`<p class="hint">לחיצה על חלק בשעון פותחת את העיצוב שלו. גרירה מזיזה, והוא נצמד למקום. גרירה החוצה מסירה.</p>`:'')+partList().map(([n,l],i)=>`<h2${i||rest?'':' style="margin-top:0"'}>${n}</h2><div class="g3">${l.map(k=>tile({k,f:FORMS[k][0]==='date0'?'date1':FORMS[k][0],skin:sk,col:'auto',s:1},`data-add="${k}" data-new="p:${k}"`,false,DATA[k].he)).join('')}</div>`).join('')},
 opts:(f,a)=>a.opt.filter(q=>!q[3]||q[3]===ED.item.shape).map(([k,n,l],i)=>{const on=(f.o||{})[k]||l[0][0],h=`<h2${i?'':' style="margin-top:0"'}>${n}</h2>`;return h+(k==='font'?`<div class="g3">${l.map(([v,t])=>`<button class="tile fnt" data-opt="${k}:${v}" ${press(v===on)}><div class="pv" style="font-family:${HF[v].ff.replace(/'/g,'')};font-weight:${HF[v].w}">${a.id==='w-headline'?'שבת':'24'}</div>${t}</button>`).join('')}</div>`:`<div class="seg">${l.map(([v,t])=>`<button data-opt="${k}:${v}" ${press(v===on)}>${t}</button>`).join('')}</div>`)}).join(''),
 motion(f,a){const m=ED.mo,seg=`<div class="seg">${[['wake','התעוררות'],['tap','נגיעה'],['tilt','הטיה']].map(([k,n])=>`<button data-mo="${k}" ${press(m===k)}>${n}</button>`).join('')}</div>`;
  if(m==='tilt')return seg+`${slider('tilt',['עומק בהטיית היד',0,1,.05,v=>Math.round(v*100)+'%'],f.tilt)}<p class="hint">${a.g==='lux'?'האור על הלוח ועל המתכת זז עם תנועת היד, כמו בשעון אמיתי.':'הספרות זזות מעט עם תנועת היד, וכל שכבה בעומק אחר.'}</p>`;
  const M=f[m],L=MOTION.list(m==='wake'?MOTION.WAKE:MOTION.TAP,a),e=L.find(x=>x.id===M.id)||L[0];
  return seg+`<div class="g3">${L.map(x=>`<button class="tile fx" data-fx="${x.id}" data-new="m:${m}:${x.id}" ${press(M.id===x.id)}><div class="pv"></div>${x.sig?'ייחודי':x.n}</button>`).join('')}</div>
  <h2>${e.sig?e.n:e.n}<span class="grow"></span><button data-play="1">הפעלה</button></h2>${['sp','st','bo','sg','lg'].filter(k=>e.u.includes(k)).map(k=>slider(k,SLD[k],M.P[k])).join('')}
  ${e.u.includes('or')?`<div class="seg">${ORDN.map(([k,n])=>`<button data-or="${k}" ${press(M.P.or===k)}>${n}</button>`).join('')}</div>`:''}${m==='tap'&&a.g==='lux'&&luxKeys(palOf(f).lx).some(k=>k[0]==='CALENDAR')?'<p class="hint">בשעון, נגיעה בתאריך פותחת את היומן. בכל מקום אחר האור עובר על השעון.</p>':''}`},
 aod(f){const L=[['same','כרגיל'],['black','רקע שחור'],['red','אדום לילה']].filter(x=>BY[f.d].g!=='lux'||x[0]!=='red').map(x=>BY[f.d].g==='lux'&&x[0]==='black'?['black','זוהר בחושך']:x),C=palOf(f);return `<div class="g3">${L.map(([k,n])=>`<button class="tile" data-look="${k}" ${press(f.aod.look===k)}>${faceSVG(f,{C:aodOf({...f,aod:{...f.aod,look:k}},C),parts:f.aod.parts,canvas:WATCH})}${n}</button>`).join('')}</div><div style="height:16px"></div>
  ${slider('dim',['עמעום',0,.7,.05,v=>Math.round(v*100)+'%'],f.aod.dim)}
  ${slider('rest',['כיבוי מלא',0,RESTS.length-1,1,v=>RESTS[v][1]],Math.max(0,RESTS.findIndex(r=>r[0]===S.rest)))}
  <button class="tog" data-aodp="1" ${press(f.aod.parts)}><span>חלקים גם ב־AOD<small>תאריך, סוללה וכל מה שהוספת</small></span><i></i></button><p class="hint">רקע שחור חוסך סוללה, וכיבוי מלא חוסך עוד יותר: אחרי הזמן שנבחר המסך נהיה שחור, והרמת היד מחזירה את השעון. הכיבוי חל על כל שעון שיישלח מעכשיו.</p>`}
};
$('pane').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,f=ED.face,L=ED.live;if(d.dg){DIG.put(...d.dg.split(':'));return}
 const redo=()=>{L.dirty=true;L.stop();ED.over();ED.commit();ED.pane(true)};
 if(d.gd){VOIDUI.tap(d);return}if(d.fd||d.fi!==undefined){FUI.tap(d);return}if(d.wa||d.wl!==undefined){WUI.tap(d);return}if(d.ph!==undefined||d.pk){PICUI.tap(d);return}if(d.pd||d.pt!==undefined||d.pl!==undefined){PUI.tap(d);return}
 if(d.zone){NATIVE.tick();OPENS.pick(d.zone);return}
 if(d.one){const on=!(f.go&&f.go.all);ED.home();if(on)f.go={...f.go,all:ZONES.list(f)[0].a};else{f.go={...f.go};delete f.go.all}NATIVE.tick();ED.over();ED.commit();ED.pane(true);return}
 if(d.ch){if(f.ch)delete f.ch;else f.ch=1;CHR.run=false;CHR.sum=0;NATIVE.tick();ED.apply();ED.commit();ED.pane(true);return}
 if(d.city){NATIVE.tick();TOWN.open();return}
 if(d.opt){const [k,v]=d.opt.split(':');f.o={...f.o,[k]:v};NATIVE.tick();ED.apply();ED.commit();ED.pane(true);return}
 if(d.cut!==undefined){zoomTime(f,+d.cut,+d.bare);NATIVE.tick();ED.apply();L.run('wake');ED.commit();ED.pane(true);return}
 if(d.pal!==undefined){f.pal=+d.pal;f.cc={};delete f.wl;f.hue=0;ED.cp=null;NATIVE.tick();ED.apply();L.run('wake');ED.commit();ED.pane(true)}
 else if(d.role){if(ED.cp&&ED.cp.k===d.role)ED.cp=null;else ED.cp={k:d.role,v:h2(roleVal(palOf(f),d.role))};NATIVE.tick();ED.pane(true);if(ED.cp){ED.swatches();$('cpick').scrollIntoView({behavior:'smooth',block:'nearest'})}}
 else if(d.wear){SUIT.dress(f);return}
 else if(d.reset==='color'){f.cc=f.sc?{...f.sc.cc}:{};delete f.wl;f.hue=0;ED.cp=null;ED.apply();ED.commit();ED.pane(true)}
 else if(d.reset==='time'){f.T=null;redo()}
 else if(d.add)ED.add(d.add)
 else if(d.time!==undefined){ED.home();if(d.time)putTime(f,d.time);else f.parts=f.parts.filter(p=>p.k!=='time');NATIVE.tick(d.time?'pop':'tick');redo();if(d.time)ED.pop(timeOf(f).id)}
 else if(d.more)ED.pick(timeOf(f).id)
 else if(d.hands){ED.home();const p=timeOf(f),off=EVERY.same(p);EVERY.set(off?null:p||putTime(f,'tprint'));NATIVE.tick();redo()}
 else if(d.done){ED.sel=null;ED.over();ED.pane()}
 else if(d.del)ED.del()
 else if(d.form){ED.home();const p=ED.part();if(p.k==='time')p.f=d.form;else restyle(f,p,d.form);NATIVE.tick();redo()}
 else if(d.skin){const p=ED.part(),old=p.skin;p.skin=d.skin;NATIVE.tick();redo()}
 else if(d.col){ED.part().col=d.col;NATIVE.tick();redo()}
 else if(d.mo){ED.mo=d.mo;NATIVE.tick();ED.pane();if(d.mo==='tilt'){L.tl.demo=performance.now();L.kick()}}
 else if(d.fx){f[ED.mo]={id:d.fx,P:{...f[ED.mo].P}};NATIVE.tick();ED.commit();ED.pane(true);L.replay(ED.mo)}
 else if(d.or){f[ED.mo].P.or=d.or;ED.commit();ED.pane(true);L.replay(ED.mo)}
 else if(d.play)L.replay(ED.mo)
 else if(d.look){f.aod.look=d.look;NATIVE.tick();ED.commit();L.sleep();ED.pane(true)}
 else if(d.aodp){f.aod.parts=!f.aod.parts;ED.commit();L.sleep();ED.pane(true)}};
$('etabs').onclick=e=>{const b=e.target.closest('button');b&&ED.tool(b.dataset.tool)};

/* ---------- small looping previews of the motions ---------- */
const MINI={list:[],start(root,w){const f=ED.face,a=BY[f.d],h=kindOf(a);this.w=w;this.list=[...root.querySelectorAll('.fx')].map((b,i)=>{const id=b.dataset.fx,pv=b.querySelector('.pv');pv.innerHTML='<svg viewBox="0 0 450 450" direction="ltr"><g></g></svg>';return {id,pv,g:pv.querySelector('g'),E:MOTION.get(w==='wake'?MOTION.WAKE:MOTION.TAP,a,id),t0:performance.now()+i*170,on:true,sig:id==='sig'||a.g==='lux'||w==='wake'&&(MOTION.WAKE[id]||{}).g==='p'}});this.h=h;
  this.io=new IntersectionObserver(es=>es.forEach(e=>{const m=this.list.find(x=>x.pv===e.target);if(m)m.on=e.isIntersecting}),{root});this.list.forEach(m=>{this.io.observe(m.pv);this.draw(m,null)});this.f=f;this.last=0;this.run()},
 stop(){cancelAnimationFrame(this.raf);this.io&&this.io.disconnect();this.list=[]},
 draw(m,t){const f=this.f||ED.face,P=f[this.w]?f[this.w].P:MOTION.base,q=t===null?{}:m.E.b(t,P,m.H||{i:1,cx:60,cy:-60,x:60,y:-60});let k=null;if(t===null){m.CE={};q.at=(i,x,y)=>{m.CE[i]=m.CE[i]||[x,y]}}q.m=q.m||(()=>null);
  const old=[AH,AM,AS],st=document.body;Q=q;let s;setCanvas(WATCH);if(m.sig){const C=palOf(f);s=`<defs>${SOFT}<clipPath id="mc"><circle cx="225" cy="225" r="222"/></clipPath></defs><g clip-path="url(#mc)">${bodySVG(f,C)}${q.over?`<g transform="translate(225 225)">${MOTION.overlay(q.over,C,1)}</g>`:''}</g>`}
  else if(this.h==='h'){const ov=q.over?MOTION.overlay(q.over,{ink:'#fff'},1):'';if(q.ang){AH+=q.ang.h||0;AM+=q.ang.m||0}s=`<g transform="translate(225 225)">${circ(205,'none','stroke="#ffffff30" stroke-width="7"')}${rot(AH,line(0,0,0,-105,24,'#fff','stroke-linecap="round"'))}${rot(AM,line(0,0,0,-165,15,'#fff','stroke-linecap="round"'))}${ov?clipT('<circle r="205"/>',ov):''}</g>`}
  else if(this.h==='w')s=`<g transform="translate(225 225)">${[0,1,2].map(i=>dgw(i,0,(i-1)*120,90,()=>rrect([300,220,270][i],84,30,i%2?'#8e8e93':'#fff').replace('<rect','<rect transform="translate(0 '+(i-1)*120+')"'))).join('')}</g>`;
  else s=`<g transform="translate(225 225)">${both(fn('Outfit',800),150,26,'#fff')}</g>`;
  Q=null;[AH,AM,AS]=old;if(t===null&&m.CE&&m.CE[1])m.H={i:1,cx:m.CE[1][0],cy:m.CE[1][1],x:m.CE[1][0],y:m.CE[1][1]};m.g.innerHTML=s;setCanvas(DECK.live.cv||WATCH)},
 run(){this.raf=requestAnimationFrame(()=>this.run());const n=performance.now();if(n-this.last<30)return;this.last=n;for(const m of this.list){if(!m.on||!m.E)continue;const P=this.f[this.w].P,D=m.E.d(P)/P.sp,t=((n-m.t0)/1000)%(D+1.1);if(t<0)continue;if(t<D){this.draw(m,t*P.sp);m.r=0}else if(!m.r){m.r=1;this.draw(m,null)}}}};

/* ---------- dragging with magnets ---------- */
const MAG={t:11,
 // A part dropped on another one takes its place, and the other moves to where the first came from.
 lap(p,q){if(p===q||RIM(p.f)||RIM(q.f))return false;const [w,h]=partBox(p),[W,H]=partBox(q);return w+W-Math.abs(q.x-p.x)>.5*Math.min(w,W)&&h+H-Math.abs(q.y-p.y)>.5*Math.min(h,H)},
 swap(f,p,ox,oy){const q=f.parts.find(q=>this.lap(p,q));if(!q)return false;const [x,y]=[q.x,q.y],[w,h]=partBox(p),out=CANVAS.round?Math.hypot(Math.abs(x-225)+w*.7,Math.abs(y-225)+h*.7)>226:x<w||y<h||x+w>CANVAS.w||y+h>CANVAS.h;
  q.x=ox;q.y=oy;if(!out){p.x=x;p.y=y}for(const r of [q,p])if(f.parts.some(o=>this.lap(r,o)))[r.x,r.y]=autoPlace(f,r);return true},
 snap(f,p,x,y){const o=f.parts.filter(q=>q.id!==p.id&&!RIM(q.f)),W=CANVAS.w,H=CANVAS.h,cx=W/2,cy=H/2;let g='',best=null;
  const seat=p.k==='time'&&seatOf(f);const pts=[...seat?[[seat.x,seat.y]]:[],...WIDE?[]:[...SPOTS,...TRIO[2].map(q=>[225+q[0],q[1]]),...TRIO[3].map(q=>[225+q[0],q[1]])],...o.flatMap(q=>[[W-q.x,q.y],[q.x,H-q.y],[W-q.x,H-q.y]])];
  if(CANVAS.round)for(const s of pts){const d=Math.hypot(s[0]-x,s[1]-y);if(d<this.t&&(!best||d<best.d))best={d,s}}
  if(best){[x,y]=best.s;const r=Math.hypot(x-cx,y-cy);g=r>8?`<circle class="gdc" cx="${cx}" cy="${cy}" r="${F2(r)}"/>`:''}
  else{const X1=[cx,...o.flatMap(q=>[q.x,W-q.x])],Y1=[cy,...o.flatMap(q=>[q.y,H-q.y])],n=(l,v)=>l.reduce((b,c)=>Math.abs(c-v)<Math.abs(b-v)?c:b);const a=n(X1,x),b=n(Y1,y);if(Math.abs(a-x)<this.t*.8)x=a;if(Math.abs(b-y)<this.t*.8)y=b}
  const vx=[cx,...o.map(q=>q.x)].some(v=>Math.abs(v-x)<.6),vy=[cy,...o.map(q=>q.y)].some(v=>Math.abs(v-y)<.6);if(vx)g+=`<path class="gd" d="M${F2(x)} 12V${H-12}"/>`;if(vy)g+=`<path class="gd" d="M12 ${F2(y)}H${W-12}"/>`;
  return {x,y,g,key:(best?'p'+best.s.map(v=>v|0):'')+(vx?'x'+(x|0):'')+(vy?'y'+(y|0):'')}}};
(()=>{const e=$('deck');let d=null;
 const pos=ev=>ED.live.point(ev);
 const hitPart=(x,y)=>{const f=ED.face;let b=null;for(const p of f.parts){let q;if(p.f==='ring'||p.f==='curve')q=Math.abs(Math.hypot(x-225,y-225)-205)<20&&(p.f==='ring'||y<70)?6:99;else if(p.f==='arc'){const [m]=ARCMID(p),a=(Math.atan2(x-225,225-y)/RAD+360)%360,da=Math.abs((a-m+540)%360-180);q=Math.abs(Math.hypot(x-225,y-225)-205)<26&&da<34?4:99}else{const [w,h]=partBox(p),dx=Math.max(0,Math.abs(x-p.x)-w),dy=Math.max(0,Math.abs(y-p.y)-h);q=Math.hypot(dx,dy)<16?Math.hypot(dx,dy)+Math.hypot(x-p.x,y-p.y)*.01:99}if(q<99&&(!b||q<b.q))b={q,p}}return b&&b.p};
 e.addEventListener('pointerdown',ev=>{if(!ED.on||d)return;const [x,y]=pos(ev);d={id:ev.pointerId,x,y,cx:ev.clientX,cy:ev.clientY,mv:false,key:''};e.setPointerCapture(ev.pointerId);
  ED.home();if(ED.tab==='parts'&&!ED.live.asleep){const p=hitPart(x,y);if(p){d.p=p;d.ox=p.x;d.oy=p.y}else{const b=digitBox(ED.face);if(b&&!SCENE[ED.face.d]&&Math.abs(x-b[0])<b[2]+8&&Math.abs(y-b[1])<b[3]+8){d.time=true;d.L=flow(ED.face);if(isInfo(ED.a)&&!ED.face.T){const q=ext(ED.a);d.L={x:225+q.cx,y:225+q.cy,z:1}}}}}});
 e.addEventListener('pointermove',ev=>{if(!d||ev.pointerId!==d.id)return;const [x,y]=pos(ev);if(!d.mv&&Math.hypot(ev.clientX-d.cx,ev.clientY-d.cy)<6)return;const L=ED.live,f=ED.face;if(!d.mv){d.mv=true;if(L.anim)L.stop();if(d.p&&ED.sel!==d.p.id){ED.sel=d.p.id;ED.pane()}if(d.time&&ED.sel!=='time'){ED.sel='time';ED.z0=0;ED.pane()}}
  ED.home();if(d.p){const p=d.p;let s;if(RIM(p.f)){if(p.f==='arc'){const a=Math.atan2(x-225,225-y)/RAD,k=Math.round(a/15)*15,q=pt(206,k);s={x:225+q[0],y:225+q[1],g:'',key:'a'+k}}else return}else{s=MAG.snap(f,p,d.ox+x-d.x,d.oy+y-d.y);if(!CANVAS.round){const [w,h]=partBox(p);d.out=s.x<-6||s.y<-6||s.x>CANVAS.w+6||s.y>CANVAS.h+6}else d.out=Math.hypot(s.x-225,s.y-225)>232;f.free=true}
   if(s.key&&s.key!==d.key)NATIVE.tick();d.key=s.key;p.x=s.x;p.y=s.y;L.dirty=true;L.paint(null);const n=L.cg.querySelector(`[data-p="${p.id}"]`);if(n&&d.out)n.style.opacity=.35;ED.over(s.g)}
  else if(d.time){let X1=d.L.x+x-d.x,Y1=d.L.y+y-d.y,g='',k='';const mx=CANVAS.w/2,my=CANVAS.h/2;if(Math.abs(X1-mx)<9){X1=mx;k+='x';g+=`<path class="gd" d="M${mx} 12V${CANVAS.h-12}"/>`}if(Math.abs(Y1-my)<9){Y1=my;k+='y';g+=`<path class="gd" d="M12 ${my}H${CANVAS.w-12}"/>`}if(k&&k!==d.key)NATIVE.tick();d.key=k;f.T={x:X1,y:Y1,z:d.L.z};L.paint(null);ED.over(g)}
  else if(!L.asleep&&f.tilt){L.tl.demo=0;L.tl.gx=Math.max(-1,Math.min(1,(x-d.x)/150));L.tl.gy=Math.max(-1,Math.min(1,(y-d.y)/150));L.kick()}});
 const up=ev=>{if(!d||ev.pointerId!==d.id)return;const q=d;d=null;const L=ED.live;if(q.mv){L.tl.gx=L.tl.gy=0;L.kick();if(q.p&&q.out){ED.del(q.p.id);return}if(q.p||q.time){if(q.p&&MAG.swap(ED.face,q.p,q.ox,q.oy)){NATIVE.tick();L.dirty=true;L.paint(null)}ED.over();ED.commit();if(q.time)ED.pane(true)}return}
  if(ev.type==='pointercancel')return;if(ED.tab==='parts'){if(q.p)ED.pick(q.p.id);else if(q.time){ED.z0=0;ED.pick('time')}else if(ED.sel){ED.sel=null;ED.over();ED.pane()}else L.tapAt(ev);return}
  if(L.asleep){L.wake();if(ED.tab==='aod')setTimeout(()=>ED.on&&ED.tab==='aod'&&L.sleep(),2600)}else L.tapAt(ev)};
 e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up)})();
