const assert=require('node:assert/strict');
for(const f of ['rig','custom','motion','draw','quarter','quarter-scene'])require('../src/'+f+'.js');
const F=globalThis.Flux,Q=F.Q;
const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const close=(a,b,tolerance=1e-5)=>assert(Math.abs(a-b)<tolerance,a+' != '+b);
assert.equal(Object.keys(Q.parts).length,16);
const hz=240,n=Q.duration*hz;
let minY=900,maxY=0,peakReach=0,maxDrift=0,previous=null;
const endpoints=r=>[r.hip,r.neck,...r.scarves.flat(),...r.legs.flatMap(l=>[l.knee,l.ankle]),...r.arms.flatMap(a=>[a.mid,a.end,a.tip])];
for(let j=0;j<=n;j++){
  const t=j/hz,p=Q.sample(t),r=Q.solve(p),cam=Q.camera(p,false);
  const points=endpoints(r);
  assert(points.every(q=>q.every(Number.isFinite)));
  if(previous)assert(Math.max(...points.map((q,i)=>F.dist(q,previous[i])))<40,'Sudden jump at '+t);
  previous=points;
  for(const [i,l] of r.legs.entries()){
    peakReach=Math.max(peakReach,l.err);
    assert(l.clear>-.001,'Floor crossing at '+t);
    close(length(l.source[0],l.source[1]),160);
    close(length(l.source[1],l.source[2]),153);
    const a=r.arms[i].source;
    close(length(a[0],a[1]),104);close(length(a[1],a[2]),87);
    const phase=F.mod((t-1.5)/F.STEP+.5*i,1);
    if(t>=1.8&&t<3.60&&phase<.175){
      const expected=Q.travel(t-phase*F.STEP)[0]+85;
      const world=p.d+l.source[2][2];
      maxDrift=Math.max(maxDrift,Math.abs(expected-world));
      close(world,expected);close(l.clear,0);
    }
    maxY=Math.max(maxY,cam.y+cam.z*(l.floor[1]-l.clear));
  }
  const ears=[[94,6],[224,15]].map(q=>F.move(r.neck,F.sub(q,[174,259]).map(d=>d*.558*r.neck[2]),r.head));
  minY=Math.min(minY,...[...ears,...r.arms.map(a=>a.tip),...r.scarves.flat()].map(q=>cam.y+cam.z*q[1]));
}
close(peakReach,0);
assert(minY>45&&maxY<860,'Framing');
const last=endpoints(Q.solve(Q.sample(Q.duration-.0000001)));
endpoints(Q.solve(Q.sample(0))).forEach((q,i)=>close(F.dist(q,last[i]),0,.01));
console.log('3/4 OK',{samples:n,peakReach,maxDrift,minY,maxY});
