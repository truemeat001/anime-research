// Regression checks use only Node. No media backend required.
const assert=require('node:assert/strict');
for(const f of ['rig','custom','motion','draw','quarter','stride-motion','stride-art','stride-scene'])require('../src/'+f+'.js');
const F=globalThis.Flux,S=F.Stride;
function close(a,b,tol=1e-6){assert(Math.abs(a-b)<tol,'expected '+a+' ≈ '+b)}
const points=r=>[r.hip,r.neck,...r.tails.flat(),...r.arms.flatMap(a=>[a.origin,a.elbow,a.wrist,a.tip]),...r.legs.flatMap(l=>[l.pin,l.knee,l.ankle])];
const summary={samples:0,flatContacts:0,maxFlatDrift:0,maxRollError:0,minShin:Infinity,minThigh:Infinity,reach:0,loops:[]};
let last=null;
for(let f=0;f<S.frames;f+=.25){
 const p=S.sample(f),r=S.solve(p),pose=points(r);
 assert(pose.flat().every(Number.isFinite));
 if(last)assert(Math.max(...pose.map((pt,i)=>F.dist(pt,last[i])))<30,'Joint pop at '+f);
 last=pose;
 for(const [i,l] of r.legs.entries()){
   const a=F.dist(l.pin,l.knee), b=F.dist(l.knee,l.ankle);
   summary.reach=Math.max(summary.reach,Math.abs(l.reach));
   summary.minShin=Math.min(summary.minShin,b);summary.minThigh=Math.min(summary.minThigh,a);
   close(Math.hypot(a,l.depth),161);close(Math.hypot(b,l.depth),153);
   assert(l.clear>-.001,'Sole penetrates floor at '+f);
   if(l.contact){
     close(l.clear,0);
     const key=S.tracks[i].find(k=>k[0]<=f&&k[1]>=f);
     assert(key&&key[3]===l.id,'Texture changed on a planted foot');
     if(l.angle===0){
       const dx=Math.abs(p.travel+l.x-key[2]);summary.flatContacts++;
       summary.maxFlatDrift=Math.max(summary.maxFlatDrift,dx);
       close(p.travel+l.x,key[2]);
     }else if(f>key[0]){
       const prev=S.sample(f-.01),prior=prev.feet[i];
       const dx=p.travel+l.x-prev.travel-prior.x;
       const roll=(l.height+prior.height)*.5*(l.angle-prior.angle)*F.rad;
       summary.maxRollError=Math.max(summary.maxRollError,Math.abs(dx-roll));
       close(dx,roll,.001);
     }
   }
 }
 const {point,split}=S.jacketGrid(p);
 for(const y of [0,.25,.5,.75,1]){
   const xs=split.map(x=>point(x,y)[0]);
   assert(xs.every((v,i)=>i===0||v>xs[i-1]),'Inverted jacket section at '+f);
 }
 if(f>=270&&f<=302||f>=484)assert(p.feet.every(l=>l.contact),'Missing contact at '+f);
 if(f>=276&&f<=297||f>=490)assert(p.feet.every(l=>l.angle===0),'Flat stance at '+f);
 if(f<298||f>=474)assert.equal(p.headId,'headQ');
 if(f>=324&&f<450)assert.equal(p.chestId,'chestS');
 summary.samples++;
}
assert(summary.minShin>90&&summary.minThigh>100&&summary.reach<.001);
for(const name of ['full','idle','walk','run']){
 const [start,end]=S.clips[name],p=S.sample(start),q=S.sample(end-1e-7);
 for(const k of ['headId','chestId','hands'])assert.equal(p[k],q[k]);
 const first=points(S.solve(p)),last=points(S.solve(q));
 last.forEach((pt,i)=>close(F.dist(pt,first[i]),0,.001));
 assert.deepEqual(p.feet.map(l=>l.id),q.feet.map(l=>l.id));
 summary.loops.push(name);
}
console.log('Stride checks OK',summary);
