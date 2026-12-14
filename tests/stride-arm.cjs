// Requires @napi-rs/canvas. Check the finished composition, not just joint math.
const assert=require('node:assert/strict');
const {S,loadStride}=require('../tools/stride-lib.cjs');
const {inspect,audit,freeze}=require('../tools/stride-arm-audit.cjs');

function orange(tile) {
  const pixels=tile.getContext('2d').getImageData(0,0,tile.width,tile.height).data;
  const rgb=[0,0,0];
  let n=0;
  for(let j=0;j<pixels.length;j+=4){
    if(pixels[j+3]<200||pixels[j]<180||pixels[j+1]<44||pixels[j+1]>120||pixels[j+2]>30)continue;
    n++;for(let c=0;c<3;c++)rgb[c]+=pixels[j+c];
  }
  assert(n>3000,'Orange sleeve material missing');
  return rgb.map(v=>v/n);
}
async function main(){
  const {mats}=await loadStride();
  for(const name of ['upper','fore']){
    const near=orange(mats[name+'0']),far=orange(mats[name+'1']);
    assert(far[0]/near[0]>.84&&far[0]<near[0],'Check depth shading on '+name);
    assert(Math.abs(near[2]-far[2])<8,'Blue contamination on '+name);
    console.log(name,near.map(Math.round),far.map(Math.round));
  }
  await freeze(mats);
  const actual=await audit([1,0]);
  for(const id of [1,0]){
    const {summary,rows}=actual[id];
    for(const key of ['outsideChest','orphan','exposed'])assert.equal(summary[key].count,0,
      'Arm '+id+' '+key+' in frames '+summary[key].frames);
    for(const row of rows){
      assert(row.shoulder>1600&&row.elbow>1000&&row.wrist>180,'Insufficient overlap at '+row.frame);
      assert(row.uncoveredHand>500,'Hand asset omitted at '+row.frame);
    }
  }
  // Moving or hiding the entire arm is not a valid fix.
  for(const f of [0,119,305,346,350,355,468]){
    const row=actual[1].rows[f];
    assert(row.clusterSize>=300&&row.clusterFore>=150,'Missing hand or cuff at '+f);
  }
  let samples=0;
  for(const [start,end] of [[268,296],[322,359],[360,397],[435,465]]){
    for(let f=start;f<=end;f+=.25){
      const p=S.sample(f),r=S.solve(p);
      for(const scale of [1,2]){
        const row=inspect(p,r,mats,1,S.draw,scale);
        assert(!row.outsideChest&&!row.exposed,'Far arm at '+f+' / '+scale+'x');
        samples++;
      }
    }
    await new Promise(resolve=>setImmediate(resolve));
  }
  const p=S.sample(119),r=S.solve(p);
  // Negative control: a genuine gap must trigger the detector.
  const broken={...mats,fore1:require('@napi-rs/canvas').createCanvas(mats.fore1.width,mats.fore1.height)};
  const gap=inspect(p,r,broken);
  assert(gap.orphan>100&&gap.wrist===0,'Disconnected hand not detected');
  console.log('Both arms:',2*S.frames,'frame checks. Extra far arm samples:',samples);
}
main().catch(e=>{console.error(e);process.exitCode=1});
