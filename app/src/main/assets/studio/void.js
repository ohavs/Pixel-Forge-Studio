// The invisible folder: only what is inside it, straight on the wallpaper. Nothing has to be opened: it scrolls where it stands, down or sideways.
// face.fold.g says how it is set out: {dir: 'y' down or 'x' sideways, and nothing else depends on it; c: how many in a row, r: how many rows are seen, always as many, and what
// is left comes by scrolling; i: how large an icon is, 1 the largest that fits without touching its neighbours; a: the air between them, 1 spreads them over the whole widget and
// 0 brings them together in its middle; o: the side the first one stands on, 'r' or 'l', and until it is chosen the one from which the phone itself counts its pages; t: names, d: the shape of an icon, as: 'full' or 'ink', all: an empty place opens the folder,
// h: how early the list takes the finger from the home screen, one of HOLD, and none until it is chosen: then the phone goes by who made it (Rows.kt)}
// They stand in the order in which they were chosen, a row after a row; sideways each screen is filled like that before the next one begins.
// On the phone the list is a real one (widget/Rows.kt), set out by the same sums; the nodes here are how it looks before it was moved.
const VSH={soft:['מעוגל',SQUIRCLE],round:['עיגול',DISC],tile:['ריבוע','M-26 -50H26A24 24 0 0 1 50 -26V26A24 24 0 0 1 26 50H-26A24 24 0 0 1 -50 26V-26A24 24 0 0 1 -26 -50Z'],flower:['פרח',bloom(8,45.5,.1)],clover:['תלתן',bloom(4,43,.15,.785)]};
const VOID={D:{dir:'y',c:4,r:2,i:.9,a:1,t:1,d:'soft',as:'full',all:1},
 // so many times larger than it is seen is the list that lies on its side, and the finger is taken after 8 dp divided by that. The home screen of Samsung takes a finger that
 // it saw move less than about 8 for one that rests, and opens its menu in the middle of a swipe; others turn their page at 8, so there it has to be sooner
 HOLD:[.75,.95,1.3,2,3,4],hold:g=>g.h||(ENV.sam?2:5),U:900/368,
 rtl:g=>g.o?g.o==='r':/^(he|iw|ar|fa|ur|yi)\b/i.test(navigator.language||'he'),
 // what fits each shape, until it is chosen
 BY:{square:{c:3,r:2},strip:{r:1},mini:{c:2,t:0},tall:{c:3,r:4},big:{r:4}},at:0,pos:0,raf:0,
 of:q=>({...VOID.D,...VOID.BY[shapeOf()],...q&&q.g}),
 // the sums of one place, in the units of the widget: the letters and the room of a name, the icon, from the middle of one to the middle of the next, and where they begin
 sums(g){const u=VOID.U,cw=`(W/${g.c})`,rh=`(H/${g.r})`,f=`clamp(min(${cw}*.155,${rh}*.2),${F2(8*u)},${F2(14*u)})`,lab=g.t?`(${f}*1.3)`:'0',z=`max(${F2(8*u)},min(${cw}*.92,(${rh}-${lab})*${g.t?.94:.92})*${g.i})`;
  if(g.a>=1)return {f,lab,z,cw,row:rh,x:'0',y:'0'};
  const near=(l,m)=>`(min(${l},${m})*${F2(1-g.a)}+${l}*${F2(g.a)})`,px=near(cw,g.t?`max(${z}*1.1,${f}*4.6)`:`${z}*1.1`),py=near(rh,`(${z}+${lab})*1.07`);return {f,lab,z,cw:px,row:py,x:`((W-${g.c}*${px})/2)`,y:`((H-${g.r}*${py})/2)`}},
 nodes(C){const g=VOID.of(C.fo),s=VOID.sums(g),side=v=>VOID.rtl(g)?`W-(${v})`:v,x=g.dir==='x',one=g.c*g.r,col=x?`(floor(i/${one})*${g.c}+mod(mod(i,${one}),${g.c}))`:`mod(i,${g.c})`,line=x?`floor(mod(i,${one})/${g.c})`:`floor(i/${g.c})`,off=F2(VOID.at),
   X=side(`${s.x}+${s.cw}*(${col}+.5)${x?`-(${off})`:''}`),Y=`${s.y}+${s.row}*${line}${x?'':`-(${off})`}+(${s.row}-${s.z}-${s.lab})/2`,shade={drop:[1.5,3,lumOf(C.ink)>128?'#00000085':'#ffffff90']};
  // so many as are seen: what lies further on is only drawn when it is scrolled to
  const n=x?`min(cnt,${one}*(1+ceil((${off})/(${s.cw}*${g.c}))))`:`min(cnt,${g.c}*(${g.r}+ceil((${off})/${s.row})))`,icon=K_('i',X,`${Y}+${s.z}/2`,s.z,g.as==='ink'?'ink':'full',g.as==='ink'?C.ink:null,{d:VSH[g.d][1]}),
   // brought together they scroll within their own place, and not over the empty edge
   in_=l=>g.a<1&&VOID.at?[G_(0,0,l,{clip:R_(s.x,s.y,`${g.c}*${s.cw}`,`${g.r}*${s.row}`,0,null)})]:l;
  return in_([...g.as==='ink'?[]:[F_(n,[icon])],...g.as==='ink'||g.t?[G_(0,0,[F_(n,[...g.as==='ink'?[icon]:[],...g.t?[T_('{it:i}',X,`${Y}+${s.z}+${s.lab}*.52`,s.f,'geist5',C.ink,{fh:'heebo5',al:'c',w:`${s.cw}-10`,lines:1,least:.96})]:[]])],shade)]:[],
   I_('cnt==0',[G_(0,0,[P_('M-20 0H20M0 -20V20','W/2','H/2',1,null,{s:C.ink,sw:7})],shade)])])},
 // how far it goes, in units, for the finger on the stage
 far(){const g=VOID.of(FOLD.q),s=VOID.sums(g),n=FOLD.q.lock?1:FOLD.items().length,one=g.c*g.r,p=Math.floor(Math.max(0,n-1)/one);return Math.max(0,g.dir==='x'?ex(s.cw)*(p*g.c+Math.min(g.c,n-p*one)-g.c):ex(s.row)*(Math.ceil(n/g.c)-g.r))},
 // the offset lives only while this one picture is painted: whatever else is drawn or sent to the phone stands at its beginning
 show(p){VOID.pos=p;VOID.at=p;try{ED.live.dirty=true;ED.live.paint(null)}finally{VOID.at=0}},
 stop(){cancelAnimationFrame(VOID.raf);VOID.raf=0}};
FAMS.push(
fam('void','Invisible',['square','wide','strip','tall','big','mini'],[['Light',{bg:'#16181e',ink:'#ffffff'}],['Dark',{bg:'#ffffff',ink:'#14171f'}],['Butter',{bg:'#2a2113',ink:'#ffe6a3'}],['Sky',{bg:'#0f2036',ink:'#bfe0ff'}],['Rose',{bg:'#34101f',ink:'#ffc4d6'}]],C=>VOID.nodes(C),
 {bare:1,look:'wide',rn:{bg:'התיקייה הפתוחה',ink:'שמות וסימנים'},z:()=>[['all','התיקייה','FOLDER']],fold:C=>{const g=VOID.of(C.fo);return {bg:C.bg,ink:C.ink,as:g.as,grid:{...g,rtl:VOID.rtl(g),d:VSH[g.d][1],...g.h&&{k:VOID.HOLD[g.h-1]}}}}})
);
FAMS[FAMS.length-1].grid=1;
