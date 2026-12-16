// node tests/tide-turn.cjs
// Optional baseline: --baseline reads e128489 locally, or pass a copy of its src/tide.js.
'use strict';
const assert=require('node:assert/strict');
const {T,createCanvas,loadTide}=require('../tools/tide-lib.cjs');
const {loadPrevious,hideBody,drawHead,cuts}=require('../tools/tide-turn-compare.cjs');
const baseline=process.argv[2];
const w=500,h=380,cx=250,cy=300,turnSteps=120,epsilon=1e-7;
async function makeRenderer(rig,assets){
  const a=await hideBody(assets);
  const g=createCanvas(w,h).getContext('2d');
  return (face,time)=>{
    g.reset();g.setTransform(1,0,0,1,cx,cy);
    drawHead(g,rig,a,face,time);
    const data=g.getImageData(0,0,w,h).data;
    const alpha=i=>data[4*i+3]>=128;
    for(let x=0;x<w;x++)assert(!alpha(x)&&!alpha(w*(h-1)+x),'Vertical crop at '+face);
    for(let y=0;y<h;y++)assert(!alpha(w*y)&&!alpha(w*y+w-1),'Horizontal crop at '+face);
    return data;
  };
}

// Upper saturated reds approximate coral. Some mask markings may also qualify.
const red=(a,i)=>i<4*w*(cy-90)&&a[i]>1.48*a[i+1]&&a[i]>1.8*a[i+2];
function compare(a,b){
  let union=0,both=0,redUnion=0,redBoth=0,diff=0;
  for(let i=0;i<a.length;i+=4){
    const s=a[i+3]>=128,t=b[i+3]>=128;
    if(!s&&!t)continue;
    union++;
    const u=s&&red(a,i),v=t&&red(b,i);
    if(u||v)redUnion++;
    if(u&&v)redBoth++;
    if(s&&t){
      both++;
      // RGB error only on common visible pixels, independent of silhouette loss.
      diff+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
    }
  }
  assert(both>10000&&redUnion>1000,'Missing head or coral artwork');
  return {iou:both/union,redIoU:redBoth/redUnion,rgbMAE:diff/(3*both)};
}

(async()=>{
  const draw=await makeRenderer(baseline?loadPrevious(baseline):T,await loadTide()),first=draw(-1),steps=[];
  let prev=first;
  for(let frame=1;frame<=turnSteps;frame++){
    const face=2*frame/turnSteps-1,next=draw(face);
    steps.push({frame,face,...compare(prev,next)});
    prev=next;
  }
  const endpoints=compare(first,prev);
  const worst=(key,sign=1)=>steps.reduce((a,b)=>sign*a[key]>sign*b[key]?a:b);
  const minIoU=worst('iou',-1),minRed=worst('redIoU',-1),peakRGB=worst('rgbMAE');
  const crossings=cuts.map(face=>({face,...compare(draw(face-epsilon),draw(face+epsilon))}));
  // The uniform sweep isolates topology. Now use the actual film's keys,
  // preserving nod and roll, with only the neck position stabilized.
  const film={minIoU:1,minRed:1,rgbPeak:0};
  let past=draw(null,0);
  for(let frame=1;frame<=720;frame++){
    const next=draw(null,frame/60),delta=compare(past,next);
    if(delta.iou<film.minIoU){film.minIoU=delta.iou;film.outlineFrame=frame}
    if(delta.redIoU<film.minRed){film.minRed=delta.redIoU;film.redFrame=frame}
    if(delta.rgbMAE>film.rgbPeak){film.rgbPeak=delta.rgbMAE;film.rgbFrame=frame}
    past=next;
  }
  console.log(JSON.stringify({source:baseline?'e128489':'current',turnSteps,epsilon,film,
    endpoints,minIoU,minRed,peakRGB,crossings},(_,n)=>typeof n==='number'?+n.toPrecision(7):n,2));
  if(baseline)return;
  assert(endpoints.iou<.85&&endpoints.rgbMAE>20,'Turn does not expose a distinct profile');
  assert(minIoU.iou>.90&&minRed.redIoU>.78,'Sudden outline change during a uniform turn');
  assert(peakRGB.rgbMAE<15,'Sudden color change inside the visible head');
  assert(film.minIoU>.80&&film.minRed>.36&&film.rgbPeak<36,'Abrupt jump in the actual shot');
  for(const x of crossings){
    assert(x.iou>.995&&x.redIoU>.985&&x.rgbMAE<1,'Discontinuity at face='+x.face);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
