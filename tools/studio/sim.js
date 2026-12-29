// Draws an exported node tree the way the watch would, at one moment, to compare it with the preview.
// o: {h,m,s, amb, wake: 0..1 while leaving always-on (null = awake), w: thousandths of a second since the wake, for what the watch moves by itself}
const SIM=async(e,o)=>{const im={};await Promise.all(e.images.map(async x=>{im[x.n]=await createImageBitmap(new Blob([x.b],{type:'image/webp'}))}));
 const {h,m,s}=o,A={H:(h%12)*30+m/2,M:m*6+s/10,S:s*6,R:-6*m,D:(h+m/60)*15,d:-(h+m/60)*15,Q:(m%30+s/60)*12,N:TODAY.m*30,T:TODAY.d*360/31,W:TODAY.w*360/7,B:DATA.battery.v*1.2-60,P:126-DATA.battery.v*.72,G:TODAY.d*6-96,K:(h+m/60)*15+180,X:0,Y:0,Z:0},turn=w=>{if(w in A)return A[w];if(w[1]==='@')return luxTurn(w);const r=+w.slice(1);return w[0]==='g'?r*(m*60+s):r*Math.sin(s*Math.PI)},K={h1:h/10|0,h2:h%10,m1:m/10|0,m2:m%10,h12:h%12||12,h0:h%12,hh:h,mm:m,dow:TODAY.w,dom:TODAY.d,mon:TODAY.m,leap:TODAY.leap,night:TODAY.night,moon:TODAY.moon,wx:1};
 const val=k=>k.startsWith('ang:')?(([,w,n])=>Math.floor((((turn(w)%360)+360)%360+180/n)/(360/n))%n)(k.split(':')):k.startsWith('pct:')?(([,d,n])=>Math.round((d==='slot'?.5:pc(d))*n))(k.split(':')):K[k];const ang=k=>k?k[0]==='-'?-A[k[1]]:turn(k):0;
 const slide=dx=>(dx||[]).reduce((t,[k,w])=>t+w[val(k)],0);
 const mk=(w,hh)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,hh);return c};
 const list=(x,l)=>{for(const n of l)draw(x,n)};
 const draw=(x,n)=>{if(n.when)return;if(n.vis==='act'&&o.amb||n.vis==='amb'&&!o.amb)return;if(!n.gy&&(n.a0===0&&!o.amb||o.amb&&(n.vr||[]).some(v=>v.t==='alpha'&&v.to===0)))return;x.save();x.globalCompositeOperation={DST_OUT:'destination-out',MULTIPLY:'multiply',SCREEN:'screen'}[n.blend]||'source-over';
  if(n.gy&&n.gy.alpha){const [a,b,q]=n.gy.alpha;x.globalAlpha=Math.max(0,Math.min(1,(q*(o.tl||0)-a)/(b-a)))}
  // what glides is drawn straight on the sheet: nothing that leaves its group is cut
  if(n.gl){const g=n.gl,w=o.w??1e9,v=k=>g.w&&g.w[k]&&w<g.ms?GLIDE.at(g.w[k],w):GLIDE.REST[k],X=n.x+slide(n.dx),px=(g.px||0)*n.w,py=(g.py||0)*n.h;if(g.gate&&(g.gate==='way')!==w<g.ms){x.restore();return}
   x.globalAlpha*=Math.max(0,Math.min(1,v('o')));x.translate(X+px+v('x'),n.y+py+v('y'));x.rotate(v('r')*Math.PI/180);x.scale(v('sx'),v('sy'));x.translate(-px,-py);if(n.k==='img')x.drawImage(im[n.r],0,0,n.w,n.h);else list(x,n.kids);x.restore();return}
  if(n.k==='g'&&n.kids.some(k=>k.gl)){x.translate(n.x+slide(n.dx),n.y);list(x,n.kids);x.restore();return}
  if(n.k==='img'||n.k==='an'&&n.rest==='first')x.drawImage(im[n.r],n.x+slide(n.dx),n.y,n.w,n.h);
  else if(n.k==='sw'){const c=n.cases.find(([v])=>String(v)===String(val(n.key)));c&&list(x,c[1])}
  else if(n.k==='if')list(x,n.in.includes(val(n.key))?n.kids:n.other);
  else if(n.k==='g'){const c=mk(n.w,n.h);list(c.getContext('2d'),n.kids);let X=n.x+slide(n.dx),Y=n.y,a=ang(n.rot),sc=1;if(o.amb&&n.vr)for(const v of n.vr){if(v.t==='x')X+=v.by;if(v.t==='y')Y+=v.by;if(v.t==='angle')a+=v.by;if(v.t==='scaleX')sc=v.to}
   if(n.sun){const t=((h+m/60+18)%12)/12;X+=n.sun*(300*t-150);Y-=n.sun*(40+110*Math.sin(Math.PI*t))}x.translate(X+n.w/2,Y+n.h/2);x.rotate(a*Math.PI/180);x.scale(sc,sc);x.drawImage(c,-n.w/2,-n.h/2)}
  else if(n.k==='disc'){x.fillStyle=n.c;x.beginPath();x.arc(n.x,n.y,n.r,0,7);x.fill()}
  else if(n.k==='fan'){const sp=((A.M-A.H+720)%360);for(let i=0;i<n.n;i++){x.fillStyle=mix(n.a,n.b,i/(n.n-1));x.beginPath();x.moveTo(n.x,n.y);const a=q=>(A.H+sp*q-90)*Math.PI/180;x.arc(n.x,n.y,n.r,a(i/n.n),a(Math.min(1,(i+1.6)/n.n)));x.fill()}}
  else if(n.k==='tx'){x.fillStyle=n.c.length===9?'#'+n.c.slice(3)+n.c.slice(1,3):n.c;x.font=`${n.z}px ${n.fam}`;x.letterSpacing=(n.ls||0)*n.z+'px';x.textBaseline='alphabetic';x.textAlign=n.al==='START'?'left':n.al==='END'?'right':'center';const q=x.measureText('8'),t=tokText(n.key),X=n.al==='START'?n.x:n.al==='END'?n.x+n.w:n.x+n.w/2;x.fillText(t,X,n.y+n.h/2+(q.actualBoundingBoxAscent-q.actualBoundingBoxDescent)/2,n.w)}

  else if(n.k==='sr'){const q=PLACE.today(n.at),c=mk(e.w,e.h),y=c.getContext('2d'),arc=(col,a,b)=>{y.strokeStyle=col;y.lineWidth=n.w;y.beginPath();y.arc(n.x,n.y,n.r,(a-90)*Math.PI/180,(b-90)*Math.PI/180);y.stroke()},day=(col,g)=>arc(col,(q.noon-q.half-g)*15+180,(q.noon+q.half+g)*15+180);if(n.c.length>1){arc(n.c[0],0,360);n.c.slice(1).forEach((col,i,l)=>day(col,i<l.length-1?SUNG[i]:0));x.globalCompositeOperation='multiply'}else day(n.c[0],0);x.drawImage(c,0,0)}
  else if(n.k==='slot'){const c=mk(n.w,n.h);list(c.getContext('2d'),n.kids);x.drawImage(c,n.x,n.y)}
  else if(n.k==='dim'&&o.amb){x.globalAlpha=n.a;x.fillRect(0,0,450,450)}x.restore()};
 for(const f of new Set(Object.values(EXPORT.TTF).flat())){if(![...document.fonts].some(q=>q.family===f)){const F=new FontFace(f,`url(ttf/${f}.ttf)`);await F.load();document.fonts.add(F)}}
 const c=mk(e.w,e.h),x=c.getContext('2d');x.beginPath();x.arc(225,225,225,0,7);x.clip();x.fillStyle=o.amb?e.amb:e.back;x.fillRect(0,0,e.w,e.h);list(x,e.nodes);return c};
