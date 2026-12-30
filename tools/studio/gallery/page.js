{
/* ---- the page ---- */
const $=s=>document.querySelector(s),ids=Object.keys(FAMS),S={},V={in:'נכנסת',fix:'לשפר',out:'לא'},NAMES=['שעון','מזג אוויר','סוללה','שעון ולוח שנה'];
const lum=h=>{const [r,g,b]=rgb(h);return (r*3+g*6+b)/10};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
let kept={};try{kept=JSON.parse(localStorage.getItem('families')||'{}')}catch{}
for(const id of [...ids,'general'])S[id]={v:'',c:0,note:'',...(kept[id]||{})};
const dots={shade:c=>c.wall,mercury:c=>c.film<.1?'linear-gradient(140deg,#fff,#7f8c9c)':c.film<.3?'linear-gradient(140deg,#ffd9c0,#8a4630)':'conic-gradient(#ff9ab0,#ffe08a,#8affc0,#8ab8ff,#d08aff,#ff9ab0)',prism:c=>`linear-gradient(90deg,${[0,.33,.66,1].map(t=>spec(c,t,1)).join()})`,wind:c=>`linear-gradient(135deg,${c.in[0]} 50%,${c.out[1]} 50%)`,bloom:c=>`conic-gradient(${c.pet.join()})`,ribbon:c=>`linear-gradient(135deg,${c.s.join()})`,heat:c=>`radial-gradient(${c.r[5][1]},${c.r[3][1]} 60%,${c.r[2][1]})`,canyon:c=>`radial-gradient(${c.l[4]} 25%,${c.l[3]} 26% 45%,${c.l[2]} 46% 62%,${c.l[1]} 63%)`,knit:c=>`linear-gradient(135deg,${c.g} 50%,${c.a} 50%)`,haze:c=>`linear-gradient(${c.f.join()})`};
const band=(id,k)=>{const f=FAMS[id];return `<section id="${id}"><div class="in">${k?'':`<div class="top"><h1>משפחות עיצוב חדשות</h1><p>עשר משפחות, וכל אחת מצוירת מחומר אחר. בכל אחת שעון, מזג אוויר, סוללה והשילוב החדש של שעון ולוח שנה. מזג האוויר והסוללה כאן הם דוגמה.</p>
<div class="set"><label for="at">שעה<input id="at" type="range" min="0" max="1439" step="1"><output id="atv"></output></label><label for="bat">סוללה<input id="bat" type="range" min="4" max="100" value="64"><output id="batv">64%</output></label><button id="now" aria-pressed="true">עכשיו</button></div><nav aria-label="משפחות">${ids.map(i=>`<a href="#${i}">${FAMS[i].n}</a>`).join('')}<a href="#end">הבחירות שלך</a></nav></div>`}
<div class="fam"><div class="say"><h2>${f.n}</h2><p>${f.say}</p><small>באפליקציה: ${f.live}.</small></div>
<div class="act"><div class="row c" role="group" aria-label="גוון">${f.c.map((c,i)=>`<button data-c="${i}"><i style="background:${dots[id](c)}"></i>${c.n}</button>`).join('')}</div>
<div class="row v" role="group" aria-label="החלטה על ${f.n}">${Object.entries(V).map(([v,n])=>`<button data-v="${v}">${n}</button>`).join('')}</div><textarea id="note-${id}" rows="1" aria-label="הערה על ${f.n}" placeholder="מה לשנות או מה אהבת"></textarea></div>
<div class="w">${NAMES.map((n,i)=>`<canvas data-i="${i}" role="img" aria-label="${f.n}: ${n}"${i%3?'':' class="wide"'}></canvas>`).join('')}</div></div></div></section>`};
$('#main').innerHTML=ids.map(band).join('');
/* the drawings: the ones on the screen first, one at a time */
const need=new Set(),seen=new Set();let busy=0,ready=0;
const draw=(id,i)=>{const w=i%3?176:368,h=176,[c,g]=sheet(w,h),to=document.getElementById(id).querySelector(`canvas[data-i="${i}"]`);g.beginPath();g.roundRect(0,0,w,h,30);g.clip();try{FAMS[id].w[i](g,w,h,FAMS[id].c[S[id].c])}catch(e){console.error(id,i,e)}if(to.width!==c.width){to.width=c.width;to.height=c.height}const t=to.getContext('2d');t.clearRect(0,0,c.width,c.height);t.drawImage(c,0,0)};
const go=()=>{if(busy||!ready||!need.size)return;busy=1;setTimeout(()=>{const l=[...need],k=l.find(k=>seen.has(k.split(' ')[0]))||l[0];need.delete(k);const [id,i]=k.split(' ');draw(id,+i);busy=0;go()},0)};
const again=(id,l=[0,1,2,3])=>{l.forEach(i=>need.add(id+' '+i));go()};
const eye=new IntersectionObserver(l=>l.forEach(e=>e.isIntersecting?seen.add(e.target.id):seen.delete(e.target.id)),{rootMargin:'200px'});ids.forEach(id=>eye.observe(document.getElementById(id)));
/* what was chosen */
const paint=id=>{const s=S[id],b=document.getElementById(id),[g,ink]=GROUND[id][s.c]||GROUND[id][0];b.style.setProperty('--g',`linear-gradient(165deg,${g})`);b.style.setProperty('--ink',ink);b.style.setProperty('--on',lum(ink)>128?'#121216':'#ffffff');b.querySelectorAll('[data-c]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.c===s.c));b.querySelectorAll('[data-v]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.v===s.v));const n=$('#note-'+id);if(document.activeElement!==n)n.value=s.note};
const words=()=>[...ids.map(id=>{const s=S[id];return [FAMS[id].n,(V[s.v]||'עוד לא החלטת')+', '+FAMS[id].c[s.c].n+(s.note?': '+s.note:'')]}),['צורות ופוסטר',{last:'להשאיר בסוף',drop:'להוריד'}[S.general.v]||'עוד לא החלטת'],...(S.general.note?[['כללי',S.general.note]]:[])];
const sum=()=>{$('#list').innerHTML=words().map(([a,b])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('');$('#old').querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e.dataset.old===S.general.v));if(document.activeElement!==$('#all'))$('#all').value=S.general.note};
let db=null;const wait={},mine={},late={};
const send=async id=>{if(!db||wait[id])return void(late[id]=!!db);wait[id]=1;try{const {v,c,note}=S[id];await db.doc('picks/'+id).set({v,c,note,name:FAMS[id]?.n||'כללי',color:FAMS[id]?.c[c].n||'',at:new Date().toISOString()});$('#state').textContent='הבחירות שמורות. כשסיימת, כתוב לי בצ\'אט "סיימתי" ואקרא אותן מכאן.'}catch(e){$('#state').textContent='השמירה לא הצליחה כרגע. אפשר להעתיק את הבחירות ולהדביק לי בצ\'אט.'}wait[id]=0;if(late[id]){late[id]=0;send(id)}};
const keep=(id,slow)=>{mine[id]=1;try{localStorage.setItem('families',JSON.stringify(S))}catch{}sum();clearTimeout(keep[id]);keep[id]=setTimeout(()=>send(id),slow?900:0)};
$('#main').addEventListener('click',e=>{const b=e.target.closest('button'),id=b?.closest('section').id;if(!b||!S[id])return;if(b.dataset.c){S[id].c=+b.dataset.c;paint(id);again(id);keep(id)}else if(b.dataset.v){S[id].v=S[id].v===b.dataset.v?'':b.dataset.v;paint(id);keep(id)}});
$('#main').addEventListener('input',e=>{const id=e.target.id.replace('note-','');if(id!==e.target.id&&S[id]){S[id].note=e.target.value;keep(id,1)}});
$('#old').addEventListener('click',e=>{const v=e.target.dataset.old;if(v){S.general.v=S.general.v===v?'':v;keep('general')}});$('#all').addEventListener('input',e=>{S.general.note=e.target.value;keep('general',1)});
$('#copy').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(words().map(l=>l.join(': ')).join('\n'));e.target.textContent='הועתק'}catch{e.target.textContent='ההעתקה נחסמה'}setTimeout(()=>e.target.textContent='להעתיק את הבחירות',1800)});
/* the hour and the battery */
let minute=-1;const clock=()=>{const d=now(),m=d.getHours()*60+d.getMinutes();$('#atv').textContent=time(d);if(SET.at==null)$('#at').value=m;$('#now').setAttribute('aria-pressed',SET.at==null);if(m!==minute){minute=m;ids.forEach(id=>again(id,[0,3]))}};
$('#at').addEventListener('input',e=>{SET.at=+e.target.value;clock()});$('#now').addEventListener('click',()=>{SET.at=null;clock()});$('#bat').addEventListener('input',e=>{SET.bat=+e.target.value;$('#batv').textContent=SET.bat+'%';ids.forEach(id=>again(id,[2]))});setInterval(clock,5000);
ids.forEach(id=>{paint(id);again(id)});sum();clock();
const fonts=['800 20px Heebo','900 20px Heebo','700 20px Heebo','600 20px Fredoka','500 20px Fredoka','200 20px Outfit','300 20px Outfit','800 20px Outfit','500 20px Rubik','700 20px Rubik','900 20px Rubik'];
Promise.race([Promise.all(fonts.map(f=>document.fonts.load(f,'0א'))),new Promise(r=>setTimeout(r,5000))]).catch(()=>0).then(()=>{ready=1;go();document.fonts.ready.then(()=>0)});
document.fonts.addEventListener?.('loadingdone',()=>{if(ready)ids.forEach(id=>again(id))});
/* the choices are kept where Claude can read them */
(async()=>{try{db=await self.claude?.use?.('db')||null;if(!db)return;db.collection('picks').onSnapshot(q=>q.docs.forEach(d=>{const id=d.id,v=d.data();if(!S[id]||mine[id]||!v)return;const c=S[id].c;S[id]={v:String(v.v||''),c:Math.min(2,Math.max(0,+v.c||0)),note:String(v.note||'')};if(FAMS[id]){paint(id);if(c!==S[id].c)again(id)}sum()}),()=>0);Object.keys(mine).forEach(send)}catch(e){console.warn(e)}})();
}
