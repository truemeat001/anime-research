const assert=require('node:assert/strict'),fs=require('node:fs');
for(const file of ['rig','custom','motion','draw','scene'])require('../src/'+file+'.js');
const F=globalThis.Flux;
const baseline=F.custom, bow=JSON.parse(fs.readFileSync('actions/salute.json','utf8'));
const summary={poses:0,clips:{},sampleHz:120,flatFootDrift:0,ikReachError:0,penetration:0,maxLengthError:0,maxLoopDelta:0};
const almost=(a,b,tol=.00001)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
const expected={upper:F.body.upper,lower:F.body.lower,thigh:F.body.thigh,shin:F.body.shin};
const endpoints=(id,t)=>F.bones(F.solve(F.sample(id,t))).map(b=>b.z);
function seam(id,seconds){
  const a=endpoints(id,0), b=endpoints(id,seconds-1e-7);
  const max=Math.max(...a.map((pt,i)=>F.dist(pt,b[i])));
  summary.maxLoopDelta=Math.max(summary.maxLoopDelta,max);
  assert(max<.01,id+' has a visible loop seam '+max);
}
function check(id,tag=id) {
  const seconds=F.clips[id].seconds, n=Math.round(seconds*120);
  seam(id,seconds);
  if(id==='run')seam(id,.6);
  let previous=null,maxStep=0;
  for(let j=0;j<n;j++){
    const t=j/120, p=F.sample(id,t), r=F.solve(p), bones=F.bones(r);
    assert.equal(bones.length,31);assert.equal(new Set(bones.map(b=>b.name)).size,bones.length);
    const parents=new Set(['root']);
    for(const {a,z,name,parent} of bones){
      assert(parents.has(parent));parents.add(name);
      assert([...a,...z].every(Number.isFinite));
      const known=expected[name.split('.')[1]];
      if(known)summary.maxLengthError=Math.max(summary.maxLengthError,Math.abs(F.dist(a,z)-known));
    }
    for(let side=0;side<2;side++){
      const l=r.legs[side];
      summary.ikReachError=Math.max(summary.ikReachError,l.error);
      summary.penetration=Math.max(summary.penetration,-l.clearance);
      assert(l.error<.001 && l.clearance>=-.01,id+' unreachable ankle or floor crossing '+t);
      if(id==='idle'||tag==='salute')almost(l.clearance,0);
    }
    if(previous)maxStep=Math.max(maxStep,...bones.map((b,k)=>F.dist(b.z,previous[k].z)));
    previous=bones;
    // Track surface translation is -p.d. Flat stance is defined up to 17.5% of a stride.
    if(id==='run'||id==='show'&&(t>=1.5&&t<3.6||t>=5.71&&t<7.2||t>=8.71&&t<10.2)) {
      for(let side=0;side<2;side++){
        const phase=F.mod((p.t-1.5)/F.STEP+side*.5,1);
        if(phase>.175||p.local<phase*F.STEP-1e-8)continue;
        const contact=p.t-phase*F.STEP;
        if(id==='show'&&(contact<1.499||contact>3.599&&contact<5.699||contact>7.199&&contact<8.699))continue;
        const x=r.legs[side].ankle[0]+p.d;
        const anchor=85+F.travel(contact)[0]-F.travel(F.clips[id].start)[0];
        const drift=Math.abs(x-anchor);
        summary.flatFootDrift=Math.max(summary.flatFootDrift,drift);
        almost(drift,0);almost(r.legs[side].clearance,0);
      }
    }
    summary.poses++;
  }
  assert(maxStep<70,id+' sudden movement '+maxStep);
  const a=F.sample(id,.18);F.sample(id,seconds*.61);assert.deepEqual(F.sample(id,.18),a);
  summary.clips[F.skin.id+'/'+tag]={samples:n,maxEndpointStep:+maxStep.toFixed(3)};
}
const common=[];
for(const id of Object.keys(F.skins)){
 F.setSkin(id);F.useMotion(baseline);
 for(const clip in F.clips)check(clip);
 for(let i=0;i<720;i++){
   const q=endpoints('show',i/60);
   if(id==='flux')common.push(q);
   else assert.deepEqual(q,common[i]);
 }
 F.useMotion(bow);check('custom','salute');
 for(const mutate of [x=>x.keys[1][0]=0,x=>x.keys[2][4]=900,x=>x.keys[0][2]=37,x=>x.keys[0].pop(),x=>x.keys[3][6]=NaN]){
   const bad=structuredClone(bow);mutate(bad);
   assert.throws(()=>F.useMotion(bad));assert.equal(F.custom,bow);
 }
}
assert(summary.maxLengthError<.00001);
const far=F.solveLeg([0,0],[999,0],163,146);assert(far.error>680);almost(F.dist(far.ankle,[0,0]),308.999);
fs.mkdirSync('output',{recursive:true});
fs.writeFileSync('output/checks.json',JSON.stringify(summary,null,2));
console.log(summary);
