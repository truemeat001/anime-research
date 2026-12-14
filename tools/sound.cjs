// A compact, deterministic 100 BPM synth score. No samples or network requests.
const fs=require('node:fs');
const {sin,cos,exp,PI,round,min,max,tanh}=Math;
const quarter=process.argv.includes('--quarter');
const hz=48000,n=hz*12, tau=2*PI;
const left=new Float32Array(n),right=new Float32Array(n);
let seed=21401;
const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/2147483648-1;
const hzAt=midi=>440*2**((midi-69)/12);
function event(start,seconds,level,pan,fn,echo=0){
 const base=round(start*hz),l=Math.sqrt((1-pan)*.5)*level,r=Math.sqrt((1+pan)*.5)*level;
 let pink=0;
 for(let j=0;j<seconds*hz;j++){
   const t=j/hz, at=(base+j+n)%n, u=t/seconds, white=noise();
   pink+=.11*(white-pink);
   let value=fn(t,u,white,pink)*min(1,t*1900,(seconds-t)*225);
   left[at]+=value*l;right[at]+=value*r;
   if(echo){
     const i=(at+hz*.225)%n,k=(at+hz*.45)%n;
     right[i]+=value*l*echo;left[i]+=value*r*echo*.36;
     left[k]+=value*r*echo*.53;right[k]+=value*l*echo*.15;
   }
 }
}
function kick(b,a=1){
 event(b,.44,.72*a,0,(t,u,w)=>sin(tau*(47*t+2.84*(1-exp(-52*t))))*exp(-10*t)+w*.14*exp(-140*t));
}
function snare(b,a){
 event(b,.27,.45*a,-.1,(t,u,w,p)=>exp(-15*t)*(.43*sin(tau*(157*t+1.35*(1-exp(-44*t))))+.46*w+1.8*p),.19);
 event(b+.019,.16,.12*a,.22,(t,u,w,p)=>(w-p)*exp(-21*t));
}
function note(b,midi,len,level,pan,kind) {
 const f=hzAt(midi);
 event(b,len,level,pan,(t,u)=>{
   const phase=tau*f*t;
   if(kind==='bass')return tanh(1.15*sin(phase)+.31*sin(phase*2)+.16*sin(phase*3))*min(1,130*t)*exp(-1.3*u);
   if(kind==='pad')return (sin(phase*.996)+sin(phase*1.004)+.25*sin(phase*2))*sin(PI*u)**1.8*(.79-.21*cos(tau*t/.3));
   return min(1,230*t)*exp(-6*u)*(sin(phase+1.75*sin(phase*2.001)*exp(-17*t))+.23*sin(phase*3.006)+.16*sin(phase*1.005));
 },kind==='bell'?.35:0);
}
function whoosh(at,len,level,up=true){
 event(at,len,level,.23,(t,u,w,p)=>{
   const s=up?u:1-u;
   return sin(PI*u)**2*(p*(1+s)*1.8+w*.085*s+.13*sin(tau*(80*t+(up?1:-1)*340*t*t/len)));
 },.25);
}
const chords=[[38,57,60,64,65],[34,53,57,60,62],[41,53,57,60,67],[36,55,58,62,64],[38,53,57,60,64]];
const melody=[[74,81,76,77,81,84,81,77],[77,72,74,81,77,74,72,69],[81,84,88,89,84,81,79,76],[79,76,74,72,76,79,84,88],[86,84,81,77,76,74,69,74]];
for(let bar=0;bar<(quarter?3:5);bar++){
 const start=bar*2.4,[root,...triad]=chords[bar];
 triad.forEach((key,i)=>note(start-.23,key,2.98,.047,(i-1.5)*.41,'pad'));
 melody[bar].forEach((key,i)=>{
   const at=start+i*.3;
   if(at<1.19&&i%2||at>11.15||at>3.9&&at<5.39&&i%2)return;
   note(at,key,at>3.8&&at<5.3?1.54:.68,i%2?.095:.162,i%2?-.32:.39,'bell');
   if(i===2||i===6)note(at+.15,key-12,.32,.087,-.33,'bell');
 });
 for(let j=0;j<16;j++){
   const at=start+j*.15;
   if(at<1.35||at>3.85&&at<5.36||at>10.9||quarter&&at>5.5)continue;
   if([0,3,6,8,10,14].includes(j))note(at,root+(j===6||j===14?12:0),j%4?.235:.325,.44,0,'bass');
   if(j%4===0||j===11)kick(at,j===11?.55:.94);
   if(j===4||j===12)snare(at,.97);
   event(at,j%4===2?.148:.071,.08+.08*(j%4===2),j%2?.44:-.37,(t,u,w,p)=>(w-p*2)*exp(-6*u));
 }
}
kick(0,.79);kick(1.5,1.12);kick(5.4,1.15);kick(7.5,1.08);kick(10.48,.91);
for(let at of [1.5,1.8,2.1,2.4,2.7,3,3.3,3.6,5.4,5.7,6,6.3,6.6,6.9,7.2,8.7,9,9.3,9.6,9.9,10.2]){
 if(quarter&&at>5.4)continue;
 event(at,.125,.39,cos(at/.30*PI)*.32,(t,u,w,p)=>(p*2.6+.24*w+.36*sin(tau*(137*t-228*t*t)))*exp(-35*t));
}
whoosh(.61,.89,.40);whoosh(1.31,.72,.45,false);
whoosh(3.48,.69,.43);whoosh(4.05,1.05,.4,false);whoosh(4.81,.68,.41);
whoosh(5.32,.41,.68,false);whoosh(7.1,.49,.43);whoosh(7.39,1.38,.55,false);whoosh(10.28,.88,.43,false);
for(let [at,len] of [[1.27,.48],[4.24,.81],[7.44,.91],[10.31,.72]]){
 event(at,len,.17,-.23,(t,u)=>sin(PI*u)**2*sin(tau*(240*t+91*len*(1-cos(PI*u)))+.8*sin(tau*41*t)),.23);
}
for(let j=0;j<24;j++)event(10.46+.464*j/24,.073,.07,.54-j/24,(t,u,w)=>w*exp(-6*u));
note(11.37,81,.45,.12,-.32,'bell');note(11.51,86,.62,.14,.32,'bell');
if(quarter){
 whoosh(5.42,.76,.48,false);
 for(const noteId of [38,50,57,62])note(5.43,noteId,1.65,.165,0,'pad');
 note(6.04,81,1,.17,-.28,'bell');note(6.3,86,.87,.18,.28,'bell');
}
const samples=quarter?Math.round(hz*7.2):n;
const wav=Buffer.alloc(44+4*samples);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(4*samples,40);
for(let i=0;i<samples;i++){
  const volume=29600*(quarter?min(1,(samples-i)/(hz*.41),i/(hz*.003)):1);
  wav.writeInt16LE(round(volume*tanh(left[i]*1.24)),44+i*4);
  wav.writeInt16LE(round(volume*tanh(right[i]*1.24)),46+i*4);
}
fs.mkdirSync('assets',{recursive:true});fs.writeFileSync(quarter?'assets/eclipse.wav':'assets/pulse.wav',wav);
