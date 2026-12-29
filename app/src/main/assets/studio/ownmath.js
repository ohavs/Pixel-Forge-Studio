// A picture of the person's own: where the clock belongs in it. Made of two small maps, both w×h: z, how near everything is (0 the furthest, 255 the
// nearest, already drawn to the edges of the picture), and y, how light it is. The phone makes the map (cpp/own.h), and cuts the picture at the height chosen here.
const OWNM={
 // the heights at which a picture falls into things by itself: where the cut runs between something near and something far, and not across a wall or a floor.
 // Each: {c: the height, q: how clean the cut is 0–1, n: how much of the picture stands in front}
 quality({z,w,h}){const N=64,good=new Float32Array(N),all=new Float32Array(N),R=3,bin=v=>v*N/256;
  const pair=(a,b)=>{if(a>b)[a,b]=[b,a];const lo=Math.ceil(bin(a)),hi=Math.min(N-1,Math.floor(bin(b)));for(let k=lo;k<=hi;k++){const v=k*256/N,m=Math.min(v-a,b-v);all[k]++;if(b-a>9)good[k]+=Math.min(1,m/13)}};
  for(let y=(h*.05)|0;y<h*.92-R;y++)for(let x=0;x<w-R;x++){const i=y*w+x;pair(z[i],z[i+R]);pair(z[i],z[i+R*w])}
  return [...good].map((g,k)=>all[k]>w*.12*R?g/all[k]:0)},
 // how clean a cut at one height is, 0–1
 clean(M,c){return c>254?1:this.quality(M)[Math.round(c/4)]||0},
 cuts(M){const {z,w,h}=M,N=64,q=this.quality(M),bin=v=>v*N/256,o=[],n=new Float32Array(N+1);for(let i=0;i<w*h;i++)n[bin(z[i])|0]++;for(let k=N-1;k>=0;k--)n[k]+=n[k+1];
  for(let k=2;k<N-2;k++){const share=n[k]/(w*h);if(share<.015||share>.97||q[k]<.12)continue;let top=true;for(let d=-3;d<=3;d++)if(q[k+d]>q[k]||(q[k+d]===q[k]&&d<0))top=false;if(top)o.push({c:k*4,q:+q[k].toFixed(3),n:+share.toFixed(3)})}
  // two heights with nearly the same things in front are one
  const s=[];for(const a of o.sort((a,b)=>b.q-a.q))if(!s.some(b=>Math.abs(b.n-a.n)<.02))s.push(a);return s.slice(0,6).sort((a,b)=>b.c-a.c)},
 // tables of sums, so that any square of the picture is counted at once
 sums(w,h,f){const s=new Float64Array((w+1)*(h+1));for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=f(y*w+x);s[(y+1)*(w+1)+x+1]=s[y*(w+1)+x+1]+r}}return (x0,y0,x1,y1)=>{x0=Math.max(0,Math.min(w,Math.round(x0)));x1=Math.max(x0,Math.min(w,Math.round(x1)));y0=Math.max(0,Math.min(h,Math.round(y0)));y1=Math.max(y0,Math.min(h,Math.round(y1)));const W=w+1;return s[y1*W+x1]-s[y0*W+x1]-s[y1*W+x0]+s[y0*W+x0]}},
 // the four digits of a clock as squares, in parts of the picture
 boxes(o){const F=WALL.fonts[o.f],z=WALL.size(F,o.s,o.l),d=F.w[0]*z/1000/WAW,t=F.tall*z/1000/WAH,c=F.w[':']*z/1000/WAW,cx=((WAW-WAS)/2+o.x*WAS)/WAW,top=o.y-WALL.high(F,z,o.l)/2/WAH,g=t*.13;return o.l===2?[[cx-d,top],[cx,top],[cx-d,top+t+g],[cx,top+t+g]].map(([x,y])=>[x,y,x+d,y+t]):[[cx-d*2-c/2,top],[cx-d-c/2,top],[cx+c/2,top],[cx+d+c/2,top]].map(([x,y])=>[x,y,x+d,y+t])},
 // how good a clock is at one place: behind something, easy to read, before nothing that is worth seeing, and hidden only by true edges
 score(o,T){const B=this.boxes(o),{w,h}=T;if(B[0][0]<.075||B[1][2]>.925&&o.l===2||B[3][2]>.925||B[0][1]<.074||B[3][3]>.8)return null;const at=B.map(([a,b,c,d])=>[a*w,b*h,c*w,d*h]);let hid=0,area=0,p=0,bad=0,good=0,cov=0,y=0,yy=0,free=0;
  for(const [a,b,c,d] of at){const n=Math.max(1,(Math.round(c)-Math.round(a))*(Math.round(d)-Math.round(b))),H=d-b,f=T.F(a,b,c,d),t=T.F(a,b,c,b+H*.5);hid+=f;area+=n;p-=Math.max(0,f/n-.44)*7+t/n*2.6;bad+=T.bad(a,b,c,d);good+=T.good(a,b,c,d);cov+=T.cov(a,b,c,d);y+=T.y(a,b,c,d);yy+=T.yy(a,b,c,d);free+=n-f}
  const share=hid/area,m=y/Math.max(1,free),sd=Math.sqrt(Math.max(0,yy/Math.max(1,free)-m*m)),line=(bad+good)/Math.sqrt(area),mid=(B[0][1]+B[3][3])/2;
  p-=Math.abs(share-.2)*2.2+cov/area*2.6+sd/255*1.6+Math.abs(o.x-.5)*.8+Math.max(0,mid-(T.c>254?.2:.42))*(T.c>254?.9:1.6);p+=(o.l===2?o.s*1.35:o.s)*.9;if(bad+good>0)p-=bad/(bad+good)*1.8*Math.min(1,line);if(share<.03)p-=.62;return {p,share,sky:Math.round(m),sd:Math.round(sd)}},
 LAY:[['anton',.86,1],['geist6',.86,1],['unbounded9',.84,1],['anton',.74,1],['geist6',.7,1],['unbounded9',.66,1],['geist6',.56,1],['anton',.54,1],['anton',.6,2],['unbounded9',.56,2],['geist6',.6,2]],
 // the best clock of a picture, and how near it stands. One: only for this height; f: only with this font
 place(M,cuts,lay=this.LAY){const {z,y,w,h}=M;let best=null;
  for(const k of [...cuts,{c:255,q:0}]){const c=k.c,F=i=>z[i]>c,R=2,edge=i=>{const x=i%w;if(x>=w-R||i>=w*(h-R))return 0;let r=0;for(const j of [i+R,i+R*w]){const a=Math.min(z[i],z[j]),b=Math.max(z[i],z[j]);if(a<=c&&b>c)r=Math.max(r,.001+(b-a>9?Math.min(1,Math.min(c-a,b-c)/13)*Math.min(1,.3+Math.abs(y[i]-y[j])/16):0))}return r};
   const T={w,h,c,F:this.sums(w,h,i=>F(i)?1:0),bad:this.sums(w,h,i=>{const e=edge(i);return e?Math.max(0,1-e):0}),good:this.sums(w,h,edge),cov:this.sums(w,h,i=>F(i)?0:Math.min(1,Math.max(0,z[i]-14)/60)),y:this.sums(w,h,i=>F(i)?0:y[i]),yy:this.sums(w,h,i=>F(i)?0:y[i]*y[i])};
   for(const [f,s,l] of lay)for(let v=.1;v<.62;v+=.012)for(const x of l===2?[.5,.36,.64,.3,.7]:[.5,.44,.56]){const o={f,s,l,x,y:v},r=this.score(o,T);if(r&&(!best||r.p+k.q*.35>best.p))best={...o,y:+v.toFixed(4),p:r.p+k.q*.35,share:r.share,sky:r.sky,sd:r.sd,c}}}
  return best},
 // the same picture lower on the screen: what is behind goes on above it. Only where nothing in front touches the top, and what is there is calm
 lower({z,y,w,h},up){const n=Math.round(up*h)*w,Z=new Uint8Array(w*h),Y=new Uint8Array(w*h);Z.set(z.subarray(0,w*h-n),n);Y.set(y.subarray(0,w*h-n),n);for(let i=0;i<n;i++)Y[i]=y[i%w];return {z:Z,y:Y,w,h}},
 calm({z,y,w,h},c){let far=0,a=0,b=0,n=0;for(let i=0;i<w*4;i++){if(z[i]<=c)far++;n++}for(let i=0;i<w*8;i++)if(z[i]<=c){a+=y[i];b+=y[i]*y[i]}const m=w*8,sd=Math.sqrt(Math.max(0,b/m-(a/m)**2));return far/n>.97&&sd<26},
 find(M){const cuts=this.cuts(M),o=this.place(M,cuts);if(o.share>.05&&o.p>.1)return {cuts,o,up:0};let best={cuts,o,up:0};for(const up of [.05,.1,.15,.2])for(const k of cuts){if(k.q<.5||!this.calm(M,k.c))continue;const a=this.place(this.lower(M,up),[k]);if(a.c===k.c&&a.share>.05&&a.p-up*2>best.o.p-best.up*2+.15)best={cuts,o:a,up}}return best},
 // colours for the digits out of the picture itself (rgba), light or dark enough to be read on what is behind them: like colours() in tools/wall/make.py
 inks(px,sky){const n=px.length/4,H=new Float32Array(n),S=new Float32Array(n),W=new Float32Array(n);for(let i=0;i<n;i++){const r=px[i*4]/255,g=px[i*4+1]/255,b=px[i*4+2]/255,M=Math.max(r,g,b),d=M-Math.min(r,g,b);S[i]=M?d/M:0;H[i]=d?60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4):0;W[i]=S[i]**1.2*M**.7}
  const off=(a,b)=>Math.abs((a-b+540)%360-180),o=[],dark=sky>168;for(let t=0;t<4;t++){let best=0,at=0;for(let h=0;h<360;h+=6){let s=0;for(let i=0;i<n;i++)if(W[i]){const d=off(H[i],h)/14;if(d<4)s+=W[i]*Math.exp(-d*d)}if(s>best){best=s;at=h}}if(best<n*.004)break;let a=0,b=0;for(let i=0;i<n;i++){const d=off(H[i],at);if(d<16){a+=S[i]*W[i];b+=W[i]}if(d<=34)W[i]=0}const s=Math.min(1,Math.max(.35,a/b));o.push(this.hls(at,dark?.24:.8,dark?.62*s:.92*s))}return o},
 hls(h,l,s){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)},
 // the first of them, or black or white where what is behind the digits is restless
 pick(l,sky,sd){return sd>42||!l.length?sky>150?'#14161c':'#ffffff':l[0]},
 // a height just under one thing: that thing goes before the clock, though nothing in the picture says so by itself. 0: there is none
 under({z,w,h},x,y,at){const seen=new Uint8Array(w*h),q=[y*w+x];seen[q[0]]=1;let low=at,n=0;while(q.length&&n<w*h){const i=q.pop();n++;low=Math.min(low,z[i]);for(const j of [i%w?i-1:i,(i+1)%w?i+1:i,i-w,i+w])if(j>=0&&j<w*h&&!seen[j]&&Math.abs(z[j]-z[i])<=1&&z[j]>=at-30){seen[j]=1;q.push(j)}}const c=Math.floor((low-3)/4)*4;return c>=8?c:0},
 // from which height down the front covers the whole width, when it stands on the ground: digits can come up from behind it. 0: nowhere
 ground({z,w,h},c){const l=[];let under=0,all=0;for(let x=(w*.05)|0;x<w*.95;x++){let y=0;while(y<h&&z[y*w+x]<=c)y++;l.push(y);for(let v=y;v<h;v++){all++;if(z[v*w+x]>c)under++}}l.sort((a,b)=>a-b);const y=l[Math.floor(l.length*.995)]/h;return all&&under/all>.985&&y<.82?+y.toFixed(3):0}
};
