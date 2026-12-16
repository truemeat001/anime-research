// Numerical audit, no third-party dependencies. Angles in degrees, Y down.
'use strict';
const assert=require('node:assert/strict');
for(const lib of ['rig','custom','motion','draw','fila-motion','fila-art','fila-raven','fila-scene']){
  require('../src/'+lib+'.js');
}
const F=globalThis.Flux,S=F.Fila,{min,max,abs}=Math;
const at=f=>S.state(f/S.fps);
const stats={samples:0,maxArmRatio:1,maxLegRatio:1,maxFlex:0,maxWristTurn:0,maxContactError:0,minEyeMargin:Infinity,
  maxTrailLengthError:0,maxWorldEyeStep:0};
const delta=(a,b)=>F.mod(b-a+180,360)-180;
const onMark=(a,b)=>{
  const d=F.dist(a,b);
  assert(d<1e-6,'Contact drift '+JSON.stringify([a,b]));stats.maxContactError=max(stats.maxContactError,d);
};
const timeline=[];
for(let step=0;step<2*S.fps*S.duration;step++){
  const f=step/2,r=at(f),cam=S.lens(r),eye=S.imagePoint(cam,r.world.eye);
  stats.samples++;
  stats.minEyeMargin=min(stats.minEyeMargin,eye[0],1600-eye[0],eye[1],900-eye[1]);
  assert(Number.isFinite(cam.z)&&cam.z>0);
  timeline.push(r);
  if(step>1)stats.maxWorldEyeStep=max(stats.maxWorldEyeStep,F.dist(timeline[step-2].world.eye,r.world.eye));
  for(const [j,k] of r.arms.entries()){
    const a=F.dir(k.base,k.elbow),b=F.dir(k.elbow,k.wrist);
    const bend=-delta(a,b),wrist=abs(delta(b,k.angle));
    assert(bend>=0&&bend<155,'Reversed elbow at '+f);
    stats.maxFlex=max(stats.maxFlex,bend);stats.maxWristTurn=max(stats.maxWristTurn,wrist);
    const c=F.dist(k.base,k.elbow)/(82*k.depth),d=F.dist(k.elbow,k.wrist)/(68*k.depth);
    assert(abs(c-d)<1e-6&&c>.99&&c<1.08,'Disproportionate arm stretch at '+f);
    stats.maxArmRatio=max(stats.maxArmRatio,c);
    const l=r.legs[j];
    const L=F.dist(l.base,l.knee)/126,M=F.dist(l.knee,l.ankle)/130;
    assert(abs(L-M)<1e-6&&L>.96&&L<1.05,'Unequal leg scale at '+f);
    stats.maxLegRatio=max(stats.maxLegRatio,L);
    if(r.roll%360===0)assert(l.sole<=S.floor-8*j+.5,'Foot cuts the platform at '+f);
  }
  for(const index of [0,1,2]){
    const path=S.trail(r,index),length=[213,225,176][index];
    const arc=path.slice(1).reduce((n,q,i)=>n+F.dist(q.q,path[i].q),0);
    stats.maxTrailLengthError=max(stats.maxTrailLengthError,abs(length-arc));
    onMark(path[0].q,index?r.tie:r.headSocket);
  }
}
assert(stats.minEyeMargin>28&&stats.maxWorldEyeStep<47,'Head framing or timing');
assert(stats.maxTrailLengthError<1e-5&&stats.maxWristTurn<80);
for(const [f,point] of S.hits){
  const r=at(f),bird=S.raven.pose(f/S.fps);
  if(f===144){onMark(point,bird.beak);onMark(point,r.brace)}
  else if(f===427){onMark(point,S.counter(f));onMark(point,r.world.hands[1])}
  else{onMark(point,bird.core);onMark(point,f===394?r.world.toe:r.world.hands[0])}
}
for(const [f,j] of [[247,0],[268,1],[289,0],[485,0],[792,0]]){
  assert(abs(at(f).legs[j].sole-(S.floor-j*8))<.001,'Lost contact at '+f);
}
for(const f of [950,307,490,140,121,457,622,727,0])assert.deepEqual(at(f),timeline[2*f]);
assert.deepEqual(S.state(-1),S.state(0));assert.deepEqual(S.state(18),S.state(16));
console.log(JSON.stringify(stats,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
