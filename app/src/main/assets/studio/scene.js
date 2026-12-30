// A watch face made of a wallpaper: the same picture in a circle, and the same clock standing in it, behind what stands in front.
// Its name is scene~<the wallpaper>. Everything it is made of is in face.sc, so whoever draws it needs to know nothing about wallpapers:
// {u: [the picture, what stands in front of it], at: where that front lies on the picture, c: [middle, middle, width] of the circle in points of the picture,
//  sky: the three colours of a sky that is painted and not photographed, m: a matrix of colours, f: the font, l: how many lines, t: [x, y, height of the digits], z: the clock is before it all}
const WPIC=(()=>{
 const FT={geist6:fn('Geist',600),heebo9:fn('Heebo Nine',900),redhat7:fn('Red Hat Display',700),rubik9:fn('Rubik',900),saira7:fn('Saira Semi Condensed',700),bagel:fn('Bagel Fat One'),jost5:fn('Jost',500),outfit2:fn('Outfit Two',200),marcellus:fn('Marcellus'),abril:fn('Abril Fatface'),frank9:fn('Frank Ruhl Libre',900),doto:fn('Doto',900),monoton:fn('Monoton')};
 const NONE={u:['',''],at:[0,0,1,1],c:[800,900,1500],f:'geist6',l:1,t:[0,0,120]};
 // dark: on a watch at rest what stands in front is only its own outline, in black, and the picture is not there
 const lay=(sc,i,dark)=>{if(!sc.u[i])return '';const [x,y,D]=sc.c,k=450/D,[a,b,c,d]=i?sc.at:[0,0,1,1],id=uid(),W=1600*k,H=3120*k,m=dark?Array(15).fill(0).join(' ')+' 0 0 0 1 0':sc.m;
  return `${m?`<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix values="${m}"/></filter>`:''}<image href="${sc.u[i]}" x="${F2(a*W-x*k)}" y="${F2(b*H-y*k)}" width="${F2((c-a)*W)}" height="${F2((d-b)*H)}" preserveAspectRatio="none"${m?` filter="url(#${id})"`:''}/>`};
 const sky=sc=>{const [,y,D]=sc.c,k=450/D,[u,d]=lin([0,1,2].map(i=>sc.sky[i]),0,-y*k,0,(3120*.675-y)*k,'gradientUnits="userSpaceOnUse"');return d+disk(u)};
 const inside=s=>clipT(circ(F2(DR+1),'#000'),s);
 const time=(sc,c)=>{const f=FT[sc.f]||FT.geist6,[x,y,h]=sc.t;return sc.l===2?X('H',x,y-h*.565,f,h,c)+X('M',x,y+h*.565,f,h,c):X('H:M',x,y,f,h,c)};
 const art=id=>({id,get n(){const w=typeof WALL!=='undefined'&&WALL.by[id.slice(6)];return w?w.n:'הרקע שלך'},g:'art',own:1,flat:1,under:C=>((C.sc||{}).y??(lumOf(C.ink)>110?0:255))>140&&lumOf(C.ink)<150?'#eef1f5':'#0d1018',p:[P('','#0b1020','#ffffff','#ffd9a0','#9db7e0','#5d6b86')],
  x(C){const sc=C.sc||this.sc||NONE,front=bg(()=>inside(lay(sc,1,C.dk))),digits=dg(()=>time(sc,C.ink));return [bg(()=>disk(C.bg)+(C.dk?'':(sc.sky?sky(sc):'')+inside(lay(sc,0)))),...(sc.z?[front,digits]:[digits,front])]}});
 return {FT,art,is:id=>typeof id==='string'&&id.startsWith('scene~')}})();
