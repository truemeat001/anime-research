const {F,createCanvas,save}=require('./lib.cjs');
const {loadImage}=require('@napi-rs/canvas');
for(const module of ['quarter','stride-motion','stride-art','stride-scene'])require('../src/'+module+'.js');
const S=F.Stride;
async function loadStride(){
 const [q,m,s]=await Promise.all(['quarter','turn','parts'].map(file=>loadImage('assets/flux-'+file+'.png')));
 return {mats:S.materials({q,m,s},createCanvas),make:createCanvas,bg:await loadImage('assets/morning-bay.png')};
}
function drawFrame(ctx,mats,frame,origin,scale){
 const p=S.sample(frame);
 ctx.save();ctx.translate(...origin);ctx.scale(scale,scale);S.draw(ctx,mats,p,S.solve(p));ctx.restore();
}
module.exports={S,F,createCanvas,save,loadStride,drawFrame};
