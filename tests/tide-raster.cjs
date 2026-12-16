// Visible silhouette audit at one half of the clean player's design resolution.
'use strict';
const assert=require('node:assert/strict');
const {T,createCanvas,loadTide}=require('../tools/tide-lib.cjs');
require('../src/tide-scene.js');
const w=800,h=450,ctx=createCanvas(w,h).getContext('2d');
const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
const steps=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
function flood(start,tag){
  let read=0,end=1;
  queue[0]=start;mask[start]=tag;
  while(read<end){
    const k=queue[read++];
    for(const offset of steps){
      const n=k+offset;
      if(mask[n]===1){mask[n]=tag;queue[end++]=n}
    }
  }
  return end;
}
(async()=>{
  const assets=await loadTide();
  let largestLoosePart=0;
  const poses=Array.from({length:T.duration*60},(_,frame)=>[frame/60,undefined]);
  // Test arbitrary user-selected angles while the body stays at each extreme.
  for(const t of [0,2.075,3.9,6.9,8.105]){
    for(let i=0;i<=24;i++)poses.push([t,i/12-1]);
  }
  for(const [frame,[t,face]] of poses.entries()){
    ctx.reset();
    const {cam,r}=T.render(ctx,assets,t,{alpha:true,face});
    if(face!==undefined)assert(Math.abs(r.head.yaw*180/Math.PI-39*(1-face))<1e-6);
    const pixels=ctx.getImageData(0,0,w,h).data;
    for(let i=0;i<mask.length;i++)mask[i]=pixels[4*i+3]>=128?1:0;
    // A transparent border also prevents wraparound in the flood fill.
    assert(!mask.subarray(0,w).includes(1)&&!mask.subarray(-w).includes(1),'Vertical crop at '+frame);
    for(let k=0;k<mask.length;k+=w)assert(!(mask[k]||mask[k+w-1]),'Horizontal crop at '+frame);
    function index([x,y]){
      return Math.floor((cam.x+cam.z*x)*w/1600)+w*Math.floor((cam.y+cam.z*y)*h/900);
    }
    const chest=index(r.core);
    assert.equal(mask[chest],1,'Missing chest at '+frame);
    flood(chest,2);
    for(const [i,arm] of r.arms.entries()){
      for(const name of ['base','elbow','wrist','fist']){
        assert.equal(mask[index(arm[name])],2,'Disconnected '+name+' of arm '+i+' at '+frame);
      }
    }
    for(let k=mask.indexOf(1);k>=0;k=mask.indexOf(1,k+1)){
      const area=flood(k,3);
      largestLoosePart=Math.max(largestLoosePart,area);
      // A 15-18 pixel island here previously revealed a clipped coral tip.
      assert(area<8,'Detached patch of '+area+' pixels at frame '+frame);
    }
  }
  console.log({frames:T.duration*60,manual:poses.length-T.duration*60,width:w,height:h,largestLoosePart});
})().catch(e=>{console.error(e);process.exitCode=1});
