// A strip of paper folded along points, and figures folded out of one. widget/Strip.kt has the very same sums.
// Nodes: vs a strip: n legs of 'of' (a part of a leg too), through (px(k), py(k)) or through the points p moved to x, y and grown by z; b: how wide, loop: closed, sk: how slanted its ends are
// vn figures: t, x, y, z, al, w as in a text, m: how many times wider than they are. c: the colours the strip runs through, a: how much of it is seen
const STRIP={
 FIG:{0:[[0,0,1,0,1,2,0,2,'z']],1:[[.15,0,.72,0,.72,2]],2:[[0,0,1,0,1,1,0,1,0,2,1,2]],3:[[0,0,1,0,1,2,0,2],[.2,1,1,1]],4:[[0,0,0,1,1,1],[1,0,1,2]],5:[[1,0,0,0,0,1,1,1,1,2,0,2]],6:[[1,0,0,0,0,2,1,2,1,1,0,1]],7:[[0,0,1,0,1,2]],8:[[0,0,1,0,1,2,0,2,'z'],[0,1,1,1]],9:[[1,1,0,1,0,0,1,0,1,2,0,2]],'-':[[.1,1,.9,1]],'%':[[.08,2,.92,0]]},
 blend:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),
 run(c,t){const k=Math.min(1,Math.max(0,t))*(c.length-1),i=Math.floor(k);return this.blend(c[i],c[Math.min(c.length-1,i+1)],k-i)},
 // every leg is a piece by itself, cut on the crease, dark where it goes under. A leg: its four corners, the way of its colour, and three colours along it
 legs(P,b,loop,col,sk=.22){const n=P.length,m=loop?n:n-1,at=i=>P[(i+n)%n],un=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]},bend=(u,v)=>Math.max(-2.5,Math.min(2.5,Math.tan(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])/2))),h=b/2,o=[];
  for(let i=0;i<m;i++){const p=at(i),q=at(i+1),u=un(p,q),x=-u[1]*h,y=u[0]*h,from=loop||i>0,to=loop||i<m-1,f=from?bend(un(at(i-1),p),u)*h:0,t=to?bend(u,un(q,at(i+2)))*h:0,A=from?[f,-f]:[-h-sk*b,-h+sk*b],E=to?[-t,t]:[h-sk*b,h+sk*b],c=col(m>1?i/(m-1):0);
   o.push({q:[p[0]+x+u[0]*A[0],p[1]+y+u[1]*A[0],q[0]+x+u[0]*E[0],q[1]+y+u[1]*E[0],q[0]-x+u[0]*E[1],q[1]-y+u[1]*E[1],p[0]-x+u[0]*A[1],p[1]-y+u[1]*A[1]],g:[p[0]-u[0]*h,p[1]-u[1]*h,q[0]+u[0]*h,q[1]+u[1]*h],c:[this.blend(c,[0,0,0],from?.34:.04),c,this.blend(c,[255,255,255],.3)]})}return o},
 // a square on its corner, half of it folded over
 gem(x,y,r,c){const d=this.blend(c,[0,0,0],.25),l=this.blend(c,[255,255,255],.35),s=r*.5;return [{q:[x,y-r,x-r,y,x-s,y+s,x+s,y-s],g:[x-r,y,x,y],c:[d,c,c]},{q:[x+s,y-s,x+r,y,x,y+r,x-s,y+s],g:[x,y,x+r,y],c:[l,l,l]}]},
 // how wide each sign is, in heights of a line of letters
 wide:(ch,m=1)=>ch===':'?.124:ch==='°'?.2:ch===' '?.16:.2643*m+.1124,
 width(s,m=1){return [...s].reduce((v,ch)=>v+this.wide(ch,m)+.0472,-.0472)},
 figures(s,x,y,z,c,m=1){const W=.2643*m*z,H=.6076*z,B=.1124*z,all=this.width(s,m)*z,o=[];let X=x;const top=y-H/2;for(const ch of s){const w=this.wide(ch,m)*z,t0=(X-x)/all,tone=t=>this.run(c,t0+w/all*(.5+.5*Math.sin(t*5)));
   if(ch===':')for(const v of [.3,.7])o.push(...this.gem(X+w/2,top+H*v,B*.566,this.run(c,t0)));else if(ch==='°')o.push(...this.legs(Array.from({length:8},(_,i)=>[X+w/2+z*.088*Math.sin((i+.5)*Math.PI/4),top+z*.045-z*.088*Math.cos((i+.5)*Math.PI/4)]),z*.05,true,tone));
   else for(const l of [...this.FIG[ch]||[]].reverse()){const loop=l[l.length-1]==='z',P=[];for(let i=0;i+1<l.length;i+=2)P.push([X+B/2+l[i]*W,top+l[i+1]*H/2]);o.push(...this.legs(P,B,loop,tone))}
   if(ch==='%')o.push(...this.gem(X+w*.24,top+H*.13,B*.6,this.run(c,t0)),...this.gem(X+w*.76,top+H*.87,B*.6,this.run(c,t0)));X+=w+.0472*z}return o},
 rgb:h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),
 draw(L,a){const s=L.map(l=>{const i=uid(),c=l.c.map(c=>`rgb(${c.map(v=>Math.round(v)).join(' ')})`),q=l.q.map(F2),g=l.g.map(F2);return `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="${g[0]}" y1="${g[1]}" x2="${g[2]}" y2="${g[3]}"><stop offset="0" stop-color="${c[0]}"/><stop offset=".42" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><path d="M${q[0]} ${q[1]}L${q[2]} ${q[3]}L${q[4]} ${q[5]}L${q[6]} ${q[7]}Z" fill="url(#${i})" stroke="url(#${i})" stroke-width=".8" stroke-linejoin="round"/>`}).join('');return a<1?`<g opacity="${F2(a)}">${s}</g>`:s}
};
Object.assign(NODE,{
 vs(n,e={}){const v=(k,d=0)=>n[k]===undefined?d:ex(n[k],e),b=v('b'),x=v('x'),y=v('y'),z=v('z',1),of=n.p?n.loop?n.p.length:n.p.length-1:Math.round(v('of')),m=Math.min(of,Math.max(0,v('n',of))),at=k=>n.p?(q=>[x+q[0]*z,y+q[1]*z])(n.p[k%n.p.length]):[ex(n.px,{...e,k}),ex(n.py,{...e,k})],full=n.loop&&m>=of,P=[],i=Math.floor(m),f=m-i;
  if(full)for(let k=0;k<of;k++)P.push(at(k));else{for(let k=0;k<=i;k++)P.push(at(k));if(f>.05){const a=at(i),b=at(i+1);P.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}}
  if(P.length<2)return '';const c=n.c.map(STRIP.rgb);return STRIP.draw(STRIP.legs(P,b*z,full,t=>STRIP.run(c,t),v('sk',.22)),v('a',1))},
 vn(n,e={}){const s=says(n.t,n.he,e).trim();if(!s)return '';let z=ex(n.z,e);const m=n.m||1,all=STRIP.width(s,m),w=n.w===undefined?1e9:ex(n.w,e);z=Math.min(z,w/all);const x=ex(n.x,e)-(n.al==='c'?all*z/2:n.al==='e'?all*z:0),y=ex(n.y,e);
  if(MATTER.flat)return `<text x="${F2(x)}" y="${F2(y+z*.36)}" font-size="${F2(z)}" textLength="${F2(all*z)}" lengthAdjust="spacingAndGlyphs" direction="ltr" font-family="${HF.rubik5.ff}" font-weight="500" fill="${n.c[0]}">${s}</text>`;
  return STRIP.draw(STRIP.figures(s,x,y,z,n.c.map(STRIP.rgb),m),n.a===undefined?1:ex(n.a,e))}
});
