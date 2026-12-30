// The invisible folder: only what is inside it, straight on the wallpaper. Nothing has to be opened: it scrolls where it stands, down or sideways.
// face.fold.g says how it is set out: {dir: 'y' down or 'x' sideways, c: how many in a row (across the widget), r: rows, when it goes sideways,
// z: how much of its place across the widget a thing fills, g: room between the rows, t: names, d: the shape of an icon, as: 'full' or 'ink', all: an empty place opens the folder}
// On the phone the list is a real one (widget/Rows.kt), set out by the same sums; the nodes here are how it looks before it was moved.
const VSH={soft:['מעוגל',SQUIRCLE],round:['עיגול',DISC],tile:['ריבוע','M-26 -50H26A24 24 0 0 1 50 -26V26A24 24 0 0 1 26 50H-26A24 24 0 0 1 -50 26V-26A24 24 0 0 1 -26 -50Z'],flower:['פרח',bloom(8,45.5,.1)],clover:['תלתן',bloom(4,43,.15,.785)]};
const VOID={D:{dir:'y',c:4,r:2,z:.66,g:.1,w:1,t:1,d:'soft',as:'full',all:1,k:3},
 // what fits each shape, until it is chosen
 BY:{square:{c:3,r:2},strip:{r:1},mini:{c:2,t:0},tall:{c:3,r:4},big:{r:4}},at:0,pos:0,raf:0,
 of:q=>({...VOID.D,...VOID.BY[shapeOf()],...q&&q.g}),
 // the sums of one place, in the units of the widget: its width, the icon, the letters, the room of a name, the height of a row
 sums(g){const cw=`(W/${g.c})`,f=`clamp(${cw}*.155,22,34)`,lab=g.t?`(${f}*1.62)`:'0';if(g.dir==='x'){const row=`(H/${g.r})`;return {cw,f,lab,row,z:`min(${cw}*${g.z},(${row}-${lab})*.94)`,top:'0'}}
  // w: as many whole lines as there is room for, and what is left over is shared between them
  const own=`(${cw}*${g.z})`,row=g.w?`(H/max(1,floor(H/(${own}+${lab}+${cw}*.1)+.25)))`:`(${own}+${lab}+${cw}*${g.g})`,z=g.w?`min(${own},(${row}-${lab})*.94)`:own,rest=`(H-ceil(cnt/${g.c})*${row})`;return {cw,f,lab,row,z,top:`(${rest}>0)*(${rest}<${row})*${rest}/2`}},
 nodes(C){const g=VOID.of(C.fo),s=VOID.sums(g),he=hb(),x=g.dir==='x',col=x?`floor(i/${g.r})`:`mod(i,${g.c})`,line=x?`mod(i,${g.r})`:`floor(i/${g.c})`,off=F2(VOID.at),
   X=S_(`${s.cw}*(${col}+.5)${x?`-(${off})`:''}`),Y=`${s.top}+${s.row}*${line}${x?'':`-(${off})`}+(${s.row}-${s.z}-${s.lab})/2`,shade={drop:[1.5,3,lumOf(C.ink)>128?'#00000085':'#ffffff90']};
  // so many as are seen: what lies further on is only drawn when it is scrolled to
  const n=x?`min(cnt,${g.r}*ceil((W+(${off}))/${s.cw}))`:`min(cnt,${g.c}*ceil((H+(${off}))/${s.row}))`,icon=K_('i',X,`${Y}+${s.z}/2`,s.z,g.as==='ink'?'ink':'full',g.as==='ink'?C.ink:null,{d:VSH[g.d][1]});
  return [...g.as==='ink'?[]:[F_(n,[icon])],...g.as==='ink'||g.t?[G_(0,0,[F_(n,[...g.as==='ink'?[icon]:[],...g.t?[T_('{it:i}',X,`${Y}+${s.z}+${s.lab}*.58`,s.f,'geist5',C.ink,{fh:'heebo5',al:'c',w:`${s.cw}-10`,lines:1,least:.96})]:[]])],shade)]:[],
   I_('cnt==0',[G_(0,0,[P_('M-20 0H20M0 -20V20','W/2','H/2',1,null,{s:C.ink,sw:7})],shade)])]},
 // how far it goes, in units, for the finger on the stage
 far(){const g=VOID.of(FOLD.q),s=VOID.sums(g),n=FOLD.q.lock?1:FOLD.items().length;return Math.max(0,g.dir==='x'?ex(s.cw)*Math.ceil(n/g.r)-CANVAS.w:ex(s.row)*Math.ceil(n/g.c)-CANVAS.h)},
 // the offset lives only while this one picture is painted: whatever else is drawn or sent to the phone stands at its beginning
 show(p){VOID.pos=p;VOID.at=p;try{ED.live.dirty=true;ED.live.paint(null)}finally{VOID.at=0}},
 stop(){cancelAnimationFrame(VOID.raf);VOID.raf=0}};
FAMS.push(
fam('void','Invisible',['square','wide','strip','tall','big','mini'],[['Light',{bg:'#16181e',ink:'#ffffff'}],['Dark',{bg:'#ffffff',ink:'#14171f'}],['Butter',{bg:'#2a2113',ink:'#ffe6a3'}],['Sky',{bg:'#0f2036',ink:'#bfe0ff'}],['Rose',{bg:'#34101f',ink:'#ffc4d6'}]],C=>VOID.nodes(C),
 {bare:1,look:'wide',rn:{bg:'התיקייה הפתוחה',ink:'שמות וסימנים'},z:()=>[['all','התיקייה','FOLDER']],fold:C=>{const g=VOID.of(C.fo);return {bg:C.bg,ink:C.ink,as:g.as,grid:{...g,d:VSH[g.d][1]}}}})
);
FAMS[FAMS.length-1].grid=1;
