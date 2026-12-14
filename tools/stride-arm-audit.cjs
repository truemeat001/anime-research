// Raster regression tool. Replays the exact paints from the production renderer,
// separating the far arm into alpha masks before and after depth occlusion.
const {F,S,createCanvas,loadStride}=require('./stride-lib.cjs');
const {loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const U=0,L=1,H=2,CHEST=3,OTHER=4,LEGS=5;
const raster=createCanvas(8,8).getContext('2d');
const masks=Array.from({length:6},()=>createCanvas(900,900).getContext('2d'));
function inspect(p,r,mats,side=1,paint=S.draw,scale=1) {
 assert(scale===1||scale===2);
 const a=r.arms[side];
 const coord=[a.origin,a.elbow,a.wrist,a.tip];
 const bounds=[0,1].map(i=>coord.map(pt=>pt[i]));
 const [x,y]=bounds.map(ax=>Math.floor(Math.min(...ax))-74);
 const [w,h]=bounds.map(ax=>scale*(Math.ceil(Math.max(...ax)-Math.min(...ax))+150));
 assert(w<=900&&h<=900);
 for(const b of masks){b.resetTransform();b.clearRect(0,0,w,h)}
 const order=[],all=new Map(Object.entries(mats).map(([k,v])=>[v,k]));
 const draw=(group,fn)=>{
   const b=masks[group], t=raster.getTransform();
   b.setTransform(scale*t.a,scale*t.b,scale*t.c,scale*t.d,scale*(t.e-x),scale*(t.f-y));fn(b);
   if(order.at(-1)!==group)order.push(group);
 };
 const armClass=k=> k==='upper'+side?U:k==='fore'+side?L:
   /^(fist|loose|open)/.test(k)&&k.endsWith(String(side))?H:
   k.startsWith('chest')?CHEST:/^(belt|shin|thigh|shoe|farShoe)/.test(k)||S.profiles[k]?LEGS:OTHER;
 const canvasProxy=new Proxy(raster,{
   get(ctx,prop){
     if(prop==='drawImage')return (img,...args)=>{
       const k=all.get(img);
       if(!k||k==='scarf')return;
       draw(armClass(k),b=>b.drawImage(img,...args));
     };
     if(prop==='arc')return (...args)=>{
       const hand=F.dist(args.slice(0,2),r.arms[1].wrist)<.01?1:0;
       draw(side===hand?H:OTHER,b=>{b.fillStyle='#000';b.beginPath();b.arc(...args);b.fill()});
     };
     if(prop==='ellipse')return (...args)=>{
       draw(LEGS,b=>{b.fillStyle='#000';b.beginPath();b.ellipse(...args);b.fill()});
     };
     const v=ctx[prop];return typeof v==='function'?v.bind(ctx):v;
   },
   set(ctx,prop,value){ctx[prop]=value;return true}
 });
 paint(canvasProxy,mats,p,r);
 const ids=masks.map(b=>b.getImageData(0,0,w,h).data);
 const joint=(Math.floor(scale*(a.origin[1]-y))*w+Math.floor(scale*(a.origin[0]-x)))*4+3;
 const row={frame:p.f,scale,shoulder:0,elbow:0,wrist:0,upper:0,lower:0,hand:0,legCover:0,bodyCover:0,
   uncoveredHand:0,orphan:0,exposed:0,clusterFore:0,clusterSize:0};
 row.outsideChest=ids[CHEST][joint]<128;
 const label=new Uint8Array(w*h);
 // The current renderer paints an uninterrupted arm, behind or in front of
 // the body. Fail explicitly if that contract changes instead of measuring
 // the wrong visibility with merged masks.
 const armLayers=order.filter(k=>k<=H);
 assert(new Set(armLayers).size===3&&armLayers.length===3,'Missing or split arm layer');
 const offset=order.indexOf(armLayers[0]);
 assert(order.slice(offset,offset+3).every(k=>k<=H),'Interleaved arm needs per-draw masks');
 const sequence=[...new Set(order.slice().reverse())];
 for(let i=0;i<w*h;i++){
   const j=i*4+3,up=ids[U][j]>=128,lo=ids[L][j]>=128,hand=ids[H][j]>=128;
   if(!up&&!lo&&!hand)continue;
   if(up&&ids[CHEST][j]>=128)row.shoulder++;
   if(up&&lo)row.elbow++;
   if(lo&&hand)row.wrist++;
   if(hand)row.uncoveredHand++;
   for(const k of sequence){
     if(ids[k][j]<128)continue;
     if(k===U)row.upper++;
     if(k===L)row.lower++;
     if(k===H)row.hand++;
     if(k===LEGS&&lo)row.legCover++;
     if(k===CHEST&&lo)row.bodyCover++;
     if(k<=H)label[i]=k+1;
     break;
   }
 }
 const stack=new Int32Array(w*h);
 for(let i=0;i<label.length;i++){
   if(!label[i])continue;
   let n=0;stack[n++]=i;
   const totals=[0,0,0,0];
   totals[label[i]]++;label[i]=0;
   while(n){
     const k=stack[--n];
     const x=k%w;
     for(let j=k-w;j<=k+w;j+=w)for(let t=x?j-1:j;t<=(x===w-1?j:j+1);t++){
       const v=label[t];if(!v)continue;
       totals[v]++;label[t]=0;stack[n++]=t;
     }
   }
   if(totals[3]>row.clusterSize){
     row.clusterSize=totals[3];row.clusterFore=totals[2];
   }
   // Screen the area in the same connected component, not the width of a seam.
   const area=100*scale*scale;
   if(totals[3]>=area&&totals[2]===0)row.orphan+=totals[3];
   if(totals[3]>=area&&totals[2]<area)row.exposed+=totals[3];
 }
 return row;
}
function ranges(list){
 const result=[];
 for(const n of list){
   if(result.at(-1)?.[1]===n-1)result.at(-1)[1]=n;
   else result.push([n,n]);
 }
 return result.map(([a,b])=>a===b?String(a):a+'–'+b).join(', ');
}
function report(rows){
 const stats={};
 for(const key of ['shoulder','elbow','wrist']){
   const m=rows.reduce((a,b)=>a[key]<=b[key]?a:b);
   stats[key]={minOverlap:m[key],frame:m.frame};
 }
 for(const [tag,fn] of Object.entries({orphan:r=>r.orphan,exposed:r=>r.exposed,
   outsideChest:r=>r.outsideChest,
   noUpper:r=>r.upper<60*r.scale**2&&r.hand>=180*r.scale**2,hidden:r=>r.upper+r.lower+r.hand===0,
   legCut:r=>r.hand>=100*r.scale**2&&r.legCover>500*r.scale**2})){
   const frames=rows.filter(fn).map(row=>row.frame);
   stats[tag]={count:frames.length,frames:ranges(frames)};
 }
 return stats;
}
async function freeze(mats){
 // Use immutable tiles. Skia otherwise snapshots the chest canvas per strip.
 for(const [k,tile] of Object.entries(mats))if(tile.toBuffer)
   mats[k]=await loadImage(tile.toBuffer('image/png'));
}
async function profileCycle(){
 const {mats}=await require('./lib.cjs').load(),flat={},rows=[];
 for(const [k,tiles] of Object.entries(mats)){
   for(const i of [0,1]){
     const name=({hand:'fist',lower:'fore'}[k]||k)+i;
     flat[name]=tiles[i];
   }
 }
 await freeze(flat);
 for(const [k,tiles] of Object.entries(mats)){
   for(const i of [0,1])tiles[i]=flat[({hand:'fist',lower:'fore'}[k]||k)+i];
 }
 for(let f=0;f<36;f++){
   const p=F.sample('run',f/60),r=F.solve(p);p.f=f;
   r.arms=r.hands.map(a=>({...a,origin:a.shoulder}));
   rows.push(inspect(p,r,flat,1,g=>F.drawActor(g,mats,r,p)));
 }
 return {summary:report(rows),rows};
}
async function audit(sides=[1]){
 const {mats}=await loadStride(), result={};
 await freeze(mats);
 for(const side of sides){
   const rows=[];
   for(let f=0;f<S.frames;f++){
     const p=S.sample(f);rows.push(inspect(p,S.solve(p),mats,side));
     if(f%32===31)await new Promise(resolve=>setImmediate(resolve));
     if(process.memoryUsage().rss>800e6)throw Error('Mask cache not released');
   }
   result[side]={summary:report(rows),rows};
 }
 return result;
}
if(require.main===module)(async()=>{
 const data=await audit([1,0]);
 for(const side of [1,0])console.log(side?'Far':'Near',data[side].summary);
 fs.mkdirSync('tmp',{recursive:true});
 fs.writeFileSync('tmp/stride-arm-audit.json',JSON.stringify(data,null,2));
})().catch(err=>{console.error(err);process.exitCode=1});
module.exports={inspect,audit,report,freeze,profileCycle};
