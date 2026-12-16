// The current rig is self-contained. Optional --baseline or a copy of
// dfb9dd4's src/tide.js prints the comparison and checks the head trajectory.
'use strict';
const assert=require('node:assert/strict');
const {T,F,loadTide,createCanvas}=require('../tools/tide-lib.cjs');
const {previous}=require('../tools/tide-arm-compare.cjs');
const {min,max,abs,round}=Math,{dist,dir,mod}=F;
const arm=T.armRig,rate=120;
const baseline=process.argv[2]?previous(process.argv[2]):null;
const pose=(rig,t)=>rig.solve(rig.sample(t));
function wrist(k,i){
  if(k.wrist)return k.wrist;
  // Locate the exact same texel on the previous rigid sleeve.
  const offset=F.sub(arm.art[i].wrist,k.pivot).map(v=>v*k.size);
  return F.move(k.elbow,offset,k.angle);
}
function motion(rig){
  const stats={minUpper:[Infinity,Infinity],maxBend:[0,0],maxWrist:[0,0],
    maxLengthStep:[0,0],minDescent:[Infinity,Infinity],sweep:{}};
  let prev;
  for(let j=0;j<T.duration*rate;j++){
    const t=j/rate,r=pose(rig,t);
    if(rig===T&&baseline){
      const prior=pose(baseline,t);
      for(const k of ['eyes','nose','ridge','neck','core'])assert.equal(JSON.stringify(prior[k]),JSON.stringify(r[k]),'Changed '+k);
    }
    for(const [i,k] of r.arms.entries()){
      const w=wrist(k,i),{base:b,elbow:e,fist:f}=k,length=dist(b,e);
      const bend=abs(mod(dir(e,w)-dir(b,e)+180,360)-180);
      stats.minUpper[i]=min(stats.minUpper[i],length);
      stats.maxBend[i]=max(stats.maxBend[i],bend);
      stats.maxWrist[i]=max(stats.maxWrist[i],abs(k.angle-(k.sleeve??k.angle)));
      if(!i&&j===468)stats.sweep={upper:length,elbowToWrist:dist(e,w),elbowToKnuckle:dist(e,f)};
      if(prev){
        const last=prev.arms[i];
        const step=abs(length-dist(last.base,last.elbow));
        stats.maxLengthStep[i]=max(stats.maxLengthStep[i],step);
        if(t>7.82&&t<=8)stats.minDescent[i]=min(stats.minDescent[i],e[1]-last.elbow[1]);
        if(rig===T){
          assert(dist(w,last.wrist)<41,'Wrist jump at '+t);
          assert(abs(k.angle-k.sleeve-last.angle+last.sleeve)<2.5,'Wrist snap at '+t);
        }
      }
    }
    prev=r;
  }
  return stats;
}
function skin(){
  let minAreaRatio=Infinity,maxAreaRatio=0,maxPinError=0,triangles=0;
  for(let j=0;j<T.duration*rate;j++){
    const r=pose(T,j/rate);
    for(const [i,k] of r.arms.entries()){
      const grid=arm.wristGrid(k,i),art=arm.art[i];
      maxPinError=max(maxPinError,dist(grid[4][2],k.wrist));
      for(let row=0;row+1<grid.length;row++)for(let col=0;col+1<grid[row].length;col++){
        const dx=arm.columns[i][col+1]-arm.columns[i][col],dy=arm.rows[row+1]-arm.rows[row];
        const A=grid[row][col],B=grid[row][col+1],C=grid[row+1][col],D=grid[row+1][col+1];
        for(const [a,b,c] of [[A,B,C],[D,C,B]]){
          const twiceArea=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
          const ratio=twiceArea/(dy*dx);
          minAreaRatio=min(minAreaRatio,ratio);maxAreaRatio=max(maxAreaRatio,ratio);triangles++;
        }
      }
      for(const [map,mark,target] of [[arm.upperPoint,art.shoulder,k.base],[arm.upperPoint,art.end,k.elbow],
        [arm.forePoint,art.pivot,k.elbow],[arm.forePoint,art.wrist,k.wrist],
        [arm.forePoint,art.knuckle,k.fist],[arm.forePoint,art.sole,k.tip]]){
        maxPinError=max(maxPinError,dist(map(k,i,...mark),target));
      }
    }
  }
  assert(minAreaRatio>.12&&maxAreaRatio<1,'Wrist mesh flattened or flipped');
  assert(maxPinError<1e-7,'Unbound sleeve or finger');
  return {triangles,minAreaRatio,maxAreaRatio,maxPinError};
}

// Remove the chest, shell and even the other arm. Require overlap in the
// actual painted elbow, not just connectivity with a visible body behind it.
function overlap(a){
  const w=112,h=112,g=createCanvas(w,h).getContext('2d');
  function layer(k,r,i,draw){
    g.reset();g.setTransform(.5,0,0,.5,56-k.elbow[0]*.5,56-k.elbow[1]*.5);
    draw(g,a,r,i);
    return g.getImageData(0,0,w,h).data;
  }
  const minimum=[Infinity,Infinity];
  for(let frame=0;frame<720;frame++){
    const r=pose(T,frame/60);
    for(const [i,k] of r.arms.entries()){
      const u=layer(k,r,i,arm.upper),v=layer(k,r,i,arm.lower);
      let common=0;
      for(let p=3;p<u.length;p+=4)if(u[p]>=128&&v[p]>=128)common++;
      minimum[i]=min(minimum[i],common);
      const center=4*(56*w+56)+3;
      assert(u[center]>230&&v[center]>230,'Open elbow at '+frame+'/'+i);
    }
  }
  assert(minimum.every(count=>count>850),'Too little painted overlap');
  return minimum;
}

function contact(a){
  const width=550,g=createCanvas(width,70).getContext('2d'),samples=[];
  for(const [j,xGoal] of [73,21,-57].entries()){
    const frame=233+j,r=pose(T,frame/60);
    g.reset();g.translate(width/2,42);arm.lower(g,a,r,0);
    const pixels=g.getImageData(0,0,width,70).data;
    let minX=Infinity,maxX=-Infinity,bottom=-1;
    for(let y=69;y>=0;y--){
      if(bottom!==-1&&y<bottom-1)break;
      for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>=128){
        minX=min(minX,x);maxX=max(maxX,x);bottom=max(bottom,y);
      }
    }
    const x=round(.5*(maxX+minX)-width/2);
    assert(abs(bottom-42)<=1&&abs(x-xGoal)<=3,'Water and hand diverge at '+frame);
    samples.push(x);
  }
  return samples;
}

(async()=>{
  const now=motion(T),old=baseline&&motion(baseline);
  assert(now.minUpper.every(v=>v>148),'Upper projected length collapsed');
  assert(now.maxBend.every(v=>v<94),'Elbow folds through bracer');
  assert(now.maxWrist.every(v=>v>9&&v<=17),'Wrist is rigid or over-rotates');
  assert(now.minDescent.every(v=>v>0),'An elbow rises during the drop');
  assert(now.maxLengthStep.every(v=>v<6.4),'Upper arm pops');
  assert(now.sweep.elbowToWrist<125&&now.sweep.elbowToKnuckle>182,'Missing projected reach');
  if(old)assert(now.minUpper.every((v,i)=>v>old.minUpper[i]+15));
  const a=await loadTide();
  const report={old,now,skin:skin(),minOverlapPixels:overlap(a),skimX:contact(a)};
  console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
})().catch(e=>{console.error(e);process.exitCode=1});
