// Motion library. Every effect is a pure function of time: build(t) gives the pose of each digit, so the same maths
// drives the preview here and can be baked to frames for the watch. Effects start and end at rest, because the
// always-on face looks like the active one.
const MOTION=(()=>{
const TAU=Math.PI*2,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const io=t=>{t=cl(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},out=t=>1-Math.pow(1-cl(t),3),bell=t=>t<=0||t>=1?0:Math.sin(Math.PI*t)**2;
const spr=(t,f,z)=>{if(t<=0)return 0;const w=TAU*f,q=Math.sqrt(1-z*z),d=w*q*t;return 1-Math.exp(-z*w*t)*(Math.cos(d)+z/q*Math.sin(d))}; // 0 to 1, overshoots
const imp=(t,f,z)=>{if(t<=0)return 0;const w=TAU*f,q=Math.sqrt(1-z*z);return Math.exp(-z*w*t)*Math.sin(w*q*t)}; // a knock that rings out
const Z=P=>lerp(.85,.13,P.bo),ZR=P=>lerp(.92,.5,P.bo),settle=(f,z)=>4.6/(z*TAU*f);
// dips from 1 to lo, waits, then springs back to 1
const reb=(t,lo,P,o={})=>{const A=o.a??.15,H=o.h||0,f=o.f||2.1;return t<=0?1:t<A?lerp(1,lo,out(t/A)):t<A+H?lo:lo+(1-lo)*spr(t-A-H,f,Z(P))};
const rDur=(P,o={})=>(o.a??.15)+(o.h||0)+settle(o.f||2.1,Z(P));
const rollV=(t,P)=>{const T=.95,u=t/T;if(u<=0)return 0;return u<1?10*(1-(u<.5?2*u*u:1-2*(1-u)*(1-u))):-.3*P.bo*imp(t-T,2.6,.26)};
const ORD={seq:[0,1,2,3,1.5],rev:[3,2,1,0,1.5],rand:[2,0,3,1,1.5],all:[0,0,0,0,0]};
const dl=(P,i)=>(ORD[P.or||'seq'][i]??i)*P.sg;
// one leap: crouch, flight with stretch, landing squash, smaller second leap
const leap=(t,H,P,s=1)=>{const a=.13,c=.075;if(t<=0)return {};if(t<a){const q=Math.sin(Math.PI/2*t/a);return {p:.5,sy:1-.2*q*s,sx:1+.13*q*s}}t-=a;let h=H,T=.42,n=0;const k=P.bo*.62+.04;
 for(;n<4;n++){if(t<T){const u=t/T,v=Math.abs(1-2*u),e=.13*v*(h/H)*s*(1-Math.min(1,Math.min(u,1-u)/.12)*0);return {p:.5,y:-h*4*u*(1-u),sy:1+e,sx:1-e*.6}}t-=T;const amp=.22*s*Math.sqrt(h/H);if(t<c){const q=Math.sin(Math.PI*t/c);return {p:.5,sy:lerp(1+.13*(h/H)*s,1-amp,q),sx:lerp(1-.08*(h/H)*s,1+amp*.75,q)}}t-=c;h*=k;T*=Math.sqrt(k);if(h<3)break}
 const j=imp(t,3.4,.32)*.07*s;return {p:.5,sy:1+j,sx:1-j}};
const leapDur=P=>.13+.5+.42*(Math.sqrt(P.bo*.62+.04)*2.2)+.5;
// Moves the watch plays by itself while it leaves always-on: from a resting pose to the place, on one springy curve.
const TW=.55,curve=P=>[.24,1+1.5*P.bo,.36,1],bez=([a,b,c,d])=>x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<22;i++){t=(lo+hi)/2;const X=3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*c+t*t*t;X<x?lo=t:hi=t}return 3*(1-t)*(1-t)*t*b+3*(1-t)*t*t*d+t*t*t};
// the wrist turns once under the light and comes back
// The light that greets a photographed watch: it stands at one side, runs across and settles. The watch lays its five dials over each other
// and lets them appear in turn, so nothing is filmed and nothing is less than sharp. [picture, when it begins to appear, how long it takes]
const GLINT=[[0,0,0],[1,0,.22],[2,.22,.22],[3,.44,.22],[2,.68,.32]],glint=t=>{let x=-30;for(const [i,a,d] of GLINT)if(d&&t>a)x+=((i-2)*15-x)*Math.min(1,(t-a)/d);return x};
const beam=u=>u<=0||u>=1?0:-30*Math.sin(TAU*io(u));
const vw=(n,u,pose,o={})=>({n,u,v:1,g:o.g,pose,off:o.off||(()=>0),span:o.span||(()=>1),d:()=>TW+.05,b(t,P){const c=bez(curve(P)),w=this.span(P);const x=o.b?o.b(t,P):{};return {...x,vp:k=>{const p=pose(P,k);if(!p)return null;const e=1-c((t/TW-this.off(P,k))/w);return {x:(p.x||0)*e,y:(p.y||0)*e,r:(p.r||0)*e,s:1+((p.s??1)-1)*e}}}}});
const laps=q=>(P,k)=>q[k]?{r:q[k]}:null,num=(k,c)=>k[0]===c?+k.slice(1):-1;
const base={sp:1,st:1,bo:.55,sg:.07,or:'seq',lg:.04};

/* ---------- reactions that belong to one design ---------- */
const SIG={
papercut:vw('השכבות נפתחות זו אחרי זו','st bo sg',(P,k)=>{const n=num(k,'c');return n<0?null:{s:1-.016*P.st*(4-n)}},{off:(P,k)=>(3-num(k,'c'))*P.sg,span:P=>1-3*P.sg}),
balloon:{n:'מתרוקן ומתנפח',d:P=>rDur(P,{a:.24,f:1.7})+P.sg*3,b:(t,P)=>({v:{air:reb(t,1-.95*Math.min(1,P.st),P,{a:.24,f:1.7})},m:i=>{const q=reb(t-dl(P,i),0,P,{a:.24,f:1.7})-1;return {sx:1+q*.07*P.st,sy:1+q*.17*P.st,r:q*(i%2?5:-5)*P.st,p:.3}}})},
chrome:{n:'אור מקיף את המתכת',d:()=>1.75,b:(t,P)=>({v:{sun:360*io(t/1.7)},m:i=>{const q=bell((t-dl(P,i))/1.1)*.045*P.st;return {sx:1+q,sy:1+q}}})},
echo:vw('אדווה יוצאת מהספרות','st bo sg',(P,k)=>{const n=num(k,'e');return n<0?null:{s:1-.014*P.st*n}},{off:(P,k)=>(num(k,'e')-1)*P.sg*.35,span:P=>1-2.8*P.sg}),
overprint:{n:'שתי הדיות מחליקות זו מעל זו',d:P=>rDur(P,{a:.26,f:1.5}),b:(t,P)=>({m:i=>{const q=1-reb(t,0,P,{a:.26,f:1.5});return {x:(i<2?-1:1)*92*q*P.st,y:(i<2?-1:1)*16*q*P.st}}})},
halftone:{n:'גל עובר ברשת הנקודות',d:()=>1.5,b:(t,P)=>({v:{dot:y=>{const f=290-560*t,g1=Math.exp(-(((y-f)/52)**2)),g2=Math.exp(-(((y-f-105)/60)**2));return Math.max(.03,1-.95*Math.min(1,P.st)*g1+.45*P.st*g2)}}})},
sunset:{n:'תריס נסגר ונפתח',d:P=>rDur(P)+26*.03,b:(t,P)=>({v:{blind:i=>reb(t-i*(.008+P.sg*.25),1-P.st,P,{f:1.9})}})},
tangram:{n:'האריחים מתפרקים ונבנים',d:P=>rDur(P,{a:.2,h:.06})+P.sg*3+.3,b:(t,P)=>({v:{tile:(j,x,y)=>{const q=reb(t-dl(P,Q.cd)-j*.03,0,P,{a:.2,h:.06}),r=(1-q)*(j%2?90:-90)*P.st;return `transform="translate(${F2(x)} ${F2(y)}) rotate(${F2(r)}) scale(${Math.max(0,1-(1-q)*.72).toFixed(3)}) translate(${F2(-x)} ${F2(-y)})"`}},m:()=>({})})},
slice:{n:'החיתוכים נסגרים ונחתכים שוב',d:P=>rDur(P,{a:.17,h:.16})+.2,b:(t,P)=>({v:{cut:i=>reb(t-i*(.01+P.sg*.4),1-P.st,P,{a:.17,h:.16,f:2.4})}})},
stack3d:{n:'הבלוק נלחץ וקופץ',d:P=>rDur(P,{a:.12,h:.05}),b:(t,P)=>({v:{depth:reb(t,1-.95*Math.min(1,P.st),P,{a:.12,h:.05,f:2.3})}})},
horizon:{n:'קו המים מתנדנד',d:()=>2.6,b:(t,P)=>{const k=Math.exp(-1.7*t)*cl(t/.12)*cl((2.6-t)/.4);return {v:{amp:26*P.st*k,ph:t*8,slope:.17*P.st*imp(t,1.05,.16)*cl((2.6-t)/.4)}}}},
dunes:vw('השמש עולה מעל הדיונות','st bo',(P,k)=>k==='sun'?{y:62*P.st}:null),
orb:vw('האור מקיף את הכדור','bo',laps({orb:-360})),
needle:{n:'המגדלים נמתחים',d:P=>rDur(P)+P.sg*3,b:(t,P)=>({m:i=>{const q=reb(t-dl(P,i),1-.72*Math.min(1.25,P.st),P);return {sy:q,sx:1+(1-q)*.14}}})},
hairline:{n:'הנקודה משלימה הקפה',d:()=>1.5,b:(t,P)=>({...vw('','',laps({S:-360})).b(t,P),m:(i,L,x)=>({x:Math.sign(x||1)*20*P.st*bell((t-.1-dl(P,i)*.5)/1.3)})}),pose:laps({S:-360}),mix:1,off:()=>0,span:()=>1},
deco:{n:'הפאנלים מסתובבים',d:P=>1.1+P.sg*3,b:(t,P)=>({m:i=>{const q=io((t-dl(P,i))/1);return {sx:Math.max(.02,Math.abs(Math.cos(q*Math.PI))),o:.45+.55*Math.abs(Math.cos(q*Math.PI))}}})},
crop:vw('העיגול מתגלגל סביב הלוח','bo',laps({ball:-360})),
reverse:{n:'השורות מתחלפות בגובה',d:P=>settle(1.35,Z(P))+.1,b:(t,P)=>{const q=.42*P.st*imp(t,1.35,Z(P));return {m:i=>i<2?{sy:1+q,p:-.5}:{sy:1-q,p:.5}}}},
climate:{n:'השעות נוחתות על הדקות',d:P=>.62+settle(2,Z(P)),b:(t,P)=>{const T=.52,H=74*P.st,k=t<T?0:imp(t-T,2,Z(P))*.27*P.st,u=cl(t/T),v=Math.abs(1-2*u);return {m:(i,L,x,y,h)=>i<2?{y:-H*4*u*(1-u)+k*h,sy:1+(t<T?.09*v*bell(u*.5+.5):-.5*k),p:.5}:{sy:1-k,sx:1+k*.34,p:.5}}}},
instrument:{n:'האותיות נפתחות ונסגרות',d:()=>1.7,b:(t,P)=>({m:(i,L,x)=>{const q=bell(t/1.65);return {x:x*.17*q*P.st,y:-7*P.st*bell((t-dl(P,i))/1.1)}}})},
wide:{n:'הספרות עולות מהקו',d:P=>rDur(P,{a:.26,h:.05,f:1.5}),b:(t,P)=>{const q=1-reb(t,0,P,{a:.26,h:.05,f:1.5});return {v:{gate:q*Math.min(1.1,P.st)}}}},
fold:{n:'הסרט מתקפל ונפרש',d:P=>rDur(P,{a:.22,h:.03,f:1.8})+P.sg*3,b:(t,P)=>({m:i=>{const q=reb(t-dl(P,i),1-Math.min(1,P.st),{...P,bo:P.bo*.7},{a:.22,h:.03,f:1.8});return {sy:Math.max(.02,q),k:(1-q)*(i%2?-34:34)*P.st,p:i<2?-.5:.5}}})},
bits:{n:'הפיקסלים רצים לפני הצבע',d:P=>1+P.sg*3,b:(t,P)=>({m:(i,L)=>({y:-34*P.st*bell((t-dl(P,i)-L*(.03+P.lg*2))/.62)})})},
neon:{n:'הצינור מהבהב ונדלק',d:P=>1.05+P.sg*3,b:(t,P)=>{const F=[[0,1],[.05,.04],[.24,.04],[.26,.95],[.31,.1],[.4,.08],[.42,.7],[.48,.55],[.5,.12],[.58,.12],[.6,1],[.68,.72],[.78,1],[9,1]],fl=x=>{if(x<=0)return 1;let i=1;while(F[i][0]<x)i++;const [a,A]=F[i-1],[b,B]=F[i];return lerp(1,lerp(A,B,(x-a)/(b-a)),Math.min(1,P.st))};return {v:{tube:1},m:i=>Q&&Q.off?null:{o:fl(t-dl(P,i)*1.6)}}}},
words:vw('השורות מחליקות זו מול זו','st bo',(P,k)=>k==='h'?{x:-22*P.st}:k==='m'?{x:22*P.st}:null),
wander:vw('העיגול משלים הקפה','bo',laps({M:-360})),
satellite:vw('הלוויינים מקיפים','bo',laps({H:360,M:-360})),
jump:vw('טבעת הדקות מסתובבת','bo',laps({R:360,M:-360})),
porcelain:vw('המחוגים נפתחים','bo',laps({H:360,M:-360})),
sweep:vw('המניפה נפרשת','st bo',(P,k)=>k==='fan'?{s:1-.14*P.st}:null),
thread:vw('הקפה מלאה של כל המחוגים','bo',laps({H:-360,M:-360,S:-360})),
};
SIG.hebrew=SIG.hebserif=SIG.english=SIG.words;
const SIGUSE={papercut:'st bo sg',balloon:'st bo sg or',chrome:'st',echo:'st bo sg',overprint:'st bo',halftone:'st',sunset:'st bo sg',tangram:'st bo sg or',slice:'st bo sg',stack3d:'st bo',horizon:'st',dunes:'st bo',orb:'bo',needle:'st bo sg or',hairline:'st',deco:'sg or',crop:'bo',reverse:'st bo',climate:'st bo',instrument:'st sg',wide:'st bo',fold:'st bo sg or',bits:'st sg or lg',neon:'st sg or',hebrew:'st bo',hebserif:'st bo',english:'st bo',wander:'bo',satellite:'bo',jump:'bo',porcelain:'bo',sweep:'st bo',thread:'bo'};
const LAYERED={stack3d:1,bits:1};

/* ---------- wake: works on any design ---------- */
const lt=(t,P,L)=>t-(L||0)*P.lg;
const PILE={g:'p',off:(P,k)=>(3-num(k,'c'))*P.sg,span:P=>1-3*P.sg};
const WAKE={
hop:{n:'קפיצה',g:'d',u:'st bo sg or lg',d:P=>leapDur(P)+P.sg*4,b:(t,P)=>({m:(i,L,x,y,h)=>leap(lt(t,P,L)-dl(P,i),Math.min(62,h*.42)*P.st,P,P.st)})},
jelly:{n:'ג׳לי',g:'d',u:'st bo sg or lg',d:P=>settle(2.3,Z(P)*.8)+P.sg*4,b:(t,P)=>({m:(i,L)=>{const q=lt(t,P,L)-dl(P,i)*.5,z=Z(P)*.8,a=imp(q,2.3,z),b=imp(q-.06,3.1,z);return {k:-17*a*P.st,sy:1+.11*b*P.st,sx:1-.09*b*P.st,p:.5}}})},
wave:{n:'גל',g:'d',u:'st sg or lg',d:P=>1+P.sg*4.5,b:(t,P)=>({m:(i,L)=>{const q=(lt(t,P,L)-dl(P,i)*1.4)/.95;return {y:-30*P.st*bell(q),r:q>0&&q<1?-5*P.st*Math.sin(TAU*q)*Math.sin(Math.PI*q):0}}})},
roll:{n:'גלגלת',g:'d',u:'bo sg or',d:P=>1.9+P.sg*4,b:(t,P)=>({m:i=>i>3?null:{roll:rollV(t-dl(P,i)*1.3,P)}})},
flip:{n:'היפוך',g:'d',u:'bo sg or',d:P=>settle(1,Math.max(.4,Z(P)))+P.sg*4,b:(t,P)=>({m:(i,L)=>{const c=Math.cos(Math.PI*spr(lt(t,P,L*.4)-dl(P,i),1,Math.max(.4,Z(P))));return {sy:Math.max(.02,Math.abs(c)),o:.5+.5*Math.abs(c)}}})},
magnet:{n:'מגנט',g:'d',u:'st bo sg or lg',d:P=>rDur(P,{a:.2,h:.05,f:2})+P.sg*4,b:(t,P)=>({m:(i,L,x,y)=>{const q=1-reb(lt(t,P,L)-dl(P,i)*.4,0,P,{a:.2,h:.05,f:2}),n=Math.hypot(x,y)||1;return {x:x/n*48*q*P.st,y:y/n*48*q*P.st,r:[-13,11,9,-12,0][i]*q*P.st}}})},
swing:{n:'נדנדה',g:'d',u:'st bo sg or lg',d:P=>settle(1.5,Z(P)*.75)+P.sg*4,b:(t,P)=>({m:(i,L)=>({r:19*P.st*imp(lt(t,P,L)-dl(P,i),1.5,Z(P)*.75),p:-.5})})},
breath:{n:'נשימה',g:'d',u:'st sg or',d:P=>1.5+P.sg*3,b:(t,P)=>({m:(i,L)=>{const q=bell((t-dl(P,i))/1.4)*.075*P.st*(1-.5*Math.min(1,L||0));return {sx:1+q,sy:1+q}}})},
beam:{n:'אור עובר על השעון',g:'l',u:'',glint:GLINT,d:()=>1,b:t=>({v:{beam:glint(t)}})},
lap:vw('הקפה מלאה','bo',laps({H:-360,M:-360,R:360}),{g:'h'}),
counter:vw('הקפה הפוכה','bo',laps({H:360,M:-360,R:360}),{g:'h'}),
grow:vw('צמיחה','st bo',(P,k)=>k==='fan'||k==='v'||'HM'.includes(k)?{s:1-.1*P.st}:null,{g:'h'}),
zoom:vw('התקרבות','st bo',(P,k)=>'hm'.includes(k)?{s:1-.08*P.st}:null,{g:'w'}),
rise:vw('עלייה','st bo sg',(P,k)=>'hm'.includes(k)?{y:16*P.st}:null,{g:'w',off:(P,k)=>k==='m'?P.sg*1.5:0,span:P=>1-P.sg*1.5}),
lean:vw('הטיה','st bo',(P,k)=>'hm'.includes(k)?{r:-5*P.st}:null,{g:'w'}),
// layered paper: whole sheets move, one after the other
spin:vw('שכבות מסתובבות','bo sg',(P,k)=>{const n=num(k,'c');return n<0?null:{r:n%2?360:-360}},PILE),
twist:vw('מניפה','st bo sg',(P,k)=>{const n=num(k,'c');return n<0?null:{r:(4-n)*-3.2*P.st}},PILE),
float:vw('ציפה','st bo sg',(P,k)=>{const n=num(k,'c');return n<0?null:{y:(4-n)*5*P.st}},PILE),
};
/* ---------- touch: H is the touched digit, its centre and the finger ---------- */
// The watch wakes only the piece under the finger, so these move the touched digit alone.
const own=f=>(t,P,H)=>({m:(i,L,x,y,h)=>i===H.i?f(t,P,L,h):null});
const TAP={
poke:{n:'לחיצה רכה',g:'d',u:'st bo lg',d:P=>rDur(P,{a:.09,f:2.6})+.15,b:own((t,P,L)=>{const k=1-reb(lt(t,P,L*.6),0,P,{a:.09,f:2.6});return {sx:1-.2*k*P.st,sy:1-.27*k*P.st}})},
toss:{n:'הקפצה',g:'d',u:'st bo lg',d:P=>leapDur(P)+.2,b:own((t,P,L,h)=>leap(lt(t,P,L),Math.min(86,h*.6)*P.st,P,P.st))},
spin:{n:'גלגול ספרה',g:'d',u:'bo',d:()=>1.9,b:own((t,P)=>({roll:rollV(t,P)}))},
twirl:{n:'סביבון',g:'d',u:'bo lg',d:P=>settle(1.05,Math.max(.25,Z(P)))+.2,b:own((t,P,L)=>{const s=spr(lt(t,P,L),1.05,Math.max(.25,Z(P))),d=bell(cl(s))*.2;return {r:360*s,sx:1-d,sy:1-d}})},
jelly:{n:'ג׳לי',g:'d',u:'st bo lg',d:P=>settle(2.3,Z(P)*.8),b:own((t,P,L)=>{const q=lt(t,P,L),z=Z(P)*.8,a=imp(q,2.3,z),b=imp(q-.06,3.1,z);return {k:-17*a*P.st,sy:1+.11*b*P.st,sx:1-.09*b*P.st,p:.5}})},
shake:{n:'רעד',g:'d',u:'st bo lg',d:P=>settle(3.2,Z(P)*.6),b:own((t,P,L)=>({r:13*P.st*imp(lt(t,P,L),3.2,Z(P)*.6)}))},
turn:{n:'היפוך',g:'d',u:'bo',d:P=>settle(1,Math.max(.4,Z(P))),b:own((t,P)=>{const c=Math.cos(Math.PI*spr(t,1,Math.max(.4,Z(P))));return {sy:Math.max(.02,Math.abs(c)),o:.5+.5*Math.abs(c)}})},
ripple:{n:'אדווה',g:'hw',u:'st',d:()=>1.15,over:1,b:t=>({over:{k:'ripple',t:t/1.1}})},
beam:{n:'אור עובר על השעון',g:'l',u:'',beam:1,d:()=>1.7,b:t=>({v:{beam:beam(t/1.7)}})},
glint:{n:'ניצוץ אור',g:'hw',u:'st',d:()=>1.05,over:1,b:t=>({over:{k:'glint',t:t/1}})}
};
// Light that passes over a dial. C: colours of the face, st: strength, u: 0 to 1
const overlay=(o,C,st)=>{const u=cl(o.t),f=Math.sin(Math.PI*Math.min(1,u*1.02));if(o.k==='ripple')return [0,.16,.32].map(d=>{const v=cl((u-d)/.68);return v<=0||v>=1?'':`<circle r="${F2(18+205*out(v))}" fill="none" stroke="${C.ink}" stroke-width="${F2(9*(1-v)*st+.5)}" opacity="${F2(.55*(1-v)*Math.min(1,st))}"/>`}).join('');
 const x=-330+660*io(u);return `<defs><linearGradient id="gl"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${F2(.5*Math.min(1.6,st)*f)}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="${F2(x-55)}" y="-340" width="110" height="680" fill="url(#gl)" transform="rotate(28)"/>`};
const kind=a=>kindOf(a);
// layered paper has a wake of its own; digits that mix with each other's ink only get light on touch
const PAPER={papercut:1},INKS={papercut:1,overprint:1};
const list=(set,a)=>[...(SIG[a.as||a.id]&&set===WAKE?[['sig',{...SIG[a.as||a.id],u:SIGUSE[a.as||a.id],sig:1}]]:[]),...Object.entries(set).filter(([,e])=>set===TAP&&INKS[a.as||a.id]?e.over:set===WAKE&&PAPER[a.as||a.id]?e.g==='p':e.g.includes(kind(a))||a.g==='lux'&&e.g==='l')].map(([id,e])=>({id,n:e.n,sig:e.sig,u:(e.u+(e.v?'':' sp')).split(' ').filter(k=>k!=='lg'||LAYERED[a.id])}));
// rings of the echo design stay with the dial while its digits move
const get=(set,a,id)=>{const e=id==='sig'?SIG[a.as||a.id]:set[id];if(!e||(a.as||a.id)!=='echo'||e.v)return e;return {...e,b:(...q)=>{const r=e.b(...q);return r.m?{...r,m:(i,L,...z)=>L?null:r.m(i,L,...z)}:r}}};
return {SIG,WAKE,TAP,beam,list,get,base,io,kind,LAYERED,overlay,curve,TW};
})();
