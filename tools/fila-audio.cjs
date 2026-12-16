// 弦光 / FILAMENT. 150 BPM with a two-beat pickup. 16 s at 48 kHz.
// All instruments, ambience and action sounds are synthesized here.
// Rebuild from the repository root with node tools/fila-audio.cjs.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {abs,cos,sin,exp,PI,min,max,round,sqrt,tanh,log10}=Math;
const TAU=2*PI,sr=48000,N=16*sr;
const array=(n=N)=>new Float64Array(n);
const hz=k=>440*2**((k-69)/12);
const clamp=x=>max(0,min(1,x)),mix=(a,b,x)=>a+x*(b-a);
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const lp=f=>1-exp(-TAU*f/sr);
let seed=0x31ce2581;
function random(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
const noise=()=>2*random()-1;
const bus=()=>({l:array(),r:array(),a:array(),b:array()});
const score=bus(),stage=bus();

// Start with the dry signal, then route a fraction to the station's
// reflections. All gestures use sample times, including moving sources.
function event(tr,at,length,level,pan,send,render){
  const first=round(at*sr),n=round(length*sr),move=typeof pan==='function';
  let left=0,right=0;
  function place(p){
    left=sqrt(clamp(.5-.5*p));right=sqrt(clamp(.5+.5*p));
  }
  if(!move)place(pan);
  for(let j=0;j<n&&first+j<N;j++){
    const u=j/n,v=render(j/sr,u,j)*level*min(1,j/10,(n-1-j)/173);
    const k=j+first;
    if(k<0)continue;
    if(move)place(pan(u));
    const a=v*left,b=v*right;
    tr.l[k]+=a;tr.r[k]+=b;tr.a[k]+=send*a;tr.b[k]+=send*b;
  }
}

// A damped oscillator supplies one resonance of a string or a struck surface.
function mode(data,freq,amp,decay,phase=0){
  const step=TAU*freq/sr,g=exp(-1/(sr*decay));
  const c=2*g*cos(step),d=g*g,limit=min(data.length,round(decay*sr*9));
  let a=amp*sin(phase-step)/g,b=amp*sin(phase);
  for(let i=0;i<limit;i++){
    data[i]+=b;
    const v=c*b-d*a;a=b;b=v;
  }
}

// Piano strings are stretched a little further out of tune at each
// partial. The hammer excites a second, slightly shorter string.
const keys=new Map();
function piano(at,key,amp,len=1.06,pan=.08){
  if(!keys.has(key)){
    const f=hz(key),partial=[1,.58,.33,.18,.135,.124,.051,.07,.039,.021,.014,.011];
    const wave=array(round(2.3*sr)),life=min(1.55,(270/f)**.38);
    for(let j=0;j<partial.length;j++){
      const n=j+1,freq=f*n*sqrt(1+.00019*(n*n-1));
      if(freq>13000)break;
      const gain=partial[j]/(1+(.00022*freq)**2),decay=life*(.87/n**.74+.068);
      mode(wave,freq*.99925,gain*.64,decay,.43*j);
      mode(wave,freq*1.00085,gain*.45,decay*.86,.61*j);
    }
    keys.set(key,wave);
  }
  const wave=keys.get(key);
  let felt=0;
  event(score,at,min(len,2.3),amp,pan,.66,(t,u,i)=>{
    felt+=.31*(noise()-felt);
    const edge=.31*felt*exp(-t*112);
    return smooth((1-u)*3.8)*(wave[i]*(1-exp(-t*1020))+edge);
  });
}

// A different wavetable per register preserves the upper harmonics on
// short notes. Long bow strokes introduce vibrato only after the attack.
const bows=new Map(),period=2048;
function bowTable(note){
  if(!bows.has(note)){
    const f=hz(note),w=array(period+1);
    for(let n=1;n<=24&&n*f<10400;n++){
      const band=n*f,body=exp(-(((band-475)/285)**2)),edge=exp(-(((band-2350)/740)**2));
      const gain=(.64+.61*body+.39*edge)/(n**1.21*(1+(band/4800)**2));
      for(let j=0;j<period;j++)w[j]+=gain*sin(j*TAU*n/period+.23*n*n);
    }
    w[period]=w[0];bows.set(note,w);
  }
  return bows.get(note);
}
function bow(at,len,note,amp,pan,short=false){
  const w=bowTable(note),step=period*hz(note)/sr;
  const rate=TAU*(4.7+random()),shift=TAU*random(),pressure=.88+.12*random();
  let phase=period*random(),grain=0;
  const detune=1+.0021*noise()+.0016*pan;
  event(score,at,len,amp,pan,short?.36:.56,(t,u)=>{
    const vib=short?0:.0047*smooth(t/.16)*sin(t*rate+shift);
    phase+=step*(detune+vib-.013*exp(-47*t));
    if(phase>=period)phase-=period;
    const i=phase|0;
    const env=short?(1-exp(-480*t))*exp(-u*3.5)*smooth(3-3*u):
      smooth(t/min(.116,len*.24))*smooth((1-u)*3.46)*(.94+.06*sin(13*t+shift));
    grain+=.29*(noise()-grain);
    const resin=grain*(.107+.69*exp(-74*t));
    return pressure*env*(mix(w[i],w[i+1],phase-i)+resin);
  });
}
function lead(at,len,note,gain){
  piano(at,note,gain*.91,len+.34,.115);
  bow(at+.016,len+.085,note,gain*.44,-.58);
  bow(at+.024,len+.12,note,gain*.38,.52);
}
function bass(at,len,note,gain){
  const f=hz(note);
  event(score,at,len,gain,0,.067,(t,u)=>{
    const a=TAU*(f*t+.024*(1-exp(-t*100)));
    return (1-exp(-320*t))*smooth(5-5*u)*exp(-u*.82)*
      (sin(a)+.36*sin(2*a+.12)+.22*sin(3*a)*exp(-13*t)+.18*sin(5*a)*exp(-27*t));
  });
}

// Membrane pitch falls through the strike. The bright brushed rim is
// separate from the low skin so that a hit can have its own direction.
function skin(tr,at,base,amp,life=1,pan=0){
  let tick=0;
  event(tr,at,.88*life,amp,pan,.155,(t,u)=>{
    const a=TAU*(base*t+.9*(1-exp(-94*t))+1.25*(1-exp(-22*t)));
    tick+=.6*(noise()-tick);
    return (1-exp(-1450*t))*exp(-t*9/life)*(sin(a)+.4*sin(a*1.52)*exp(-17*t)+
      .205*sin(a*2.21)*exp(-26*t)+.52*tick*exp(-119*t));
  });
}
function snare(at,amp,pan=-.12){
  let high=0,mid=0;
  event(score,at,.39,amp,pan,.39,t=>{
    const air=noise();
    high+=.68*(air-high);mid+=.17*(high-mid);
    const a=TAU*(181*t+.28*(1-exp(-76*t)));
    return .76*sin(a)*exp(-27*t)+.31*sin(1.59*a)*exp(-51*t)+
      (high-.61*mid)*1.28*(1+.23*cos(505*t))*exp(-18*t);
  });
}
function metal(at,len,amp,pan){
  let low=0,a=0;
  event(score,at,len,amp,pan,.23,(t,u)=>{
    const v=noise();a+=.84*(v-a);low+=.475*(a-low);
    return (a-low)*exp(-5.5*u)*(.87+.13*sin(t*77));
  });
}

// Each row holds the time, bass note, piano and string voicing,
// and a dynamic level. The low pulse stops for the eye close-up.
const harmony=[
  [0,40,[56,59,63,66,71],.17],
  [.8,33,[52,57,61,64,71],.56],
  [1.6,35,[54,59,63,66,71],.78],
  [2.4,37,[52,56,61,64,71],1.05],
  [3.2,35,[54,59,63,66,71],.91],
  [4,33,[52,57,61,64,71],1.07],
  [4.8,32,[52,56,59,64,68],.96],
  [5.6,35,[54,59,63,66,71],1.01],
  [6.4,39,[54,59,63,66,71],1],
  [7.2,37,[52,56,61,64,71],1.02],
  [8,32,[54,56,59,63,68],.49],
  [8.8,33,[52,57,61,64,71],.46],
  [9.6,35,[54,59,63,66,71],.85],
  [10.4,30,[54,57,61,64,69],1.08],
  [11.2,35,[54,59,64,66,71],.52],
  [12,40,[52,56,59,64,71],1.27],
  [12.8,39,[54,59,63,66,71],.96],
  [13.2,37,[52,56,61,64,71],.93],
  [13.6,33,[52,57,61,64,71],.84],
  [14.4,35,[54,59,64,66,71],.43],
  [15.2,40,[52,56,59,64,71],.26]
];
for(let j=0;j<harmony.length;j++){
  const [at,root,ch,gain]=harmony[j],len=(harmony[j+1]?.[0]??16)-at;
  const drive=(at>=2.4&&at<8)||at===10.4||(at>=12&&at<13.6);
  bass(at,len*.91,root,(drive?.173:.096)*gain);
  if(drive&&len>.5)bass(at+.41,.34,root+12,.082*gain);
  // Stagger the section slightly across the stereo field.
  for(let i=0;i<ch.length;i++){
    const pan=[-.51,.58,-.73,.82,-.21][i];
    const duration=at===11.2?.46:len+.28;
    bow(at-.084+i*.013,duration,ch[i],gain*(i===4?.032:.049),pan);
    if(i===3||i===1)bow(at-.066+i*.013,duration,ch[i],gain*.034,-pan);
  }
  const pattern=drive?[0,2,1,3]:[0,2,4,3];
  for(let k=0;k<4&&k*.2<len-.03;k++){
    if(at===11.2&&k>0)break;
    const t=at+.2*k+(k%2?.004:0);
    piano(t,ch[pattern[k]],(k===0?.095:.076)*gain,drive?.42:.76,-.26+.15*k);
    if(drive){
      const n=ch[[0,1,2,1][k]];
      bow(t,.187,n,.128*gain,-.32,true);
      bow(t+.009,.19,n+12,.084*gain,.53,true);
      if(k%2===1)bow(t+.101,.13,ch[0],.085*gain,.18,true);
    }
  }
}

// The three-note station chime becomes the character's running theme,
// comes back alone in the close-up and opens into the high register.
for(const [at,note,len,gain] of [
  [.14,68,.31,.069],[.40,71,.29,.085],[.60,73,.25,.078],
  [.8,76,.58,.154],[1.4,75,.22,.109],[1.6,71,.38,.148],[2,66,.2,.095],[2.2,68,.23,.123],
  [2.4,73,.4,.19],[2.8,71,.2,.149],[3,68,.38,.162],[3.4,71,.21,.153],[3.6,75,.4,.177],
  [4,73,.52,.183],[4.6,76,.2,.165],[4.8,80,.42,.187],[5.2,78,.2,.165],[5.4,76,.22,.154],
  [5.6,75,.55,.192],[6.2,71,.2,.164],[6.4,78,.4,.198],[6.8,76,.2,.157],[7,75,.2,.156],
  [7.2,73,.4,.188],[7.6,71,.2,.137],[7.8,68,.25,.14],[8,66,.5,.132],
  [8.6,68,.26,.085],[8.8,71,.29,.094],[9,73,.22,.113],[9.2,76,.56,.165],
  [9.8,78,.23,.151],[10,80,.41,.174],[10.4,81,.39,.205],[10.8,80,.2,.17],[11,78,.2,.164],
  [11.2,75,.46,.133],[12,80,.4,.219],[12.4,78,.2,.172],[12.6,80,.24,.181],[12.8,83,.39,.20],
  [13.2,80,.21,.18],[13.4,78,.22,.153],[13.6,76,.41,.181],
  [14,73,.2,.123],[14.2,71,.21,.109],[14.4,66,.3,.097],[14.8,68,.38,.079],[15.2,64,.69,.065]
]){
  if(at<.8||(at>=8.6&&at<9.2)||at>=14)piano(at,note,gain,len+.55);
  else lead(at,len,note,gain);
}

for(const [bar,gain] of [[2.4,.92],[4,1],[5.6,1],[7.2,.7],[10.4,1],[12,1.13]]){
  const len=bar===7.2||bar===10.4?.8:1.6;
  for(let i=0;i<8&&.2*i<len;i++){
    const t=bar+.2*i;
    if([0,3,4,7].includes(i))skin(score,t,58,i===0?.29*gain:.234*gain,.72);
    if(i===2||i===6)snare(t,.195*gain);
    metal(t,(i%2?.13:.27),gain*(i%2?.065:.082),.4-.1*i);
  }
  metal(bar,1.35,.12*gain,.48);
}
for(const [t,g,k] of [[1.5,.173,72],[1.92,.123,86],[2.11,.132,99],[2.26,.133,119],
  [9.6,.193,71],[9.82,.138,86],[10.04,.172,91],[10.22,.157,102],[10.28,.153,121]])
  skin(score,t,k,g,.6,t%1-.5);

// Sound anchors in seconds. They are independent of the score grid.
const hit={guard:2.40,duck:3.60,palm:5.12,kick:6.56,wing:7.12,slide:8.08,
  leap:10.36,fracture:12,boots:13.20};
seed=0x1527390a;

// A pass has a pressure wave and a bright, narrower slipstream. Both
// sweep across the stereo field, but the top edge arrives a little later.
function air(at,len,amp,low,high,from,to,peak=.52,flutter=0){
  let a=0,b=0,c=0,grain=0;
  const variation=.93+.14*random(),phase=TAU*random();
  event(stage,at,len,amp,u=>mix(from,to,smooth((u-.15)/.7)),.33,(t,u)=>{
    const rise=u<peak?smooth(u/peak):smooth((1-u)/(1-peak));
    const f=mix(low,high,smooth(u))*variation*(1+.12*cos(13*t+phase));
    const k=lp(f);
    a+=k*(noise()-a);b+=k*(a-b);c+=lp(.22*f)*(b-c);
    grain+=.026*(noise()-grain);
    const chop=flutter?(.77+.23*sin(phase+t*TAU*flutter+1.6*sin(t*22))):1;
    return rise*chop*(b-c)*sqrt(sr/f)*(.92+grain);
  });
}
function pass(at,len,gain,from,to,shade){
  air(at-len*.56,len,gain*.86,shade*188,shade*627,from,to,.56);
  air(at-len*.355,len*.78,gain*.58,shade*2750,shade*896,from,to,.49);
}
function cloth(at,len,amp,pan){
  // Different-sized folds flutter independently rather than chopping the
  // whole sound on and off. Preserve some room for the close-up.
  air(at,len,amp*.27,430,1390,pan,pan*.6,.39,8);
  for(let j=0;j<11;j++){
    const d=random()*.89;
    air(at+len*d,len*(.11+random()*.26),amp*(1-d)*.28,2100,4650,pan*.93,pan,.39);
  }
}
function flap(at,amp,pan){
  air(at,.36,amp*.91,99,345,pan,pan*.43,.38,5);
  air(at+.08,.268,amp*.39,985,212,pan,pan*.88,.32,23);
  for(let i=0;i<5;i++){
    const p=mix(pan,pan*.38,i*.25);
    air(at+.055+i*.022,.127,amp*.17,3260-i*362,720,p,p*.78,.39);
  }
}
function chime(at,note,level,pan,len=1){
  const n=round(len*sr),wave=array(n),f=hz(note);
  for(const [ratio,gain,fall] of [[1,1,.36],[2.011,.45,.18],[2.772,.24,.106],[4.08,.21,.12],[5.97,.12,.081]]){
    if(f*ratio<15000)mode(wave,ratio*f,gain,fall*len,.05*ratio);
  }
  event(stage,at,len,level,pan,.67,(t,u,j)=>wave[j]*(1-exp(-917*t))*smooth((1-u)*4));
}
function silk(at,len,gain,start,end,p0,p1){
  let a=0;
  event(stage,at,len,gain,u=>mix(p0,p1,smooth(u)),.49,(t,u)=>{
    a+=TAU/sr*hz(mix(start,end,smooth(u))+.12*sin(29*t));
    return sin(PI*u)**1.6*(.86+.14*cos(48*t))*(sin(a)+.35*sin(2.007*a)+.14*sin(3.1*a));
  });
}
function motes(at,len,num,gain,pan){
  const notes=[76,80,83,85,87,88,90,92,95,97];
  for(let i=0;i<num;i++){
    const t=random()**1.56,side=noise(),power=(.83-.41*t)*(.44+.56*random());
    chime(at+t*len,notes[round(random()*9)]+.05*noise(),gain*power,mix(pan,side,.35+t*.62),.19+random()*.43);
  }
}
// Attack and release come from a short click against a damped set
// of modes. The wing and the rail take very different sets of modes.
function tap(at,volume,pan,base,len){
  const wave=array(round(sr*len));
  for(const [ratio,gain,duration] of [[1,1,.156],[1.51,.72,.123],[2.29,.49,.078],
    [3.57,.39,.054],[5.33,.26,.041],[8.02,.20,.031],[12.61,.12,.029]]){
    mode(wave,base*ratio*(1+.017*noise()),gain,len*duration,.12);
  }
  let dust=0;
  event(stage,at,len,volume,pan,.32,(t,u,i)=>{
    const v=noise();dust+=.44*(v-dust);
    return wave[i]+exp(-65*t)*(1.57*dust+.41*v);
  });
}
function boot(at,pan,gain){
  tap(at,.142*gain,pan,253,.24);
  tap(at+.046,.048*gain,pan,350,.26);
  skin(stage,at,94,.196*gain,.41,pan);
  air(at-.014,.104,.114*gain,1240,420,pan,pan,.21);
}
function blow(at,amp,pan,base){
  skin(stage,at,base,.65*amp,.9,pan*.28);
  tap(at,.251*amp,pan,base*3.1,.33);
  tap(at+.014,.142*amp,pan,base*4.7,.185);
  air(at,.156,.237*amp,4400,1370,pan,pan,.15);
  air(at+.015,.43,.24*amp,553,120,pan,-pan,.165);
}

// Cracks fan out as a cluster of tiny non-harmonic resonances. Their
// attack is short enough that the pitched paper-bird motif survives.
function splinters(at){
  for(let j=0;j<63;j++){
    const age=random()**1.7,pan=noise()*(.49+age*.49);
    const f=620+random()**2*3050,duration=.062+.264*random();
    const wave=array(round(duration*sr));
    mode(wave,f,1,.134*duration);
    mode(wave,f*1.617,.64,.096*duration);
    mode(wave,f*2.462,.34,.053*duration);
    event(stage,at+age*.68,duration,.046*(1-.84*age),pan,.54,(t,u,i)=>
      wave[i]+exp(-218*t)*noise());
  }
}

// Platform breeze, scarf, brake chime and the first open wing.
for(const side of [-1,1]){
  air(-1.5,4,.037,233,790,side*.84,side*.49,.45);
  air(-.35,2.18,.038,530,280,side*.37,side*.67,.49);
  air(7.8,3.83,.035,461,762,side*.78,side*.34,.28);
  air(13.16,3.79,.055,240,750,side*.8,side*.44,.51);
}
cloth(.26,.83,.048,-.41);cloth(1.18,.41,.064,-.28);
chime(.14,80,.044,-.28,1.31);chime(.40,83,.038,.33,1.12);
// The pressure peak sits within each selected downstroke of the raven.
for(const [at,amp] of [[.05,.061],[.74,.066],[1.57,.155],[2.55,.151],[3.23,.164],
  [4.01,.077],[4.60,.061],[5.31,.119],[5.87,.084],[6.99,.202],[7.752,.073],
  [8.41,.053],[9.23,.06],[10.2,.065]])flap(at,amp,.64);

// The first pass is caught. The second passes all the way across.
pass(hit.guard-.094,.51,.235,.93,-.18,1.19);
silk(2.13,.268,.077,71,83,-.59,-.08);
blow(hit.guard,.75,-.195,59);
chime(hit.guard,76,.159,-.2,1.12);chime(hit.guard+.017,83,.113,.15,1.04);
motes(hit.guard+.04,.42,12,.05,0);
pass(hit.duck,.452,.284,.96,-.86,1.39);
silk(hit.duck-.173,.359,.089,66,49,.86,-.84);
cloth(hit.duck-.045,.36,.129,-.46);
tap(3.765,.131,-.43,162,.22);

// Three rail contacts, a close palm impact and an airborne kick.
for(const [t,pan,gain] of [[4.12,-.49,.75],[4.47,-.31,.79],[4.82,-.08,.94]])boot(t,pan,gain);
cloth(4.03,.83,.075,-.44);
pass(hit.palm-.07,.259,.19,-.47,.19,1.09);
blow(hit.palm,.98,.13,61);
chime(hit.palm,80,.088,.1,.89);motes(hit.palm+.019,.32,9,.052,.18);
air(5.37,.51,.091,430,1960,.09,.42);
cloth(5.71,.7,.082,-.066);
pass(hit.kick-.082,.44,.247,-.23,.55,1.32);
silk(hit.kick-.327,.313,.064,74,86,-.33,.4);
blow(hit.kick,1.05,.29,56);
chime(hit.kick,78,.127,.26,.78);chime(hit.kick+.026,90,.059,.39,.71);

// A lower, rougher counterstroke throws the hero back to the left.
pass(hit.wing-.027,.41,.211,.63,-.34,.73);
blow(hit.wing,1.08,.1,48);flap(hit.wing+.004,.196,-.2);
cloth(7.39,.53,.123,-.21);
pass(7.71,.642,.122,.24,-.69,.91);
boot(hit.slide,-.51,1.07);
air(hit.slide+.01,.528,.124,1890,430,-.32,-.66,.23,37);
for(let j=0;j<14;j++){
  const drift=random();
  tap(hit.slide+.05+drift*.3,.019*(1-drift),-.45,309+random()*78,.11);
}

// The close-up is quiet enough to hear the luminous filaments spin up.
cloth(8.63,.64,.048,-.22);
for(const [j,note] of [76,80,83,85,90,92].entries()){
  chime(8.91+.29*j-.011*j*j,note,.034+j*.004,-.56+.19*j,.83);
}
silk(9.12,1.17,.031,71,83,-.7,.36);
air(9.34,.96,.101,288,2460,.39,-.26,.79);
boot(hit.leap,-.23,1.02);
pass(hit.leap+.137,.505,.181,-.43,.28,1.36);
silk(hit.leap,.467,.045,73,88,-.38,.58);
cloth(10.74,.52,.134,.1);motes(10.64,.76,13,.041,.12);
skin(stage,11.29,52,.255,.76);
chime(11.341,87,.069,.19,.684);
air(11.15,.658,.082,1560,244,-.77,.4,.28);
// Hold a muted, suspended fifth in the airborne close-up. The last
// few frames leave only a faint echo before the sudden bright chord.
for(const [note,pan] of [[71,-.6],[78,.62]]){
  const f=hz(note);
  event(stage,11.27,.572,.024,pan,.55,(t,u)=>
    sin(PI*u)**1.8*(sin(TAU*f*t)+.34*sin(TAU*2.001*f*t)));
}

// The last contact breaks into small high echoes. Leave a narrow
// space for the first sheet of paper, then catch the hero's weight.
blow(hit.fracture,1.49,.09,43);
skin(stage,hit.fracture+.022,74,.32,1.14);
tap(hit.fracture+.026,.165,-.29,305,.21);
for(const [j,note] of [76,83,88,92,97].entries())chime(hit.fracture+.021*j,note,.149-j*.02,-.43+.21*j,1.03);
air(hit.fracture+.005,.64,.231,3120,267,-.14,.33,.116);
splinters(hit.fracture+.032);
motes(hit.fracture+.012,.94,34,.065,.065);
for(const side of [-1,1]){
  air(hit.fracture+.069,.8,.159,660,2460,.14*side,.87*side,.31);
  cloth(hit.fracture+.43,.448,.134,.6*side);
}
boot(hit.boots,.327,1.06);boot(hit.boots+.143,.205,.52);
cloth(13.225,.537,.102,.35);
for(let j=0;j<9;j++){
  const t=13.71+.234*j+noise()*.082;
  cloth(t,.21+random()*.16,.075*(1-j/13),noise()*.82);
}
chime(14.16,83,.053,.49,.89);chime(14.83,80,.036,-.47,1.02);

// Carry one continuous gust across the loop. At the exact boundary
// the pitched rail overtones meet at zero while the air tapers briefly.
function coastalWind(side){
  const samples=array();
  let air=0,gust=0,wave=0;
  for(let i=-sr;i<sr;i++){
    const t=i/sr,grain=noise();
    air+=.13*(grain-air);gust+=.034*(air-gust);wave+=.011*(gust-wave);
    const water=(.22*(gust-wave)+.034*(air-gust))*smooth(abs(i)/36);
    const track=.011*sin(TAU*t*hz(40))+.006*sin(TAU*t*(hz(47)+side*.27))+
      .008*sin(TAU*t*(hz(56)+side*1.2))-.002*sin(TAU*t*(hz(71)+side*2.2));
    samples[i<0?N+i-1:i]=(water+track)*smooth((t+.75)/.39)*smooth((.56-t)/.4);
  }
  return samples;
}
const windL=coastalWind(-1),windR=coastalWind(1);

// An eight-tap feedback delay network, diffuse in the open air and
// much shorter around the platform. Low frequencies leave the space first.
function station(tr,delays,duration,air,amount){
  const lines=delays.map(n=>array(n)),lo=array(8),hi=array(8),v=array(8);
  const decay=delays.map(n=>10**(-3*n/(sr*duration))/sqrt(8));
  const damping=lp(air),bass=lp(226);
  for(let j=0;j<N;j++){
    for(let k=0;k<8;k++){
      const y=lines[k][j%delays[k]];
      hi[k]+=damping*(y-hi[k]);lo[k]+=bass*(hi[k]-lo[k]);
      v[k]=hi[k]-.75*lo[k];
    }
    tr.l[j]+=amount*(v[0]-v[2]+v[4]-v[6]);
    tr.r[j]+=amount*(v[1]+v[3]-v[5]-v[7]);
    for(let s=1;s<8;s*=2)for(let i=0;i<8;i+=2*s)for(let k=i;k<i+s;k++){
      const a=v[k],b=v[k+s];v[k]=a+b;v[k+s]=a-b;
    }
    for(let k=0;k<8;k++){
      const dry=k%2?tr.b[j]:tr.a[j];
      lines[k][j%delays[k]]=dry*(k<4?.56:-.44)+v[k]*decay[k];
    }
  }
}
station(score,[1757,1987,2221,2371,2749,2987,3299,3659],2.1,4250,.339);
station(stage,[607,863,1051,1201,1399,1657,1933,2203],1.1,5400,.315);

const dips=array();
function space(at,length,amount){
  const start=round((at-.03)*sr),n=round(length*sr);
  for(let i=0;i<n&&start+i<N;i++)dips[start+i]=max(dips[start+i],amount*
    smooth(i/(sr*.029))*smooth((1-i/n)*1.38));
}
for(const [t,len,d] of [[hit.guard,.36,.37],[hit.duck,.24,.25],[hit.palm,.29,.36],[hit.kick,.33,.37],
  [hit.wing,.34,.37],[hit.slide,.36,.33],[hit.leap,.25,.28],[hit.fracture,.48,.54],[hit.boots,.26,.25]])space(t,len,d);

// Separate music and action headroom. Give the fall a real breath
// before the final beat, then return to the chime against the breeze.
const left=array(),right=array();
let subL=0,subR=0,highL=0,highR=0,lowSide=0,energy=0,trim=1,peak=0;
const lo=lp(26),hi=lp(14100),stereo=lp(180);
for(let i=0;i<N;i++){
  const t=i/sr;
  const fader=(1-dips[i])*(1-.92*smooth((t-11.34)/.36)*(1-smooth((t-hit.fracture)/.16)));
  const a=score.l[i]*fader+stage.l[i],b=score.r[i]*fader+stage.r[i];
  subL+=lo*(a-subL);subR+=lo*(b-subR);
  highL+=hi*(a-subL-highL);highR+=hi*(b-subR-highR);
  const side=.5*(highL-highR);
  lowSide+=stereo*(side-lowSide);
  const width=(side-lowSide)*.47-lowSide*.14;
  const l=highL+width,r=highR-width;
  const mag=.5*(l*l+r*r);
  energy+=(mag-energy)*(mag>energy?.0035:.00018);
  const target=min(1,(.043/max(1e-14,energy))**.242);
  trim+=(target-trim)*(target<trim?.006:.00023);
  const fade=smooth(t/.087)*smooth((N-1-i)/(sr*.55));
  left[i]=fade*tanh(l*trim*1.49)+windL[i];
  right[i]=fade*tanh(r*trim*1.49)+windR[i];
  peak=max(peak,abs(left[i]),abs(right[i]));
}
if(!Number.isFinite(peak)||peak<=0)throw Error('Invalid audio peak');
const gain=10**(-2.42/20)/peak;
const wav=Buffer.alloc(44+4*N);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*4,28);
wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(4*N,40);
for(let i=0;i<N;i++){
  wav.writeInt16LE(round(32767*gain*left[i]),44+4*i);
  wav.writeInt16LE(round(32767*gain*right[i]),46+4*i);
}
if(wav.readUInt32LE(44)!==0||wav.readUInt32LE(wav.length-4)!==0)throw Error('Non-zero loop boundary');
fs.writeFileSync(path.join(__dirname,'..','assets','fila.wav'),wav);
const db=x=>(20*log10(max(1e-10,x))).toFixed(2);
for(const [start,end] of [[0,16],[0,1.5],[2.4,2.55],[4,5.12],[5.12,5.27],[6.56,6.71],
    [7.12,7.27],[8.08,8.23],[8.6,10.0],[10.36,10.51],[11.86,12],[12,12.14],[13.2,13.35],[14.2,16]]){
  let l=0,r=0,lr=0,maxAbs=0;
  for(let i=round(start*sr);i<round(end*sr);i++){
    const a=left[i]*gain,b=right[i]*gain;
    maxAbs=max(maxAbs,abs(a),abs(b));l+=a*a;r+=b*b;lr+=a*b;
  }
  console.log(start+'–'+end+' s, dBFS peak '+db(maxAbs)+', RMS '+db(sqrt(.5*(l+r)/((end-start)*sr)))+
    ', R-L '+db(sqrt(r/l))+' dB, correlation '+(lr/sqrt(l*r)).toFixed(2));
}
