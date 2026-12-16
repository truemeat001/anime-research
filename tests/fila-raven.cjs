// FILAMENT bird-only silhouette and choreography regression, 60 output samples/s.
// Run from the project root with node tests/fila-raven.cjs.
'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {S,loadFila,createCanvas}=require('../tools/fila-lib.cjs');
const R=S.raven,W=800,H=450,ctx=createCanvas(W,H).getContext('2d');
const {min,max,hypot,abs}=Math;
const dist=([x,y],[a,b])=>hypot(x-a,y-b);
const mask=new Uint8Array(W*H),queue=new Int32Array(W*H);
const neighbors=[-W-1,-W,-W+1,-1,1,W-1,W,W+1];
const index=([x,y])=>Math.floor(y/2)*W+Math.floor(x/2);
function render(a,p,clean){
  ctx.reset();ctx.save();ctx.scale(.5,.5);R.draw(ctx,a,p,{clean});ctx.restore();
  return ctx.getImageData(0,0,W,H).data;
}
function flood(start,tag){
  queue[0]=start;mask[start]=tag;
  let end=1;
  for(let j=0;j<end;j++){
    const point=queue[j];
    for(const d of neighbors){
      const k=point+d;
      if(mask[k]===1){queue[end++]=k;mask[k]=tag}
    }
  }
  return end;
}
// Compare to the actual silhouette. The last barbs can be thinner than
// one coarse sample. Recheck ambiguous endpoints in a 2x local crop.
const detail=createCanvas(64,64).getContext('2d');
function tipGap(q,a,p){
  let best=Infinity;
  const center=index(q);
  for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){
    const i=center+y*W+x;
    if(mask[i]===2)best=min(best,dist(q,[2*(i%W)+1,2*Math.floor(i/W)+1]));
  }
  if(best<=5)return best;
  detail.reset();detail.translate(32,32);detail.scale(2,2);detail.translate(-q[0],-q[1]);
  R.draw(detail,a,p,{clean:true});
  const pixels=detail.getImageData(0,0,64,64).data;
  best=Infinity;
  for(let k=0;k<4096;k++)if(pixels[k*4+3]>=128){
    best=min(best,hypot((k%64)-31.5,Math.floor(k/64)-31.5)/2);
  }
  return best;
}
const anchors=p=>[p.core,p.eye,p.beak,p.head.tip,...p.wings.map(w=>w.tip),...p.tail.streams.map(s=>s.end)];
function contacts(){
  const cases=[
    [2.40,144,147,'beak',[623,471],s=>s.brace],
    [5.12,307,310,'core',[1060,458],s=>s.world.hands[0]],
    [6.56,394,396,'core',[1240,293],s=>s.world.toe],
    [7.12,427,428,'core',[1240,356],null],
    [12,720,723,'core',[1095,330],s=>s.world.hands[0]]
  ];
  for(const [t,first,last,key,target,other] of cases){
    assert(dist(R.pose(t)[key],target)<1e-6,'Missed decimal-time cue at '+t);
    for(let i=first;i<=last;i++){
      assert(dist(R.pose(i/60)[key],target)<1e-6,'Drifting bird contact at '+i);
      if(other)assert(dist(other(S.state(i/60)),target)<1e-6,'Partner contact at '+i);
    }
  }
  assert(dist(R.pose(3.30).beak,[1031.64,344.64])<1,'Sweep emission no longer at beak');
}
(async()=>{
  const a=await loadFila();
  assert.equal(S.duration*S.fps,960);
  contacts();
  const results={frames:960,bodyFrames:0,maxIsland:0,minBodyPixels:Infinity,
    minWingDet:Infinity,maxStep:0,maxSecondDifference:0,maxBeakGap:0,maxWingGap:0,
    minHeroClearance:Infinity,clearHandFrames:0,maxFlockStep:0};
  const sought=new Map();
  const digest=data=>createHash('sha256').update(data).digest('hex');
  let previous,before;
  for(let f=0;f<960;f++){
    const t=f/60,p=R.pose(t),data=render(a,p,true);
    if([144,201,307,394,427,720,757,769,837,886].includes(f))sought.set(f,digest(data));
    for(let k=0;k<mask.length;k++)mask[k]=data[k*4+3]>=128?1:0;
    assert(!mask.subarray(0,W).includes(1)&&!mask.subarray(-W).includes(1),'Vertical crop at '+f);
    for(let k=0;k<W*H;k+=W)assert(!(mask[k]||mask[k+W-1]),'Horizontal crop at '+f);
    assert(!mask.subarray(W*376).includes(1),'Bird reaches the platform at '+f);
    // Splitting into independent pieces after frame 746 is intentional.
    if(f<747){
      results.bodyFrames++;
      assert.equal(mask[index(p.core)],1,'Core missing at '+f);
      const area=flood(index(p.core),2);
      results.minBodyPixels=min(results.minBodyPixels,area);
      for(const q of [p.eye,p.head.base,p.rump,...p.wings.map(w=>w.root)]){
        assert.equal(mask[index(q)],2,'Detached head, shoulder or tail at '+f);
      }
      results.maxBeakGap=max(results.maxBeakGap,tipGap(p.beak,a,p));
      for(const w of p.wings){
        results.maxWingGap=max(results.maxWingGap,tipGap(w.tip,a,p));
        const [vx,vy]=w.Y,step=664/(w.lines.length-1);
        for(let j=1;j<w.lines.length;j++)for(let k=0;k<w.lines[j].length;k++){
          const [x,y]=w.lines[j][k],[u,v]=w.lines[j-1][k];
          const det=(w.i?-1:1)*((x-u)*vy-(y-v)*vx)/step;
          results.minWingDet=min(results.minWingDet,det);
        }
      }
      for(let k=mask.indexOf(1);k>=0;k=mask.indexOf(1,k+1)){
        results.maxIsland=max(results.maxIsland,flood(k,3));
      }
      const points=anchors(p);
      points.forEach(([x,y],i)=>{
        assert(Number.isFinite(x+y),'Nonfinite anchor at '+f);
        if(!previous)return;
        const [u,v]=previous[i];
        results.maxStep=max(results.maxStep,hypot(x-u,y-v));
        if(before)results.maxSecondDifference=max(results.maxSecondDifference,
          hypot(x-2*u+before[i][0],y-2*v+before[i][1]));
      });
      before=previous;previous=points;
      results.minHeroClearance=min(results.minHeroClearance,dist(p.beak,S.state(t).world.eye));
    }
    if(f>=784){
      assert.equal(p.alpha,0,'Bird still visible at '+f);
      assert.equal(p.cranes.length,15,'Wrong flock size at '+f);
      assert(mask.includes(1),'Empty flock at '+f);
      const last=R.pose((f-1)/60);
      for(const c of p.cranes){
        assert.equal(mask[index(c.pos)],1,'Paper fold missing at '+f);
        results.maxFlockStep=max(results.maxFlockStep,dist(c.pos,last.cranes[c.i].pos));
      }
    }
    if(f>=848&&f<=920){
      // Include the luminous trails. The hero's separate courier is drawn by the scene.
      const rgba=render(a,p,false);
      for(let y=183;y<H;y++)for(let x=457;x<=630;x++){
        assert(rgba[4*(y*W+x)+3]<8,'Intrusion into the hand close-up at '+f);
      }
      results.clearHandFrames++;
    }
  }
  for(const f of [...sought.keys()].reverse()){
    assert.equal(digest(render(a,R.pose(f/60),true)),sought.get(f),'Frame depends on seek order at '+f);
  }
  console.log(JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(4):v,2));
  assert(results.minBodyPixels>18000&&results.maxIsland<32,'Incomplete bird silhouette');
  assert(results.minWingDet>.025,'Folded wing strip');
  assert(results.maxBeakGap<6&&results.maxWingGap<6,'Drawn tip separated from its guide');
  assert(results.maxStep<90&&results.maxSecondDifference<31,'Discontinuous wing, body or silk');
  assert(results.minHeroClearance>22,'Unintended head contact');
  assert(results.maxFlockStep<20,'Crane skips across the frame');
  assert.equal(results.clearHandFrames,73);
})().catch(e=>{console.error(e);process.exitCode=1});
