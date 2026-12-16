// Inspect output frames in actor space (before camera, VFX or resampling).
// Landmarks are read from the original paintings, independent of the rig's
// eye order and of the point used to draw the light pass.
'use strict';
const {hypot,min,max,abs,cos,sin,PI}=Math;
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const nearEye=[[166,292],[860,285],[293,855],[1031,855]];
function eyePosition(T,p,r,mark){
  if(T.headRig){
    // Reproject the physical point that carries the painted iris without
    // using either r.eyes[] or the glow. Both sides share the same texture.
    const sign=mark[0]===861?-1:1;
    const v=T.headRig.vertices.find(v=>v.u===294&&v.v===855&&v.side===sign);
    const [dx,dy]=T.headRig.project(r.head,v),q=r.headAngle*PI/180;
    return [r.neck[0]+cos(q)*dx-sin(q)*dy,r.neck[1]+sin(q)*dx+cos(q)*dy];
  }
  const [x,y,w,h]=T.heads[p.view].box;
  const [dx,dy]=r.faceUV((mark[0]-x)/w,(mark[1]-y)/h);
  const q=r.headAngle*PI/180;
  return [r.neck[0]+cos(q)*dx-sin(q)*dy,r.neck[1]+sin(q)*dx+cos(q)*dy];
}
function audit(T){
  const stats={frontTransitions:0,maxFrontStep:0,maxEyeStep:0,maxFrontOffset:0,
    minNearUpper:Infinity,minFarUpper:Infinity,maxFistStep:0,
    minDiskRatio:Infinity,maxDiskRatio:0};
  let prior;
  for(let frame=0;frame<60*T.duration;frame++){
    const p=T.sample(frame/60),r=T.solve(p);
    const eye=eyePosition(T,p,r,nearEye[p.view]);
    if(p.face>=.98){
      const other=eyePosition(T,p,r,[861,855]);
      stats.maxFrontOffset=max(stats.maxFrontOffset,abs((eye[0]+other[0])/2-r.core[0]));
    }
    if(prior){
      const step=distance(prior.eye,eye);
      stats.maxEyeStep=max(stats.maxEyeStep,step);
      if((prior.view===3)!==(p.view===3)){
        stats.frontTransitions++;
        stats.maxFrontStep=max(stats.maxFrontStep,step);
      }
      stats.maxFistStep=max(stats.maxFistStep,...r.arms.map((a,i)=>distance(prior.arms[i].fist,a.fist)));
    }
    const [near,far]=r.arms;
    stats.minNearUpper=min(stats.minNearUpper,distance(near.base,near.elbow));
    stats.minFarUpper=min(stats.minFarUpper,distance(far.base,far.elbow));
    // Painted disk centered at (610,118) with two equal 86 texel diameters.
    const edge=(dx,dy)=>T.bodyPoint(p,(610+dx-415)/418,(118+dy-5)/409);
    const ratio=distance(edge(-43,0),edge(43,0))/distance(edge(0,-43),edge(0,43));
    stats.minDiskRatio=min(stats.minDiskRatio,ratio);
    stats.maxDiskRatio=max(stats.maxDiskRatio,ratio);
    prior={eye,arms:r.arms,view:p.view};
  }
  return stats;
}
module.exports={audit};
