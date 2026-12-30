// What stands on the lock screen beside the clock and answers a touch: a recording that begins at once, the alarm clock, the day, the battery of the watch.
// One set for all the pictures, S.wbits: [{k, x, y (parts of the screen), s, w: 0 round 1 wide, p: 0 nothing behind it 1 glass 2 full, c: a colour of its own}].
// Glass is a shade of the other end under a breath of its colour, so it is read on snow and on night. wall/Bits.kt draws the same and answers the touches. Lengths are in the points of the picture (1600×3120), and parts of SIZE.
const BITS={SIZE:172,LOW:.64,TEXT:.29,SIGN:.34,GAP:.08,PAD:.21,RING:.055,ROW:.7,
 KINDS:{mic:{n:'הקלטה',l:'Record',x:.8,d:SIGN.mic},alarm:{n:'שעון מעורר',l:'Alarm clock',x:.6,d:FOLD.path(ICONS.r.alarm[0])},day:{n:'תאריך',l:'Date',x:.4,d:''},
  watch:{n:'סוללת השעון',l:'Watch battery',x:.2,d:'M9 22 8 17.5Q6.625 16.5 5.813 15.075T5 12t.813-3.075T8 6.5L9 2h6l1 4.5q1.375 1 2.188 2.425T19 12t-.812 3.075T16 17.5L15 22Zm3-5q2.075 0 3.538-1.463T17 12t-1.463-3.538T12 7 8.463 8.463 7 12t1.463 3.538T12 17'}},
 get l(){return S.wbits||[]},by(k){return this.l.find(b=>b.k===k)},he:/^(he|iw)/.test(navigator.language||'he'),
 // what they tell now. ask: the watch itself is asked, and that takes a moment
 now:{alarm:0,watch:-1,mic:'',touch:true},async ask(watch){const r=await NATIVE.call('bits',{ask:!!watch}).catch(()=>null);if(r)this.now={...this.now,...r};return this.now},
 say(k,d=new Date()){const lang=navigator.language||'he';if(k==='alarm'){if(!this.now.alarm)return '';const a=new Date(this.now.alarm);return `${S.h24!==false?a.getHours():(a.getHours()+11)%12+1}:${String(a.getMinutes()).padStart(2,'0')}`}
  return k==='day'?WALL.say(d):k==='watch'?this.now.watch>=0?this.now.watch+'%':'–':this.he?this.KINDS.mic.n:this.KINDS.mic.l},
 long(t,z){const g=this.pen||=document.createElement('canvas').getContext('2d');g.font=`500 ${z}px Heebo`;return g.measureText(t).width},
 // its place in the points of the picture
 box(b,d){const D=this.SIZE*(b.s||1),K=this.KINDS[b.k],t=b.w?this.say(b.k,d):'',long=t?this.long(t,D*this.TEXT):0,g=K.d?D*this.SIGN+(long?D*this.GAP:0):0,h=b.w?D*this.LOW:D,w=b.w?Math.max(h,long+g+D*this.PAD*2):D;
  return {D,t,long,w,h,x:(WAW-WAS)/2+b.x*WAS,y:b.y*WAH}},
 one(b,ink,d){const {D,t,long,w,h,x,y}=this.box(b,d),K=this.KINDS[b.k],c=b.c||ink,on=b.p!==2?c:lumOf(c)>150?'#14161c':'#ffffff',f=v=>+v.toFixed(1),rect=(q,a)=>`<rect x="${f(x-w/2+q)}" y="${f(y-h/2+q)}" width="${f(w-q*2)}" height="${f(h-q*2)}" rx="${f(h/2)}" ${a}/>`,
   sign=(x,y,z)=>K.d?`<path d="${K.d}" fill="${on}" transform="translate(${f(x-z/2)} ${f(y-z/2)}) scale(${(z/24).toFixed(4)})"/>`:'',word=(t,x,y,z,heavy)=>`<text x="${f(x)}" y="${f(y)}" font-size="${f(z)}" font-weight="${heavy?700:500}" fill="${on}">${esc(t)}</text>`;
  const bright=lumOf(c)>120;let o=b.p===1?rect(0,bright?'fill="#14161c" fill-opacity=".3"':'fill="#fff" fill-opacity=".4"')+rect(0,`fill="${c}" fill-opacity=".1"`)+rect(1.25,`fill="none" stroke="${c}" stroke-opacity=".26" stroke-width="2.5"`):b.p===2?rect(0,`fill="${c}"`):'';
  if(b.w){const s=K.d&&b.k!=='day'?D*this.SIGN:0,x0=x-w/2+D*this.PAD,x1=x+w/2-D*this.PAD;o+=t?(s?sign(this.he?x1-s/2:x0+s/2,y,s):'')+word(t,this.he?x0+long/2:x1-long/2,y+D*this.TEXT*.355,D*this.TEXT):sign(x,y,D*this.SIGN)}
  else if(b.k==='day'){const now=d||new Date();o+=word(now.toLocaleDateString(navigator.language||'he',{weekday:'short'}),x,y-D*.13,D*.19)+word(String(now.getDate()),x,y+D*.27,D*.46,1)}
  else if(b.k==='watch'){const t=D*this.RING,r=D/2-t/2-(b.p?D*.045:0),v=this.now.watch,q=2*Math.PI*r;o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${on}" stroke-opacity=".24" stroke-width="${f(t)}"/>`+(v>=0?`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${on}" stroke-width="${f(t)}" stroke-linecap="round" stroke-dasharray="${f(q*Math.max(2,v)/100)} ${f(q)}" transform="rotate(-90 ${f(x)} ${f(y)})"/>`:'')+sign(x,y-D*.13,D*.26)+word(this.say('watch'),x,y+D*.24,D*.23,1)}
  else o+=sign(x,y,D*.5);
  return `<g data-k="${b.k}"${!b.p&&bright?` style="filter:drop-shadow(0 ${f(D*.012)}px ${f(D*.07*.577+.5)}px rgba(0,0,0,.55))"`:''}>${o}</g>`},
 // the layer over the picture. sel: the one in hand; lines: what it stands in line with
 draw(ink,d,sel,lines=[]){return `<svg class="wp-i" viewBox="0 0 ${WAW} ${WAH}">${lines.map(([x,y])=>x?`<line x1="${x}" x2="${x}" y1="0" y2="${WAH}"/>`:`<line x1="0" x2="${WAW}" y1="${y}" y2="${y}"/>`).join('')}${this.l.map(b=>{if(b.k!==sel)return this.one(b,ink,d);const q=this.box(b,d);return this.one(b,ink,d)+`<rect class="on" x="${(q.x-q.w/2-22).toFixed(1)}" y="${(q.y-q.h/2-22).toFixed(1)}" width="${(q.w+44).toFixed(1)}" height="${(q.h+44).toFixed(1)}" rx="${(q.h/2+22).toFixed(1)}"/>`}).join('')}</svg>`},
 // the one under a finger, at a point of the picture; room: how wide a finger is there
 at(x,y,room=176){let hit=null,far=1e9;for(const b of this.l){const q=this.box(b),dx=Math.abs(x-q.x),dy=Math.abs(y-q.y),d=Math.hypot(dx,dy);if(dx<=Math.max(q.w/2+14,room/2)&&dy<=Math.max(q.h/2+14,room/2)&&d<far){hit=b;far=d}}return hit},
 // inside the screen, under the status bar and above the edge
 hold(b){const q=this.box(b),w=q.w/2/WAS+.02,h=q.h/2/WAH;b.x=+(w>.5?.5:Math.max(w,Math.min(1-w,b.x))).toFixed(4);b.y=+Math.max(.045+h,Math.min(.982-h,b.y)).toFixed(4);return b},
 // drawn into line: the middle, the others, and the same distance from them in a row. Tells the lines it found
 snap(b,x,y){const o=this.l.filter(q=>q!==b),near=(v,l,d)=>l.filter(q=>Math.abs(q-v)<d).sort((p,q)=>Math.abs(p-v)-Math.abs(q-v))[0],Y=near(y,o.map(q=>q.y),.009),row=o.filter(q=>Math.abs(q.y-(Y??y))<.02).map(q=>q.x),
   X=near(x,[.5,...o.map(q=>q.x),...row.map(q=>1-q),...row.flatMap(p=>row.flatMap(q=>p<q?[(p+q)/2,2*q-p,2*p-q]:[]))].filter(v=>v>0&&v<1),.018);
  b.x=X??x;b.y=Y??y;this.hold(b);return [...X!==undefined?[[(WAW-WAS)/2+X*WAS,0]]:[],...Y!==undefined?[[0,Y*WAH]]:[]]},
 clash(b){const q=this.box(b);return this.l.some(o=>{if(o===b)return false;const p=this.box(o);return Math.abs(p.x-q.x)<(p.w+q.w)/2+8&&Math.abs(p.y-q.y)<(p.h+q.h)/2+8})},
 // a new one looks like those that are there, and stands beside them
 add(k){const like=this.l[this.l.length-1]||{},K=this.KINDS[k],b={k,x:K.x,y:like.y??this.ROW,s:like.s??1,w:like.w??0,p:like.p??1,c:like.c??''};S.wbits=[...this.l,b];this.hold(b);
  const places=[b.y,b.y-.07,b.y+.07,this.ROW,b.y-.14].flatMap(y=>[K.x,.2,.4,.6,.8,.5].map(x=>[x,y]));for(const [x,y] of places){Object.assign(b,{x,y});this.hold(b);if(!this.clash(b))return b}Object.assign(b,{x:K.x,y:this.ROW});return this.hold(b)},
 drop(k){S.wbits=this.l.filter(b=>b.k!==k)},
 // one line with the same air between all of them, or two when they are too wide for one
 line(y){const rows=l=>{const w=l.map(b=>this.box(b).w),air=(WAS*.94-w.reduce((a,v)=>a+v,0))/(l.length+1);return air>=26||l.length<2?[{l,w,air}]:[...rows(l.slice(0,Math.ceil(l.length/2))),...rows(l.slice(Math.ceil(l.length/2)))]},R=rows([...this.l].sort((a,b)=>a.x-b.x)),H=Math.max(...this.l.map(b=>this.box(b).h))/WAH+.016;
  R.forEach((r,i)=>{let x=.03*WAS+r.air;r.l.forEach((b,j)=>{b.x=(x+r.w[j]/2)/WAS;b.y=y+(i-(R.length-1)/2)*H;x+=r.w[j]+r.air});r.l.forEach(b=>this.hold(b))})},
 fresh(){return this.l.map(b=>({k:b.k,x:this.KINDS[b.k].x,y:this.ROW,s:1,w:0,p:1,c:''}))},
 // what the phone is told, with the signs and the words
 spec(){return this.l.map(b=>({...b,d:this.KINDS[b.k].d,t:b.k==='mic'?this.say('mic'):this.he?this.KINDS[b.k].n:this.KINDS[b.k].l,r:this.he?1:0}))},
 /* ---- the page of the editor ---- */
 on:'',pane(){const l=this.l,b=this.by(this.on),n=this.now;let tile=([k,K])=>`<button class="tile" data-bit="${k}" ${press(this.by(k))}${k===this.on&&b?' data-on':''}><svg class="wbi" viewBox="0 0 24 24">${K.d?`<path d="${K.d}"/>`:`<text x="12" y="19">${new Date().getDate()}</text>`}</svg><span>${K.n}</span></button>`,
   top=`<div class="g4 wbt">${Object.entries(this.KINDS).map(tile).join('')}</div>`;
  top+=(l.length&&!n.touch?`<button class="tog go" id="wb-touch"><span>לאפשר נגיעה בפריטים<small>אישור אחד בהגדרות הטלפון. בלעדיו הם רק מוצגים</small></span>${ic('back')}</button>`:'')+(l.length?'<button class="cta alt wide sm" id="wb-full">להזיז אותם במסך מלא</button>':'');if(!b)return top+`<p class="hint">${l.length?'נגיעה בפריט על התמונה בוחרת אותו. גרירה מזיזה אותו לכל מקום, ובשתי אצבעות משנים את הגודל':'בוחרים מה יהיה במסך הנעילה, וגוררים כל פריט על התמונה למקום שלו'}</p>`;
  const say=k=>`<p class="hint">${k}</p>`,ask=b.k==='mic'&&n.mic==='ask',more=b.k==='mic'?n.mic==='ask'?`<button class="tog go" id="wb-mic"><span>להתחיל להקליט מיד בנגיעה<small>הטלפון ישאל פעם אחת. בלי זה רק תיפתח אפליקציית ההקלטות</small></span>${ic('back')}</button>`:say(n.mic==='now'?'נגיעה מתחילה להקליט מיד, באפליקציית ההקלטות של סמסונג':n.mic==='open'?'נגיעה פותחת את אפליקציית ההקלטות':'אפליקציית ההקלטות של סמסונג לא נמצאה בטלפון הזה'):b.k==='alarm'?say(n.alarm?'נגיעה פותחת את השעון המעורר. כשהפריט רחב, רואים בו גם את ההתראה הבאה':'נגיעה פותחת את השעון המעורר. כרגע אין התראה מכוונת'):b.k==='day'?say('נגיעה פותחת את לוח השנה'):say(n.watch>=0?'נגיעה מרעננת את המספר':'השעון עוד לא ענה. צריך שהוא יהיה בקרבת מקום, עם הגרסה האחרונה של Rega גם בו');
  return top+`<div class="phead"><b>${this.KINDS[b.k].n}</b><button class="ib danger" id="wb-del" aria-label="הסרת הפריט">${ic('trash')}</button></div>${ask?more:''}${WV.seg('b.w',[[0,'עגול'],[1,'רחב']],b.w)}${WV.seg('b.p',[[0,'בלי רקע'],[1,'זכוכית'],[2,'מלא']],b.p)}${slider('b.s',['גודל',.6,1.9,.01,v=>Math.round(v*100)+'%'],b.s)}<div class="rowx inks"><button class="sw as" data-bink="" ${press(!b.c)} style="--c:${this.ink}" aria-label="כמו השעון">${ic('clock')}</button>${[...new Set([...WV.inks(WV.o).filter(c=>c)])].map(c=>`<button class="sw" data-bink="${c}" ${press(c===b.c)} style="background:${c}" aria-label="צבע"></button>`).join('')}</div>${l.length>1?'<div class="two"><button class="cta alt sm" id="wb-all">העיצוב הזה לכולם</button><button class="cta alt sm" id="wb-line">לסדר בשורה</button></div>':''}${ask?'':more}`},
 get ink(){return WALL.ink(WV.o,WALL.light(WV.o,WALL.when(WV.o,new Date())))},
 pick(k){this.on=k;if(WV.tab!=='bits'){WV.tab='bits';FRESH.see('s:bits')}},
 async click(b){const d=b.dataset,o=this.by(this.on);if(d.bit){if(!this.by(d.bit)){this.add(d.bit);this.on=d.bit;WV.did(false);if(d.bit==='watch'&&this.now.watch<0)this.look(true)}else{this.on=this.on===d.bit?'':d.bit;WV.draw();WV.pane(true)}return}
  if(b.id==='wb-full')return WV.fill(true);if(b.id==='wb-touch')return this.allow();if(!o)return;if(b.id==='wb-del'){this.drop(o.k);this.on='';WV.did()}else if(b.id==='wb-all'){for(const q of this.l){Object.assign(q,{s:o.s,p:o.p,c:o.c,w:o.w});this.hold(q)}WV.did()}else if(b.id==='wb-line'){this.line(o.y);WV.did()}else if(d.bink!==undefined){o.c=d.bink;WV.did()}
  else if(d.set){const [k,v]=d.set.slice(2).split(':');if(o[k]===+v)return;o[k]=+v;this.hold(o);WV.did()}
  else if(b.id==='wb-mic'){const r=await NATIVE.call('mic').catch(e=>{oops(e,'הטלפון לא נתן רשות');return null});if(r)this.now.mic=r.mic;WV.ed&&WV.pane(true)}},
 // Android gives no wallpaper the touches of a locked screen. The one way round it is a service the person turns on, and it says plainly what it can and cannot do
 allow(){let t=0;SHEET.open(`<h1>שהפריטים יענו לנגיעה</h1><p class="say">אנדרואיד לא מעביר לרקע נגיעות כשהטלפון נעול. כדי שנגיעה בפריט תעבוד, מפעילים את Rega פעם אחת בהגדרות הנגישות.</p><p class="say"><b>Rega לא רואה מה יש על המסך ולא מה מקלידים.</b> היא מקבלת רק את הנגיעה על הפריטים עצמם. בטלפון תופיע אזהרה כללית, כמו לכל אפליקציה שמבקשת את זה.</p><ol class="steps"><li>לוחצים כאן למטה, והגדרות הנגישות נפתחות.</li><li>נוגעים ב<b>אפליקציות מותקנות</b>, ואז ב־<b>Rega: נגיעה במסך הנעילה</b>.</li><li>מדליקים ומאשרים, וחוזרים לכאן.</li></ol><button class="cta wide" id="bt-go">הגדרות הנגישות</button><details class="wh-2"><summary>כתוב שם "הגדרה מוגבלת"? ${ic('chev')}</summary><p>זה קורה באפליקציות שלא הגיעו מהחנות. פותחים את עמוד האפליקציה, נוגעים בשלוש הנקודות למעלה ומאשרים הגדרות מוגבלות. אחר כך חוזרים לכאן.</p><button class="cta alt wide" id="bt-app">עמוד האפליקציה</button></details>`);
  SHEET.done=()=>{clearInterval(t);SHEET.done=null};$('bt-app').onclick=()=>{NATIVE.tick();NATIVE.call('about').catch(()=>{})};
  $('bt-go').onclick=async()=>{NATIVE.tick('pop');clearInterval(t);t=setInterval(async()=>{if((await this.ask()).touch&&SHEET.on&&$('bt-go')){SHEET.close();NATIVE.tick('ok');toast('הפריטים עונים עכשיו לנגיעה');WV.ed&&WV.tab==='bits'&&WV.pane(true)}},700);const r=await NATIVE.call('finger').catch(()=>null);if(r&&r.ok===false)toast('ההגדרות לא נפתחו. אפשר להגיע אליהן דרך הגדרות, נגישות')}},
 // what they tell is read again, and shown if it is still looked at
 async look(watch){await this.ask(watch);if(!WV.on||WV.mode!=='lock')return;WV.draw();if(WV.ed&&WV.tab==='bits')WV.pane(true)},
 get none(){return !((S.wall||{}).bits||[]).length},
 // these are the ones the phone has
 same(){return JSON.stringify(this.l)===JSON.stringify((S.wall||{}).bits||[])}
};
