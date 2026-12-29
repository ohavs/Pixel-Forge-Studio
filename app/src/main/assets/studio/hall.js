// The widgets of the phone: one long page that shows many at once, by what they are about. A touch brings one to the front, in the
// phone, with its shapes side by side. First of all stand the ones that are on the home screen now; a change to them goes there at once.
// By what a widget shows. A clock that shows only the time stands with the clocks, by its look.
const HALLS=[['weather',['w-sky','w-pwx','w-cwx','w-dwx','w-swx','w-dhr','w-week','w-baro']],['cal',['w-month','w-pnum','w-cmon','w-headline','w-dmon','w-sdate','w-pweek','w-folio','w-year','w-cyear']],['next',['w-next','w-pnext','w-snext','w-cnext','w-dnext','w-alarm']],['sky',['w-earth','w-dmoon','w-light','w-psun','w-csun','w-luna']],['power',['w-cdev','w-pbat','w-sbat','w-dbat','w-cbat','w-meter']],['pics',['w-cpho','w-phcut','w-phol','w-phben','w-phcov','w-phpri','w-phdot']],['folds',['w-sfold','w-cfold','w-pfold','w-dfold']],['people',['w-cppl','w-sppl','w-cone','w-pppl','w-sone','w-dppl']],['keys',['w-ckey','w-skey','w-cfind','w-pkey','w-sfind','w-dkey']],['lists',['w-slist','w-clist','w-plist','w-pnote','w-cnote','w-snote']],['habits',['w-shab','w-chab','w-dhab','w-scnt','w-pcnt','w-ccnt','w-dcnt']],['song',['w-mful','w-mglo','w-mvin','w-cmus','w-smus','w-pmus','w-dmus']],['nowx',['w-ctw','w-ptw','w-stw','w-dtw']],['world',['w-dmap','w-czone','w-szone','w-cspan','w-pzone','w-pfar']]],
 CLOCKS=[['art','cart',['w-sclock','w-pclk','w-nixie']],['quiet','cquiet',['w-cday','w-dclk']],['hand','chand'],['word','cword'],['info','cinfo']];
// shapes that stand by themselves have no card under them
const bareOf=it=>{const a=it.a||it.mine&&BY[it.mine.face.d];return a&&a.bare?' bare':''};
const HALL={rows:[],row:-1,on:false,one:null,tops:[],
 shapesOf:a=>a.g==='home'?a.shapes:a.g==='info'?['round']:a.g==='hand'?['round','square']:['wide','square','round'],
 own:m=>({key:m.key,sec:'mine',mine:m,name:m.name,get sub(){return m.on?'במסך הבית':'עוד לא במסך הבית'},shape:m.shape,canvas:SHAPES3[m.shape],get face(){return m.face},poster:()=>m.th}),
 cats(){const by=[],put=(k,l)=>l.length&&by.push(catOf(k,l)),of=(a,sec)=>APP.make(a,this.shapesOf(a)[0],sec);put('mine',S.wid.map(this.own));
  put('liked',S.like.widget.map(l=>{const m=l.k.match(/^(.+?)(round|square|wide|strip|mini|tall|big)$/);return m&&BY[m[1]]&&APP.make(BY[m[1]],m[2],'liked')}).filter(Boolean));for(const [k,l] of HALLS)put(k,l.map(id=>of(BY[id],k)));for(const [g1,k,more=[]] of CLOCKS)put(k,[...ALL.filter(a=>a.g===g1),...more.map(i=>BY[i])].map(a=>of(a,k)));return by},
 // a home screen has a rhythm: a wide one across, then a wide one beside a small one, then the other way round
 lay(c){if(c.k!=='mine'&&c.k!=='liked'){const thin=c.items.filter(it=>it.a&&it.a.look==='strip');if(thin.length)return this.strips(this.lay({...c,items:c.items.filter(it=>!thin.includes(it))}),thin)}
  const l=[...c.items],out=[],look=it=>c.k!=='liked'&&it.a&&it.a.look,W=it=>look(it)?look(it)==='wide':it.a&&!it.mine&&c.k!=='liked'?this.shapesOf(it.a).includes('wide'):it.shape==='wide',S1=it=>look(it)&&look(it)!=='wide'?look(it):it.shape==='wide'?'square':it.shape,small=it=>!it.a||this.shapesOf(it.a).some(s=>s!=='wide'), // one that is only wide takes a wide place first
   put=(it,sh,n)=>out.push([it,sh,n]);if(c.k==='mine'||c.k==='liked'){l.forEach(it=>put(it,it.shape,['wide','strip','big'].includes(it.shape)?4:2));return out}
  const take=wide=>{const i=l.findIndex(it=>W(it)===wide),j=i<0?0:i;return l.splice(j,1)[0]};if(l.some(W))put(take(true),'wide',6);else for(const it of l.splice(0,2))put(it,it.shape,3);
  for(let i=0;l.length;i++){if(l.length===1&&W(l[0])){put(l.pop(),'wide',6);break}const w=l.some(it=>!small(it))?l.findIndex(it=>!small(it)):l.findIndex(W);if(w>=0&&l.length>1&&i%3<2){const a=l.splice(w,1)[0],n=l.findIndex(it=>!W(it)),k=n<0?l.findIndex(small):n;if(k<0){put(a,'wide',6);continue}const b=l.splice(k,1)[0];i%3?(put(b,S1(b),2),put(a,'wide',4)):(put(a,'wide',4),put(b,S1(b),2))}else{const s=l.filter(small).slice(0,3),n=l.length===2&&s.length===2?3:2;if(!s.length||l.length===1&&l[0].a&&this.shapesOf(l[0].a).includes('wide')){put(l.shift(),'wide',6);continue}for(const it of s){l.splice(l.indexOf(it),1);put(it,S1(it),n)}}}return out},
 // the flat ones go right across, between the rows
 strips(l,thin){const out=[];let n=0;for(const x of l){out.push(x);n+=x[2];if(n%6===0&&thin.length)out.push([thin.shift(),'strip',6])}return [...out,...thin.map(it=>[it,'strip',6])]},
 pic(it,sh){return it.a?posterOf(it.a.id,it.pal,sh==='round'&&(it.a.g==='info'||it.a.g==='hand')?'phone':sh):it.poster()},
 build(){this.rows=this.cats();const h=$('hall'),y=h.scrollTop;h.innerHTML=this.rows.map(c=>`<section data-k="${c.k}"><h2>${esc(c.n)}</h2><div class="hg${c.k==='mine'?' own':''}">${this.lay(c).map(([it,sh,n])=>`<button class="ht ${sh}${bareOf(it)}" style="--n:${n}" data-h="${esc(it.key)}" data-id="${it.id||''}" data-sh="${sh}" data-new="${FRESH.of(it)}" aria-label="${esc(it.name)}"><img loading="lazy" decoding="async" alt="" src="${this.pic(it,sh)}">${c.k==='mine'?`<span${it.mine.on?' class="on"':''}>${esc(it.name)}</span>`:''}</button>`).join('')}</div></section>`).join('');h.scrollTop=y;this.measure();FRESH.watch(h)},
 measure(){const h=$('hall');this.tops=[...h.children].map(s=>s.offsetTop);this.head(true)},
 // the title at the top takes the name of the category once its own headline has gone under it
 head(quiet){const y=$('hall').scrollTop+this.pad+20;let r=-1;this.tops.forEach((t,i)=>{if(t<=y)r=i});if(!quiet&&r===this.row)return;const d=r>this.row?1:-1;this.row=r;if(this.on)APP.head(r<0?{n:'ווידג׳טים'}:this.rows[r],quiet?0:d);NAV.mark()},
 get pad(){return parseFloat(getComputedStyle($('hall')).paddingTop)-52},
 show(k){this.one=null;this.state(true);this.build();if(k)this.go(k);this.sync()},
 state(on){this.on=on;document.body.dataset.hall=on?1:0},
 go(k){const i=typeof k==='number'?k:this.rows.findIndex(c=>c.k===k);if(i<0)return;if(this.one)this.close(true);const h=$('hall'),d=i>this.row?1:-1;h.scrollTop=this.tops[i]-this.pad+2;this.head();h.animate([{opacity:.2,transform:`translateY(${d*34}px)`},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})},
 /* ---- one of them, in the phone ---- */
 open(items,i,el){const c=this.rows[Math.max(0,this.row)]||{},sec=items[i].sec,from=this.rows.find(r=>r.k===sec)||c;this.one={el,y:$('hall').scrollTop};this.state(false);DECK.load([{...from,k:'one:'+items[i].key,items}],0,i);if(el)this.fly(el,1)},
 design(id,shape,el,sec){const a=BY[id],l=this.shapesOf(a);if(!sec){const c=this.rows.find(c=>c.k!=='liked'&&c.k!=='mine'&&c.items.some(x=>x.id===id));sec=c&&c.k}this.open(l.map(s=>APP.make(a,s,sec)),Math.max(0,l.indexOf(shape)),el)},
 mine(key,el){const m=S.wid.find(m=>m.key===key);if(m)this.open([this.own(m)],0,el);return !!m},
 // the picture itself travels between its place on the page and the phone
 fly(el,dir){const im=el.querySelector('img'),a=im.getBoundingClientRect(),n=DECK.nodes.get(DECK.key(0,DECK.to)),b=n&&n.getBoundingClientRect();if(!b||!a.width||a.bottom<0||a.top>innerHeight)return;const f=im.cloneNode(),big={left:b.left+b.width/2,top:b.top+b.height/2,w:b.width},small={left:a.left+a.width/2,top:a.top+a.height/2,w:a.width},[p,q]=dir>0?[small,big]:[big,small],at=r=>`translate(${r.left-big.left}px,${r.top-big.top}px) scale(${r.w/big.w})`;
  f.loading='eager';f.className='flyer';f.style.cssText=`left:${big.left-big.w/2}px;top:${big.top-b.height/2}px;width:${b.width}px;height:${b.height}px`;document.body.append(f);const h=$('hold');el.style.visibility='hidden';if(dir>0)h.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:430});
  f.animate([{transform:at(p)},{transform:at(q)}],{duration:400,easing:'cubic-bezier(.22,1.05,.36,1)'}).onfinish=()=>{el.style.visibility='';f.remove()}},
 close(quick){const o=this.one;if(!o)return;const it=APP.cur;this.one=null;DECK.unlive();this.build();this.state(true);$('hall').scrollTop=o.y;this.row=-2;this.head(true);const el=!quick&&it&&[...$('hall').querySelectorAll(`[data-h="${CSS.escape(it.key)}"],[data-id="${it.id||'-'}"]`)].map(e=>[e,e.getBoundingClientRect()]).filter(([,r])=>r.bottom>90&&r.top<innerHeight-90).map(x=>x[0])[0];if(el)this.fly(el,-1)},
 shapes(){const l=DECK.items,e=$('shapes');e.hidden=l.length<2;if(l.length>1)e.innerHTML=l.map((x,i)=>`<button data-shape="${i}" ${press(i===Math.round(DECK.pos))}>${SHAPEN[x.shape]}</button>`).join('')},
 /* ---- what is really on the home screen ---- */
 // one at a time: two that look at once would both find a new widget and list it twice
 sync(){return this.last=(this.last||Promise.resolve()).then(()=>this.look()).catch(e=>fault('widgets',e))},
 async look(){const r=await NATIVE.call('widgets').catch(()=>null);if(!r||!r.list)return;let ch=false;const on=new Map(r.list.map(x=>[x.key,x.meta]));
  for(const [key,meta] of on){let m=S.wid.find(m=>m.key===key);if(!m&&meta&&BY[meta.face.d]){m={key,name:meta.name,shape:meta.shape,face:meta.face,th:await thumb(meta.face,SHAPES3[meta.shape])};S.wid.unshift(m);ch=true}if(m&&!m.on){m.on=1;ch=true}}
  // what was written on the home screen comes back here, also into the editor that is open on it
  for(const m of S.wid){const x=on.get(m.key),q=x&&x.face&&x.face.page,newer=f=>q&&q.v>((f.page||{}).v||0);if(!newer(m.face))continue;m.face.page=q;m.th=await thumb(m.face,SHAPES3[m.shape]);ch=true;if(ED.on&&ED.item.mine===m&&newer(ED.face)){ED.face.page=clone(q);ED.commit();ED.apply();ED.pane(true)}}
  for(const m of [...S.wid])if(m.on&&!on.has(m.key)){S.wid.splice(S.wid.indexOf(m),1);ch=true}
  if(!ch)return;save();if(this.on)this.build();else if(this.one&&!ED.on&&APP.cur&&APP.cur.mine){if(!S.wid.includes(APP.cur.mine))this.close();else APP.dots(APP.cur)}}};
{const h=$('hall');let t=0;h.addEventListener('scroll',()=>{if(!t)t=requestAnimationFrame(()=>{t=0;if(HALL.on)HALL.head()})},{passive:true});
 h.onclick=e=>{const b=e.target.closest('.ht');if(!b)return;NATIVE.tick('pop');if(!b.dataset.id)HALL.mine(b.dataset.h,b);else HALL.design(b.dataset.id,b.dataset.sh,b,b.closest('section').dataset.k)};
 $('shapes').onclick=e=>{const b=e.target.closest('button');if(b){NATIVE.tick();DECK.aim(+b.dataset.shape)}};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&APP.tab==='widget')HALL.sync()})}
