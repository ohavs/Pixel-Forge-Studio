// Letting Rega see the player. Android calls it access to notifications, and warns of it in general words, so what it really is stands here first.
IC.wave='<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/>';
const SONGUI={
 async ok(){return !!(await NATIVE.call('song').catch(()=>({}))).ok},
 // before a widget of music goes to the home screen. The design itself when it may go on, null when the person thought better of it
 async ask(f){return BY[f.d].song&&!await this.ok()?await this.sheet(true)?f:null:f},
 async open(){if(await this.ok()){toast('הנגן כבר מחובר');return}this.sheet()},
 sheet(adding){return new Promise(done=>{let t=0,over=false;const end=v=>{if(over)return;over=true;clearInterval(t);SHEET.done=null;if(SHEET.on)SHEET.close();done(v)};
  SHEET.open(`<h1>לחבר את הנגן</h1><div class="songw" aria-hidden="true">${ic('wave')}</div><p class="say">כדי להראות איזה שיר מתנגן, אנדרואיד מבקש לאשר ל־Rega "גישה להתראות". אין דרך אחרת לדעת מה הנגן מנגן.</p><p class="say"><b>ההתראות עצמן לא מגיעות ל־Rega.</b> היא ביקשה מראש לא לקבל אף סוג, ושם השיר לא יוצא מהטלפון.</p>
   <div class="btns"><button class="cta" id="so-go">חיבור הנגן</button>${adding?'<button class="cta alt" id="so-no">הוספה בלי חיבור</button>':''}</div>
   <div id="so-help" hidden><h2>כתוב שם "הגדרה מוגבלת"?</h2><p class="say">זה קורה באפליקציות שלא הגיעו מהחנות. פותחים את עמוד האפליקציה, נוגעים בשלוש הנקודות למעלה ומאשרים הגדרות מוגבלות. אחר כך חוזרים לכאן ולוחצים שוב על חיבור.</p><button class="cta alt wide" id="so-app">עמוד האפליקציה</button></div>`);
  SHEET.done=()=>end(null);
  $('so-go').onclick=()=>{NATIVE.tick('pop');NATIVE.call('songask').catch(()=>{});setTimeout(()=>{const h=$('so-help');if(h&&h.hidden)SHEET.flow(()=>h.hidden=false)},700);clearInterval(t);t=setInterval(async()=>{if(!over&&await this.ok()&&!over){NATIVE.tick('ok');toast('הנגן מחובר');end(true)}},700)};
  $('so-app').onclick=()=>{NATIVE.tick();NATIVE.call('about').catch(()=>{})};if(adding)$('so-no').onclick=()=>{NATIVE.tick();end(true)}})}
};
