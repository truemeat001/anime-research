// Numerical contact and deformation audit. No canvas runtime or npm modules.
// Run: node tests/tide.cjs
'use strict';
const {readFileSync}=require('node:fs');
const {inflateSync}=require('node:zlib');
const path=require('node:path');
const assert=require('node:assert/strict');
const {audit}=require('../tools/tide-pose-audit.cjs');
for(const name of ['rig','custom','motion','draw','tide-head','tide-arms','tide'])require('../src/'+name+'.js');
const T=globalThis.Flux.Tide;
const Hz=120,duration=12,total=Hz*duration,EPS=1e-6;
const {abs,min,max,cos,sin,hypot,PI}=Math;
assert.equal(T.duration,duration);

// Independently reconstruct the coverage of this project's 8-bit RGBA atlas.
// PNG filters act per byte, so only the alpha channel needs to be reconstructed.
function readAlpha(){
  const b=readFileSync(path.resolve(__dirname,'../assets/tide-rig.png'));
  assert.equal(b.toString('ascii',1,4),'PNG');
  const width=b.readUInt32BE(16),height=b.readUInt32BE(20);
  assert(b[24]===8&&b[25]===6&&b[28]===0,'Expected a non-interlaced RGBA8 atlas');
  const idat=[];
  for(let offset=8;offset<b.length;){
    const n=b.readUInt32BE(offset);
    if(b.toString('ascii',offset+4,offset+8)==='IDAT')idat.push(b.subarray(offset+8,offset+8+n));
    offset+=12+n;
  }
  const pixels=inflateSync(Buffer.concat(idat)),alpha=new Uint8Array(width*height);
  assert.equal(pixels.length,height*(4*width+1));
  for(let y=0;y<height;y++){
    const row=y*(4*width+1),filter=pixels[row];
    assert(filter<=4);
    for(let x=0;x<width;x++){
      const k=y*width+x,l=x?alpha[k-1]:0,u=y?alpha[k-width]:0,ul=x&&y?alpha[k-width-1]:0;
      const p=l+u-ul,dl=abs(p-l),du=abs(p-u),dul=abs(p-ul);
      const paeth=dl<=du&&dl<=dul?l:du<=dul?u:ul;
      const predictor=filter===0?0:filter===1?l:filter===2?u:filter===3?(l+u)>>1:paeth;
      alpha[k]=pixels[row+4*x+4]+predictor;
    }
  }
  return (x,y)=>alpha[y*width+x];
}
const alpha=readAlpha();
function envelope(name){
  const [x,y,w,h]=T.regions[name],points=[];
  // For any rotation, a column's extremum comes from its top or bottom pixel.
  for(let i=x;i<x+w;i++){
    let top=-1,bottom=-1;
    for(let j=y;j<y+h;j++)if(alpha(i,j)>=128){if(top<0)top=j;bottom=j}
    if(top>=0)points.push([i+.5,top+.5],[i+.5,bottom+.5]);
  }
  assert(points.length>0,'Empty region '+name);
  return points;
}
const hands=[envelope('heavy'),envelope('other')];
const soleV=(max(...envelope('leg').map(q=>q[1]))-T.regions.leg[1])/T.regions.leg[3];
function handY(i,arm){
  const a=arm.angle*PI/180,sy=sin(a)*arm.size,cy=cos(a)*arm.size;
  const b=arm.sleeve*PI/180,tx=sin(b)*arm.sx,ty=cos(b)*arm.sy;
  const pivot=T.armRig.art[i].pivot;
  let bottom=-Infinity;
  for(const [x,y] of hands[i]){
    const palm=arm.wrist[1]+(x-arm.pivot[0])*sy+(y-arm.pivot[1])*cy;
    const shell=arm.elbow[1]+(x-pivot[0])*tx+(y-pivot[1])*ty;
    const u=min(1,max(0,(y-990)/168)),weight=u*u*(3-2*u);
    bottom=max(bottom,shell+weight*(palm-shell));
  }
  return bottom;
}

const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const at=t=>{const p=T.sample(t);return {p,r:T.solve(p)}};
const joints=r=>[r.core,r.root,r.neck,r.shell,r.ridge,r.nose,...r.eyes,...r.corals.flatMap(q=>[q.root,q.tip]),
  ...r.arms.flatMap(a=>[a.base,a.elbow,a.wrist,a.fist,a.tip]),...r.feet,...r.ties.flat()];
const issues=new Map();
function check(ok,why,t){
  if(ok)return;
  const v=issues.get(why)||{first:t,last:t,count:0};
  v.last=t;v.count++;issues.set(why,v);
}
const summary={
  samples:total,Hz,faceChanges:[],sweepContacts:0,firstDoubleHit:null,
  maxGripDrift:0,maxSoleDrift:0,maxHandPenetration:0,maxSoleGap:0,
  minBodyWidth:Infinity,minBodyHeight:Infinity,minJacobian:Infinity,
  maxBellyWidth:0,bellyPeakTime:0,compressionTime:0,minCoreHeight:Infinity
};
const contactY=[1,-9],floorY=[0,-8],fixedX=[389,-350];
const sampleMesh=(p,v)=>T.bodyCols.map(u=>T.bodyPoint(p,u,v));
function bellyWidth(p){return distance(T.bodyPoint(p,0,.72),T.bodyPoint(p,1,.72))}
function checkMesh(p){
  let prev=sampleMesh(p,0);
  for(let row=1;row<=36;row++){
    const next=sampleMesh(p,row/36);
    for(let j=0;j+1<next.length;j++){
      const [a,b,c,d]=[prev[j],prev[j+1],next[j],next[j+1]];
      const width=min(b[0]-a[0],d[0]-c[0]),height=min(c[1]-a[1],d[1]-b[1]);
      const det=(o,u,v)=>(u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]);
      const jac=min(det(a,b,c),det(d,c,b),det(b,d,a),det(c,a,d));
      summary.minBodyWidth=min(width,summary.minBodyWidth);
      summary.minBodyHeight=min(height,summary.minBodyHeight);
      summary.minJacobian=min(jac,summary.minJacobian);
      check(width>0&&height>0&&jac>0,'Folded torso cell',p.t);
    }
    prev=next;
  }
}
const views=new Set(),initial=at(0).r;
let priorFace=-1,priorChange=-1;
const samples=[];
for(let j=0;j<total;j++){
  const t=j/Hz,{p,r}=at(t);
  samples.push({p,r});
  check([...joints(r),...r.eyes].flat().every(Number.isFinite),'Nonfinite joint',t);
  checkMesh(p);
  // Back-facing polygons are intentional. The two eye sockets belong to
  // one rigid mask with an 84 unit interocular distance in three dimensions.
  const {project,pins}=T.headRig;
  const l=project(r.head,pins[-1]),q=project(r.head,pins[1]);
  check(abs(hypot(...l.map((x,i)=>x-q[i]))-84)<EPS,'Nonrigid mask during turn',t);
  check(r.head.yaw>=0&&r.head.yaw<=78*PI/180+EPS,'Yaw out of range',t);
  check(r.eyeLight[1]<=r.eyeLight[0]&&r.eyeLight.every(x=>x>=0&&x<=1),'Unphysical eye exposure',t);
  if(r.head.yaw>40*PI/180)check(r.eyeLight[1]===0,'Hidden eye shines through the mask',t);
  if(j>0){
    const prior=samples[j-1].r;
    check(abs(r.head.yaw-prior.head.yaw)<2.25*PI/180,'Turn too fast',t);
    if(j>1){
      const prev=samples[j-2].r;
      check(hypot(...r.nose.map((x,i)=>x-2*prior.nose[i]+prev.nose[i]))<1.2,'Staggered nose arc',t);
    }
  }
  views.add(p.view);
  if(p.view!==priorFace){
    if(priorFace>=0){
      check(abs(p.view-priorFace)===1,'Skipped orientation sector',t);
      check(t-priorChange>=2/60,'Skipping through orientation sector',t);
    }
    priorFace=p.view;priorChange=t;summary.faceChanges.push([+t.toFixed(4),p.view]);
  }
  for(let i=0;i<2;i++){
    const a=r.arms[i],locked=a.hold>=1-EPS,skimming=i===0&&t>=3.8&&t<=4.08;
    check(a.hold>=0&&a.hold<=1&&a.size>0,'Bad arm scale or constraint weight',t);
    check(a.clear>=-EPS,'Hand passes below water',t);
    check(a.clear>EPS||locked||skimming,'Unplanned sliding contact arm '+i,t);
    if(skimming&&a.clear<=EPS)summary.sweepContacts++;
    if(locked){
      const drift=abs(a.tip[0]-fixedX[i]);
      summary.maxGripDrift=max(summary.maxGripDrift,drift);
      check(drift<EPS&&abs(a.clear)<EPS&&abs(a.tip[1]-contactY[i])<EPS,'Locked hand moves or hovers arm '+i,t);
    }
    if(t<1.89||t>=8)check(locked,'Unloaded hand during support',t);
    if(i===1&&t<=5.47)check(locked,'Off hand leaves its support during sweep or recovery',t);
    check(abs(r.plates[i].angle)<30,'Shoulder plate flips with upper arm',t);
    // Recover each cord's origin in unmirrored atlas coordinates.
    const cap=r.plates[0],q=cap.angle*PI/180;
    const dx=(r.ties[i][0][0]-cap.origin[0])/cap.size,dy=(r.ties[i][0][1]-cap.origin[1])/cap.size;
    const socket=[cap.pin[0]-cos(q)*dx-sin(q)*dy,cap.pin[1]-sin(q)*dx+cos(q)*dy];
    check(distance(socket,i?[252,611]:[291,624])<EPS,'Cord slips off shoulder knot',t);
    // The lower contour is measured in design units, independently of a.clear.
    // One unit covers quantization of the source pixel center at this drawing scale.
    const penetration=handY(i,a)-contactY[i];
    summary.maxHandPenetration=max(summary.maxHandPenetration,penetration);
    check(penetration<=1,'Actual hand contour below water arm '+i,t);
    if(locked)check(abs(penetration)<=1,'Actual locked hand contour not aligned arm '+i,t);
    const footprint=distance(initial.feet[i],r.feet[i]);
    const sole=abs(T.footPoint(p,i,.5,soleV)[1]-floorY[i]);
    summary.maxSoleGap=max(summary.maxSoleGap,sole);
    summary.maxSoleDrift=max(summary.maxSoleDrift,footprint);
    check(footprint<=EPS,'Support foot moves',t);
    check(sole<=1,'Actual sole contour not aligned foot '+i,t);
  }
  if(t>=6.8&&t<7.45)check(r.arms.every(a=>a.fist[1]<r.core[1]),'Hand below core during apex',t);
  if(t>=7.45&&t<8)check(r.arms.every(a=>a.clear>EPS),'Early impact',t);
  if(t>=7.45&&r.arms.every(a=>a.clear<=EPS)&&summary.firstDoubleHit===null)summary.firstDoubleHit=t;
  if(t>=8&&t<=8.4){
    const width=bellyWidth(p);
    if(width>summary.maxBellyWidth){summary.maxBellyWidth=width;summary.bellyPeakTime=t}
    if(-r.core[1]<summary.minCoreHeight){summary.minCoreHeight=-r.core[1];summary.compressionTime=t}
  }
}
// Story beats, not a golden copy of the animation's control points.
assert.equal(views.size,4,'Turn should pass through all four orientation sectors');
const metrics=summary.output60Hz=audit(T);
assert.equal(metrics.frontTransitions,4,'Missing turn to or from front view');
assert(metrics.maxFrontStep<10&&metrics.maxEyeStep<24,'Painted eye teleports during head turn');
assert(metrics.maxFrontOffset<6,'Eye midpoint misses sternum during frontal hold');
assert(metrics.minNearUpper>120&&metrics.minFarUpper>100,'Projected upper arm collapses');
assert(metrics.maxFistStep<110,'Fist skips across the sweep');
assert(metrics.minDiskRatio>=.90&&metrics.maxDiskRatio<=1.03,'Soft belly distorts the disk');
assert.equal(at(3.6).p.view,3,'Face forward before the gesture');
assert.equal(at(4.05).p.view,0,'Show the profile at the end of the lateral gesture');
assert.equal(at(6.9).p.view,3,'Face forward on the second rise');
assert.equal(at(8).p.view,2,'Read the three-quarter face at impact');
assert.equal(at(10.3).p.view,at(0).p.view,'Settle into the opening view');
assert(at(2).p.eye>at(1.8).p.eye&&at(2.1).r.core[1]<at(1.89).r.core[1],'Awakening');
assert(at(3.83).r.arms[0].fist[0]>0&&at(4.025).r.arms[0].fist[0]<0,'Right-to-left sweep');
assert(summary.sweepContacts>=2,'Water skimming cue missing');
assert.equal(summary.firstDoubleHit,8,'Both hands must meet the pool at 8.00 s');
assert(summary.bellyPeakTime>8&&summary.bellyPeakTime<8.25,'Missing delayed belly expansion');
assert(summary.compressionTime>8&&summary.compressionTime<8.3,'Missing weight transfer after contact');
assert(at(8.4).r.core[1]<at(8.105).r.core[1]&&at(8.65).r.core[1]>at(8.4).r.core[1],'Missing rebound and settling');
const wavePeak=(start,end)=>max(...samples.filter(s=>s.p.t>=start&&s.p.t<end).map(s=>abs(s.p.wave)));
assert(wavePeak(8,8.3)>wavePeak(8.3,8.6)&&wavePeak(8.3,8.6)>wavePeak(8.6,9.3),'Recoil does not decay');
const seam=t=>max(...joints(at(t).r).map((v,i)=>distance(v,joints(initial)[i])));
summary.loopLimit=seam(12-1e-7);
summary.lastDisplayStep=seam(12-1/60);
assert(summary.loopLimit<.001&&summary.lastDisplayStep<1,'Loop seam');
for(const j of [1439,254,715,960,338,889,0])assert.deepEqual(at(j/Hz),samples[j],'Seek depends on history');
console.log(JSON.stringify(summary,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2));
if(issues.size)throw Error([...issues].map(([k,v])=>k+' ('+v.count+' samples, first '+v.first.toFixed(4)+' s, last '+v.last.toFixed(4)+' s)').join('\n'));
console.log('OK: meshes, gaze, disk, shoulders, support, sweep, impact, rebound and loop.');
