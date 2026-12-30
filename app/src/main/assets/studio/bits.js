// What stands on the lock screen beside the clock and answers a touch: a recording that begins at once, the alarm clock, the day, the battery of the watch.
// One set for all the pictures, S.wbits: [{k, x, y (parts of the screen), s, w: 0 round 1 wide, p: 0 nothing behind it 1 glass 2 full, c: a colour of its own,
// o: the microphone: 0 Rega records, at once and behind the lock, 1 the recorder of the phone does}].
// Glass is a shade of the other end under a breath of its colour, so it is read on snow and on night. wall/Bits.kt draws the same and answers the touches. Lengths are in the points of the picture (1600×3120), and parts of SIZE.
const BITS={SIZE:172,LOW:.64,TEXT:.29,SIGN:.34,GAP:.08,PAD:.21,RING:.055,HOUR:.36,ROOMY:.8,ROW:.7,
 KINDS:{mic:{n:'הקלטה',l:'Record',x:.8,d:SIGN.mic},alarm:{n:'שעון מעורר',l:'Alarm clock',x:.6,d:FOLD.path(ICONS.r.alarm[0])},day:{n:'תאריך',l:'Date',x:.4,d:''},
  watch:{n:'סוללת השעון',l:'Watch battery',x:.2,d:'M9 22 8 17.5Q6.625 16.5 5.813 15.075T5 12t.813-3.075T8 6.5L9 2h6l1 4.5q1.375 1 2.188 2.425T19 12t-.812 3.075T16 17.5L15 22Zm3-5q2.075 0 3.538-1.463T17 12t-1.463-3.538T12 7 8.463 8.463 7 12t1.463 3.538T12 17'}},
 get l(){return S.wbits||[]},by(k){return this.l.find(b=>b.k===k)},he:/^(he|iw)/.test(navigator.language||'he'),
 // what they tell now. ask: the watch itself is asked, and that takes a moment
 now:{alarm:0,watch:-1,mic:'',touch:true,rec:true,tapes:[]},async ask(watch){const r=await NATIVE.call('bits',{ask:!!watch}).catch(()=>null);if(r)this.now={...this.now,...r};return this.now},
 say(k,d=new Date()){const lang=navigator.language||'he';if(k==='alarm'){if(!this.now.alarm)return this.he?'אין התראה':'No alarm';const a=new Date(this.now.alarm);return `${S.h24!==false?a.getHours():(a.getHours()+11)%12+1}:${String(a.getMinutes()).padStart(2,'0')}`}
  return k==='day'?WALL.say(d):k==='watch'?this.now.watch>=0?this.now.watch+'%':'–':this.he?this.KINDS.mic.n:this.KINDS.mic.l},
 // the day of the alarm, when it is further than a day away
 far(d=new Date()){const a=this.now.alarm;return a>+d+864e5?new Date(a).toLocaleDateString(navigator.language||'he',{weekday:'short'}):''},
 long(t,z,w=500){const g=this.pen||=document.createElement('canvas').getContext('2d');g.font=`${w} ${z}px Heebo`;return g.measureText(t).width},
 // its place in the points of the picture
 box(b,d){const D=this.SIZE*(b.s||1),K=this.KINDS[b.k],t=b.w?(b.k==='alarm'&&this.far(d)?this.far(d)+' ':'')+this.say(b.k,d):'',long=t?this.long(t,D*this.TEXT):0,g=K.d?D*this.SIGN+(long?D*this.GAP:0):0,h=b.w?D*this.LOW:D,w=b.w?Math.max(h,long+g+D*this.PAD*2):D;
  return {D,t,long,w,h,x:(WAW-WAS)/2+b.x*WAS,y:b.y*WAH}},
 one(b,ink,d){const {D,t,long,w,h,x,y}=this.box(b,d),K=this.KINDS[b.k],c=b.c||ink,on=b.p!==2?c:lumOf(c)>150?'#14161c':'#ffffff',f=v=>+v.toFixed(1),rect=(q,a)=>`<rect x="${f(x-w/2+q)}" y="${f(y-h/2+q)}" width="${f(w-q*2)}" height="${f(h-q*2)}" rx="${f(h/2)}" ${a}/>`,
   sign=(x,y,z)=>K.d?`<path d="${K.d}" fill="${on}" transform="translate(${f(x-z/2)} ${f(y-z/2)}) scale(${(z/24).toFixed(4)})"/>`:'',word=(t,x,y,z,heavy)=>`<text x="${f(x)}" y="${f(y)}" font-size="${f(z)}" font-weight="${heavy?700:500}" fill="${on}" style="unicode-bidi:plaintext">${esc(t)}</text>`;
  const bright=lumOf(c)>120;let o=b.p===1?rect(0,bright?'fill="#14161c" fill-opacity=".3"':'fill="#fff" fill-opacity=".4"')+rect(0,`fill="${c}" fill-opacity=".1"`)+rect(1.25,`fill="none" stroke="${c}" stroke-opacity=".26" stroke-width="2.5"`):b.p===2?rect(0,`fill="${c}"`):'';
  if(b.w){const s=K.d&&b.k!=='day'?D*this.SIGN:0,x0=x-w/2+D*this.PAD,x1=x+w/2-D*this.PAD;o+=t?(s?sign(this.he?x1-s/2:x0+s/2,y,s):'')+word(t,this.he?x0+long/2:x1-long/2,y+D*this.TEXT*.355,D*this.TEXT):sign(x,y,D*this.SIGN)}
  else if(b.k==='day'){const now=d||new Date();o+=word(now.toLocaleDateString(navigator.language||'he',{weekday:'short'}),x,y-D*.13,D*.19)+word(String(now.getDate()),x,y+D*.27,D*.46,1)}
  else if(b.k==='watch'){const t=D*this.RING,r=D/2-t/2-(b.p?D*.045:0),v=this.now.watch,q=2*Math.PI*r;o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${on}" stroke-opacity=".24" stroke-width="${f(t)}"/>`+(v>=0?`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${on}" stroke-width="${f(t)}" stroke-linecap="round" stroke-dasharray="${f(q*Math.max(2,v)/100)} ${f(q)}" transform="rotate(-90 ${f(x)} ${f(y)})"/>`:'')+sign(x,y-D*.13,D*.26)+word(this.say('watch'),x,y+D*.24,D*.23,1)}
  // the hour is what one looks for: as large as fits, under a small sign that tells what it is
  else if(b.k==='alarm'){const v=this.say('alarm'),far=this.far(d);o+=this.now.alarm?sign(x,y-D*(far?.28:.21),D*(far?.2:.25))+word(v,x,y+D*(far?.11:.21),D*Math.min(this.HOUR,this.ROOMY*100/this.long(v,100,700)),1)+(far?word(far,x,y+D*.33,D*.18):''):sign(x,y-D*.12,D*.38)+word(this.he?'אין':'None',x,y+D*.3,D*.2)}
  else o+=sign(x,y,D*.5);
  return `<g data-k="${b.k}"${!b.p&&bright?` style="filter:drop-shadow(0 ${f(D*.012)}px ${f(D*.07*.577+.5)}px rgba(0,0,0,.55))"`:''}>${o}</g>`},
 // the layer over the picture. sel: the one in hand; lines: what it stands in line with
 draw(ink,d,sel,lines=[]){return `<svg class="wp-i" viewBox="0 0 ${WAW} ${WAH}">${lines.map(([x,y,u,v])=>u!==undefined?`<path class="air" d="M${x} ${y}L${u} ${v}${x===u?`M${x-22} ${y}h44M${x-22} ${v}h44`:`M${x} ${y-22}v44M${u} ${y-22}v44`}"/>`:x?`<line x1="${x}" x2="${x}" y1="0" y2="${WAH}"/>`:`<line x1="0" x2="${WAW}" y1="${y}" y2="${y}"/>`).join('')}${this.l.map(b=>{if(b.k!==sel)return this.one(b,ink,d);const q=this.box(b,d);return this.one(b,ink,d)+`<rect class="on" x="${(q.x-q.w/2-22).toFixed(1)}" y="${(q.y-q.h/2-22).toFixed(1)}" width="${(q.w+44).toFixed(1)}" height="${(q.h+44).toFixed(1)}" rx="${(q.h/2+22).toFixed(1)}"/>`}).join('')}</svg>`},
 // the one under a finger, at a point of the picture; room: how wide a finger is there
 at(x,y,room=176){let hit=null,far=1e9;for(const b of this.l){const q=this.box(b),dx=Math.abs(x-q.x),dy=Math.abs(y-q.y),d=Math.hypot(dx,dy);if(dx<=Math.max(q.w/2+14,room/2)&&dy<=Math.max(q.h/2+14,room/2)&&d<far){hit=b;far=d}}return hit},
 // inside the screen, under the status bar and above the edge
 hold(b){const q=this.box(b),w=q.w/2/WAS+.02,h=q.h/2/WAH;b.x=+(w>.5?.5:Math.max(w,Math.min(1-w,b.x))).toFixed(4);b.y=+Math.max(.045+h,Math.min(.982-h,b.y)).toFixed(4);return b},
 // Drawn into line, with the screen and with the others: the middle of the screen, a side or the middle of another, and the same air between them, in a row
 // and in a column. The air is what is seen between two edges, so a wide one and a round one keep it too. u: how many points of the screen one unit is, for a finger is
 // as wide on a small picture. Tells the lines it found: [x,0] or [0,y] right
 // across, and [x1,y1,x2,y2] for every air that is the same as the one just made
 snap(b,x,y,u=.28){const O=this.l.filter(q=>q!==b).map(q=>this.box(q)),me=this.box({...b,x,y}),{w,h}=me,L=(WAW-WAS)/2,t=Math.max(26,Math.min(42,5/u)),
   // places along one way: c the middle, z the length there
   way=(k,z,others,at,t)=>{const c=others.map(q=>[q[k]-q[z]/2,q[k]+q[z]/2]).sort((p,q)=>p[0]-q[0]),out=[],half=me[z]/2;for(let i=1;i<c.length;i++){const g=c[i][0]-c[i-1][1];if(g<=4)continue;for(const e of c){out.push(e[1]+g+half,e[0]-g-half)}}
     for(let i=1;i<c.length;i++){const g=c[i][0]-c[i-1][1]-me[z];if(g>8)out.push((c[i-1][1]+c[i][0])/2)}
     // never onto another one
     return out.filter(v=>Math.abs(v-at)<t&&!c.some(e=>v+half>e[0]+2&&v-half<e[1]-2))},
   near=(v,l,t)=>l.filter(q=>Math.abs(q[0]-v)<t).sort((p,q)=>Math.abs(p[0]-v)-Math.abs(q[0]-v))[0],
   // the middle of another before its sides
   mids=k=>O.map(q=>[q[k],q[k]]),sides=(k,z)=>O.filter(q=>Math.abs(q[z]-me[z])>6).flatMap(q=>[[q[k]-q[z]/2+me[z]/2,q[k]-q[z]/2],[q[k]+q[z]/2-me[z]/2,q[k]+q[z]/2]]),
   x1=near(me.x,[[WAW/2,WAW/2],...mids('x')],t)||near(me.x,sides('x','w'),t*.7),y1=near(me.y,mids('y'),t)||near(me.y,sides('y','h'),t*.7),X0=x1?x1[0]:me.x,Y0=y1?y1[0]:me.y,
   col=O.filter(q=>Math.abs(q.x-X0)<Math.max(q.w,w)*.42),row=O.filter(q=>Math.abs(q.y-Y0)<Math.max(q.h,h)*.42),
   xs=[...way('x','w',row,me.x,t*1.25),...row.map(q=>WAW-q.x).filter(v=>Math.abs(v-me.x)<t&&!row.some(q=>Math.abs(q.x-v)<(q.w+w)/2))].map(v=>[v]),ys=way('y','h',col,me.y,t*1.25).map(v=>[v]),
   X=near(me.x,[...x1?[x1]:[],...xs],t*1.25),Y=near(me.y,[...y1?[y1]:[],...ys],t*1.25);
  b.x=((X?X[0]:me.x)-L)/WAS;b.y=(Y?Y[0]:me.y)/WAH;this.hold(b);
  const q=this.box(b),out=[];if(X&&X[1]!==undefined)out.push([X[1],0]);if(Y&&Y[1]!==undefined)out.push([0,Y[1]]);
  const airs=(k,z,l,make)=>{const c=[...l,q].sort((p,r)=>p[k]-r[k]),g=c.slice(1).map((r,i)=>[c[i][k]+c[i][z]/2,r[k]-r[z]/2,c[i]===q||r===q]).filter(a=>a[1]-a[0]>4),mine=g.filter(a=>a[2]);for(const a of g)if(mine.some(m=>Math.abs((m[1]-m[0])-(a[1]-a[0]))<1.5)&&g.filter(m=>Math.abs((m[1]-m[0])-(a[1]-a[0]))<1.5).length>1)out.push(make(a))};
  airs('x','w',O.filter(o=>Math.abs(o.y-q.y)<Math.max(o.h,h)*.42),a=>[a[0],q.y,a[1],q.y]);airs('y','h',O.filter(o=>Math.abs(o.x-q.x)<Math.max(o.w,w)*.42),a=>[q.x,a[0],q.x,a[1]]);
  return out.map(l=>l.map(v=>+v.toFixed(1)))},
 clash(b){const q=this.box(b);return this.l.some(o=>{if(o===b)return false;const p=this.box(o);return Math.abs(p.x-q.x)<(p.w+q.w)/2+8&&Math.abs(p.y-q.y)<(p.h+q.h)/2+8})},
 // a new one looks like those that are there, and stands beside them
 add(k){const like=this.l[this.l.length-1]||{},K=this.KINDS[k],b={k,x:K.x,y:like.y??this.ROW,s:like.s??1,w:like.w??0,p:like.p??1,c:like.c??''};S.wbits=[...this.l,b];this.hold(b);
  const places=[b.y,b.y-.07,b.y+.07,this.ROW,b.y-.14].flatMap(y=>[K.x,.2,.4,.6,.8,.5].map(x=>[x,y]));for(const [x,y] of places){Object.assign(b,{x,y});this.hold(b);if(!this.clash(b))return b}Object.assign(b,{x:K.x,y:this.ROW});return this.hold(b)},
 drop(k){S.wbits=this.l.filter(b=>b.k!==k)},
 // one line with the same air between all of them, or two when they are too wide for one
 line(y){const rows=l=>{const w=l.map(b=>this.box(b).w),air=(WAS*.94-w.reduce((a,v)=>a+v,0))/(l.length+1);return air>=26||l.length<2?[{l,w,air}]:[...rows(l.slice(0,Math.ceil(l.length/2))),...rows(l.slice(Math.ceil(l.length/2)))]},R=rows([...this.l].sort((a,b)=>a.x-b.x)),H=Math.max(...this.l.map(b=>this.box(b).h))/WAH+.016,in_=R.length/2*H;y=Math.max(.045+in_,Math.min(.99-in_,y));
  R.forEach((r,i)=>{let x=.03*WAS+r.air;r.l.forEach((b,j)=>{b.x=(x+r.w[j]/2)/WAS;b.y=y+(i-(R.length-1)/2)*H;x+=r.w[j]+r.air});r.l.forEach(b=>this.hold(b))})},
 // one under the other with the same air, around where they are now
 pile(x){const l=[...this.l].sort((a,b)=>a.y-b.y),h=l.map(b=>this.box(b).h),mid=(this.box(l[0]).y+this.box(l[l.length-1]).y)/2,now=l.slice(1).map((b,i)=>this.box(b).y-this.box(l[i]).y-(h[i]+h[i+1])/2).sort((a,b)=>a-b)[(l.length-1)>>1],air=Math.max(26,Math.min(110,now)),all=h.reduce((a,v)=>a+v,0)+air*(l.length-1),top=.05*WAH,end=.98*WAH;
  let y=Math.max(top,Math.min(end-all,mid-all/2));l.forEach((b,i)=>{b.x=x;b.y=(y+h[i]/2)/WAH;y+=h[i]+air});const X=l.map(b=>this.hold({...b}).x),far=X.reduce((a,v)=>Math.abs(v-x)>Math.abs(a-x)?v:a,x);l.forEach(b=>{b.x=far;this.hold(b)})},
 fresh(){return this.l.map(b=>({k:b.k,x:this.KINDS[b.k].x,y:this.ROW,s:1,w:0,p:1,c:''}))},
 // what the phone is told, with the signs and the words
 spec(){return this.l.map(b=>({...b,d:this.KINDS[b.k].d,t:b.k==='mic'?this.say('mic'):this.he?this.KINDS[b.k].n:this.KINDS[b.k].l,r:this.he?1:0}))},
 /* ---- the page of the editor ---- */
 on:'',pane(){const l=this.l,b=this.by(this.on),n=this.now;let tile=([k,K])=>`<button class="tile" data-bit="${k}" ${press(this.by(k))}${k===this.on&&b?' data-on':''}><svg class="wbi" viewBox="0 0 24 24">${K.d?`<path d="${K.d}"/>`:`<text x="12" y="19">${new Date().getDate()}</text>`}</svg><span>${K.n}</span></button>`,
   top=`<div class="g4 wbt">${Object.entries(this.KINDS).map(tile).join('')}</div>`;
  top+=(l.length&&!n.touch?`<button class="tog go" id="wb-touch"><span>לאפשר נגיעה בפריטים<small>אישור אחד בהגדרות הטלפון. בלעדיו הם רק מוצגים</small></span>${ic('back')}</button>`:'')+(l.length?'<button class="cta alt wide sm" id="wb-full">להזיז אותם במסך מלא</button>':'');if(!b)return top+`<p class="hint">${l.length?'נגיעה בפריט על התמונה בוחרת אותו. גרירה מזיזה אותו לכל מקום, ובשתי אצבעות משנים את הגודל':'בוחרים מה יהיה במסך הנעילה, וגוררים כל פריט על התמונה למקום שלו'}</p>`;
  const say=k=>`<p class="hint">${k}</p>`,far=n.mic&&n.mic!=='none',own=b.k==='mic'&&!(far&&b.o),ask=b.k==='mic'&&(own?!n.rec:n.mic==='ask'),more=own?(n.rec?say('נגיעה מתחילה להקליט מיד, גם כשהטלפון נעול. נגיעה נוספת עוצרת ושומרת'):`<button class="tog go" id="wb-rec"><span>לאפשר הקלטה<small>הטלפון ישאל פעם אחת אם Rega רשאית להקליט</small></span>${ic('back')}</button>`):b.k==='mic'?n.mic==='ask'?`<button class="tog go" id="wb-mic"><span>להתחיל להקליט מיד בנגיעה<small>הטלפון ישאל פעם אחת. בלי זה רק תיפתח אפליקציית ההקלטות</small></span>${ic('back')}</button>`:say(n.mic==='now'?'נגיעה מפעילה את אפליקציית ההקלטות של סמסונג. כשהטלפון נעול ייתכן שהוא יבקש קודם לפתוח אותו':'נגיעה פותחת את אפליקציית ההקלטות של סמסונג, אחרי שהטלפון נפתח'):b.k==='alarm'?say(n.alarm?'נגיעה פותחת את השעון המעורר. כשהפריט רחב, רואים בו גם את ההתראה הבאה':'נגיעה פותחת את השעון המעורר. כרגע אין התראה מכוונת'):b.k==='day'?say('נגיעה פותחת את לוח השנה'):say(n.watch>=0?'נגיעה מרעננת את המספר':'השעון עוד לא ענה. צריך שהוא יהיה בקרבת מקום, עם הגרסה האחרונה של Rega גם בו');
  return top+`<div class="phead"><b>${this.KINDS[b.k].n}</b><button class="ib danger" id="wb-del" aria-label="הסרת הפריט">${ic('trash')}</button></div>${b.k==='mic'&&far?WV.seg('b.o',[[0,'Rega מקליטה'],[1,'המקליט של סמסונג']],b.o?1:0):''}${ask?more:''}${WV.seg('b.w',[[0,'עגול'],[1,'רחב']],b.w)}${WV.seg('b.p',[[0,'בלי רקע'],[1,'זכוכית'],[2,'מלא']],b.p)}${slider('b.s',['גודל',.6,1.9,.01,v=>Math.round(v*100)+'%'],b.s)}<div class="rowx inks"><button class="sw as" data-bink="" ${press(!b.c)} style="--c:${this.ink}" aria-label="כמו השעון">${ic('clock')}</button>${[...new Set([...WV.inks(WV.o).filter(c=>c)])].map(c=>`<button class="sw" data-bink="${c}" ${press(c===b.c)} style="background:${c}" aria-label="צבע"></button>`).join('')}</div>${l.length>1?'<div class="two"><button class="cta alt sm" id="wb-line">לסדר בשורה</button><button class="cta alt sm" id="wb-pile">לסדר בעמודה</button></div><button class="cta alt wide sm" id="wb-all">העיצוב הזה לכולם</button>':''}${ask?'':more}${b.k==='mic'&&n.tapes.length?`<button class="tog go" id="wb-tapes"><span>ההקלטות<small>${n.tapes.length===1?'הקלטה אחת':n.tapes.length+' הקלטות'}</small></span>${ic('back')}</button>`:''}`},
 get ink(){return WALL.ink(WV.o,WALL.light(WV.o,WALL.when(WV.o,new Date())))},
 pick(k){this.on=k;if(WV.tab!=='bits'){WV.tab='bits';FRESH.see('s:bits')}},
 async click(b){const d=b.dataset,o=this.by(this.on);if(d.bit){if(!this.by(d.bit)){this.add(d.bit);this.on=d.bit;WV.did(false);if(d.bit==='watch'&&this.now.watch<0)this.look(true);if(d.bit==='mic')this.hear()}else{this.on=this.on===d.bit?'':d.bit;WV.draw();WV.pane(true)}return}
  if(b.id==='wb-full')return WV.fill(true);if(b.id==='wb-touch')return this.allow();if(b.id==='wb-rec')return this.hear();if(b.id==='wb-tapes')return this.tapes();if(!o)return;if(b.id==='wb-del'){this.drop(o.k);this.on='';WV.did()}else if(b.id==='wb-all'){for(const q of this.l){Object.assign(q,{s:o.s,p:o.p,c:o.c,w:o.w});this.hold(q)}WV.did()}else if(b.id==='wb-line'){this.line(o.y);WV.did()}else if(b.id==='wb-pile'){this.pile(o.x);WV.did()}else if(d.bink!==undefined){o.c=d.bink;WV.did()}
  else if(d.set){const [k,v]=d.set.slice(2).split(':');if((o[k]||0)===+v)return;o[k]=+v;this.hold(o);WV.did()}
  else if(b.id==='wb-mic'){const r=await NATIVE.call('mic').catch(e=>{oops(e,'הטלפון לא נתן רשות');return null});if(r)this.now.mic=r.mic;WV.ed&&WV.pane(true)}},
 // the phone asks once whether Rega may hear. Asked when the microphone is placed, so that the first touch on it records already
 async hear(){if((await this.ask()).rec)return true;const r=await NATIVE.call('tape').catch(()=>null);if(r)this.now.rec=!!r.rec;if(r&&!r.rec)toast('בלי הרשאה למיקרופון אי אפשר להקליט. אפשר לאשר אותה גם בהגדרות הטלפון',4500);WV.ed&&WV.tab==='bits'&&WV.pane(true);return this.now.rec},
 // who placed a microphone before Rega recorded by itself is asked once, when the app opens
 async greet(){const m=((S.wall||{}).bits||[]).find(b=>b.k==='mic');if(!m||m.o||S.rectold)return;if((await this.ask()).rec){S.rectold=1;save();return}if(SHEET.on||ED.on||WV.on)return;S.rectold=1;save();SHEET.open('<h1>ההקלטה במסך הנעילה מתחילה עכשיו מיד</h1><p class="say">Rega מקליטה בעצמה, בלי לפתוח את הטלפון. נגיעה מתחילה, ונגיעה נוספת עוצרת ושומרת. הטלפון צריך לאשר לה פעם אחת את המיקרופון.</p><button class="cta wide" id="br-go">לאפשר הקלטה</button>');$('br-go').onclick=()=>{NATIVE.tick('pop');SHEET.close();this.hear().then(ok=>ok&&toast('אפשר להקליט ממסך הנעילה'))}},
 // what was recorded here
 tapes(){const row=t=>{const s=Math.round(t.ms/1000);return `<div class="rowt" data-t="${t.id}"><button class="tog go" data-how="play"><span>${BOOK.when(t)}<small>${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</small></span></button><button class="ib" data-how="share" aria-label="שיתוף">${ic('share')}</button><button class="ib danger" data-how="drop" aria-label="מחיקה">${ic('trash')}</button></div>`};SHEET.open(`<h1>ההקלטות</h1><p class="hint">הקבצים נמצאים בטלפון בתיקייה Recordings, בתוך Voice Recorder</p><div id="tapes">${this.now.tapes.map(row).join('')}</div>`,this.now.tapes.length>4);
  $('tapes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const r=b.parentNode,id=+r.dataset.t,how=b.dataset.how;NATIVE.tick();if(how==='drop'&&!b.classList.contains('sure')){b.classList.add('sure');b.innerHTML='<b>למחוק?</b>';setTimeout(()=>{if(b.isConnected){b.classList.remove('sure');b.innerHTML=ic('trash')}},3000);return}
   NATIVE.call('tapego',{id,how}).then(()=>{if(how!=='drop')return;r.remove();this.now.tapes=this.now.tapes.filter(t=>t.id!==id);if(!this.now.tapes.length)SHEET.close();WV.ed&&WV.tab==='bits'&&WV.pane(true)}).catch(e=>oops(e,'זה לא הצליח'))}},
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
IC.share='<circle cx="6.500" cy="12" r="2.600"/><circle cx="17" cy="6.200" r="2.600"/><circle cx="17" cy="17.800" r="2.600"/><path d="M8.800 10.800l5.900-3.300M8.800 13.200l5.900 3.300"/>';
