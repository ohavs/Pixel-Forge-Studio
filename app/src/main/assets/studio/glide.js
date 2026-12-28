// A movement written as sums the watch does by itself, instead of a film of it. The way of a digit is measured densely and laid
// out in short curves; the watch works them out at the very moment it draws, so no picture is ever early, late or missing.
const GLIDE=(()=>{
const N=480,TOL={x:.12,y:.12,r:.05,sx:.0008,sy:.0008,o:.004},REST={x:0,y:0,r:0,sx:1,sy:1,o:1};
// one curve of the third degree from a to b that keeps both ends: [v0, c1, c2, c3] over s from 0 to 1, and how far it strays
const curve=(v,a,b)=>{const n=b-a,p=v[a],q=v[b];let A=0,B=0;if(n>1){let s11=0,s12=0,s22=0,r1=0,r2=0;for(let i=1;i<n;i++){const s=i/n,w=s*(1-s),e=v[a+i]-p-(q-p)*s;s11+=w*w;s12+=w*w*s;s22+=w*w*s*s;r1+=w*e;r2+=w*s*e}const d=s11*s22-s12*s12;if(d>1e-12){A=(r1*s22-r2*s12)/d;B=(r2*s11-r1*s12)/d}else if(s11)A=r1/s11}
 const c=[p,q-p+A,B-A,-B];const at=s=>c[0]+s*(c[1]+s*(c[2]+s*c[3]));let far=0;for(let i=0;i<=n;i++){const s=i/n;far=Math.max(far,Math.abs(at(s)-v[a+i]));
  // between two measured moments it may not swing out either: a leap begins with a jump, and a jump is a curve of its own
  if(n>1&&i<n){const m=at((i+.5)/n),l=v[a+i],h=v[a+i+1];far=Math.max(far,(Math.max(Math.min(l,h)-m,m-Math.max(l,h)))/3)}}return {c,far}};
const lay=(v,tol,ms)=>{const o=[];let a=0;const n=v.length-1;while(a<n){let b=a+1,step=Math.max(1,n>>3),best=curve(v,a,b);while(step>=1){const q=Math.min(n,b+step);if(q>b){const t=curve(v,a,q);if(t.far<=tol){b=q;best=t;continue}}step=step>1?step>>1:0}o.push([a/n*ms,b/n*ms,best.c]);a=b}
 // pieces that stand still and say the same become one
 const flat=s=>s[2].slice(1).every(c=>Math.abs(c)<1e-6);return o.reduce((l,s)=>{const p=l[l.length-1];if(p&&flat(p)&&flat(s)&&Math.abs(p[2][0]-s[2][0])<1e-6)p[1]=s[1];else l.push(s);return l},[])};
// A watch can turn and stretch a group, not slant it. But a slant is a stretch seen between two turns: slant(k) = turn(u) · stretch(s1, s2) · turn(-v),
// so a slanting digit lies in two groups, one inside the other. Standing still they are 45 degrees one way and 45 back; once it is over both go to nothing.
const slant=k=>{const g=Math.tan(k*Math.PI/180),h=Math.atan(g/2)*90/Math.PI,q=Math.sqrt(1+g*g/4);return {u:45-h,v:45+h,s1:q+g/2,s2:q-g/2}};
// pose(t): what the effect says about a digit t seconds after the wake. Nothing, when it does what a watch cannot do to a whole picture.
// w: the ways of the group, w2: of the group inside it, when the digit slants. A digit that stays where it is has no ways at all
const read=(pose,D,sp,k)=>{const ms=Math.round(D/sp*1000),v={x:[],y:[],r:[],sx:[],sy:[],o:[]},K=[];let p=null;for(let j=0;j<=N;j++){const m=j===N?{}:pose(D*j/N)||{};if(m.roll)return null;K.push(m.k||0);const still=!m.k&&!Object.keys(REST).some(q=>Math.abs((m[q]??REST[q])-REST[q])>1e-4);if(!still){const q=m.p||0;if(p===null)p=q;else if(Math.abs(p-q)>1e-6)return null}for(const q in v)v[q].push((m[q]??REST[q])*(q==='x'||q==='y'?k:1))}
 const ways=v=>{const w={};for(const q in v)if(v[q].some(x=>Math.abs(x-REST[q])>TOL[q]))w[q]=lay(v[q],TOL[q],ms);return w};
 if(!K.some(k=>Math.abs(k)>.01))return {p:p||0,ms,w:ways(v)};
 const S=K.map(slant);return {p:p||0,ms,w:ways({x:v.x,y:v.y,r:v.r.map((r,j)=>r+S[j].u),sx:S.map(s=>s.s1),sy:S.map(s=>s.s2),o:v.o}),w2:ways({r:S.map(s=>-s.v),sx:v.sx,sy:v.sy})}};
// for the checks: where a written way stands at a moment
const at=(l,t)=>{const s=l.find(s=>t<=s[1])||l[l.length-1],u=(t-s[0])/(s[1]-s[0]),c=s[2];return c[0]+u*(c[1]+u*(c[2]+u*c[3]))};
return {read,at,REST}})();
