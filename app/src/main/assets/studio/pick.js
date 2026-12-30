// A long press on a card chooses it, and from then on every touch chooses another one or lets it go; the bar below deletes what was chosen, after a question.
// A page says where its cards are: PICK.wire(box, {sel, key, del}). sel: the cards that may be chosen, key: how one is called, del: gets the names of the chosen.
const PICK={at:null,l:[],
 // a finger that rests. The touch that follows on the same finger does nothing
 hold(box,sel,fn){let t=0,x=0,y=0,hush=false;const stop=()=>{clearTimeout(t);t=0};
  box.addEventListener('pointerdown',e=>{hush=false;stop();const b=e.target.closest(sel);if(!b||e.button)return;x=e.clientX;y=e.clientY;t=setTimeout(()=>{t=0;if(b.isConnected&&fn(b)!==false)hush=true},430)});
  box.addEventListener('pointermove',e=>{if(t&&Math.hypot(e.clientX-x,e.clientY-y)>9)stop()});for(const n of ['pointerup','pointercancel','scroll'])box.addEventListener(n,stop,{passive:true,capture:true});
  box.addEventListener('contextmenu',e=>e.preventDefault());box.addEventListener('click',e=>{if(hush){hush=false;e.stopImmediatePropagation();e.preventDefault()}},true)},
 wire(box,o){const me={box,...o};this.hold(box,o.sel,b=>{if(this.at)return false;this.at=me;this.l=[];S.pickd=1;save();NATIVE.tick('pop');document.body.dataset.pick='1';this.flip(b)});
  box.addEventListener('click',e=>{if(this.at!==me)return;e.stopPropagation();e.preventDefault();const b=e.target.closest(o.sel);if(b){NATIVE.tick();this.flip(b)}},true)},
 flip(b){const k=this.at.key(b),i=this.l.indexOf(k);if(i<0)this.l.push(k);else this.l.splice(i,1);if(this.l.length)this.draw();else this.off()},
 draw(){if(!this.at)return;this.at.box.querySelectorAll(this.at.sel).forEach(b=>{b.classList.add('can');b.setAttribute('aria-pressed',this.l.includes(this.at.key(b)))});$('pick-n').textContent=this.l.length===1?'נבחר אחד':'נבחרו '+this.l.length},
 off(){const a=this.at;if(!a)return;this.at=null;this.l=[];delete document.body.dataset.pick;a.box.querySelectorAll('.can').forEach(b=>{b.classList.remove('can');b.removeAttribute('aria-pressed')})}
};
IC.close='<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>';
$('pick-x').innerHTML=ic('close');$('pick-x').onclick=()=>{NATIVE.tick();PICK.off()};$('pick-go').innerHTML=ic('trash')+'<span>מחיקה</span>';$('pick-go').onclick=()=>{NATIVE.tick();PICK.at.del([...PICK.l])};
