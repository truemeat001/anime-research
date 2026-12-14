// 潮汐之心 / Heart of the Tide. Original score and Foley, 12 s, stereo PCM.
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
    voice(start+.009*(s+1),len,.8*amp,u=>s*width*(1-abs(travel))+
      travel*(smooth(u)*2-1),.20,(t,u)=>{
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

// 0–2 s. Sheltered water and a large, slow breath.
strings(-.53,3.17,[38,45,52],.060,1.65,1.26,.19);
surf(-.47,2.51,.055,530,210,.36,.92);
surf(.12,1.62,.087,145,410,.76,.41);
for(const [at,k,p] of [[.27,78,-.61],[.42,69,-.31],[.84,75,.6],[1.56,72,.47]])bubble(at,k,.086,p,.22);
voice(.08,1.8,.088,0,.17,(t,u)=>sin(PI*u)**1.8*sin(TAU*(48*t-4*t*t)));

// 2 s. A light turns on inside the stone. Theme D–A–C–D.
surf(1.66,.48,.107,260,1850,.68,.66);
drum(2,.32,55,0,.9);
bell(2,74,.139,-.21,1.16);bell(2.061,81,.091,.34,.83);
strings(1.74,2.36,[38,50,53,60,64],.077,.68,.49,.5);
for(const [at,key,len] of [[2,62,.77],[2.5,69,.65],[3,72,.55],[3.375,74,.52]])conch(at,len,key,.116,-.075);
for(const [t,g,p] of [[2.45,.067,-.3],[2.58,.095,-.52],[2.95,.054,.42],[3.25,.064,-.25]])stone(t,g,p,.91);
surf(2.35,1.27,.118,230,720,.69,.74);
horn(2.56,1.26,45,.118,.1);horn(3,.73,50,.139,-.1);

// 3.9 s. First, lateral sweep. The low hit is intentionally smaller than at 8 s.
fall(3.58,.355,.20,189,62);
surf(3.55,.615,.34,530,2350,.59,.73,-.8);
surf(3.78,.91,.16,3010,390,.27,.96,-.56);
// The near lip crosses the screen from right to left at the strike.
{
  let fast=0,slow=0;
  voice(3.59,.69,.225,u=>.93-1.86*smooth((u-.28)/.36),.15,(t,u)=>{
    const f=1400+950*sin(PI*u);
    fast+=lp(f)*(noise()-fast);slow+=lp(f*.24)*(fast-slow);
    return (fast-slow)*sqrt(sr/f)*sin(PI*u)**1.56;
  });
}
drum(3.905,.52,52);stone(3.90,.193,.2,.78);stone(3.945,.115,-.58,1.22);
horn(3.87,.58,38,.14);
spray(3.96,1.14,45,.077);
for(const [t,g,b] of [[4.255,.19,93],[4.475,.104,88],[4.685,.063,84]])drum(t,g,b,0,.53);
bell(4.36,69,.069,.40,.76);bubble(4.884,73,.13,-.42,.29);

// 5.2–6.8 s. Both arms rise. D–A–C returns an octave lower under a widening chord.
strings(4.94,1.59,[34,50,53,57,62],.083,.47,.44,.75);
strings(5.69,1.41,[36,48,55,60,62,64],.095,.44,.47,.84);
for(const [at,len,key,amp] of [[5.19,.71,38,.185],[5.62,.66,45,.185],[6.005,.59,48,.217],[6.36,.65,50,.202]]){
  horn(at,len,key,amp);conch(at,len,key+24,.108,.13);
}
for(let j=0;j<6;j++){
  const t=5.19+j*.302-j*j*.009;
  drum(t,.19+.023*j,61+.8*j,0,.75);
  stone(t+.027,.069+.008*j,(j%2?.32:-.32),.72+j*.057);
}
surf(5.08,1.82,.202,120,990,.82,.9);
surf(5.98,.885,.121,590,2180,.62,.64);

// The held apex has space for only a ringing fifth and the last falling drops.
bell(6.705,81,.102,.15,.75);bell(6.75,76,.069,-.42,.8);
bubble(6.98,76,.089,.59,.2);bubble(7.18,68,.058,-.55,.18);
// Compression of the air, with a short gap before contact.
fall(7.42,.563,.32,237,50);
surf(7.395,.596,.334,2080,415,.84,.81);
surf(7.63,.345,.167,400,2850,.86,.55);

// 8 s. Two close stone transients, a centered sub tail, spreading water and gold.
drum(8,.96,42,0,1.42);
stone(8,.42,-.29,.65);stone(8.017,.32,.29,.77);
voice(8.009,1.75,.59,0,.10,(t,u)=>{
  const phase=TAU*(36.708*t+.98*(1-exp(-t*13)));
  return (1-exp(-t*68))*exp(-2.94*t)*(sin(phase)+.3*sin(phase*2));
});
horn(7.991,1.24,38,.214);horn(8.025,1.21,45,.157,-.28);
bell(8.008,74,.2,-.09,1.22);bell(8.058,81,.125,.52,1.24);bell(8.173,86,.065,-.46,.98);
surf(8.003,.588,.40,3250,790,.16,.85);
surf(8.048,1.52,.308,1420,215,.23,.94);
surf(8.14,1.78,.183,320,100,.27,.59);
spray(8.101,1.79,101,.089);
for(const [at,vol,freq] of [[8.305,.29,66],[8.59,.16,75],[8.846,.079,84]])drum(at,vol,freq,0,.83);
strings(7.984,2.65,[38,45,53,57,64,69],.084,.38,1.59,.65);
for(const [at,key,len,amp] of [[8.35,74,.72,.152],[8.95,72,.63,.125],[9.43,69,.71,.113],[9.94,62,1.36,.083]])conch(at,len,key,amp,-.12);
// After the impact the water and upper harmonics slowly subside.
strings(9.26,2.85,[38,45,52],.052,.92,1.29,.26);
surf(9.14,2.84,.087,575,230,.4,.9);
spray(9.66,1.61,8,.058);
bell(10.2,74,.060,.35,.69);bubble(11.02,74,.068,-.56,.21);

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

// Stereo-linked gain reduction with short attack and slower recovery.
// The 24 Hz rolloff prevents the sub tail from eating all the headroom.
let subL=0, subR=0, eqL=0, eqR=0, energy=0, gain=1, peak=0;
const floorHz=lp(24),topHz=lp(12000);
for(let i=0;i<count;i++){
  subL+=floorHz*(L[i]-subL);subR+=floorHz*(R[i]-subR);
  eqL+=topHz*(L[i]-subL-eqL);eqR+=topHz*(R[i]-subR-eqR);
  const mag=.5*(eqL*eqL+eqR*eqR);
  energy+=(mag-energy)*(mag>energy?.004:.00021);
  const target=min(1,(.031/max(1e-12,energy))**.24);
  gain+=(target-gain)*(target<gain?.005:.00019);
  const edge=min(smooth(i/(sr*.09)),smooth((count-1-i)/(sr*.47)));
  L[i]=edge*tanh(1.49*gain*eqL);R[i]=edge*tanh(1.49*gain*eqR);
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
for(const pair of [[0,12],[0,1.9],[2,2.25],[2.5,3.55],[3.65,3.86],[3.9,4.2],[4.25,5.2],
  [5.2,6.8],[6.8,7.45],[7.45,7.98],[8,8.3],[8.3,9.6],[10,12]])measure(...pair);
