// From the studio to the real thing: bakes a design in a quiet page of its own, hands the pictures to the
// phone and lets it build the watch face or place the widget.
const BAKER=(()=>{let fr=null,idle=0;
 const page=()=>new Promise((r,j)=>{if(fr){r(fr.contentWindow);return}fr=document.createElement('iframe');fr.src='bake.html';fr.title='';fr.setAttribute('aria-hidden','true');fr.style.cssText='position:fixed;left:-600px;top:0;width:450px;height:450px;border:0;opacity:0;pointer-events:none';document.body.append(fr);
  const t=Date.now(),look=()=>{const w=fr&&fr.contentWindow;if(w&&w.READY)r(w);else if(Date.now()-t>15000)j(new Error('הטעינה נתקעה. כדאי לנסות שוב'));else setTimeout(look,40)};look()});
 const run=async(f,o)=>{clearTimeout(idle);const w=await page();try{return await w.BAKE(JSON.stringify(f),{h24:S.h24,...o})}finally{idle=setTimeout(()=>{fr&&fr.remove();fr=null},60000)}};
 const b64=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)};
 // pictures cross to the phone in handfuls of about a megabyte
 const give=async(images,p)=>{await NATIVE.call('begin');let l=[],n=0,done=0;const all=images.reduce((t,x)=>t+x.b.length,0)||1,flush=async()=>{if(l.length)await NATIVE.call('files',{l});l=[];n=0;p&&p(done/all)};for(const x of images){l.push([x.n,b64(x.b)]);n+=x.b.length;done+=x.b.length;if(n>8e5)await flush()}await flush()};
 // One job at a time: the page draws one design at once, and the phone holds one set of pictures. A job may let the next one
 // start early by calling free(), once the phone no longer needs the pictures.
 let line=Promise.resolve();const turn=job=>{let free;const prev=line;line=new Promise(r=>free=r);return prev.then(()=>job(free)).finally(()=>free())};
 return {run,give,turn}})();

const pushFace=(f,item,on)=>BAKER.turn(async free=>{let v=0,creep=0;const up=x=>{v=Math.max(v,x);on(v)};
 const e=await BAKER.run(f,{progress:p=>up(p*.45)});await BAKER.give(e.images,p=>up(.45+p*.1));
 // the trip to the watch reports nothing on the way, so the ring keeps closing in on the end
 NATIVE.on.stage=()=>{free();up(.62);creep=setInterval(()=>up(v+(1-v)*.035),500)};
 try{return await NATIVE.call('push',{xml:e.xml,name:item&&item.name||''})}finally{clearInterval(creep);NATIVE.on.stage=null}});

// What a phone can show on its own. Watch-only values change to the nearest thing the phone knows.
const PHONE=['date','battery','weather','rain','uv','moon','music','phone','message','clock','calendar'];
const forPhone=f=>{const have=()=>f.parts.map(p=>p.k),parts=[];for(const p of f.parts){if(PHONE.includes(p.k)){parts.push(p);continue}const k=['battery','rain','uv'].find(k=>FORMS[k].includes(p.f)&&!have().includes(k)&&!parts.some(q=>q.k===k));if(k)parts.push({...p,k})}f.parts=parts;return f};

const WIDGET={busy:false,
 // bakes a widget and hands it over: op is 'pin' or 'widget'
 place(op,key,f,shape,p){return BAKER.turn(async()=>NATIVE.call(op,{key,shape,tree:await this.bake(f,shape,p)}))},
 async bake(f,shape,p){const e=await BAKER.run(f,{still:true,canvas:SHAPES3[shape],progress:p});await BAKER.give(e.images);return e.tree},
 sky:f=>BY[f.d].sky||f.parts.some(p=>['weather','rain','uv'].includes(p.k)),
 async pin(btn,item,f){if(this.busy)return;this.busy=true;const lab=btn.querySelector('span'),old=lab.textContent;btn.disabled=true;$('hold').classList.add('sending');SEND.p(.04);NATIVE.tick('pop');
  try{lab.textContent='מכין';if(this.sky(f)&&!(await NATIVE.call('weather')).ok)toast('בלי מיקום משוער אין מזג אוויר. אפשר לאשר בפעם הבאה.',4200);
   if(BY[f.d].cal&&!(await NATIVE.call('calendar')).ok)toast('בלי גישה ליומן הווידג׳ט יישאר ריק. אפשר לאשר בפעם הבאה.',4200);
   const key=item.mine?item.mine.key:'d'+Date.now().toString(36);const r=await this.place('pin',key,f,item.shape,v=>SEND.p(v*.95));SEND.p(1,'#30d158');NATIVE.tick('ok');if(!r.ok)toast('אפשר להוסיף אותו מרשימת הווידג׳טים של מסך הבית, תחת '+ENV.name,5200)}
  catch(e){SEND.p(1,'#ff453a');NATIVE.tick('err');oops(e,'הווידג׳ט לא נוצר. אפשר לנסות שוב')}
  setTimeout(()=>{$('hold').classList.remove('sending');lab.textContent=old;btn.disabled=false;this.busy=false;SEND.p(0)},900)},
 // an edited design that already sits on the home screen changes there too
 async refresh(m){try{const {list}=await NATIVE.call('widgets');if(!list.includes(m.key))return;await this.place('widget',m.key,clone(m.face),m.shape);toast('גם הווידג׳ט במסך הבית התעדכן')}catch(e){oops(e,'הווידג׳ט במסך הבית לא התעדכן. אפשר לנסות שוב')}}
};
