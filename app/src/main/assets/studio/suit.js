// A whole set out of one wallpaper: the watch gets the same picture with the same clock standing in it, and the widgets its colours.
const SUIT={
 /* ---- the colours of a wallpaper: deep, pale, bright and a second one ---- */
 seen:new Map(),
 async tones(o){const k=WALL.key(o);if(this.seen.has(k))return this.seen.get(k);const c=Object.assign(document.createElement('canvas'),{width:80,height:156}),x=c.getContext('2d',{willReadFrequently:true}),w=WALL.by[o.id],pic=async p=>{const i=new Image();i.src=WALL.src(k,p);await i.decode();x.drawImage(i,0,0,80,156)};
  if(w.sun){const g=x.createLinearGradient(0,0,0,156),L=DAYL.at(this.HOUR).sky;[0,.378,.675].forEach((s,i)=>g.addColorStop(s,L[i]));x.fillStyle=g;x.fillRect(0,0,80,156)}else await pic('b');await pic('f');const t=PIC.tones(c),u=PIC.hues(c);if(!u.grey)Object.assign(t,{h:[u.h,u.h2,u.h+.5],light:t.b>165});this.seen.set(k,t);return t},
 /* ---- the watch ---- */
 // the light in which a wallpaper that follows the day stands on the watch: before sunset
 HOUR:962,
 face(o,t){const q=o.clock?o:WALL.fresh(o.id,'home',o.v),g=WALL.glyphs(q,new Date(2026,0,1,10,8)),F=WALL.fonts[q.f],w=WALL.by[o.id],k=WALL.key(o),e=w.sun?{at:CLIFF}:WALLF[k],bw=(q.l===2?F.w[0]*2:F.wide)*g.z/1000,y=q.y*WAH;
  // a circle around the clock, inside the picture. Where it had to move aside the clock moves in it, and shrinks until its corners are on the glass
  const D=Math.min(WAW/1.02,Math.max(Math.hypot(bw,g.all)*(q.l===2?1.24:1.09),820)),in1=(v,n)=>Math.max(D*.51,Math.min(n-D*.51,v)),c=[in1(g.cx,WAW),in1(y,WAH),D].map(Math.round),s=450/D,X=(g.cx-c[0])*s,Y=(y-c[1])*s;let z=1;while(z>.5&&Math.hypot(Math.abs(X)+bw*s*z/2,Math.abs(Y)+g.all*s*z/2)>216)z-=.02;
  const L=DAYL.at(this.HOUR),m=w.sun?WALL.matrix({...q,day:1},L):q.warm||q.dim?WALL.matrix({...q,day:0},L):'',f=newFace('scene~'+o.id),[deep,,bright,second]=t.c,ink=w.sun&&!q.c?L.ink:q.c||'#ffffff';
  f.sc={u:[w.sun?'':WALL.src(k,'b',true),WALL.src(k,'f',true)],at:e.at,c,f:q.f,l:q.l,t:[X,Y,g.h*s*z].map(v=>+v.toFixed(2)),...w.sun&&{sky:L.sky},...m&&{m},...q.z&&{z:1}};
  f.cc={bg:deep,ink,a:bright,b:second};f.sc.cc={...f.cc};f.sc.y=w.sun?150:Math.round(q.sky);f.aod={look:'black',dim:0,parts:true};
  // the date stands above the clock, as on the wallpaper, when there is room for it on the glass
  const up=Y-(q.l===2?g.all:g.h)*s*z/2-24;if(up>-196)f.parts=addIds(BY[f.d],[{k:'date',f:'date0',s:.96,x:225+Math.round(up<-150?0:X),y:Math.round(225+up)}]);return f},
 /* ---- the widgets ---- */
 FAM:[['clean','נקי'],['glass','זכוכית'],['dots','נקודות'],['shapes','צורות'],['poster','פוסטר']],
 // the family that speaks like the font of the clock
 like:{geist6:'clean',heebo9:'poster',redhat7:'clean',rubik9:'shapes',saira7:'dots',bagel:'shapes',jost5:'clean',outfit2:'glass',marcellus:'glass',abril:'poster',frank9:'poster',doto:'dots',monoton:'poster'},
 // a family in the colours of a wallpaper. how: 1 on the deep one, 2 on the pale one. Glass asks the phone for them by itself
 dye(fam,{c:[d,p,a,b]},how=1){const w=mix(a,'#ffffff',.6),deep=(x,k)=>mix(x,d,k);return {clean:how===2?{bg:p,ink:d,a:deep(a,.36),b:deep(b,.36),c:deep(b,.6)}:{bg:d,ink:p,a,b,c:w},dots:how===2?{bg:p,ink:d,a:deep(a,.36)}:{bg:d,ink:p,a},shapes:{bg:a,ink:d,a:w,b,c:mix(b,'#ffffff',.6)},poster:{bg:a,ink:d,a:p,b,c:mix(b,'#ffffff',.6)}}[fam]||null},
 // it takes its colours from the wallpaper from now on, also from the next one
 wear(f,t,how=1){const c=this.dye(BY[f.d].fam,t,how);if(c){f.cc=c;f.hue=0;f.wl=how}else if(BY[f.d].glass){f.pal=0;f.cc={};f.hue=0}return f},
 can:f=>['clean','shapes','poster','dots'].includes(BY[f.d].fam),two:fam=>fam==='clean'||fam==='dots',
 same:(a,b)=>['page','pics','world','cal','song'].every(k=>!!a[k]===!!b[k]&&(k!=='page'||a[k]===b[k]))&&!!a.fold===!!b.fold&&(!a.fold||(a.fold.kind||'')===(b.fold.kind||'')),
 // the same subject, in the same shape, in another family; what a person put in it moves along. null: there is no such one
 other(m,fam){const a=BY[m.face.d];if(!a)return null;if(a.fam===fam)return clone(m.face);const s=SUBN[SUBOF[a.id]],id=s&&s[3].find(i=>BY[i]&&BY[i].fam===fam&&!GONE.includes(i)&&BY[i].shapes.includes(m.shape)&&((a.page||a.fold||a.pics||a.world)?this.same(a,BY[i]):!(BY[i].page||BY[i].fold||BY[i].pics||BY[i].world)));if(!id)return null;
  const f=newFace(id);for(const k of ['page','fold','pics','world','ar'])if(m.face[k])f[k]=clone(m.face[k]);if(m.face.go&&m.face.go.all)f.go={all:m.face.go.all};return f},
 // for a home screen without widgets: three that fit together
 START:[['weather','wide'],['cal','square'],['power','square']],
 fresh(fam){return this.START.map(([s,sh])=>{const id=SUBN[s][3].find(i=>BY[i].fam===fam&&BY[i].shapes.includes(sh));return id&&{key:'',shape:sh,name:BY[id].n,face:newFace(id)}}).filter(Boolean)},
 // every widget as it will be: {m: the one that stands there, face, shape}
 plan(){const on=S.wid.filter(m=>m.on&&BY[m.face.d]),l=on.map(m=>({m,shape:m.shape,name:m.name,face:this.other(m,this.fam)})).filter(x=>x.face),L=l.length?l:on.length?[]:this.fresh(this.fam);this.left=on.length-l.length;for(const x of L)this.wear(x.face,this.t,this.how);return L},
 // the wallpaper on the home screen is another one: what took its colours from the last one changes with it
 async follow(o){const l=S.wid.filter(m=>m.on&&m.face.wl&&BY[m.face.d]);if(!l.length||this.busy)return;try{const t=await this.tones(o);for(const m of l){const f=this.wear(clone(m.face),t,m.face.wl);if(sigOf(f)===sigOf(m.face))continue;m.face=f;m.th=await thumb(f,SHAPES3[m.shape]);save();await WIDGET.place('widget',m.key,clone(f),m.shape)}HALL.on&&HALL.again()}catch(e){fault('follow',e)}},
 /* ---- the page of the set ---- */
 async open(o){if(this.busy)return this.draw();NATIVE.tick('pop');FRESH.see('s:suit');this.o=o.clock?clone(o):{...clone(WALL.fresh(o.id,'home',o.v)),warm:o.warm,dim:o.dim,shade:o.shade};this.t=await this.tones(this.o);await TYPE.all();this.fam=this.like[this.o.f]||'clean';this.how=this.t.b>150?2:1;this.off={};this.st={};this.over=false;this.watch=this.face(this.o,this.t);this.draw(true)},
 shot(x){const g=[GLASS.h,GLASS.c,GLASS.light];if(BY[x.face.d].glass&&this.t.h)GLASS.set({h:this.t.h,c:[1,1,1],light:this.t.light});const s=faceSVG(x.face,{canvas:SHAPES3[x.shape]});[GLASS.h,GLASS.c,GLASS.light]=g;setCanvas(DECK.live.cv||WATCH);return s},
 phone(o,l,cls=''){let room=100;const at={wide:[2,49],strip:[2,23],big:[2,100],square:[1,49],mini:[1,49],tall:[1,100]},put=[];let row=0;for(const x of l){const [w,h]=at[x.shape]||at.square;if(w===2||row%2===0){if(room<h)continue;room-=h}row+=w===2?0:1;put.push(x)}
  return `<div class="su-ph ${cls}"><div class="wq">${WALL.html(o,{still:true})}</div>${put.length?`<div class="su-w">${put.map(x=>`<i class="s-${x.shape}">${this.shot(x)}</i>`).join('')}</div>`:''}</div>`},
 rows(){const n=this.l.length,on=this.l.some(x=>x.m),w=S.wid.some(m=>m.on);return [['wall','מסך הבית ומסך הנעילה',WALLP.home&&WALLP.live?'':'הטלפון ישאל פעם אחת. בוחרים "הגדרת רקע" ואז "מסך הבית ומסך הנעילה"'],['wid',on?n===1?'הווידג׳ט שבמסך הבית':`${n} הווידג׳טים שבמסך הבית`:w?'הווידג׳טים':'שלושה ווידג׳טים חדשים',on?(this.left?(this.left===1?'אחד נשאר':this.left+' נשארים')+' כמו שהם. השאר מתחלפים':n===1?'מתחלף':'מתחלפים')+' במקום':w?'אין בסגנון הזה מה שיחליף אותם':'הטלפון שואל על כל אחד לפני שהוא מניח אותו'],['watch','השעון שעל היד','אותה תמונה ואותה שעה']]},
 draw(fresh){this.l=this.plan();const D=new Date(),day=DAY0.getTime();setClock(D.getHours(),D.getMinutes());DAY0.setTime(D);const R=this.rows(),busy=this.busy,mark=k=>{const s=this.st[k];return s===undefined?'':s===1?`<em class="ok">${ic('check')}</em>`:s===-1?`<em class="no">${ic('x')}</em>`:`<em>${typeof s==='number'?Math.round(s*100)+'%':'רגע…'}</em>`},go=R.some(([k])=>!this.off[k]&&!(k==='wid'&&!this.l.length));
  const html=`<h1>סט שלם</h1><div class="su-v">${this.phone(this.o,[],'lock')}${this.phone(this.o,this.off.wid?[]:this.l)}<div class="su-c${this.off.watch?' off':''}">${faceSVG(this.watch,{canvas:WATCH})}</div></div>
   ${busy||this.over?'':`<div class="su-f" role="group" aria-label="הסגנון של הווידג׳טים">${this.FAM.map(([k,n])=>`<button data-suf="${k}" ${press(k===this.fam)}>${n}</button>`).join('')}</div>${this.two(this.fam)?`<div class="seg">${[[1,'כהים'],[2,'בהירים']].map(([v,n])=>`<button data-suh="${v}" ${press(v===this.how)}>${n}</button>`).join('')}</div>`:''}`}
   ${R.map(([k,n,s])=>{const none=k==='wid'&&!this.l.length;return `<button class="tog" data-sur="${k}" ${press(!this.off[k]&&!none)}${busy||none||this.over?' disabled':''}><span>${n}${this.said&&this.said[k]?`<small>${this.said[k]}</small>`:this.over&&this.st[k]===undefined?'<small>נשאר כמו שהיה</small>':s?`<small>${s}</small>`:''}</span>${mark(k)||(this.over?'':'<i></i>')}</button>`}).join('')}
   ${this.over?`<button class="cta wide" id="su-ok">סיום</button><button class="cta alt wide" id="su-un">להחזיר את מה שהיה</button>`:`<button class="cta wide" id="su-go"${busy||!go?' disabled':''}>${busy?'<span>מחליף…</span>':'להחליף הכול'}</button>`}`;
  if(fresh)SHEET.open(html,true);else if(SHEET.on&&document.querySelector('#sheetc .su-v')){const c=$('sheetc'),y=c.scrollTop;c.innerHTML=html;[...c.children].forEach(e=>e.style.animation='none');c.scrollTop=y}else return;
  const ok=$('su-ok'),un=$('su-un'),b=$('su-go');setCanvas(DECK.live.cv||WATCH);setClock(10,8,36);DAY0.setTime(day);if(ok)ok.onclick=()=>{NATIVE.tick();SHEET.close()};if(un)un.onclick=()=>this.undo();if(b)b.onclick=()=>this.go()},
 say(k,v,t){this.st[k]=v;if(t!==undefined)(this.said||={})[k]=t;const now=performance.now();if(typeof v==='number'&&v>0&&v<1&&now-(this.at||0)<200)return;this.at=now;this.mark(k)},
 // only the row that changed: the pictures above stay as they are
 mark(k){const r=document.querySelector(`#sheetc [data-sur="${k}"]`);if(!r)return;const s=this.st[k],e=r.querySelector('em,i')||r.appendChild(document.createElement('em')),n=document.createElement('em');n.className=s===1?'ok':s===-1?'no':'';n.innerHTML=s===1?ic('check'):s===-1?ic('x'):typeof s==='number'?Math.round(s*100)+'%':'רגע…';e.replaceWith(n);const t=this.said&&this.said[k];if(t!==undefined){let q=r.querySelector('small');if(!q&&t){q=document.createElement('small');r.querySelector('span').append(q)}if(q)q.textContent=t}},
 // the person was sent to a window of the phone and came back
 back(ms=120000){return new Promise(r=>{let gone=document.hidden||!document.hasFocus();const t0=performance.now(),t=setInterval(()=>{const away=document.hidden||!document.hasFocus(),dt=performance.now()-t0;if(away)gone=true;if((gone&&!away)||(!gone&&dt>4000)||dt>ms){clearInterval(t);setTimeout(r,500)}},200)})},
 async wall(o,l){const w=S.wall||={};if(WALLP.home&&WALLP.live){await WALLP.put(o,'home');await WALLP.put(l,'lock');return true}
  if(WALLP.home)await WALLP.put(o,'home');else{w.home=clone(o);save()}await WALLP.put(l,'lock','ask');WALLP.wait=null;await this.back();await WALLP.sync();return !!WALLP.home&&(WALLP.live||'home')},
 async change(x){const m=x.m;m.face=x.face;m.name=x.name;m.t=Date.now();m.ed=1;m.th=await thumb(x.face,SHAPES3[m.shape]);save();await WIDGET.place('widget',m.key,clone(x.face),m.shape)},
 async add(x){if(WIDGET.sky(x.face)&&!(await NATIVE.call('weather')).ok)toast('בלי מיקום משוער אין מזג אוויר. אפשר לאשר בפעם הבאה.',4200);const cal=BY[x.face.d].cal;if((cal===1||cal&&cal.includes(x.shape))&&!(await NATIVE.call('calendar')).ok)toast('בלי גישה ליומן הווידג׳ט יישאר ריק. אפשר לאשר בפעם הבאה.',4200);
  const key='m'+Date.now().toString(36),r=await WIDGET.place('pin',key,clone(x.face),x.shape);if(!r.ok)return false;await this.back(60000);for(let i=0;i<6;i++){await HALL.sync();if(S.wid.some(m=>m.key===key&&m.on))return key;await new Promise(r=>setTimeout(r,900))}return false},
 async go(){if(this.busy)return;this.busy=true;NATIVE.tick('pop');this.said={};const l=this.l,on=k=>!this.off[k],W=S.wall||{},last=S.recent.flatMap(r=>r.v).filter(v=>v.sent).sort((a,b)=>b.t-a.t)[0];
  this.was={home:WALLP.home&&clone(WALLP.home),lock:WALLP.live&&W.lock&&clone(W.lock),wid:l.filter(x=>x.m).map(x=>({key:x.m.key,face:clone(x.m.face),name:x.m.name,shape:x.m.shape})),watch:last&&clone(last.face),did:{}};this.draw();let bad=0;
  const step=async(k,f)=>{if(!on(k)||k==='wid'&&!l.length)return;this.say(k,null);try{const [v,t]=await f();this.say(k,v,t);if(v!==1)bad++;else this.was.did[k]=1}catch(e){bad++;this.say(k,-1,e&&e.said?e.message:'לא הצליח. אפשר לנסות שוב');fault('suit',e)}};
  await step('wall',async()=>{const o=clone(this.o),r=await this.wall(o,{...clone(o),clock:1});this.was.did.wall=1;if(!WALL.same(o,WALL.fresh(o.id,'home',o.v)))for(const m of ['home','lock'])WALL.keep(o,m);WLAST.seed&&WALLP.on&&WALLP.build();return r===true?[1,'']:r==='home'?[-1,'מסך הבית התחלף. במסך הנעילה הטלפון צריך אישור: "מסך הבית ומסך הנעילה"']:[-1,'הרקע לא נבחר בטלפון']});
  const old=l.some(x=>x.m);if(old)await step('wid',async()=>{for(const [i,x] of l.entries()){this.say('wid',i/l.length);await this.change(x);this.was.did.wid=1}HALL.on&&HALL.again();return [1,'']});
  await step('watch',async()=>{const w=await NATIVE.call('watch').catch(()=>({state:'ok'}));if(w.state==='none'||w.state==='noapp')return [-1,w.state==='none'?'השעון לא מחובר עכשיו. הפנים מחכות ב"אחרונים" של השעונים':'אפליקציית השעון עוד לא מותקנת בו'].concat(await BOOK.edited(clone(this.watch)));const f=clone(this.watch);await pushFace(f,{name:BY[f.d].n},v=>this.say('watch',Math.min(.99,v)));await BOOK.sent(f);return [1,'על היד']});
  // the phone puts its own window before the app for each of these, so they come last
  if(!old)await step('wid',async()=>{let n=0;for(const x of l){this.say('wid',n/l.length);if(await this.add(x))n++}return n===l.length?[1,'במסך הבית']:[n?1:-1,n?`${n} מתוך ${l.length} במסך הבית`:'לא נוספו. אפשר להוסיף מלשונית הווידג׳טים']});
  this.busy=false;this.over=true;NATIVE.tick(bad?'err':'ok');if(SHEET.on&&document.querySelector('#sheetc .su-v'))this.draw();else toast(bad?'הסט הוחלף חלקית':'הסט הוחלף',5200,['להחזיר',()=>this.undo()]);WV.on&&WV.foot();APP.tab==='watch'&&APP.refresh()},
 // everything as it was before: the pictures, the widgets that were changed, and the last watch that was sent
 async undo(){const w=this.was;if(!w||this.busy)return;this.busy=true;this.was=null;NATIVE.tick();SHEET.close();toast('מחזיר את מה שהיה',2500);try{if(w.did.wall){if(w.home)await WALLP.put(w.home,'home');if(w.lock&&WALLP.live)await WALLP.put(w.lock,'lock')}
   if(w.did.wid)for(const x of w.wid){const m=S.wid.find(m=>m.key===x.key&&m.on);if(m)await this.change({m,face:x.face,name:x.name})}
   HALL.on&&HALL.again();WV.on&&WV.foot();if(w.did.watch&&w.watch)await pushFace(clone(w.watch),{name:BY[w.watch.d].n},()=>{});NATIVE.tick('ok');const not=[w.did.wall&&!w.home&&'הרקע, שהיה מחוץ ל־Rega',w.did.wall&&w.home&&!w.lock&&'מסך הנעילה',w.did.wid&&!w.wid.length&&'הווידג׳טים החדשים, שמסירים במסך הבית',w.did.watch&&!w.watch&&'השעון, ששולחים אליו מלשונית השעונים'].filter(Boolean);toast(not.length?'חזר, חוץ מ'+not.join(', ומ'):'הכול חזר',not.length?5200:2600)}catch(e){oops(e,'לא הכול חזר')}finally{this.busy=false}},
 // the switch in the editor of a widget
 async dress(f){NATIVE.tick();if(f.wl){delete f.wl;f.cc={}}else this.wear(f,await this.tones(S.wall.home),1);ED.cp=null;ED.apply();ED.commit();ED.pane(true)}
};
$('sheetc').addEventListener('click',e=>{const b=e.target.closest('[data-suf],[data-suh],[data-sur]');if(!b||SUIT.busy||SUIT.over)return;const d=b.dataset;NATIVE.tick();if(d.suf)SUIT.fam=d.suf;else if(d.suh)SUIT.how=+d.suh;else SUIT.off[d.sur]=!SUIT.off[d.sur];SUIT.draw()});
IC.x='<path d="M7 7l10 10M17 7L7 17"/>';
