'use strict';
const assert=require('node:assert/strict');
const {S,F,createCanvas,loadFila}=require('../tools/fila-lib.cjs');
require('../src/fila-scene.js');
const w=800,h=450,cv=createCanvas(w,h),g=cv.getContext('2d');
const mask=new Uint8Array(w*h),queue=new Int32Array(w*h),offsets=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
function flood(k,v){
  let start=0,end=1;
  mask[k]=v;queue[0]=k;
  while(start<end){
    const p=queue[start++];
    for(const offset of offsets){
      const q=p+offset;
      if(mask[q]===1){mask[q]=v;queue[end++]=q}
    }
  }
  return end;
}
(async()=>{
 const stats={},failures={};
 function max(key,value,f){if(!stats[key]||value>stats[key][0])stats[key]=[+value.toFixed(3),f]}
 function issue(key,f){if(!failures[key])failures[key]=[];failures[key].push(f)}
 const a=await loadFila();
 for(let i=0;i<960;i++){
   g.reset();
   const {r,cam}=S.render(g,a,i/60,{alpha:true});
   const data=g.getImageData(0,0,w,h).data;
   let up=h,down=0,count=0;
   for(let j=0;j<mask.length;j++){
     mask[j]=data[j*4+3]>=128?1:0;
     if(!mask[j])continue;
     const y=(j/w)|0;
     if(j%w===0||j%w===w-1||y===0||y===h-1)issue('edge',i);
     up=Math.min(up,y);down=Math.max(down,y);count++;
   }
   max('minTopMargin',-up,i);max('minBottomMargin',1+down-h,i);max('minPixels',-count,i);
   const point=v=>S.imagePoint(cam,F.move(r.hip,F.sub(v,r.hip),r.roll)).map(x=>x*.5);
   const idx=v=>{const [x,y]=point(v);return Math.floor(x)+Math.floor(y)*w};
   const seed=idx(r.hip);
   if(!mask[seed])issue('pelvis',i);
   else flood(seed,2);
   for(const [j,k] of r.arms.entries()){
     for(const key of ['base','elbow','wrist'])if(mask[idx(k[key])]!==2)issue('arm'+j+key,i);
     const l=r.legs[j];
     for(const key of ['knee','ankle'])if(mask[idx(l[key])]!==2)issue('leg'+j+key,i);
   }
   if(mask[idx(r.eye)]!==2)issue('eye',i);
   for(let k=mask.indexOf(1);k>=0;k=mask.indexOf(1,k+1)){
     const n=flood(k,3);max('largestLoosePart',n,i);
     if(n>=25)issue('island',i);
   }
   const footY=(down+.5-h/2)*2/cam.z+cam.y;
   max('floorPenetration',footY-S.floor,i);
   if(Math.abs(r.roll%360)<.0001&&r.legs[0].sole>S.floor-.01)max('footError',Math.abs(footY-S.floor),i);
 }
 for(const key of ['minTopMargin','minBottomMargin','minPixels'])stats[key][0]*=-1;
 console.log(stats);
 assert(stats.floorPenetration[0]<1&&stats.footError[0]<2,'Sole contact differs from painted outline');
 assert(stats.minTopMargin[0]>12&&stats.minBottomMargin[0]>12,'Actor too close to a frame edge');
 for(const [key,f] of Object.entries(failures))console.log(key,f.length,f.slice(0,25));
 assert.deepEqual(Object.keys(failures),[]);
})().catch(e=>{console.error(e.message);process.exitCode=1})
