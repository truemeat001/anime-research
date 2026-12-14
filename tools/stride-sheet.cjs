// Reference poses from the same rig as the movie. No camera or effects.
const {F,createCanvas,loadStride,drawFrame,save}=require('./stride-lib.cjs');
(async()=>{
  const {mats}=await loadStride();
  const poses=[[0,240,'待机'],[180,238,'行走'],[298,211,'蓄势'],[356,202,'冲刺'],[469,216,'急停']];
  const w=420,h=604,y=482,s=.669;
  const c=createCanvas(poses.length*w,h),g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,y);
  sky.addColorStop(0,'#d2e4ef');sky.addColorStop(1,'#eef4f5');
  g.fillStyle=sky;g.fillRect(0,0,c.width,h);
  g.fillStyle='#c4d8e1';g.fillRect(0,y,c.width,h-y);
  g.fillStyle='#8ca6b6';g.fillRect(0,y,c.width,1.5);
  for(const [i,[frame,dx,label]] of poses.entries()){
    const x=w*i, origin=[x+dx,y],p=F.Stride.sample(frame);
    const r=F.Stride.solve(p);
    for(const l of r.legs)F.halo(g,[origin[0]+(l.x+12)*s,y+l.base*s+2],66,6,'#163246',.69-.34*F.clamp(l.clear/50));
    drawFrame(g,mats,frame,origin,s);
    g.fillStyle='#122a42';g.font='bold 32px "Microsoft YaHei"';g.textAlign='center';
    g.fillText(label,x+w*.5,539);
    g.fillStyle='#436582';g.font='22px Consolas';g.fillText((frame/60).toFixed(2)+' s',x+w*.5,574);
    if(i){g.fillStyle='#9bb7c9';g.fillRect(x,506,2,66)}
  }
  save(c,'output/FLUX-stride-poses.png');
})().catch(err=>{console.error(err);process.exitCode=1});
