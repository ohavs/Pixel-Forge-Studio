// The wallpapers: what there is, how each looks when it is chosen, and how one is drawn. wall/Paper.kt draws the same on the phone.
// A picture is 1600×3120, of which a screen shows the middle 1440: the rest is room to move. The clock stands between its back and its front,
// always in the shape its font was drawn in.
const WAW=1600,WAH=3120,WAS=1440,CLIFF=[0,(3120-1505)/3120,1,1];
// [id, name, font, how wide the digits are (part of the screen), where their feet stand (part of the height), colour, more]
// A drawn one has several colours: {its id: [its name, the colour of the digits]}. day: its own light can follow the sun
const WALLS=[
 // these four were made here, in tools/wall/sets
 ['glass','זכוכית',[
  ['bubbles','בועות','redhat7',.84,.3,0,{sky:{bPink:['ורוד','#ffffff'],bSea:['ים','#ffffff'],bFire:['אש','#fff1dc']}}],
  ['crystal','כדור בדולח','jost5',.84,.46,0,{sky:{qDusk:['דמדומים','#ffe6c8'],qDawn:['זריחה','#ffffff'],qNight:['לילה','#d4fff2']}}],
  ['domes','כיפות','geist6',.86,.3,0,{sky:{fBlue:['כחול','#dbe7ff'],fGreen:['ירוק','#dcf7e6'],fWine:['יין','#ffe1e1']}}],
  ['halo','טבעות אור','outfit2',.84,.4,0,{sky:{hPink:['ורוד','#5a2a5e'],hDeep:['לילה','#e3e8ff'],hMint:['מנטה','#2b5a4c']}}]]],
 ['build','אדריכלות',[
  ['ember','אור מאחורי הקיר','heebo9',.84,.3,0,{sky:{eAmber:['ענבר','#fff0dc'],eBlue:['כחול','#e6efff'],eRose:['ורד','#ffe9ea']}}],
  ['casa','בתים','redhat7',.84,.333,0,{out:1,sky:{cNoon:['צהריים','#ffffff'],cDusk:['ערב','#ffe4cf'],cMint:['מנטה','#fff6ea']}}],
  ['wedge','פסגות','saira7',.86,.42,0,{sky:{wNoon:['יום','#ffffff'],wLime:['ליים','#0e5a33'],wPlum:['שזיף','#ffffff']}}],
  ['arches','קשתות','abril',.84,.27,0,{out:1,sky:{aClay:['חימר','#ffffff'],aSand:['חול','#fff4e6'],aNight:['לילה','#dbe5ff']}}]]],
 ['cloth','בד ומתכת',[
  ['pleats','קפלים','geist6',.86,.36,0,{z:1,sky:{pInk:['דיו','#e3e9ff'],pSilver:['כסף','#33405e'],pRose:['ורד','#6a2433']}}],
  ['flux','סרט זכוכית','jost5',.62,.575,0,{x:.355,sky:{xIce:['קרח','#33425f'],xSmoke:['עשן','#e6ddff'],xHoney:['דבש','#7a3d10']}}],
  ['satin','סאטן','marcellus',.84,.42,0,{sky:{sRed:['אדום','#ffe6e0'],sNavy:['כחול','#dfe8ff'],sIvory:['שנהב','#5f4a35']}}],
  ['leaves','יריעות','marcellus',.84,.4,0,{sky:{lPine:['אורן','#ffe7bf'],lOnyx:['אוניקס','#ffe2b8'],lPlum:['שזיף','#ffdcd0']}}]]],
 ['cutp','נייר חתוך',[
  ['ridges','רכסים','redhat7',.86,.285,0,{out:1,sky:{rFire:['שקיעה','#7a2a10'],rRose:['ורד','#ffe9e6'],rNight:['לילה','#e4eeff'],rSand:['חול','#23525c']}}],
  ['contour','קווי גובה','rubik9',.66,.4,0,{x:.61,sky:{tEarth:['אדמה','#f0dcc2'],tMoss:['טחב','#e2efc9'],tBerry:['פירות יער','#ffd9c4'],tIce:['קרח','#3c5470']}}],
  ['scraps','גזירים','bagel',.68,.49,0,{x:.61,sky:{uPool:['בריכה','#1f5560'],uFig:['תאנה','#5e2032'],uLime:['ליים','#1c4a3a'],uInk:['דיו','#ffb9ae']}}],
  ['wells','עומק','rubik9',.62,.5,0,{l:2,sky:{oSun:['שמש','#c8401c'],oSea:['ים','#1b87ad'],oPlum:['שזיף','#b03a9c'],oMoss:['טחב','#5d8a3a']}}]]],
 ['mount','הרים',[
  ['cliff','הצוק','heebo9',.9,.557,'',{sun:1,day:1,out:1}],
  ['valley','קיר הסלע','heebo9',.8,.226,'#fff4e2',{out:1,day:1}],
  ['dome','הכיפה בחורף','geist6',.86,.335,'#e9f1f7',{out:1}],
  ['lake','אגם ופסגות','redhat7',.86,.255,'#ffffff',{out:1,day:1}],
  ['peaks','פסגה בשקיעה','abril',.84,.235,'#33406b',{out:1,day:1}],
  ['teal','הר ושמי טורקיז','redhat7',.56,.602,'#d9fbff',{out:1,l:2}],
  ['tarn','שלולית בעמק','marcellus',.62,.2,'#3a2c22',{out:1,x:.34,day:1}]]],
 ['sand','מדבר',[
  ['mesa','עמק המונומנטים','heebo9',.82,.25,'#fff1dc',{out:1,day:1}],
  ['dune','הדיונה','bagel',.88,.485,'#d4531a',{out:1}],
  ['nightdune','חולות וכוכבים','marcellus',.56,.6,'#ffe6cf',{out:1,l:2}],
  ['canyon','הקניון','saira7',.8,.281,'#ffd9d2',{out:1}],
  ['steps','עקבות בחול','jost5',.8,.356,'#453a30',{out:1}]]],
 ['space','חלל',[
  ['earth','הארץ בלילה','geist6',.86,.352,'#d6e4ff'],
  ['moonrise','מעל הירח','geist6',.86,.33,'#f3eee6'],
  ['fullmoon','ירח מלא','heebo9',.86,.347,'#ffe4b8'],
  ['nebula','ערפילית','abril',.84,.515,'#ffe9cd']]],
 ['alive','טבע',[
  ['jelly','מדוזה','outfit2',.9,.468,'#d5f6ff'],
  ['dahlia','דליה','abril',.8,.178,'#ffd9ea'],
  ['petals','עלי כותרת','bagel',.78,.2,'#c9780c'],
  ['tulips','צבעונים','marcellus',.84,.25,'#fff0e6',{out:2}],
  ['tea','גבעות תה','redhat7',.84,.52,'#fbffe6',{out:2}],
  ['wave','הגל','bagel',.78,.19,'#14305e'],
  ['wren','ציפור על סלע','frank9',.82,.285,'#40352a',{out:2}],
  ['otter','לוטרה','rubik9',.82,.33,'#ffe7da',{out:2}]]],
 ['town','עיר',[
  ['tower','המגדל','heebo9',.78,.31,'#fffdf4',{out:1,hz:1.05,day:1}],
  ['skyline','עיר על המים','geist6',.86,.222,'#ffffff',{out:1}],
  ['frames','הגשר','saira7',.84,.415,'#bdf1ff',{out:1}],
  ['oval','מבעד לעיגול','jost5',.74,.27,'#2c3647'],
  ['pier','המזח','marcellus',.84,.428,'#ffe6d6',{out:1}]]],
 ['drawn','מצוירים',[
  ['hills','גבעות בערפל','outfit2',.6,.62,0,{out:1,l:2,sky:{hDawn:['זריחה','#5a3a5c'],hSage:['מרווה','#2f564c'],hRust:['חלודה','#5d2412'],hNight:['לילה','#dfe8ff'],hPlum:['שזיף','#ffe3f2']}}],
  ['sea','ירח מעל הים','abril',.82,.298,0,{out:1,sky:{wMoon:['ירח','#e6eeff'],wSun:['שקיעה','#fff0d9'],wPearl:['פנינה','#4c5a78'],wJade:['ירקן','#e2fff5']}}],
  ['clouds','מעל העננים','redhat7',.84,.575,0,{sky:{cGold:['זהב','#7a5426'],cRose:['ורד','#6d4470'],cDay:['יום','#ffffff'],cNight:['לילה','#dfe7ff']}}],
  ['silk','גלי צבע','bagel',.86,.56,0,{sky:{kDeep:['ים','#cfe0ff'],kPeach:['אפרסק','#fff0e4'],kPlum:['שזיף','#f3dcff'],kSand:['חול','#fff8ec'],kMint:['מנטה','#f0fff9']}}],
  ['aurora','זוהר הצפון','geist6',.86,.492,0,{sky:{aGreen:['ירוק','#d5fff0'],aViolet:['סגול','#e4e2ff'],aRed:['אדום','#fff0dc']}}],
  ['town','עיר בלילה','heebo9',.86,.6,0,{out:1,sky:{tBlue:['כחול','#dfe8ff'],tDusk:['דמדומים','#ffe2ec'],tDawn:['זריחה','#4b4468'],tTeal:['טורקיז','#d8fff4']}}],
  ['meadow','אחו פורח','marcellus',.86,.45,0,{out:1,sky:{mPoppy:['פרג','#7c3215'],mLilac:['לילך','#4a3a6b'],mFresh:['אביב','#2c6340'],mBlue:['לילה','#dbe4ff']}}],
  ['paper','שכבות נייר','redhat7',.58,.52,0,{l:2,sky:{lOcean:['ים','#c9ecec'],lCoral:['אלמוג','#ffd2bd'],lForest:['יער','#dcebc2'],lNight:['לילה','#c7ccff']}}],
  ['neon','שמש ניאון','monoton',.86,.52,0,{sky:{gPink:['ורוד','#4b0a45'],gBlue:['כחול','#0d2266'],gSun:['שמש','#5a1015']}}],
  ['balls','כדורים','rubik9',.86,.435,0,{sky:{bCandy:['ממתק','#6a3a8c'],bIce:['קרח','#4a6186'],bInk:['דיו','#c9b8ff'],bEarth:['אדמה','#6b4a34']}}]]]];
// a colour whose pictures were not made yet is not shown
for(const g of WALLS){g[2]=g[2].filter(w=>{const m=w[6]||{};if(!m.sky)return true;for(const k in m.sky)if(!WALLF[w[0]+'_'+k])delete m.sky[k];return Object.keys(m.sky).length})}
for(let i=WALLS.length;i--;)if(!WALLS[i][2].length)WALLS.splice(i,1);
// only fonts whose digits are neither narrow nor wide: a 0 is .65 to .9 as wide as it is tall. On a whole screen anything else looks stretched
const FACES=[['geist6','Geist'],['heebo9','Heebo'],['redhat7','Red Hat'],['rubik9','Rubik'],['saira7','Saira'],['bagel','Bagel'],['jost5','Jost'],['outfit2','Outfit'],['marcellus','Marcellus'],['abril','Abril'],['frank9','Frank'],['doto','Doto'],['monoton','Monoton']],
 // those that looked so, and what stands in their place wherever one was chosen
 PULLED={anton:'heebo9',karantina7:'heebo9',unbounded9:'redhat7',dela:'rubik9',climate:'rubik9'};
/* ---------- the light of a day: the same moments as in Paper.kt ---------- */
const DAYL=(()=>{const L=(a,b,c,ink,sun,glow,tint,ex,sat=1,stars=0)=>({sky:[a,b,c],ink,sun,glow,tint:tint.map(t=>t*ex),sat,stars});
 const night=L('#050a1c','#0e1f45','#2f4c7c','#eaf1ff','#dfe8ff',0,[.40,.52,.84],.62,.72,1),rose=L('#4f66b4','#d796b4','#ffd3c2','#fffaf4','#ffe2c0',.5,[1.02,.86,.90],.92),morning=L('#3f7cc8','#8fbbe6','#ffe9d2','#ffffff','#fff1d0',.42,[1.04,.98,.92],1),
  day=L('#2464ba','#5a9bdc','#bfdcf2','#ffffff','#fffaf0',.2,[1,1,1],1),gold=L('#4d62a4','#e0977a','#ffcf8e','#fff8ec','#ffe2a4',.6,[1.10,.87,.70],.95),dusk=L('#1e1b4c','#74417f','#ee8a6c','#ffe9da','#ffb48a',.34,[.80,.58,.72],.76,1,.25);
 return {at(now,rise=390,set=1010){const half=(set-rise)/2,near=m=>m*Math.min(1,half/160),l=[[rise-80,night],[rise-8,rose],[rise+near(45),morning],[rise+near(130),day],[set-near(120),day],[set-near(28),gold],[set+16,dusk],[set+78,night]];if(now<=l[0][0]||now>=l[7][0])return night;let i=0;while(l[i+1][0]<=now)i++;const [a,A]=l[i],[b,B]=l[i+1],p=(now-a)/(b-a),t=p*p*(3-2*p),n=(x,y)=>x+(y-x)*t;
  return {sky:A.sky.map((c,j)=>mix(c,B.sky[j],t)),ink:mix(A.ink,B.ink,t),sun:mix(A.sun,B.sun,t),glow:n(A.glow,B.glow),tint:A.tint.map((v,j)=>n(v,B.tint[j])),sat:n(A.sat,B.sat),stars:n(A.stars,B.stars)}}}})();

const WALL={
 list:WALLS.flatMap(([g,,l])=>l.map(([id,n,f,s,b,c,m={}])=>({id,g,n,f,s,b,c,...m}))),
 get by(){return this._by||=Object.fromEntries(this.list.map(w=>[w.id,w]))},
 // the small numbers of a font, at the size of 1000: how wide the digits are and how tall. The very files the phone draws with
 fonts:{},async font(f){if(this.fonts[f])return this.fonts[f];const F=new FontFace('Wall '+f,`url(ttf/${f}.ttf)`);await F.load();document.fonts.add(F);const g=(this.pen||=document.createElement('canvas').getContext('2d'));g.font=`1000px "Wall ${f}"`;const m=g.measureText('0'),w={};for(const c of '0123456789:')w[c]=g.measureText(c).width;
  return this.fonts[f]={w,wide:w[0]*4+w[':'],up:m.actualBoundingBoxAscent,down:m.actualBoundingBoxDescent,get tall(){return this.up+this.down}}},
 // the fonts of the gallery, and those a person chose in the editor
 ready(){return this._r||=(async()=>{const kept=['home','lock'].flatMap(m=>Object.values((S.walls||{})[m]||{})),own=S.own||[],l=[...this.list,...kept,...['home','lock'].map(m=>(S.wall||{})[m]),...(S.wlast||[]).flatMap(g=>Array.isArray(g.v)?g.v.map(x=>x.o):[g]),...S.wtmp?[S.wtmp.o]:[]].map(w=>w&&w.f);
  // what stands on the lock screen is measured by its letters, so they are here first
  await Promise.all([...[500,700].map(w=>document.fonts.load(w+' 20px Heebo','אa1%')),...[...new Set(l.flatMap(f=>[f,PULLED[f]]))].filter(f=>PULLED[f]||FACES.some(x=>x[0]===f)).map(f=>this.font(f))]);const old=[...kept,...own].filter(o=>PULLED[o.f]);if(old.length){old.forEach(o=>this.natural(o));MYPIC.join();save()}WLAST.seed()})()},rest(){return Promise.all(FACES.map(([f])=>this.font(f)))},
 // a clock in one of the fonts that were pulled gets the other font, on the same feet and as wide
 natural(o){const h=()=>this.high(this.fonts[o.f],this.size(this.fonts[o.f],o.s,o.l),o.l)/WAH,feet=o.y+h()/2;o.f=PULLED[o.f];o.y=feet-h()/2;if(o.h)o.h=+h().toFixed(4);o.y=this.hold({...o,clock:1,date:1}).y;return o},
 /* ---- what is chosen for one of them: home and lock each keep their own ---- */
 // sky: how light the picture is behind the digits, 0–255
 fresh(id,mode='home',v){const w=this.by[id];if(w.own)return MYPIC.fresh(w,v);const k=w.sky?v||(S.wallv||{})[id]||Object.keys(w.sky)[0]:'',key=k?id+'_'+k:id,F=this.fonts[w.f],l=w.l||1,size=this.size(F,w.s,l),h=this.high(F,size,l),e=WALLF[key]||{y:120};
  const o={id,v:k,shade:.2,warm:0,dim:0,day:w.sun?1:0,sky:e.y,...w.sun&&{air:1,tilt:1}};return {...o,clock:1,f:w.f,s:w.s,l,x:w.x??.5,y:+Math.max(w.b-h/2/WAH,h/2/WAH+.078).toFixed(4),z:w.z||0,a:1,c:k?w.sky[k][1]:w.c,date:1}},
 of(id,mode='home',v){const w=this.by[id],o=((S.walls||{})[mode]||{})[id];v=w.own?v||(o&&w.own.at[o.v]&&o.v)||String(w.own.v):w.sky?v||(o&&o.v)||(S.wallv||{})[id]||Object.keys(w.sky)[0]:'';if(!o)return this.fresh(id,mode,v);if(o.clock===undefined)return {...this.fresh(id,mode,v),warm:o.warm||0,dim:o.dim||0,shade:o.shade};if(o.v===v)return clone(o);const a=this.fresh(id,mode,o.v),b=this.fresh(id,mode,v);return {...clone(o),v,sky:b.sky,...o.c===a.c&&{c:b.c}}},
 keep(o,mode){S.walls||={};(S.walls[mode]||={})[o.id]=clone(o);save()},drop(id,mode){if((S.walls||{})[mode]){delete S.walls[mode][id];save()}},
 same:(a,b)=>!!a&&!!b&&JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort()),
 key:o=>o.v?o.id+'_'+o.v:o.id,
 /* ---- the digits ---- */
 // two lines have two digits across, so the same width makes them more than twice as tall
 size(F,s,l){return s*WAS*1000/(l===2?F.w[0]*2:F.wide)},gap:h=>h*.13,
 high(F,z,l){const h=F.tall*z/1000;return l===2?h*2+this.gap(h):h},
 lines(o,d){const h=S.h24!==false?d.getHours():(d.getHours()+11)%12+1,m=String(d.getMinutes()).padStart(2,'0');return o.l===2?[String(h).padStart(2,'0'),m]:[h+':'+m]},
 // every letter with a place of its own, as the phone does it
 glyphs(o,d=new Date()){const F=this.fonts[o.f],z=this.size(F,o.s,o.l),h=F.tall*z/1000,T=this.lines(o,d),cx=(WAW-WAS)/2+o.x*WAS,top=o.y*WAH-this.high(F,z,o.l)/2;return {z,top,h,cx,all:this.high(F,z,o.l),t:T.map((s,i)=>{let x=cx-[...s].reduce((a,c)=>a+F.w[c],0)*z/2000;return {s,x:[...s].map(c=>{const at=x;x+=F.w[c]*z/1000;return at}),y:top+F.up*z/1000+i*(h+this.gap(h))}})}},
 ink(o,L,k){if(!o.c)return L.ink;if(k&&k!=='partly')return AIR.ink(o.c,L,o.sky,k);if(!o.day)return o.c;const y=o.sky*(L.tint[0]*.3+L.tint[1]*.59+L.tint[2]*.11);return lumOf(o.c)<128?mix(o.c,L.ink,Math.max(0,Math.min(1,(140-y)/40))):o.c},
 say(d=new Date()){return d.toLocaleDateString(navigator.language||'he-IL',{weekday:'long',day:'numeric',month:'long'})},
 clock(o,L,d,k){if(!o.clock)return '';const g=this.glyphs(o,d),c=this.ink(o,L,k);return `<svg class="wp-c"${o.a<1?` opacity="${o.a}"`:''} viewBox="0 0 ${WAW} ${WAH}" fill="${c}" direction="ltr"><g class="wp-g">${g.t.map(t=>`<text x="${t.x.map(x=>x.toFixed(1)).join(' ')}" y="${t.y.toFixed(1)}" font-family="Wall ${o.f}" font-size="${g.z.toFixed(1)}">${t.s}</text>`).join('')}${o.date?`<text class="wp-d" x="${g.cx}" y="${(g.top-WAS*.045).toFixed(1)}" font-size="${WAS*.043}" text-anchor="middle" direction="rtl">${esc(this.say(d))}</text>`:''}</g></svg>`},
 /* ---- one of them, drawn: layers over each other. big: from the large files ---- */
 // k: the weather in it. Then it colours a picture too that does not follow the hour
 light(o,m,k){const L=DAYL.at(m);return k?AIR.grade(o.day?L:{...L,tint:[1,1,1],sat:1},k):L},
 matrix(o,L,q){const t=o.day||q?L.tint:[1,1,1],s=o.day||q?L.sat:1,w=o.warm,k=1-o.dim*.75,r=[t[0]*(1+.14*w)*k,t[1]*(1+.01*w)*k,t[2]*(1-.2*w)*k],a=[.213,.715,.072];return [0,1,2].map(i=>[0,1,2].map(j=>((a[j]*(1-s)+(i===j?s:0))*r[i]).toFixed(4)).join(' ')+' 0 0').join(' ')+' 0 0 0 1 0'},
 plain:o=>!o.day&&!o.warm&&!o.dim,n:0,
 src:(k,p,big)=>k.startsWith('my')?MYPIC.src(k+'-'+p+(big?'':'s')+'.webp'):`${big?'../wall/':'walls/'}${k}-${p}.webp`,
 back(o,L,m,{big,still,fx=''}={}){const w=this.by[o.id];return w.sun?`<svg class="wp-b" viewBox="0 0 ${WAW} ${WAH}"><defs><linearGradient id="wg${++this.n}" x2="0" y2="1"><stop stop-color="${L.sky[0]}"/><stop offset=".378" stop-color="${L.sky[1]}"/><stop offset=".675" stop-color="${L.sky[2]}"/></linearGradient><radialGradient id="ws${this.n}" gradientUnits="userSpaceOnUse" ${this.sun(m)} r="${WAS*.78}"><stop stop-color="${L.sun}" stop-opacity="${L.glow}"/><stop offset=".36" stop-color="${L.sun}" stop-opacity="${L.glow*.34}"/><stop offset="1" stop-color="${L.sun}" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#wg${this.n})"/>${L.stars>.02?`<g fill="#fff" opacity="${L.stars.toFixed(2)}">${this.stars}</g>`:''}${L.glow>.02?`<rect width="100%" height="100%" fill="url(#ws${this.n})"/>`:''}</svg>`:`<img class="wp-b" alt="" decoding="${still?'sync':'async'}"${still?'':' loading="lazy"'} src="${this.src(this.key(o),'b',big)}" style="${fx}">`},
 when:(o,d)=>o.m??d.getHours()*60+d.getMinutes(),
 // fx: with room for its light to change; still: it is in front of the person, and does not wait to be seen
 // the phone opens: how the clock of the lock screen turns into that of the home screen, the same as in Paper.after and Wall.paint
 after(o,q){if(!q||!o.clock||!q.clock||this.key(o)!==this.key(q)||['f','l','z','day','m','air','tilt'].some(k=>(o[k]||0)!==(q[k]||0))||['shade','warm','dim'].reduce((a,k)=>a+Math.abs((o[k]||0)-(q[k]||0)),0)>.01)return 'fade';
  const F=this.fonts[o.f];return Math.hypot((o.x-q.x)*WAS,(o.y-q.y)*WAH)<WAS*.05&&Math.abs(this.size(F,o.s,o.l)/this.size(F,q.s,q.l)-1)<.08?'wave':'go'},
 opens(e,o,q){if(!o.clock||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const UP=900,STEP=55,SINK=260,d=new Date(),L=this.light(o,this.when(o,d)),way=this.after(o,q),from=way!=='fade'&&q,B=this.glyphs(o,d),A=from&&this.glyphs(from,d),ink=this.ink(o,L),was=from&&this.ink(from,L),k=this.key(o),g=o.z?0:(this.by[o.id].sun?.65:WALLF[k].g||0)*WAH,run=this.run={},t0=performance.now(),mix=(a,b,t)=>a+(b-a)*t,one=v=>Math.min(1,Math.max(0,v)),ease=v=>1-(1-one(v))**4,glide=v=>1-(1-one(v))**3*(1+2.1*one(v));
  const frame=()=>{const c=this.run===run&&e.isConnected&&e.querySelector('.wp-c');if(!c)return;const up=performance.now()-t0;if(up>UP+5*STEP+(way==='wave'?SINK:0)){c.outerHTML=this.clock(o,L,d);return}
   let n=0;const id='wo'+(++this.n),said=ease((up-UP*.55)/(UP*.5)),come=i=>{const t=up-i*STEP;return from?way==='wave'?one(t/SINK):glide(t/UP):1},fill=t=>from?`style="fill:color-mix(in srgb,${ink} ${(t*100).toFixed(1)}%,${was})"`:'';
   const rows=B.t.map((r,j)=>{const l=[...r.s].map((ch,i)=>{const m=n+++j,t=up-m*STEP,p=way==='go'?1:way==='wave'?t<SINK?1-(one(t/SINK))**3:ease((t-SINK)/UP):ease(t/UP),v=come(m),y=from?mix(A.t[j].y,r.y,v):r.y,z=from?mix(A.z,B.z,v):B.z,top=y-B.h*z/B.z;return p>0?`<text x="${(from?mix(A.t[j].x[i],r.x[i],v):r.x[i]).toFixed(1)}" y="${(y+(1-p)*(g>0?Math.max(B.h*1.2,g-top+B.h*.08):B.h*1.24)).toFixed(1)}" font-family="Wall ${o.f}" font-size="${z.toFixed(1)}" ${fill(v)}>${ch}</text>`:''}).join('');return g>0?l:`<clipPath id="${id+j}"><rect x="-200" y="-400" width="${WAW+400}" height="${(r.y+B.h*.1+400).toFixed(1)}"/></clipPath><g clip-path="url(#${id+j})">${l}</g>`}).join('');
   const v=come(from&&B.top>A.top?n+B.t.length-2:0),both=from&&from.date,on=o.date?both?1:said:both?1-v:0;c.firstChild.innerHTML=rows+(on?`<text class="wp-d" x="${from?mix(A.cx,B.cx,v):B.cx}" y="${((from?mix(A.top,B.top,v):B.top)-WAS*.045+(1-on)*WAS*.03).toFixed(1)}" font-size="${WAS*.043}" text-anchor="middle" direction="rtl" opacity="${(on*.94).toFixed(3)}" ${fill(v)}>${esc(this.say(d))}</text>`:'');requestAnimationFrame(frame)};frame()},
 html(o,{big,d=new Date(),still,fx:room,bits,air}={}){const w=this.by[o.id],k=this.key(o),m=this.when(o,d),q=air&&w.out?AIR.kind(o):'',glass=i=>air&&w.out?AIR.glass(i):'',L=this.light(o,m,q),at=w.sun?CLIFF:big?WALLF[k].at:[0,0,1,1],pc=v=>(v*100).toFixed(3)+'%',on=room||q||!this.plain(o),id='wm'+(on?++this.n:0),fx=on?`filter:url(#${id})`:'',clock=this.clock(o,L,d,q);
  return `<div class="walp">${on?`<svg class="wp-x"><filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix values="${this.matrix(o,L,q)}"/></filter></svg>`:''}${this.back(o,L,m,{big,still,fx})}${glass(0)}${o.z?'':clock+glass(1)}<img class="wp-f" alt="" decoding="${still?'sync':'async'}"${still?'':' loading="lazy"'} src="${this.src(k,'f',big)}" style="left:${pc(at[0])};top:${pc(at[1])};width:${pc(at[2]-at[0])};height:${pc(at[3]-at[1])};${fx}">${o.shade||room?`<i class="wp-s" style="opacity:${o.shade}"></i>`:''}${o.z?clock+glass(1):''}${glass(2)}${bits?BITS.draw(this.ink(o,L,q),d):''}</div>`},
 // the same picture after a change, without a flash: only what changed is put in its place
 tune(e,o,{d=new Date(),sel,lines}={}){const q=c=>e.querySelector(c),m=this.when(o,d),air=q('.a0')?AIR.kind(o):'',L=this.light(o,m,air),x=q('feColorMatrix');x&&x.setAttribute('values',this.matrix(o,L,air));if(this.by[o.id].sun)q('.wp-b').outerHTML=this.back(o,L,m);const s=q('.wp-s');if(s)s.style.opacity=o.shade;const c=q('.wp-c'),on=q('.a1');c&&c.remove();q(o.z?on?'.a2':'.walp':'.wp-f').insertAdjacentHTML(o.z&&!on?'beforeend':'beforebegin',this.clock(o,L,d,air));if(on){const n=q('.wp-c');n?n.after(on):q('.wp-f').before(on);AIR.again(q('.walp'),o)}const i=q('.wp-i');if(i)i.outerHTML=BITS.draw(this.ink(o,L,air),d,sel,lines)},
 sun(m,rise=390,set=1010){const d=Math.max(-.04,Math.min(1.04,(m-rise)/(set-rise)));return `cx="${((WAW-WAS)/2+WAS*(.06+.88*d)).toFixed()}" cy="${(1615+WAS*.2-Math.sin(Math.max(0,Math.min(1,d))*Math.PI)*WAS*.95).toFixed()}"`},
 get stars(){if(this._s)return this._s;let r=7;const n=()=>(r=r*16807%2147483647)/2147483647;return this._s=Array.from({length:130},()=>`<circle cx="${(n()*WAW).toFixed()}" cy="${(n()*n()*2050).toFixed()}" r="${(.8+n()*2.2).toFixed(1)}" opacity="${(.25+n()*.75).toFixed(2)}"/>`).join('')},
 /* ---- what the phone is told: everything it needs to draw it by itself ---- */
 spec(o){const k=this.key(o),w=this.by[o.id];const e=w.sun?{at:CLIFF,g:.65}:WALLF[k];const {air,...p}=o;return {...p,key:k,at:e.at,g:e.g||0,sun:w.sun?1:0,...e.one&&{one:1},...air&&w.out&&{air:1,...AIR.lies(o)}}}
};
