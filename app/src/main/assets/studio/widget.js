// From the studio to the real thing: bakes a design in a quiet page of its own, hands the pictures to the
// phone and lets it build the watch face or place the widget.
const BAKER=(()=>{let fr=null,idle=0;
 const page=()=>new Promise((r,j)=>{if(fr){r(fr.contentWindow);return}fr=document.createElement('iframe');fr.src='bake.html';fr.title='';fr.setAttribute('aria-hidden','true');fr.style.cssText='position:fixed;left:-600px;top:0;width:450px;height:450px;border:0;opacity:0;pointer-events:none';document.body.append(fr);
  const t=Date.now(),look=()=>{const w=fr&&fr.contentWindow;if(w&&w.READY)r(w);else if(Date.now()-t>15000)j(new Error('הטעינה נתקעה. כדאי לנסות שוב'));else setTimeout(look,40)};look()});
 const run=async(f,o)=>{clearTimeout(idle);const {cut,...q}=o,w=await page();try{return await Promise.race([w.BAKE(JSON.stringify(f),{h24:S.h24,rest:S.rest,...q}),...cut?[cut]:[]])}catch(e){fr&&fr.remove();fr=null;throw e}finally{idle=setTimeout(()=>{fr&&fr.remove();fr=null},60000)}};
 const b64=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)};
 // pictures cross to the phone in handfuls of about a megabyte
 const give=async(images,p)=>{await NATIVE.call('begin');let l=[],n=0,done=0;const all=images.reduce((t,x)=>t+x.b.length,0)||1,flush=async()=>{if(l.length)await NATIVE.call('files',{l});l=[];n=0;p&&p(done/all)};for(const x of images){l.push([x.n,b64(x.b)]);n+=x.b.length;done+=x.b.length;if(n>8e5)await flush()}await flush()};
 // One job at a time: the page draws one design at once, and the phone holds one set of pictures. A job may let the next one
 // start early by calling free(), once the phone no longer needs the pictures.
 let line=Promise.resolve();const turn=job=>{let free;const prev=line;line=new Promise(r=>free=r);return prev.then(()=>job(free)).finally(()=>free())};
 // The phone has a room for this work, in a process of its own (press/BakeService.kt): the screen does not feel it there. It draws and, for a watch, builds the
 // face too and keeps it under its key. A room that failed twice is left alone, and the hidden frame above does the drawing.
 let lost=0;const room=()=>!!ENV.room&&lost<2;
 const make=async(f,{key,gentle,cut,progress,given,...o})=>{if(room()){let over=false;NATIVE.on.bake=progress||null;cut&&cut.catch(()=>{if(!over)NATIVE.call('bakestop').catch(()=>{})});
   try{const r=await NATIVE.call('bake',{face:JSON.stringify(f),key,gentle:!!gentle,o:{h24:S.h24,rest:S.rest,...o}});if(!r.gone){lost=0;return r}}finally{over=true;NATIVE.on.bake=null}lost++;if(gentle)throw new Error('the room is closed')}
  const e=await run(f,{cut,progress,...o});await give(e.images,given);return e};
 return {run,give,turn,make,get room(){return room()}}})();

// A design is known by its content, so sending the same one again skips the drawing and the building.
const nameOfFace=f=>{const s=sigOf(f)+S.h24+(S.rest?'r'+S.rest:'')+ENV.version,h=seed=>{let a=0xdeadbeef^seed,b=0x41c6ce57^seed;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)};return 'f'+h(1)+h(2)};
// halt.on turns true when the person called it off
// The design a person rests on is drawn and built ahead of time, while nothing touches the screen, so that sending it is only the trip itself.
// The first touch puts the work away; a tap on "send" for the same design joins it instead.
const AHEAD={job:null,key:'',done:'',seen:0,last:performance.now(),ok:0,asked:-1e9,
 touch(e){this.last=performance.now();if(this.job&&!(e&&e.target.closest&&e.target.closest('#b-send,#e-send')))this.cut()},
 cut(){this.stop&&this.stop({why:'stop'})},
 async look(f){const now=performance.now();if(!BAKER.room||this.job||SEND.busy||document.hidden||!f||now-this.last<3000)return;const key=nameOfFace(f);if(key===this.done)return;
  if(now-this.asked>45000){this.asked=now;this.ok=/^(ok|slow)$/.test((await NATIVE.call('watch').catch(()=>({}))).state)}if(!this.ok||this.job||SEND.busy||performance.now()-this.last<3000)return;this.make(clone(f),key)},
 make(f,key){this.key=key;this.on=null;const cut=new Promise((_,j)=>{this.stop=j});cut.catch(()=>{});
  return this.job=BAKER.turn(async()=>{if(!(await NATIVE.call('known',{key})).known)await BAKER.make(f,{key,gentle:true,cut,progress:p=>this.on&&this.on(p)})})
   .then(()=>{this.done=key},e=>{if(!e||e.why!=='stop')this.done=key}).finally(()=>{this.job=this.stop=this.on=null})}};
const pushFace=(f,item,on,halt={})=>{if(AHEAD.job){if(AHEAD.key===nameOfFace(f)){AHEAD.on=p=>halt.on||on(p*.5);NATIVE.call('haste').catch(()=>{})}else AHEAD.cut()}return BAKER.turn(async free=>{let v=0,creep=0;const go=()=>{if(halt.on)throw {why:'stop'}},up=x=>{go();v=Math.max(v,x);on(v)},key=nameOfFace(f),t0=performance.now();go();
 // hello goes out first: the watch needs a moment to open its Wi-Fi, and gets it while the design is still being drawn
 const hello=NATIVE.call('hello').catch(()=>{});let xml='';const {known}=await NATIVE.call('known',{key}).catch(()=>({}));
 const slow=(to,k)=>{clearInterval(creep);creep=setInterval(()=>{if(!halt.on){v=Math.max(v,v+(to-v)*k);on(v)}},200)};
 if(!known)try{xml=(await BAKER.make(f,{key,progress:p=>{up(p*.5);if(p>=1&&BAKER.room)slow(.62,.05)},given:p=>up(.5+p*.04)})).xml||''}catch(e){clearInterval(creep);throw e}
 const drawn=Math.round(performance.now()-t0);await hello;go();let from=v;slow(.62,.05);
 NATIVE.on.stage=()=>{free();from=Math.max(v,known?.1:.6);slow(.97,.006)};let on1=false;NATIVE.on.trip=([p,put])=>{if(halt.on||on1)return;on1=put||p>=1;clearInterval(creep);v=Math.max(v,from+(.94-from)*p);on(v);if(on1)slow(.99,.045)}; // everything is there: from here the watch works alone
 try{return await NATIVE.call('push',{key,xml,drawn,name:item&&item.name||''})}finally{clearInterval(creep);NATIVE.on.stage=NATIVE.on.trip=null}})};

// What a phone can show on its own. Watch-only values change to the nearest thing the phone knows.
const PHONE=['date','battery','weather','rain','uv','moon','music','phone','message','clock','calendar'];
const forPhone=f=>{const have=()=>f.parts.map(p=>p.k),parts=[];for(const p of f.parts){if(PHONE.includes(p.k)){parts.push(p);continue}const k=['battery','rain','uv'].find(k=>FORMS[k].includes(p.f)&&!have().includes(k)&&!parts.some(q=>q.k===k));if(k)parts.push({...p,k})}f.parts=parts;return f};

const WIDGET={busy:false,
 // a widget of photographs has nothing to show until some are chosen, so choosing comes first. The first of them is the one that is on now
 async photos(f){if(!BY[f.d].pics)return f;f=clone(f);if(PIC.blank(f.pics)){const l=await PICUI.pick(PMOST);if(!l.length)return null;f.pics={...f.pics,l};if(ED.on){PICUI.sel=0;PICUI.edit(q=>{q.l=l},true)}}f.pics.v=Date.now();f.pics.s=PIC.turn(f.pics.e??60);return f},
 async people(f){const d=BY[f.d].fold;if(!d||d.kind!=='people'||f.fold&&f.fold.l&&f.fold.l.length)return f;const l=await KUI.who(f);if(!l)return null;if(ED.on)FUI.edit(q=>{q.l=l});return {...clone(f),fold:{...f.fold,l}}},
 // bakes a widget and hands it over: op is 'pin' or 'widget'
 // which making of a widget this is: one that was made before is made again when the studio opens. The invisible folder was set out anew in 1.0.74
 made:d=>BY[d].grid?2:1,
 place(op,key,f,shape,p){return BAKER.turn(async()=>NATIVE.call(op,{key,shape,tree:{...await this.bake(f,shape,p),meta:{name:BY[f.d].n,shape,face:f,all:this.made(f.d)}}}))},
 // all the shapes of the design go along: the person may give the widget another place, and then it shows the one that is right there
 async bake(f,shape,p){const alts=shape==='round'?[]:HALL.shapesOf(BY[f.d]).filter(s=>s!==shape&&s!=='round').map(s=>[s,SHAPES3[s]]);return (await BAKER.make(f,{still:true,canvas:SHAPES3[shape],alts,progress:p})).tree},
 // those that were placed before this was so get their other shapes too, once and quietly. l: [key, what the phone keeps about it]
 async renew(l){if(this.renewed)return;this.renewed=true;await new Promise(r=>setTimeout(r,2500));for(const [key] of l)try{const f=await BAKER.turn(async()=>{if(ED.on&&ED.item.mine&&ED.item.mine.key===key)return 1;
  // asked again: it may have been changed or taken away while this one waited
  const x=((await NATIVE.call('widgets')).list.find(q=>q.key===key)||{}).meta;if(!x||x.all>=this.made(x.face.d))return;return NATIVE.call('widget',{key,shape:x.shape,tree:{...await this.bake(x.face,x.shape),meta:{...x,all:this.made(x.face.d)}}})});if(f===1)this.renewed=false}catch(e){fault('renew',e)}},
 sky:f=>BY[f.d].sky||f.parts.some(p=>['weather','rain','uv'].includes(p.k)),
 // item.put: the name under which it was handed to the home screen. Whether it stands there is known only when the studio looks again (HALL.look), and until then
 // the same one is handed over again under the same name, never as another one
 async pin(btn,item,f){if(this.busy)return;if(item.put&&!item.mine){this.busy=true;await HALL.sync();this.busy=false;if(item.mine&&item.mine.on)return this.update(btn,item,f);if(!ED.on&&APP.cur!==item)return}this.busy=true;const lab=btn.querySelector('span'),old=lab.textContent;btn.disabled=true;$('hold').classList.add('sending');SEND.p(.04);NATIVE.tick('pop');
  try{f=await this.photos(f);f=f&&await this.people(f);f=f&&await SONGUI.ask(f);if(!f){this.none(btn,lab,old);return}lab.textContent='מכין';if(this.sky(f)&&!(await NATIVE.call('weather')).ok)toast('בלי מיקום משוער אין מזג אוויר. אפשר לאשר בפעם הבאה.',4200);
   const cal=BY[f.d].cal;if((cal===1||cal&&cal.includes(item.shape))&&!(await NATIVE.call('calendar')).ok)toast('בלי גישה ליומן הווידג׳ט יישאר ריק. אפשר לאשר בפעם הבאה.',4200);
   const key=item.mine?item.mine.key:item.put||='m'+Date.now().toString(36);if(ED.on&&ED.item===item)ED.told();const r=await this.place('pin',key,f,item.shape,v=>SEND.p(v*.95));SEND.p(1,'#30d158');NATIVE.tick('ok');for(const t of [1500,4000,9000,20000])setTimeout(()=>HALL.sync(),t);const pg=BY[f.d].page;if(r.ok&&pg&&PAGE.blank(f.page||{}))toast(pg==='count'?'עד שבוחרים יום הוא סופר לשנה החדשה. נגיעה בו במסך הבית פותחת את הבחירה':'הוא ריק עד שכותבים בו. נגיעה בו במסך הבית פותחת את הכתיבה',5200);if(!r.ok)toast('אפשר להוסיף אותו מרשימת הווידג׳טים של מסך הבית, תחת '+ENV.name,5200)}
  catch(e){SEND.p(1,'#ff453a');NATIVE.tick('err');oops(e,'הווידג׳ט לא נוצר. אפשר לנסות שוב')}
  setTimeout(()=>{$('hold').classList.remove('sending');lab.textContent=old;btn.disabled=false;this.busy=false;SEND.p(0)},900)},
 none(btn,lab,old){$('hold').classList.remove('sending');lab.textContent=old;btn.disabled=false;this.busy=false;SEND.p(0)},
 // the one on the home screen changes there, and the editor stays as it is, for another look
 async update(btn,item,f){if(this.busy)return;this.busy=true;const m=item.mine;btn.disabled=true;$('hold').classList.add('sending');SEND.p(.04);NATIVE.tick('pop');
  try{m.face=f;m.t=Date.now();m.ed=1;ED.told();m.th=await thumb(f,item.canvas);save();await this.place('widget',m.key,clone(f),m.shape,v=>SEND.p(v*.95));SEND.p(1,'#30d158');NATIVE.tick('ok');toast('עודכן במסך הבית')}
  catch(e){ED.had='';SEND.p(1,'#ff453a');NATIVE.tick('err');oops(e,'הווידג׳ט במסך הבית לא התעדכן. אפשר לנסות שוב')}
  setTimeout(()=>{$('hold').classList.remove('sending');btn.disabled=false;this.busy=false;SEND.p(0)},900)},
 // an edited design that already sits on the home screen changes there too
 async refresh(m){try{await this.place('widget',m.key,clone(m.face),m.shape);toast('עודכן במסך הבית')}catch(e){oops(e,'הווידג׳ט במסך הבית לא התעדכן. אפשר לנסות שוב')}}
};
