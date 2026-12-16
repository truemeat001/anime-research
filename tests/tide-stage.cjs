// Visibility, centerline length, timing and repeatability of the finished shot.
'use strict';
const {T,F,createCanvas,loadTide}=require('../tools/tide-lib.cjs');
require('../src/tide-scene.js');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {min,max,abs,hypot}=Math;
const w=840,h=500,scale=.36,cx=420,cy=402;
const water=createCanvas(w,h).getContext('2d');

function opacity(data,center,rx,ry){
  const x=cx+center[0]*scale,y=cy+center[1]*scale;
  const a=rx*scale,b=ry*scale;
  let sum=0,peak=0,n=0;
  for(let j=Math.ceil(y-b);j<=y+b;j++)for(let i=Math.ceil(x-a);i<=x+a;i++){
    if(((i-x)/a)**2+((j-y)/b)**2>1)continue;
    const alpha=data[(w*j+i)*4+3]/255;
    sum+=alpha;peak=max(peak,alpha);n++;
  }
  assert(n>0);
  return {peak,mean:sum/n};
}
function audio(){
  const pcm=readFileSync('assets/tide.wav'),hz=48000;
  assert.equal(pcm.toString('ascii',8,12),'WAVE');
  assert.equal(pcm.readUInt16LE(22),2);
  assert.equal(pcm.readUInt32LE(24),hz);
  assert.equal(pcm.readUInt16LE(34),16);
  assert.equal(pcm.length,44+hz*4*T.duration);
  const level=(from,to)=>{
    let sum=0,n=0;
    for(let i=Math.round(from*hz)*4;i<Math.round(to*hz)*4;i+=2){
      sum+=(pcm.readInt16LE(44+i)/32768)**2;n++;
    }
    return 10*Math.log10(sum/n);
  };
  const before=level(7.9,8),hit=level(8,8.1);
  assert(hit-before>16,'The charge no longer drops before the downbeat');
  return {before,hit,gain:hit-before};
}
(async()=>{
  const a=await loadTide(),stats={frames:T.duration*60,maxEye:0,maxDisk:0,maxFist:[0,0],maxBoneError:0,
    cameraStep:0,minEyeMargin:Infinity,reverseSeeks:0,audio:audio()};
  const stage=createCanvas(768,432),g=stage.getContext('2d'),hashes=[];
  const render=t=>{
    g.reset();
    T.render(g,a,t);
    return createHash('sha256').update(stage.data()).digest('hex');
  };
  for(let i=0;i<stats.frames;i++){
    const t=i/60,p=T.sample(t),r=T.solve(p),cam=T.camera(t),eye=r.eyes[0];
    const x=cam.x+eye[0]*cam.z,y=cam.y+eye[1]*cam.z;
    stats.minEyeMargin=min(stats.minEyeMargin,x,y,1600-x,900-y);
    if(i){
      const prev=T.camera((i-1)/60);
      stats.cameraStep=max(stats.cameraStep,hypot(prev.x-cam.x,prev.y-cam.y));
    }
    if(i===480)assert(abs(cam.jolt)<1e-8,'Shake hides the contact');
    if(t>=4.5&&t<8){
      const b=T.whale.pose(t),joints=b.spine;
      assert(b.power>=0&&b.power<=1);
      for(let j=1;j<joints.length;j++){
        const l=joints[j-1],q=joints[j],len=F.dist(l.p,q.p);
        stats.maxBoneError=max(stats.maxBoneError,abs(len-(q.x-l.x)*b.size));
      }
      assert(b.fins.every(f=>f.xscale>0&&f.yscale>0),'Collapsed pectoral fin at '+t);
      if(i===414)assert(b.pin(30,270)[0]>0&&b.pin(1755,452)[0]<1600,'Whale does not fit in hero frame');
    }
    // Render just the water in front. Bounding rectangles alone would count
    // holes in the spray as occlusion, so sample the true alpha in ellipses.
    water.reset();water.setTransform(scale,0,0,scale,cx,cy);
    T.water(water,a,p,r,true);
    assert.equal(water.globalCompositeOperation,'source-over');
    assert.equal(water.globalAlpha,1);
    const rgba=water.getImageData(0,0,w,h).data;
    stats.maxEye=max(stats.maxEye,opacity(rgba,eye,132,91).peak);
    stats.maxDisk=max(stats.maxDisk,opacity(rgba,r.core,49,49).peak);
    for(const [j,k] of r.arms.entries())stats.maxFist[j]=max(stats.maxFist[j],opacity(rgba,k.fist,47,27).mean);
    if(i%57===0||[118,233,234,235,350,403,414,468,479,480,481,504,719].includes(i))hashes.push([t,render(t)]);
  }
  assert(stats.maxBoneError<1e-7&&stats.minEyeMargin>80);
  assert(stats.maxEye===0&&stats.maxDisk===0&&stats.maxFist.every(x=>x<.25),'Foreground obscures a key landmark');
  for(const [t,sum] of hashes.reverse()){
    assert.equal(render(t),sum,'Non-reproducible composite at '+t);stats.reverseSeeks++;
  }
  assert.equal(render(0),render(T.duration),'Visible loop seam');
  console.log(JSON.stringify(stats,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2));
})().catch(e=>{console.error(e);process.exitCode=1});
