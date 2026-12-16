// Isolate each real sleeve, forearm and glove draw. A connected full
// silhouette alone would miss an open seam passing in front of the jacket.
'use strict';
const assert=require('node:assert/strict');
const {loadFila,S,createCanvas}=require('../tools/fila-lib.cjs');
const side=74,half=side/2;
function pass(){
  const ctx=createCanvas(side,side).getContext('2d');
  let filter=0;
  const draw=new Proxy(ctx,{
    get(g,property){
      if(property==='drawImage')return (img,x,...rest)=>{
        const role=x===117?0:x===690?1:2;
        if(filter===role)g.drawImage(img,x,...rest);
      };
      const value=Reflect.get(g,property,g);
      return typeof value==='function'?value.bind(g):value;
    }
  });
  return (a,k,i,center,layer)=>{
    ctx.reset();ctx.translate(half-center[0],half-center[1]);
    filter=layer;S.paintArm(draw,a,k,i);
    return ctx.getImageData(0,0,side,side).data;
  };
}
(async()=>{
  const a=await loadFila(),first=pass(),second=pass();
  const result={};
  for(let f=0;f<960;f++){
    const r=S.state(f/60);
    for(const [i,k] of r.arms.entries()){
      for(const [layer,name] of ['elbow','wrist'].entries()){
        const before=first(a,k,i,k[name],layer),after=second(a,k,i,k[name],layer+1);
        let overlap=0;
        for(let j=3;j<before.length;j+=4)if(before[j]>=128&&after[j]>=128)overlap++;
        const key=(i?'far_':'near_')+name;
        if(!result[key]||result[key].pixels>overlap)result[key]={pixels:overlap,frame:f};
      }
    }
  }
  console.log(result);
  for(const [key,min] of Object.entries(result)){
    assert(min.pixels>(key.endsWith('wrist')?12:50),key+' has too little overlap at '+min.frame);
  }
})().catch(e=>{console.error(e.message);process.exitCode=1});
