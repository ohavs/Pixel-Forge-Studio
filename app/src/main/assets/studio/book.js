// What the person made and what they liked. Under "recent" every design stands once, with the versions that went to the watch
// inside it and at most one draft that did not.
// S.recent: [{d, name, on, draft:{k,face,th,t}|null, v:[{k,face,th,t,sent}]}], the last one touched first.
const BOOK={
 key:()=>'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),
 list:r=>r.draft?[r.draft,...r.v]:r.v,
 cur(r){const l=this.list(r);return l.find(v=>v.k===r.on)||l[0]},
 // an entry moves to the front whenever something happens to it
 at(d){let r=S.recent.find(r=>r.d===d);if(r)S.recent.splice(S.recent.indexOf(r),1);else r={d,name:BY[d].n,on:'',draft:null,v:[]};S.recent.unshift(r);return r},
 // a design nobody touched already has its picture in the app
 plain:f=>{const b=newFace(f.d);b.pal=f.pal;return sigOf(b)===sigOf(f)},
 async pic(f){return this.plain(f)?null:thumb(f,WATCH)},
 poster:v=>v.th||posterOf(v.face.d,v.face.pal),
 // back from the editor without sending: the draft, or the version it is the same as
 async edited(f){const j=sigOf(f),th=await this.pic(f),r=this.at(f.d),same=r.v.find(v=>sigOf(v.face)===j);if(same)r.on=same.k;else{r.draft={k:r.draft?r.draft.k:this.key(),face:f,th,t:Date.now()};r.on=r.draft.k}save();return !same},
 async sent(f){const j=sigOf(f),th=await this.pic(f),r=this.at(f.d),old=r.v.find(v=>sigOf(v.face)===j)||(r.draft&&sigOf(r.draft.face)===j?r.draft:null),v=old||{k:this.key(),face:f,th};if(v===r.draft)r.draft=null;else if(old)r.v.splice(r.v.indexOf(v),1);
  v.t=Date.now();v.sent=1;r.v.unshift(v);r.v.length=Math.min(r.v.length,16);r.on=v.k;save()},
 drop(r,v){const back={list:clone(S.recent),like:clone(S.like)};if(v===r.draft)r.draft=null;else r.v.splice(r.v.indexOf(v),1);r.on='';if(!this.list(r).length)S.recent.splice(S.recent.indexOf(r),1);save();return ()=>{S.recent=back.list;S.like=back.like;save()}},
 when(v){const d=new Date(v.t),z=t=>new Date(t).setHours(0,0,0,0),n=Math.round((z(Date.now())-z(v.t))/864e5),h=d.toLocaleTimeString('he-IL',{hour:'numeric',minute:'2-digit',hour12:!S.h24});return n<1?`היום ב־${h}`:n<2?`אתמול ב־${h}`:`ב־${d.getDate()}.${d.getMonth()+1}`},
 say(r){const v=this.cur(r);return v===r.draft?'טיוטה, עוד לא נשלחה':(v.sent?'נשלח ':'נשמר ')+this.when(v)},
 // the storage is full: the oldest version that has younger ones leaves first
 trim(){let w=null;for(const r of S.recent)if(r.v.length>1){const v=r.v[r.v.length-1];if(v.th&&(!w||v.t<w[1].t))w=[r,v]}if(!w){const m=S.wid.filter(m=>!m.on&&HALL.edits(m.face.d).length>1).sort((a,b)=>HALL.when(a)-HALL.when(b))[0];if(!m)return false;S.wid.splice(S.wid.indexOf(m),1);return true}w[0].v.pop();return true},
 /* ---- likes ---- */
 // a design as it comes is remembered by its key, an edited one as a copy of its own
 likeKey(it){if(it.rec){const v=this.cur(it.rec);return v.th?v.k:it.rec.d+'round'}return it.key},
 liked(it){const k=this.likeKey(it);return S.like[APP.tab].some(l=>l.k===k)},
 like(it){const L=S.like[APP.tab],k=this.likeKey(it),i=L.findIndex(l=>l.k===k);if(i>=0){const l=L.splice(i,1)[0];save();return ()=>{L.splice(i,0,l);save()}}
  if(it.rec&&k!==it.rec.d+'round'){const v=this.cur(it.rec);L.unshift({k,name:it.name,face:clone(v.face),th:v.th})}else L.unshift({k});save();return null},
 // designs saved before there were versions
 move(){if(!S.mine.length)return;for(const m of [...S.mine].reverse()){if(!BY[m.face.d])continue;const r=this.at(m.face.d);r.v.unshift({k:'v'+m.key,face:m.face,th:m.th,t:parseInt(m.key.slice(1),36)||Date.now()});r.on=''}S.mine=[];save()}
};
