// FLUX morning run. Derive step sounds directly from the contact schedule.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
for(const f of ['rig','custom','motion','stride-motion'])require('../src/'+f+'.js');
const S=globalThis.Flux.Stride;
const {sin,cos,PI,min,max,round,tanh,exp}=Math,TAU=2*PI;
const hz=48000,N=round(hz*S.frames/60),L=new Float32Array(N),R=new Float32Array(N);
let seed=2167;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/2147483648-1;
function event(at,len,volume,pan,fn){
  const start=round(at*hz),a=Math.sqrt(.5-pan/2)*volume,b=Math.sqrt(.5+pan/2)*volume;
  let soft=0,deep=0;
  for(let j=0;j<round(len*hz);j++){
    const t=j/hz,z=(start+j+N)%N,w=random();
    soft+=.21*(w-soft);deep+=.04*(w-deep);
    const v=fn(t,t/len,w,soft,deep)*min(1,2500*t,600*(len-t));
    L[z]+=a*v;R[z]+=b*v;
  }
}
function tone(at,note,len,level,pan,bell=false) {
  const freq=440*2**((note-69)/12);
  event(at,len,level,pan,(t,u)=>{
    const a=TAU*freq*t;
    if(bell)return (sin(a+.7*sin(a*2)*exp(-11*t))+.14*sin(a*3.001))*exp(-5.4*u)*min(1,160*t);
    return (sin(a*.9988)+.65*sin(a*1.002))*sin(PI*u)**1.6;
  });
}
const chords=[[38,57,61,64,66],[42,57,61,64,69],[35,54,57,61,64],[31,54,59,62,69],[38,57,61,64,66]];
chords.forEach((chord,b)=>chord.forEach((pitch,k)=>tone(b*2-.59,pitch,3.24,k?.034:.104,k*.3-.6)));
for(const [time,midi] of [[.2,81],[.7,76],[1.43,78],[2,81],[2.25,85],[3,83],[3.75,81],[4.06,78],[4.56,73],[5.4,76],[6,81],[6.3,83],[6.9,90],[7.2,88],[8.25,81],[8.75,86]]){
  tone(time,midi,1.08,.102,.23,true);tone(time+.261,midi,1,.035,-.42,true);
}
for(let i=0;i<2;i++){
  for(const [frame,off] of S.tracks[i]){
    if(frame===0)continue;
    const run=frame>=324&&frame<468,brake=frame>=468;
    const at=frame/60,pan=i?.17:-.17;
    const pitch=(run?117:139)*(i?1.07:.97);
    event(at,.29,brake?.89:run?.70:.54,pan,(t,u,w,s,d)=>{
      const thump=sin(TAU*(pitch*.63*t+1.29*(1-exp(-79*t))))*exp(-21*t);
      return thump*.93+(d*1.85+s*.73+w*.13)*exp(-29*t)+w*.2*exp(-150*t);
    });
    event(at+.055,.16,.36,pan,(t,u,w,s)=>exp(-24*t)*(.4*w+.9*s+sin(TAU*187*t)*.38));
    if(off<600)event(off/60-.056,.128,.153,pan,(t,u,w,s,d)=>(s+1.1*d+w*.14)*sin(u*PI)**2);
  }
}
for(const [at,len,lvl] of [[.3,4.45,.11],[4.84,.76,.56],[5.11,3.21,.37],[7.63,.68,.67],[8.0,1.75,.22]]){
  event(at,len,lvl,.1,(t,u,w,s,d)=>sin(PI*u)**2*(1.6*d+.24*s+.017*w));
}
event(7.795,.38,.52,-.09,(t,u,w,s,d)=>(s+.53*w+1.45*d)*exp(-8*t)*(1+.36*cos(694*t)));
const buf=Buffer.alloc(44+4*N);
buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);
buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);
buf.writeUInt32LE(hz,24);buf.writeUInt32LE(hz*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);
buf.write('data',36);buf.writeUInt32LE(4*N,40);
for(let i=0;i<N;i++){
  buf.writeInt16LE(round(28400*tanh(L[i]*1.8)),44+i*4);
  buf.writeInt16LE(round(28400*tanh(R[i]*1.8)),46+i*4);
}
fs.writeFileSync('assets/stride.wav',buf);
