// The weather outside, inside the wallpaper: clouds and mist behind the clock, rain and snow before and behind it, snow that lies on the digits.
// wall/Air.kt draws the same on the phone, with the same sums. All lengths are in the points of the picture. It falls for a few seconds while somebody
// looks, slows down and rests: a wallpaper that moves all the time empties the battery.
const AIRS={ // cover: how much of the sky is cloud; grey: how far the sky of a painted one goes to grey; tint and sat: what it does to a picture; mist: how thick
 partly:{cover:.56,grey:.05,glow:.9,sat:1,tint:[1,1,1],mist:0},cloud:{cover:.78,grey:.6,glow:.2,sat:.74,tint:[.88,.91,.95],mist:.2},fog:{cover:.5,grey:.8,glow:.1,sat:.55,tint:[.92,.94,.96],mist:1},
 rain:{cover:.92,grey:.86,glow:0,sat:.66,tint:[.66,.73,.82],mist:.42,rain:1},storm:{cover:1,grey:.95,glow:0,sat:.58,tint:[.5,.57,.69],mist:.42,rain:1.4,bolt:1},snow:{cover:.86,grey:.8,glow:0,sat:.6,tint:[.9,.95,1.02],mist:.5,snow:1}};
const h2r=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),r2h=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join(''),rgbOf=c=>`rgb(${c.map(v=>Math.round(v)).join()})`;
const AIR={
 NAMES:[['cloud','מעונן'],['rain','גשם'],['storm','סערה'],['snow','שלג'],['fog','ערפל']],
 // t: seconds of the falling after s seconds of looking; it slows down from LIVE on, and stands after REST more
 LIVE:7,REST:3,time(s){const u=Math.max(0,Math.min(1,(s-this.LIVE)/this.REST));return Math.min(s,this.LIVE)+(u-u*u/2)*this.REST},calm(s){return Math.max(0,Math.min(1,(s-this.LIVE)/this.REST))},
 // what the light of the hour becomes under it
 grade(L,k){const q=AIRS[k];if(!q)return L;const S=L.sky.map(h2r),lum=c=>c[0]*.3+c[1]*.59+c[2]*.11,mid=lum(S[1]),dim=lum(q.tint)*.92+.08;
  return {...L,sky:S.map(c=>{const g=(lum(c)*.55+mid*.45)*dim;const n=1-Math.min(1,g/120);return r2h(c.map((v,i)=>v+(g*[.9-.14*n,.985,1.12+.3*n][i]+4*n-v)*q.grey))}),glow:L.glow*q.glow,tint:L.tint.map((v,i)=>v*q.tint[i]),sat:L.sat*q.sat,stars:L.stars*Math.max(0,1-q.cover*1.3)}},
 // the colours of its clouds, light and dark, and of its mist. y: how light the picture is behind the digits
 tones(L,sun,y,k){const q=AIRS[k],S=L.sky.map(h2r),w=a=>c=>c.map(v=>v+(255-v)*a);if(sun)return k==='partly'?{lite:w(.8)(S[2]),dark:S[1].map((v,i)=>v*.35+(S[2][i]*.7+255*.3)*.65),mist:S[2]}:{lite:w(.3)(S[2]),dark:S[0].map((v,i)=>(v*.45+S[1][i]*.55)*.86),mist:w(.12)(S[2])};
  const g=(46+190*y/255),t=L.tint,l=[.95,.975,1].map((v,i)=>Math.min(255,g*v*(.25+.75*t[i]/Math.max(...t))*(.35+.65*Math.max(...t)))),n=l.map((v,i)=>v*[.6,.64,.7][i]);return {lite:l,dark:n,mist:l.map(v=>v*.94)}},
 // digits that would be lost before these clouds go away from them, to the light or to the dark
 ink(c,L,y,k){const T=this.tones(L,0,y,k),b=[...T.lite.keys()].reduce((a,i)=>a+(T.lite[i]+T.dark[i])/2*[.3,.59,.11][i],0),y0=lumOf(c),to=b<150?'#f4f7ff':'#1c2534',want=b<150?b+92:b-92;return Math.abs(y0-b)>84?c:mix(c,to,Math.max(0,Math.min(1,(want-y0)/(lumOf(to)-y0))))},
 /* ---- noise: the same 64×64 numbers on the phone ---- */
 get grid(){if(this._g)return this._g;let r=11;return this._g=Float32Array.from({length:4096},()=>(r=r*16807%2147483647)/2147483647)},
 at(x,y){const g=this.grid,i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h),a=i&63,b=i+1&63,c=(j&63)*64,d=(j+1&63)*64;const p=g[c+a]+(g[c+b]-g[c+a])*u,q=g[d+a]+(g[d+b]-g[d+a])*u;return p+(q-p)*v},
 // clouds as they are seen from below: near and large above, small and close together at the horizon
 CW:240,CH:200,cover(cover,T,seed){const W=this.CW,H=this.CH,d=new Uint8ClampedArray(W*H*4),lo=.74-.62*cover,sm=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};let o=0;
  for(let j=0;j<H;j++){const v=j/(H-1),z=1/(1.16-v),A=2.1*z,w=z*3.4+seed,fine=[1,2,4,8,16].map((m,i)=>.5**i*Math.max(0,Math.min(1,W/(A*m)/3-.4))),all=1.9375,edge=1-sm(.66,.99,v);
   for(let i=0;i<W;i++){const u=(i/(W-1)-.5)*A+20;let f=0,g=0;for(let m=0,k=1;m<5;m++,k*=2){const n=fine[m];f+=n?n*this.at(u*k,w*k):0;f+=(.5**m-n)*.5;if(m<3)g+=.5**m*this.at(u*k,(w+.42)*k)}
    f/=all;const s=sm(lo,lo+.34,f),l=Math.max(0,Math.min(1,.5+(g/1.75-f)*2.6+(.5-s)*.5*(1-cover*.5)));for(let c=0;c<3;c++)d[o++]=T.dark[c]+(T.lite[c]-T.dark[c])*l;d[o++]=255*s*edge*(.9+.1*cover)}}
  return this.sheet(W,H,d)},
 // mist: long and low
 MW:160,MH:48,wisp(T,seed){const W=this.MW,H=this.MH,d=new Uint8ClampedArray(W*H*4);let o=0;for(let j=0;j<H;j++){const b=Math.sin(Math.PI*(j+.5)/H)**1.5;for(let i=0;i<W;i++){const x=i/W,e=Math.min(1,Math.min(x,1-x)*5);let f=0;for(let m=0,k=1;m<4;m++,k*=2)f+=.5**m*this.at(x*7*k+seed,j/H*2.6*k+seed);f=Math.max(0,Math.min(1,(f/1.875-.3)/.42));for(let c=0;c<3;c++)d[o++]=T.mist[c];d[o++]=255*f*b*e}}return this.sheet(W,H,d)},
 sheet(W,H,d){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(d,W,H),0,0);return c},
 // a drop on its way, thin above and full below, and a flake
 get drop(){return this._d||=(()=>{const W=9,H=64,d=new Uint8ClampedArray(W*H*4);let o=0;for(let j=0;j<H;j++){const y=(j+.5)/H,a=y**1.6*Math.min(1,(1-y)*9);for(let i=0;i<W;i++){const x=(i+.5)/W*2-1;d[o]=d[o+1]=d[o+2]=255;d[o+3]=255*a*Math.max(0,1-x*x)**1.5;o+=4}}return this.sheet(W,H,d)})()},
 get flake(){return this._f||=(()=>{const W=32,d=new Uint8ClampedArray(W*W*4);let o=0;for(let j=0;j<W;j++)for(let i=0;i<W;i++){const r=Math.hypot(i+.5-W/2,j+.5-W/2)/(W/2),v=Math.max(0,Math.min(1,(1-r)/.62));d[o]=d[o+1]=d[o+2]=255;d[o+3]=255*v*v*(3-2*v);o+=4}return this.sheet(W,W,d)})()},
 rand(seed){let r=seed;return ()=>(r=r*16807%2147483647)/2147483647},
 // what falls: far ones behind the landscape, near ones before everything. [where, when, how fast, how long, how wide, how strong]
 get drops(){return this._ds||=(n=>({far:Array.from({length:170},()=>[n()*2000-160,n(),1700+900*n(),110+90*n(),4.5+2.5*n(),.26+.3*n()]),near:Array.from({length:30},()=>[n()*2200-160,n(),3300+1500*n(),340+280*n(),9+7*n(),.12+.16*n()])}))(this.rand(21))},
 get flakes(){return this._fs||=(n=>({far:Array.from({length:150},()=>[n()*1700-50,n(),120+110*n(),5+7*n(),n()*6.28,.45+.5*n()]),near:Array.from({length:26},()=>[n()*1700-50,n(),260+170*n(),20+26*n(),n()*6.28,.35+.35*n()])}))(this.rand(33))},
 LEAN:.085,
 fall(c,l,t,far){const a=Math.atan(this.LEAN),H=WAH+900;for(const [x,p,v,len,w,o] of l){const y=((p+t*v/H)%1)*H-700;c.save();c.translate(x-y*this.LEAN,y);c.rotate(a);c.globalAlpha=o*far;c.drawImage(this.drop,-w/2,0,w,len);c.restore()}c.globalAlpha=1},
 drift(c,l,t,far){const H=WAH+120;for(const [x,p,v,r,s,o] of l){const y=((p+t*v/H)%1)*H-60;c.globalAlpha=o*far;c.drawImage(this.flake,x+Math.sin(t*.9+s)*r*1.6-r,y-r,r*2,r*2)}c.globalAlpha=1},
 /* ---- the digits ---- */
 // the upper edge of a line of digits, a number for every STEP points, or 0 where there is none
 STEP:4,tops(o,d){const F=WALL.fonts[o.f],g=WALL.glyphs(o,d),q=this.STEP;return g.t.map(r=>{const top=r.y-F.up*g.z/1000,h=g.h,W=Math.ceil(WAW/q),H=Math.ceil(h/q)+4,c=(this._p||=document.createElement('canvas'));c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.setTransform(1/q,0,0,1/q,0,2-top/q);x.font=`${g.z}px "Wall ${o.f}"`;[...r.s].forEach((s,i)=>x.fillText(s,r.x[i],r.y));const p=x.getImageData(0,0,W,H).data,e=new Float32Array(W);for(let i=0;i<W;i++)for(let j=0;j<H;j++)if(p[(j*W+i)*4+3]>120){e[i]=top+(j-2)*q;break}return {e,h}})},
 // the parts of it that are flat enough for something to lie there: [from, to]
 flats({e,h}){const l=[],q=this.STEP;let a=-1;for(let i=2;i<e.length-2;i++){const ok=e[i-2]&&e[i+2]&&e[i]&&Math.abs(e[i+2]-e[i-2])<q*4.4;if(ok&&a<0)a=i;if(!ok&&a>=0){if((i-a)*q>h*.09)l.push([a,i-1]);a=-1}}return l},
 // snow that lies there. grow: how much of it has come down
 caps(c,T,grow,tones){if(grow<=0)return;const q=this.STEP;for(const row of T)for(const [a,b] of this.flats(row)){const n=b-a+1,thick=i=>{const d=(Math.min(i,n-1-i)+.5)*q/(row.h*.17),k=Math.min(1,d);return row.h*.1*Math.min(1,Math.sqrt(n*q/(row.h*.45)))*Math.sqrt(k*(2-k))*(.6+.8*this.at((a+i)*q/70,3.5))*grow},low=i=>row.h*.012+row.h*.03*this.at((a+i)*q/34,9.5)*grow*Math.min(1,(Math.min(i,n-1-i)+.5)*q/(row.h*.06));
   const y=i=>{let s=0;for(let j=-3;j<=3;j++)s+=row.e[a+Math.max(0,Math.min(n-1,i+j))];return s/7};let top=1e9;c.lineCap='round';c.lineJoin='round';for(const [w,o] of [[.05,.1],[.03,.12],[.014,.14]]){c.strokeStyle=`rgba(38,58,96,${o*grow})`;c.lineWidth=row.h*w;c.beginPath();for(let i=1;i<n-1;i++)c[i>1?'lineTo':'moveTo']((a+i+.5)*q,y(i)+low(i));c.stroke()}c.beginPath();for(let i=0;i<n;i++){const v=y(i)-thick(i);top=Math.min(top,v);c[i?'lineTo':'moveTo']((a+i+.5)*q,v)}for(let i=n-1;i>=0;i--)c.lineTo((a+i+.5)*q,y(i)+low(i));c.closePath();const g=c.createLinearGradient(0,top,0,top+row.h*.15);g.addColorStop(0,rgbOf(tones[0]));g.addColorStop(.55,rgbOf(tones[0]));g.addColorStop(1,rgbOf(tones[1]));c.fillStyle=g;c.fill()}},
 // drops that meet the digits spring up again. The same places all the time, each with a beat of its own
 springs(c,T,t,far){const n=this.rand(57),q=this.STEP;for(const row of T)for(const [a,b] of this.flats(row)){const m=Math.max(1,Math.round((b-a)*q/46));for(let i=0;i<m;i++){const x=(a+(b-a)*(i+n())/m)*q,y=row.e[Math.min(row.e.length-1,Math.round(x/q))]||row.e[a],p=(n()+t*(1.5+n()*.9))%1,s=n()-.5;for(let j=0;j<3;j++){const v=(j-1)*34+s*24,up=40+18*((j*7+i)%3)/2,px=x+v*p,py=y-up*4*p*(1-p)*(j===1?1.25:.8),r=3.4-1.2*p;c.globalAlpha=far*.85*(1-p*p);c.drawImage(this.flake,px-r,py-r,r*2,r*2)}}}c.globalAlpha=1},
 // two short flashes, far behind the landscape
 bolt(t){let f=0;for(const b of [1.3,5.1]){const e=t-b;if(e>0&&e<.5)f=Math.max(f,e<.06?1:e<.13?.2:.75*(1-(e-.13)/.37))}return Math.max(0,f)},
 /* ---- one of them, ready to be drawn. hz: where its sky ends; feet: where its landscape begins ---- */
 make(k,{key,L,sun,y,hz,feet,seed,T}){const q=AIRS[k],C=this.tones(L,sun,y,k),{cloud,wisp}=this._k===key?this._w:(this._k=key,this._w={cloud:hz?this.cover(q.cover,C,seed):null,wisp:q.mist?this.wisp(C,seed):null}),rg=(c,a)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`,h=Math.max(...L.tint),white=[[255,255,255].map((v,i)=>Math.min(255,v*(.42+.58*L.tint[i]))),[214,226,243].map((v,i)=>Math.min(255,v*(.42+.58*L.tint[i])))],fall=.35+.65*Math.min(1,h);
  const fade=(c,a,b,col,p,r=0)=>{const g=c.createLinearGradient(0,a,0,b);g.addColorStop(0,rg(col,r));g.addColorStop(1,rg(col,p));c.fillStyle=g;c.fillRect(-60,a,WAW+120,b-a)};
  return {q,
   behind(c,t){if(cloud){if(!sun){const m=C.dark.map((v,i)=>v*.6+C.lite[i]*.4),p=.5*q.cover;fade(c,-30,hz*.55,m,p*.6,p);fade(c,hz*.55,hz,m,0,p*.6)}c.drawImage(cloud,-90-t*3,-30,WAW+240,hz+30)}const f=q.bolt?AIR.bolt(t):0;if(f){c.fillStyle=`rgba(214,226,255,${.5*f})`;c.fillRect(-60,-30,WAW+120,WAH+60)}if(q.mist){fade(c,feet-1100,feet,C.mist,.8*q.mist);c.fillStyle=rg(C.mist,.8*q.mist);c.fillRect(-60,feet,WAW+120,WAH-feet+30);c.globalAlpha=Math.min(1,.55+q.mist*.45);c.drawImage(wisp,-700+t*14,feet-620,2700,640);c.globalAlpha=1}if(q.rain)AIR.fall(c,AIR.drops.far,t,.8*fall*Math.min(1.25,q.rain));if(q.snow)AIR.drift(c,AIR.flakes.far,t,fall)},
   middle(c,t,grow,low,tall){if(q.snow)AIR.caps(c,T,grow,white);if(q.rain&&grow>0)AIR.springs(c,T,t,Math.min(1,grow*2)*fall);if(q.mist&&low){const p=.34*q.mist+.12*q.mist*q.mist;fade(c,low-tall*.72,low,C.mist,p);fade(c,low,low+420,C.mist,0,p);c.globalAlpha=.6*q.mist;c.drawImage(wisp,-300-t*11,low-tall*.5-60,2500,tall*.7+120);c.globalAlpha=1}},
   before(c,t,calm){if(q.mist>.9){fade(c,feet-200,feet+500,C.mist,.42);fade(c,feet+500,WAH,C.mist,.12,.42);c.globalAlpha=.7;c.drawImage(wisp,-800+t*20,feet-60,3000,760);c.globalAlpha=1}if(q.rain)AIR.fall(c,AIR.drops.near,t,(1-.55*calm)*fall*Math.min(1.25,q.rain));if(q.snow)AIR.drift(c,AIR.flakes.near,t,(1-.35*calm)*fall)}}},
 /* ---- in the studio: three sheets of glass between the layers ---- */
 // where there is a sky for clouds, where the landscape begins, and what is outside now. try: what a person wants to see
 try:'',get now(){return this.try||(BITS.now.sky||{}).s||''},
 kind(o){const w=WALL.by[o.id],k=this.now==='night'?'partly':this.now;return !o.air||!w.out||!AIRS[k]||k==='partly'&&!w.sun?'':k},
 lies(o){const w=WALL.by[o.id],f=w.sun?{at:CLIFF}:WALLF[WALL.key(o)];return {hz:w.out===2?0:w.hz||.6,feet:+(w.sun?.6:w.feet||f.g||Math.max(f.at[1],.5)).toFixed(4)}},
 over(o,L,k,d){const a=this.lies(o);return this.make(k,{key:[WALL.key(o),k,d.getHours(),L.sky,L.tint].join(),L,sun:WALL.by[o.id].sun,y:o.sky,hz:a.hz*WAH,feet:a.feet*WAH,seed:d.getHours()+3,T:o.clock?this.tops(o,d):[]})},
// what stands between the layers, from behind: 0 behind the clock, 1 on it, 2 before everything
 glass:i=>`<canvas class="wp-a a${i}"></canvas>`,
 // draws it: once for a picture that stands still, or falling. keep: something in the picture changed, and it goes on falling as it was
 mount(e,o,{d=new Date(),still,keep}={}){const l=[0,1,2].map(i=>e.querySelector('.a'+i)),k=this.kind(o),was=e._air;if(!l[0])return;const b=l[0].getBoundingClientRect(),z=Math.min(2,devicePixelRatio||1),W=Math.round(b.width*z),H=Math.round(b.height*z),run=e._air={k,t0:keep&&was&&was.k===k?was.t0:performance.now()};if(!W)return;
  if(!k){l.forEach(c=>{c.width=c.height=1});return}const ctx=l.map(c=>{if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);return x});
  const it=this.over(o,WALL.light(o,WALL.when(o,d),k),k,d),g=o.clock&&WALL.glyphs(o,d),low=g?g.top+g.all:0,tall=g?g.h:0,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,set=still??(calm?this.LIVE+this.REST:undefined);
  const frame=()=>{if(e._air!==run||!l[0].isConnected)return;const s=set??(performance.now()-run.t0)/1000,t=this.time(s),grow=set!==undefined?1:Math.max(0,Math.min(1,(s-.4)/3));
   ctx.forEach((c,i)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.setTransform(W/WAW,0,0,H/WAH,0,0);i===0?it.behind(c,t):i===1?it.middle(c,t,1-(1-grow)**2,low,tall):it.before(c,t,this.calm(s))});if(set===undefined&&s<this.LIVE+this.REST)requestAnimationFrame(frame)};frame()},
 // many changes in one frame, while a finger drags, are one
 again(e,o){e._soon=o;if(e._wait)return;e._wait=requestAnimationFrame(()=>{e._wait=0;if(e.isConnected)this.mount(e,e._soon,{keep:true})})},
 /* ---- the layers move with the hand: the same as wall/Tilt.kt. show: they swing once by themselves, to be seen ---- */
 x:0,y:0,lean(e,o,show){const run=this._lean={},l=c=>e.querySelectorAll(c),one=(WALLF[WALL.key(o)]||{}).one,put=(x,y)=>{const u=e.clientWidth/WAW,at=(n,X,Y,z='')=>n.forEach(q=>{q.style.transform=o.tilt?`translate(${(X*u).toFixed(2)}px,${(Y*u).toFixed(2)}px)${z}`:''});at(l('.wp-b'),x*24,-y*24,' scale(1.0167)');at(l('.a0'),x*24,-y*24);at(l('.wp-c,.a1'),x*40,-y*15.8);at(l('.wp-f'),x*(one?24:72),0);at(l('.a2'),x*72,y*24)};
  removeEventListener('deviceorientation',this._feel);put(0,0);if(!o.tilt||matchMedia('(prefers-reduced-motion:reduce)').matches)return;let to=null,rest=null,x=0,y=0,t0=performance.now(),last=t0;
  addEventListener('deviceorientation',this._feel=q=>{if(q.gamma===null)return;const g=Math.max(-80,Math.min(80,q.gamma)),b=q.beta;rest||=[g,b];if(Math.abs(b-rest[1])>60)rest=[g,b];to=[Math.tanh((g-rest[0])/14),Math.tanh((b-rest[1])/14)];rest[0]+=(g-rest[0])*.008;rest[1]+=(b-rest[1])*.008});
  const frame=n=>{if(this._lean!==run||!e.isConnected)return removeEventListener('deviceorientation',this._lean===run?this._feel:null);const s=(n-t0)/1000,dt=Math.min(.1,(n-last)/1000);last=n;let [X,Y]=to||[0,0];if(show&&s<2.6){const v=Math.sin(Math.PI*Math.min(1,s/2.6));X=Math.sin(s*4.4)*v;Y=Math.sin(s*3.1)*v*.7}const k=1-Math.exp(-dt/.09);x+=(X-x)*k;y+=(Y-y)*k;put(x,y);requestAnimationFrame(frame)};requestAnimationFrame(frame)},
 // both, on the picture in front
 live(e,o,show){const w=e&&e.querySelector('.walp');if(!w)return;this.mount(w,o);this.lean(w,o,show)},
 /* ---- in the editor ---- */
 SAYS:{sun:'בהיר',moon:'בהיר',partly:'מעונן חלקית',night:'מעונן חלקית',cloud:'מעונן',rain:'גשם',storm:'סערה',snow:'שלג',fog:'ערפל'},
 pane(o,w){const real=(BITS.now.sky||{}).s,mine=real&&this.SAYS[real],tog=(k,n,s)=>`<button class="tog" data-flip="${k}" data-new="s:air" ${press(o[k])}><span>${n}<small>${s}</small></span><i></i></button>`;
  return (w.out?tog('air','מזג האוויר שבחוץ','גשם, שלג, ערפל ועננים בתוך התמונה'):'')+(w.out&&o.air?`<div class="chips">${[['',mine?'עכשיו: '+mine:'עכשיו'],...this.NAMES].map(([k,n])=>`<button data-air="${k}" ${press(this.try===k)}>${n}</button>`).join('')}</div>${real?'<p class="hint">כאן רואים איך זה ייראה. על הטלפון תמיד יהיה מה שבחוץ, וביום בהיר התמונה כמו שהיא</p>':`<button class="tog go" id="wa-sky"><span>להביא את מזג האוויר<small>הטלפון ישאל פעם אחת אם Rega רשאית לדעת בערך איפה אתם</small></span>${ic('back')}</button>`}`:'')+tog('tilt','זז עם הטלפון','השעון והנוף זזים זה מול זה')},
 // turned on: what is outside is asked for, and when that is nothing to see, rain shows what it does
 async turn(on){if(!on){this.try='';return}if(!this.now||!this.kind(WV.o))this.try='rain';if(!BITS.now.sky){await BITS.ask();if(BITS.now.sky)this.told();else await this.ask()}},
 told(){if(WV.on&&WV.ed&&WV.tab==='pic'){WV.draw();WV.pane(true)}},
 async ask(){await BITS.air();await BITS.ask();this.told()},
 pick(k){this.try=k;WV.draw();WV.pane(true)}
};
