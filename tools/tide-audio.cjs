// 潮汐之心 · 唤鲸 / TIDEMAKER. Original score and Foley, 12 s, stereo PCM.
// Run with node tools/tide-audio.cjs. No samples, plugins or third-party code.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { abs, cos, sin, PI, exp, max, min, sqrt, round, tanh, log10 } = Math;
const sr = 48000, count = 12 * sr, TAU = PI * 2;
const buffer = n => new Float64Array(n);
const L = buffer(count), R = buffer(count), sendL = buffer(count), sendR = buffer(count);
const pitch = key => 440 * 2**((key-69)/12);
const clamp = x => max(0,min(1,x));
const mix = (a,b,x) => a + x*(b-a);
const smooth = x => (x=clamp(x), x*x*(3-2*x));
const lp = freq => 1-exp(-TAU*freq/sr);
let seed = 0x72ec46a1;
function rand() {
  seed = Math.imul(1664525,seed)+1013904223 >>> 0;
  return seed/4294967296;
}
const noise = () => 2*rand()-1;

// Fixed sample clocks for synchronisation. All synthesis happens in float.
function voice(start,len,amp,pan,wet,fn) {
  const first=round(start*sr), n=round(len*sr), moving=typeof pan==='function';
  for (let i=0;i<n && i+first<count;i++) {
    const t=i/sr, u=i/n, y=fn(t,u)*amp*min(1,i/12,(n-1-i)/500);
    if (first+i<0) continue;
    const p=moving?pan(u):pan;
    const a=y*sqrt(.5-.5*p),b=y*sqrt(.5+.5*p),k=first+i;
    L[k]+=a; R[k]+=b; sendL[k]+=a*wet;sendR[k]+=b*wet;
  }
}

// Breathy bowed harmonics. Each strand has its own bow phase and slow vibrato.
function strings(start,len,keys,amp,rise,fall,bright=.55) {
  for (const [j,key] of keys.entries()) {
    const freq=pitch(key);
    for (let i=-1;i<=1;i++) {
      const detune=2**((noise()*1.5+i*5)/1200), v=4.1+rand()*.6;
      const phase=rand()*TAU, ph=rand()*TAU, drift=.31+rand()*.19;
      const pan=freq<125?i*.12:i*.61+noise()*.14;
      let a=phase, filtered=0;
      voice(start+rand()*.033,len,amp*(j===0?1.2:1)/2.15,pan,.33,(t,u)=>{
        const env=smooth(t/rise)*smooth((len-t)/fall);
        a+=TAU*freq*detune*(1+.00145*sin(TAU*v*t+ph)+.0009*sin(TAU*t*drift+phase))/sr;
        const b=bright*env;
        filtered+=.17*(noise()-filtered);
        const wave=sin(a)+b*(.53*sin(2*a+ph)+.33*sin(3*a)+.15*sin(4*a+ph)+.13*sin(5*a)+.10*sin(6*a+phase)+.07*sin(7*a));
        return env*(.86+.14*sin(t*TAU*drift+ph))*(wave+.016*filtered);
      });
    }
  }
}
function horn(start,len,key,amp,pan=0) {
  const f=pitch(key);
  let a=0;
  voice(start,len,amp,pan,.22,(t,u)=>{
    const env=smooth(t/.105)*smooth((1-u)*3.2);
    a+=TAU*f/sr*(1-.038*exp(-t*26)+.0019*sin(t*24));
    const bite=.27+.63*env+.4*exp(-((t-.16)**2)/.018);
    return env*tanh(.85*sin(a)+bite*(.32*sin(2*a)+.38*sin(3*a)+.16*sin(4*a)+.11*sin(5*a)));
  });
}

// A conch-like lead doubles a struck metal rim tuned around D minor.
function conch(start,len,key,amp,pan) {
  const f=pitch(key), vib=rand()*TAU;
  let a=0,air=0;
  voice(start,len,amp,pan,.51,(t,u)=>{
    a+=TAU*f/sr*(1-.017*exp(-24*t)+.0035*sin(30*t+vib)*smooth(t/.23));
    air+=.13*(noise()-air);
    return (1-.38*u)*smooth(t/.043)*smooth((1-u)*2.75)*
      (sin(a+.08*air)+.24*sin(2*a+.12)+.052*sin(3*a)+.045*air);
  });
}
function bell(start,key,amp,pan=0,ring=1) {
  const partials=[[1,1,.73],[2.005,.39,.44],[2.77,.16,.19],[4.03,.13,.125],[5.41,.052,.09]];
  for (const [ratio,gain,decay] of partials) {
    const freq=pitch(key)*ratio;
    voice(start,2.95*ring,amp*gain,pan,.67,(t,u)=>
      (1-exp(-480*t))*exp(-t/(decay*ring))*sin(TAU*freq*t+.068*sin(25*t)));
  }
}

// A cloud of water, broad at first, then fine. A moving resonant filter follows
// the crest. Independent fields on both sides keep the center open for the body.
function surf(start,len,amp,lo,hi,peak=.5,width=.82,travel=0) {
  for(const s of [-1,1]){
    let x=0,y=0,z=0,w=0;
    const shift=rand()*TAU, tilt=1+.085*noise();
    const pan=typeof travel==='function'?u=>travel(u)+s*width:
      u=>s*width*(1-abs(travel))+travel*(smooth(u)*2-1);
    voice(start+.009*(s+1),len,.8*amp,pan,.20,(t,u)=>{
      const f=mix(lo,hi,smooth(u))*tilt*(1+.093*sin(7*t+shift));
      const k=lp(f);
      x+=k*(noise()-x);y+=k*(x-y);
      z+=lp(max(45,f*.23))*(y-z);
      w+=lp(43)*(z-w);
      const env=u<peak?smooth(u/peak):smooth((1-u)/(1-peak));
      return env*((y-z)+.29*(z-w))*sqrt(sr/f)*(.81+.12*sin(t*21+shift)+.07*cos(t*32));
    });
  }
}
function bubble(start,key,amp,pan,dur=.14) {
  const f=pitch(key);
  voice(start,dur,amp,pan,.32,(t,u)=>{
    const a=TAU*f*(t+.36*(t+.021*(exp(-t/.021)-1)));
    return (1-exp(-800*t))*exp(-u*6.7)*(sin(a)+.13*sin(2*a));
  });
}
function spray(start,len,number,amp) {
  for(let j=0;j<number;j++){
    const at=rand()**1.6,side=noise()*.92;
    bubble(start+at*len,64+round(rand()*25),amp*(1-.57*at)*(.17+.83*rand()),side,.062+.123*rand());
  }
}

// Heavy stone plates shifting against each other, with short, damped modes.
function stone(start,amp,pan,scale=1) {
  for(const [freq,gain,damp] of [[168,1,13],[257,.63,20],[379,.4,32],[653,.45,30],[870,.23,47],[1249,.14,62]]) {
    const f=freq*scale*(1+noise()*.024);
    voice(start,.48,amp*gain,pan,.26,(t,u)=>sin(TAU*f*t+.27)*exp(-damp*t));
  }
  let a=0,b=0;
  voice(start,.12,amp*2,pan,.24,t=>{
    a+=.48*(noise()-a);b+=.08*(a-b);return (a-b)*exp(-t*51);
  });
}
function drum(start,amp,base,pan=0,life=1) {
  voice(start,1.9*life,amp,pan,.18,(t,u)=>{
    const a=TAU*(base*t+.95*(1-exp(-t*66))+1.7*(1-exp(-t*15)));
    return (1-exp(-720*t))*exp(-5.2*t/life)*(sin(a)+.43*sin(1.53*a)*exp(-8*t)+.23*sin(2.06*a)*exp(-6*t));
  });
}
function fall(start,len,amp,from,to) {
  const slope=(to-from)/len;
  voice(start,len,amp,0,.095,(t,u)=>{
    const a=TAU*(from*t+slope*t*t*.5);
    return smooth(u*1.4)*smooth((1-u)*8)*(sin(a)+.21*sin(2*a));
  });
}

// A pitched moan, an airy upper note and a chest tone glide together.
// Each knot gives seconds from onset, MIDI pitch, pressure, mouth opening.
function whale(start,volume,from,to,notes){
  const len=notes.at(-1)[0],n=round(len*sr),call=buffer(n);
  let j=0,phase=0,stream=0,puff=0,hiss=0,hissLow=0,grain=0,flute=0,body=0;
  let resonance=0,excitation=0;
  const wobble=rand()*TAU;
  for(let i=0;i<n;i++){
    const t=i/sr;
    while(j+2<notes.length&&notes[j+1][0]<=t)j++;
    const [t0,k0,a0,o0]=notes[j],[t1,k1,a1,o1]=notes[j+1];
    const u=smooth((t-t0)/(t1-t0));
    const pressure=mix(a0,a1,u),open=mix(o0,o1,u);
    const air=noise();
    stream+=.006*(air-stream);puff+=.0013*(stream-puff);
    hiss+=.14*(air-hiss);hissLow+=.019*(hiss-hissLow);
    grain+=.027*(noise()-grain);
    const wobbleRate=TAU*(3.92*t+.082*sin(TAU*.8*t))+wobble;
    const key=mix(k0,k1,u)+.145*sin(wobbleRate)+.075*cos(39*t)+2.4*puff;
    const step=TAU/sr*pitch(key);
    phase+=step*(1+.014*stream);
    flute+=step*2*(1+.0086*cos(6*t)+.0156*sin(TAU*1.76*t)+.116*stream);
    body+=step*.5*(1+.004*cos(8*t)+.004*sin(2.62*t)+.058*puff);
    const a=phase+.16*sin(.5*phase)*sin(11*t+wobble)+.71*stream+.04*sin(t*170);
    const chest=(.23+.12*(1-open))*sin(body)+(.87-.22*open)*sin(a)+(.056+.065*open)*sin(a*2+.06);
    const ring=open*(.68*sin(flute)+.107*sin(a*3+.43)+.05*sin(2*flute-.32)+.037*sin(a*5+.44));
    const rasp=(.34+open*.40)*grain*sin(a)+.18*(hiss-hissLow);
    // A lightly driven resonance breathes up through the whistle.
    const f=TAU/sr*(427+1030*open+75*sin(12*t+wobble));
    resonance+=f*excitation;
    excitation+=f*(3.5*air+.29*sin(flute)-resonance-.138*excitation);
    const breath=(.046+.067*open)*(1+.33*sin(38*t))*excitation;
    call[i]=pressure*(.83+.08*sin(11*t+wobble)+.1*open+.51*stream)*(chest+ring+rasp+breath);
  }
  // Fainter, darker copies return from opposite sides of the basin.
  const reflections=[[0,1,1,2450],[.172,.23,-.85,1460],[.367,.12,-.55,957],[.53,.06,.45,780]];
  for(const [delay,gain,pan,cutoff] of reflections){
    const k=lp(cutoff);
    let low=0;
    voice(start+delay,len,volume*gain,u=>pan*mix(from,to,smooth(u)),.85,t=>{
      low+=k*(call[round(t*sr)]-low);
      return low;
    });
  }
}

// Small glassy points carry the color of the creature through the spray.
// The struck edge is slightly inharmonic and decays before the pitched core.
function glint(start,amp,key,pan,life=1){
  for(const [frequency,gain,decay] of [[1,1,.46],[2.018,.26,.26],[3.92,.19,.18],[5.176,.059,.074]]){
    const f=pitch(key)*frequency;
    voice(start,life*1.48,amp*gain,pan,.89,t=>
      (1-exp(-180*t))*exp(-t/(decay*life))*sin(TAU*f*t+.16*sin(19*t)));
  }
}
function shimmer(start,len,keys,volume,left,right) {
  for(let j=0;j<keys.length;j++){
    const u=j/(keys.length-1);
    glint(start+len*u,volume*(.5+.5*sin(PI*u)),keys[j],mix(left,right,u),.7+u*.35);
  }
}

// Bowed glass. Each side has its own pitch drift.
function veil(start,len,key,gain){
  for(const side of [-1,1]){
    const f=pitch(key+.042*side),phase=TAU*rand();
    let a=phase;
    voice(start,len,gain,side*.79,.8,(t,u)=>{
      a+=TAU/sr*f*(1+.003*sin(TAU*4.7*t+phase)+.0041*noise());
      return sin(PI*u)**2*(sin(a)+.41*sin(a*2)+.16*sin(a*3))*(.78+.11*cos(7*t+phase));
    });
  }
}

// 0–2 s. Sheltered water and a large, slow breath.
strings(-.53,3.17,[38,45,52],.047,1.65,1.26,.19);
surf(-.47,2.51,.049,530,210,.36,.92);
surf(.12,1.62,.052,145,410,.76,.41);
for(const [at,k,p] of [[.27,78,-.61],[.42,69,-.31],[.84,75,.6],[1.56,72,.47]])bubble(at,k,.034,p,.2);
voice(.08,1.8,.084,0,.17,(t,u)=>sin(PI*u)**1.8*sin(TAU*(48*t-4*t*t)));
whale(.01,.042,-.37,.23,[[0,54,0,.18],[.32,57,.78,.25],[.88,57.1,.89,.35],[1.17,50,.63,.25],[1.76,45,0,.1]]);
glint(.4,.017,86,-.37,1.35);glint(.97,.012,81,.49,1.14);

// 2 s. A light turns on inside the stone. Theme D–A–C–D.
surf(1.66,.41,.112,260,1850,.70,.66);
drum(2,.36,55,0,.91);
bell(2,74,.131,-.21,1.16);bell(2.061,81,.084,.34,.83);
shimmer(2,.235,[74,81,86,96],.031,-.51,.78);
strings(1.74,2.36,[38,50,53,60,64],.063,.68,.49,.5);
for(const [at,key,len] of [[2,62,.77],[2.5,69,.65],[3,72,.55],[3.375,74,.52]])conch(at,len,key,.094,-.075);
for(const [t,g,p] of [[2.45,.061,-.3],[2.58,.074,-.52],[2.95,.046,.42],[3.25,.053,-.25]])stone(t,g,p,.87);
surf(2.35,1.27,.109,230,720,.69,.74);
horn(2.56,1.26,45,.114,.1);horn(3,.73,50,.122,-.1);

// 3.9 s. First, lateral sweep. The low hit is intentionally smaller than at 8 s.
fall(3.58,.355,.19,189,62);
surf(3.55,.615,.224,530,2120,.59,.73,-.85);
surf(3.78,.91,.135,2890,390,.27,.96,-.64);
// The near lip crosses the screen from right to left at the strike.
{
  let fast=0,slow=0;
  voice(3.59,.69,.184,u=>.93-1.86*smooth((u-.28)/.36),.15,(t,u)=>{
    const f=1100+930*sin(PI*u);
    fast+=lp(f)*(noise()-fast);slow+=lp(f*.24)*(fast-slow);
    return (fast-slow)*sqrt(sr/f)*sin(PI*u)**1.56;
  });
}
drum(3.90,.53,52);stone(3.90,.204,.2,.78);stone(3.945,.127,-.58,1.22);
horn(3.87,.58,38,.14);
spray(3.96,1.14,45,.064);
shimmer(3.98,.44,[86,93,91,86,81],.039,.18,-.93);
for(const [t,g,b] of [[4.255,.19,93],[4.475,.104,88],[4.685,.063,84]])drum(t,g,b,0,.53);
bell(4.36,69,.059,.40,.76);bubble(4.884,73,.039,-.42,.29);

// 4.5–7.66 s. A low call rises on the right. Its descending answer
// passes above the character, taking the place of the conch melody.
whale(4.50,.192,.87,-.12,[
  [0,49,0,.1],[.26,49.9,.43,.29],[.59,50.2,.9,.46],[.88,50,.79,.53],
  [1.15,52.7,.64,.73],[1.44,55.1,.54,.46],[1.85,57.2,0,.24]]);
whale(5.14,.183,.64,-.80,[
  [0,67,0,.29],[.16,69.2,.83,.58],[.36,69,.59,.38],[.89,67,.86,.56],
  [1.06,60.4,.64,.72],[1.38,62,.77,.83],[1.79,61.8,.99,.41],
  [2.04,57,.78,.72],[2.23,50,.60,.51],[2.52,43,0,.18]]);
shimmer(4.73,.94,[69,74,77,81,84,86],.028,.9,.29);
shimmer(5.94,.69,[79,84,86,91,93],.023,.32,-.86);
strings(4.68,1.72,[34,41,50,57],.056,.58,.46,.54);
strings(5.56,1.42,[36,43,50,55],.057,.44,.47,.61);
strings(6.24,1.54,[38,45,50,57,64],.076,.67,.46,.74);
for(const [at,len,key,amp] of [[5.19,.74,38,.108],[5.62,.66,45,.082],[6.005,.59,48,.084],[6.36,.74,50,.118]])
  horn(at,len,key,amp);
for(let j=0;j<6;j++){
  const t=5.19+j*.302-j*j*.009;
  drum(t,.175+.023*j,53+.7*j,0,.81);
  stone(t+.027,.057+.008*j,(j%2?.32:-.32),.72+j*.057);
}
surf(4.66,2.39,.112,120,890,.69,.9,-.36);
surf(5.98,1.357,.083,590,1840,.62,.78);

// The upper notes ring through the held pose. The large sounds
// drop out for the last nine frames before contact.
bell(6.705,81,.084,.15,.75);bell(6.75,76,.058,-.42,.8);
bubble(6.98,76,.067,.59,.2);bubble(7.18,68,.046,-.55,.18);
bell(7.47,86,.048,-.06,.38);
fall(7.36,.464,.26,173,41);
surf(7.31,.54,.244,1910,380,.79,.81);
surf(7.5,.34,.137,330,2970,.8,.55);

// 8 s. Two close stone transients, a centered sub tail, spreading water and gold.
drum(8,.94,42,0,1.46);
stone(8,.42,-.36,.65);stone(8.017,.34,.36,.77);
voice(8.009,1.75,.56,0,.10,(t,u)=>{
  const phase=TAU*(36.708*t+.98*(1-exp(-t*13)));
  return (1-exp(-t*68))*exp(-2.94*t)*(sin(phase)+.3*sin(phase*2));
});
horn(8,1.24,38,.214);horn(8.025,1.21,45,.157,-.28);
bell(8.008,74,.2,-.09,1.22);bell(8.058,81,.125,.52,1.24);bell(8.173,86,.065,-.46,.98);
surf(8.003,.588,.355,2790,790,.16,.85);
surf(8.048,1.52,.268,1330,215,.23,.94);
surf(8.14,1.78,.183,320,100,.27,.59);
spray(8.101,1.79,101,.075);
for(const side of [-1,1]){
  // Follow the two painted crests, first left, then right.
  const crest=side===-1?8.397:8.452;
  shimmer(crest-.23,.59,[74,81,84,86,93,98],.032,.21*side,.96*side);
  surf(crest-.22,.88,.137,920,2630,.25,.115,u=>side*mix(.31,.86,smooth(u*3.46)));
}
for(const [at,vol,freq] of [[8.305,.31,62],[8.59,.16,75],[8.846,.079,84]])drum(at,vol,freq,0,.83);
strings(8,2.65,[38,45,53,57,64,69],.079,.38,1.59,.65);
for(const [at,key,len,amp] of [[8.35,74,.72,.142],[8.95,72,.63,.119],[9.43,69,.71,.1],[9.94,62,1.36,.059]])conch(at,len,key,amp,-.12);
// After the impact the water and upper harmonics slowly subside.
whale(9.61,.073,-.62,.19,[[0,58,0,.24],[.23,62,.62,.34],[.7,62.1,1,.45],[1.1,57,.83,.4],[1.43,50,.56,.21],[2.06,43,0,.1]]);
strings(9.26,2.85,[38,45,52],.046,.92,1.29,.26);
surf(9.14,2.84,.075,575,230,.4,.9);
spray(9.66,1.61,8,.047);
bell(10.2,74,.049,.35,.69);bubble(11.02,74,.042,-.56,.21);

// The bowed tones surround the eye light, the ascent and the spray.
for(const [start,duration,key,amp] of [
  [.15,1.71,69,.016],[1.45,1.49,74,.029],[2.18,1.73,69,.024],
  [4.44,1.41,81,.021],[4.68,2,74,.024],[5.49,1.59,79,.021],
  [5.88,1.94,81,.038],[6.13,1.63,74,.039],[6.66,1.11,86,.024],
  [8,2.46,74,.039],[8.06,2.33,81,.03],[8.35,2.1,77,.023],[9.02,2.72,69,.022],
])veil(start,duration,key,amp);


// A small eight-line feedback delay network for the stone basin. Orthogonal
// feedback scatters each reflection. Air and bass loss keep the decay dark.
function basin() {
  const delay=[1543,1789,2029,2221,2633,2909,3181,3557];
  const taps=delay.map(buffer),damped=buffer(8),bass=buffer(8),v=buffer(8);
  const losses=delay.map(n=>10**(-3*n/(sr*1.71))/Math.sqrt(8));
  const bright=lp(3450),dark=lp(162);
  for(let j=0;j<count;j++) {
    for(let k=0;k<8;k++){
      const y=taps[k][j%delay[k]];
      damped[k]+=bright*(y-damped[k]);bass[k]+=dark*(damped[k]-bass[k]);
      v[k]=damped[k]-.76*bass[k];
    }
    L[j]+=.36*(v[0]-v[2]+v[4]-v[6]);
    R[j]+=.36*(v[1]+v[3]-v[5]-v[7]);
    for(let step=1;step<8;step*=2){
      for(let part=0;part<8;part+=step*2)for(let z=0;z<step;z++){
        const a=part+z,b=a+step,x=v[a];
        v[a]=x+v[b];v[b]=x-v[b];
      }
    }
    for(let k=0;k<8;k++){
      const dry=k%2?sendR[j]:sendL[j];
      taps[k][j%delay[k]]=dry*(k<4?.55:-.45)+v[k]*losses[k];
    }
  }
}
basin();

// Bridge the loop with a quiet open fifth and its ripples. The two ends
// meet on the same zero crossing, with the same incoming and outgoing slope.
function stillWater(t,side){
  if(t<-.91||t>.45)return 0;
  const envelope=smooth((t+.91)/.59)*smooth((.45-t)/.44);
  const a=TAU*t;
  return envelope*(.017*sin(a*pitch(38))+.012*sin(a*(pitch(45)+side*.21))+
    .009*sin(a*(pitch(62)+side*.81))+.004*sin(a*(367+side*5))-
    .0035*sin(a*(479+side*12))-.0024*sin(a*(833+side*53)));
}

// Stereo-linked gain reduction with short attack and slower recovery.
// The 24 Hz rolloff prevents the sub tail from eating all the headroom.
let subL=0, subR=0, eqL=0, eqR=0, lowSide=0, energy=0, gain=1, peak=0;
const floorHz=lp(24),topHz=lp(12000),sideHz=lp(175);
for(let i=0;i<count;i++){
  subL+=floorHz*(L[i]-subL);subR+=floorHz*(R[i]-subR);
  eqL+=topHz*(L[i]-subL-eqL);eqR+=topHz*(R[i]-subR-eqR);
  // Keep the sub near the centre. Let the call and spray move wider.
  const side=.5*(eqL-eqR);
  lowSide+=sideHz*(side-lowSide);
  const width=.31*(side-lowSide)-.23*lowSide;
  const left=eqL+width,right=eqR-width;
  const mag=.5*(left*left+right*right);
  energy+=(mag-energy)*(mag>energy?.004:.00021);
  const target=min(1,(.031/max(1e-12,energy))**.24);
  gain+=(target-gain)*(target<gain?.005:.00019);
  const edge=min(smooth(i/(sr*.09)),smooth((count-1-i)/(sr*.47)));
  const t=(i<count*.5?i:i-count+1)/sr;
  L[i]=edge*tanh(1.49*gain*left)+stillWater(t,-1);
  R[i]=edge*tanh(1.49*gain*right)+stillWater(t,1);
  peak=max(peak,abs(L[i]),abs(R[i]));
}
if (!Number.isFinite(peak)||peak<=0)throw Error('Invalid amplitude');
const level=10**(-1.85/20)/peak;

const wav=Buffer.alloc(44+4*count);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*4,28);
wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(4*count,40);
for(let i=0;i<count;i++){
  wav.writeInt16LE(round(32767*level*L[i]),44+4*i);
  wav.writeInt16LE(round(32767*level*R[i]),46+4*i);
}
const destination=path.join(__dirname,'..','assets','tide.wav');
fs.writeFileSync(destination,wav);
function measure(a,b){
  const start=round(a*sr),stop=round(b*sr);
  let maxAbs=0,l=0,r=0,lr=0;
  for(let i=start;i<stop;i++){
    const left=L[i]*level,right=R[i]*level;
    maxAbs=max(maxAbs,abs(left),abs(right));
    l+=left**2;r+=right**2;lr+=left*right;
  }
  const db=x=>(20*log10(max(x,1e-10))).toFixed(2);
  console.log(a+'–'+b+' s, dBFS peak '+db(maxAbs)+', RMS '+db(sqrt(.5*(l+r)/(stop-start)))+
    ', R-L '+db(sqrt(r/l))+' dB, correlation '+(lr/sqrt(l*r)).toFixed(2));
}
for(const pair of [[0,12],[0,1.9],[2,2.25],[2.5,3.55],[3.65,3.86],[3.9,4.2],[4.8,5.2],
  [5.2,6.8],[7.1,7.55],[7.55,7.82],[7.9,8],[8,8.1],[8.3,9.6],[10,12]])measure(...pair);
