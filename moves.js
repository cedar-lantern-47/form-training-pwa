'use strict';
// Joint coordinates for two schematic positions. The figures are not a substitute for the written cues.
const MP=(head,s,h,arms,legs,props=[],front=false)=>({head,s,h,arms,legs,props,front});
const A=(e,h)=>[e,h], L=(k,a)=>[k,a];
const stand=(arms,props=[])=>MP([78,24],[78,40],[78,73],arms,
  [L([69,92],[65,112]),L([87,92],[92,112])],props,true);
const squatSide=(low,weight=false)=>low?
  MP([57,40],[66,53],[88,78],[A([74,64],[63,53]),A([78,65],[68,53])],
    [L([61,84],[66,112]),L([68,86],[72,112])],weight?['chest']:[]):
  MP([73,24],[77,39],[81,72],[A([80,51],[71,43]),A([85,51],[76,43])],
    [L([76,92],[72,112]),L([84,92],[80,112])],weight?['chest']:[]);
const pullPose=(up,band=false)=>up?
  MP([77,23],[78,37],[79,70],[A([58,52],[62,17]),A([96,52],[93,17])],
    [L([72,91],[70,111]),L([86,91],[89,111])],[band?'anchor':'bar']):
  MP([77,42],[78,55],[79,82],[A([65,34],[62,17]),A([92,34],[93,17])],
    [L([72,96],[70,112]),L([86,96],[89,112])],[band?'anchor':'bar']);
const pushPose=(low,incline=false,wall=false)=>{
  if (wall) return low?
    MP([48,31],[59,43],[85,74],[A([33,57],[25,43]),A([37,57],[25,43])],
      [L([91,94],[99,112]),L([97,93],[105,112])],['wall']):
    MP([62,27],[70,42],[91,74],[A([46,45],[25,43]),A([49,45],[25,43])],
      [L([98,93],[104,112]),L([104,93],[110,112])],['wall']);
  if (incline) return low?
    MP([30,65],[43,75],[88,92],[A([35,92],[27,88]),A([39,92],[31,88])],
      [L([110,101],[137,112]),L([115,103],[142,112])],['benchHigh']):
    MP([36,49],[47,62],[90,83],[A([39,78],[27,88]),A([43,78],[31,88])],
      [L([112,96],[137,112]),L([117,98],[142,112])],['benchHigh']);
  return low?
    MP([25,84],[41,91],[90,101],[A([30,101],[39,112]),A([34,101],[43,112])],
      [L([112,106],[140,112]),L([117,107],[145,112])]):
    MP([26,59],[42,72],[90,90],[A([36,91],[39,112]),A([40,91],[43,112])],
      [L([113,101],[140,112]),L([118,102],[145,112])]);
};
const bandPullPose=down=>MP([78,42],[78,55],[78,83],down?
  [A([59,71],[64,48]),A([97,71],[93,48])]:
  [A([63,32],[66,15]),A([93,32],[90,15])],
  [L([62,105],[43,112]),L([75,107],[55,112])],['anchor']);
const bandRowPose=draw=>MP([65,25],[72,40],[83,73],draw?
  [A([76,49],[62,47]),A([95,48],[76,47])]:
  [A([47,43],[27,44]),A([51,46],[31,47])],
  [L([77,92],[72,112]),L([91,92],[94,112])],['rowBand']);
const rowPose=(up,band=false)=>up?
  MP([39,34],[54,46],[94,66],[A([39,64],[54,79]),A([77,42],[91,61])],
    [L([84,89],[78,112]),L([108,89],[115,112])],[band?'rowBand':'rowWeight']):
  MP([39,34],[54,46],[94,66],[A([39,64],[54,79]),A([66,66],[67,86])],
    [L([84,89],[78,112]),L([108,89],[115,112])],[band?'rowBand':'rowWeight']);
const pressPose=(up,band=false)=>stand(up?
  [A([53,22],[49,8]),A([103,22],[107,8])]:
  [A([52,55],[56,36]),A([104,55],[100,36])],[band?'footBand':'weights']);
const lateralPose=up=>stand(up?
  [A([45,42],[24,42]),A([111,42],[132,42])]:
  [A([60,59],[55,78]),A([96,59],[101,78])],['weights']);
const floorPress=(up)=>MP([24,96],[42,103],[86,107],up?
  [A([39,78],[42,49]),A([45,78],[48,49])]:
  [A([31,105],[43,88]),A([37,105],[49,88])],
  [L([105,82],[126,112]),L([112,83],[133,112])],['weights']);
const hingePose=low=>low?
  MP([43,40],[55,51],[95,65],[A([61,73],[67,91]),A([66,73],[72,91])],
    [L([88,89],[85,112]),L([100,89],[99,112])],['weights']):
  MP([73,24],[78,40],[83,73],[A([64,58],[66,78]),A([91,58],[93,78])],
    [L([77,92],[74,112]),L([89,92],[94,112])],['weights']);
const bridgePose=up=>MP([24,98],[42,105],up?[83,76]:[83,107],
  [A([59,109],[70,111]),A([63,110],[75,112])],
  [L([109,81],[132,112]),L([115,83],[139,112])]);
const lungePose=low=>low?
  MP([73,25],[78,40],[82,72],[A([65,57],[68,74]),A([91,57],[95,74])],
    [L([55,79],[53,112]),L([112,106],[137,112])]):
  MP([74,24],[79,40],[83,72],[A([65,58],[68,77]),A([92,58],[95,77])],
    [L([76,92],[73,112]),L([89,92],[92,112])]);
const deadBugPose=long=>MP([24,98],[41,104],[83,108],long?
  [A([29,83],[10,73]),A([44,72],[45,45])]:
  [A([43,72],[46,44]),A([49,72],[52,44])],
  long?[L([119,91],[149,108]),L([94,76],[124,76])]:
    [L([94,76],[124,76]),L([100,78],[130,78])]);
const reversePose=up=>MP([24,98],[42,105],up?[78,93]:[83,108],
  [A([59,109],[72,111]),A([63,110],[76,112])],
  up?[L([75,63],[100,43]),L([81,64],[106,45])]:
    [L([94,76],[124,76]),L([100,78],[130,78])]);
const plank=()=>MP([29,64],[44,76],[93,92],
  [A([45,110],[68,112]),A([50,109],[73,111])],
  [L([118,103],[140,112]),L([123,104],[145,112])]);
const pronePose=up=>MP([26,99],[43,105],[88,107],
  up?[A([55,98],[37,88]),A([59,98],[41,88])]:
    [A([55,108],[37,102]),A([59,108],[41,102])],
  [L([112,109],[140,112]),L([118,110],[145,112])]);
const pikePose=low=>low?
  MP([43,96],[53,85],[91,53],[A([35,91],[39,112]),A([40,91],[44,112])],
    [L([115,82],[138,112]),L([120,84],[143,112])]):
  MP([48,84],[57,74],[94,49],[A([47,93],[39,112]),A([51,94],[44,112])],
    [L([116,81],[138,112]),L([121,83],[143,112])]);
const MOVE_POSES={
  pull:[pullPose(false),pullPose(true)],bandPull:[bandPullPose(false),bandPullPose(true)],
  push:[pushPose(false),pushPose(true)],incline:[pushPose(false,true),pushPose(true,true)],
  wallPush:[pushPose(false,false,true),pushPose(true,false,true)],
  squat:[squatSide(false,true),squatSide(true,true)],bodySquat:[squatSide(false),squatSide(true)],
  row:[rowPose(false),rowPose(true)],bandRow:[bandRowPose(false),bandRowPose(true)],
  shoulder:[pressPose(false),pressPose(true)],bandShoulder:[pressPose(false,true),pressPose(true,true)],
  lateral:[lateralPose(false),lateralPose(true)],
  bandLateral:[{...lateralPose(false),props:['footBand']},{...lateralPose(true),props:['footBand']}],floor:[floorPress(true),floorPress(false)],
  hinge:[hingePose(false),hingePose(true)],bridge:[bridgePose(false),bridgePose(true)],
  lunge:[lungePose(false),lungePose(true)],deadBug:[deadBugPose(false),deadBugPose(true)],
  reverse:[reversePose(false),reversePose(true)],plank:[plank(),plank()],
  proneW:[pronePose(false),pronePose(true)],pike:[pikePose(false),pikePose(true)]
};
const MOVE_LABELS={
  pull:['Hang','Hochziehen'],bandPull:['Arme lang','Ellenbogen senken'],
  push:['Stütz','Absenken'],incline:['Stütz erhöht','Absenken'],wallPush:['Stand','Zur Wand'],
  squat:['Stand','Beugen'],bodySquat:['Stand','Beugen'],row:['Arm lang','Rudern'],
  bandRow:['Arme lang','Rudern'],shoulder:['Start','Drücken'],bandShoulder:['Start','Drücken'],
  lateral:['Arme unten','Anheben'],bandLateral:['Arme unten','Anheben'],floor:['Arme oben','Absenken'],hinge:['Stand','Hüfte zurück'],
  bridge:['Boden','Becken heben'],lunge:['Stand','Schritt zurück'],deadBug:['Start','Strecken'],
  reverse:['Start','Becken rollen'],plank:['Position','Halten'],proneW:['Bauchlage','W anheben'],
  pike:['Stütz','Kopf senken']
};
const mpShift=(p,x,y)=>[p[0]+x,p[1]+y];
const mpPoint=p=>p.join(',');
function mpLimb(points,color,width) {
  const d=points.map(mpPoint).join(' ');
  return `<polyline points="${d}" fill="none" stroke="#101c23" stroke-width="${width+3}" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function mpTorso(s,h) {
  const dx=h[0]-s[0],dy=h[1]-s[1],len=Math.hypot(dx,dy)||1,n=[-dy/len,dx/len];
  const side=(p,v)=>[p[0]+n[0]*v,p[1]+n[1]*v];
  return [side(s,10),side(h,8),side(h,-8),side(s,-10)].map(mpPoint).join(' ');
}
function mpProps(p) {
  const props=p.props||[], hands=p.arms.map(a=>a[1]);
  const weight=([x,y])=>`<g stroke="#bce9ce" stroke-width="2.5" stroke-linecap="round"><path d="M${x-6} ${y}h12"/><path d="M${x-6} ${y-4}v8m12-8v8" stroke-width="3.5"/></g>`;
  return props.map(prop=>{
    if (prop==='bar') return '<path d="M43 13H112" stroke="#a9c5cb" stroke-width="4" stroke-linecap="round"/><path d="M47 13v-7m61 7V6" stroke="#536970" stroke-width="3"/>';
    if (prop==='anchor') return `<path d="M78 6v8M78 14L${hands[0][0]} ${hands[0][1]}M78 14L${hands[1][0]} ${hands[1][1]}" fill="none" stroke="#70d7cf" stroke-width="2.5"/>`;
    if (prop==='footBand') return `<path d="M65 111L${hands[0][0]} ${hands[0][1]}M92 111L${hands[1][0]} ${hands[1][1]}" fill="none" stroke="#70d7cf" stroke-width="2"/>`;
    if (prop==='rowBand') return `<path d="M13 45L${hands[1][0]} ${hands[1][1]}" stroke="#70d7cf" stroke-width="2.5"/><circle cx="13" cy="45" r="3" fill="#70d7cf"/>`;
    if (prop==='weights') return hands.map(weight).join('');
    if (prop==='rowWeight') return weight(hands[1])+'<path d="M18 80h40m-35 0v30m30-30v30" stroke="#657983" stroke-width="3" stroke-linecap="round"/>';
    if (prop==='chest') return weight([(hands[0][0]+hands[1][0])/2,(hands[0][1]+hands[1][1])/2]);
    if (prop==='wall') return '<path d="M23 18v94" stroke="#657983" stroke-width="5"/><path d="m14 26 7-6m-7 20 7-6m-7 20 7-6m-7 20 7-6m-7 20 7-6m-7 20 7-6" stroke="#40535c" stroke-width="2"/>';
    if (prop==='benchHigh') return '<path d="M15 89h30m-25 0v23m21-23v23" stroke="#657983" stroke-width="4" stroke-linecap="round"/>';
    return '';
  }).join('');
}
function mpFigure(p) {
  const offsets=p.front?[[-7,0],[7,0]]:[[-4,-3],[0,0]];
  const limb=(i,which,color,width)=>{
    const start=mpShift(which==='arm'?p.s:p.h,...offsets[i]);
    return mpLimb([start,...(which==='arm'?p.arms[i]:p.legs[i])],color,width);
  };
  const far=limb(0,'leg','#4e7777',6)+limb(0,'arm','#4e7777',5);
  const near=limb(1,'leg','#83b9aa',7);
  const h=p.head,s=p.s, neck=mpLimb([h,s],'#99b7b2',5);
  return `${far}${near}${neck}<polygon points="${mpTorso(p.s,p.h)}" fill="#6ba294" stroke="#192a30" stroke-width="2" stroke-linejoin="round"/>
    ${limb(1,'arm','#c6ff47',6)}<circle cx="${h[0]}" cy="${h[1]}" r="8" fill="#b9d1c5" stroke="#263c40" stroke-width="2"/>
    <circle cx="${s[0]}" cy="${s[1]}" r="3.4" fill="#d2ff74"/><circle cx="${p.h[0]}" cy="${p.h[1]}" r="3.2" fill="#d2ff74"/>`;
}
function moveIllustration(id) {
  const poses=MOVE_POSES[id], labels=MOVE_LABELS[id]; if (!poses||!labels) return '';
  const panel=(p,i)=>`<svg viewBox="0 0 156 122" role="img" aria-label="${esc(labels[i])}">
    <defs><linearGradient id="move-bg-${id}-${i}" x2="0" y2="1"><stop stop-color="#21343a"/><stop offset="1" stop-color="#142128"/></linearGradient></defs>
    <rect width="156" height="122" rx="12" fill="url(#move-bg-${id}-${i})"/>
    <path d="M8 113H148" stroke="#50656b" stroke-width="1.5"/>
    ${mpProps(p)}${mpFigure(p)}</svg>`;
  return `<figure class="move-figure"><div class="move-frames">
    <div>${panel(poses[0],0)}<span>${esc(labels[0])}</span></div>
    <span class="move-arrow" aria-hidden="true">→</span>
    <div>${panel(poses[1],1)}<span>${esc(labels[1])}</span></div>
    </div><figcaption>Bewegungsskizze · kontrolliert und schmerzfrei ausführen</figcaption></figure>`;
}
