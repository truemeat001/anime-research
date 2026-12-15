const {F,T,createCanvas,save,loadTide}=require('./tide-lib.cjs');
(async()=>{
 const a=await loadTide(),times=process.argv.slice(2).map(Number);
 if(!times.length)times.push(0,2.1,3.23,3.59,3.83,3.93,4.10,4.56,5.35,6.36,7.26,7.78,7.92,8.08,8.6,10);
 const cols=Math.min(times.length,+process.env.COLS||3),w=+process.env.W||464,h=w*9/16;
 const sheet=createCanvas(w*cols,h*Math.ceil(times.length/cols)),g=sheet.getContext('2d'),tile=createCanvas(w,h),ctx=tile.getContext('2d');
 if(!process.env.RAW)require('../src/tide-scene.js');
 for(let i=0;i<times.length;i++){
  const t=times[i],p=T.sample(t),r=T.solve(p);
  if(process.env.RAW){
    ctx.save();ctx.fillStyle='#567892';ctx.fillRect(0,0,w,h);
    ctx.scale(w/1600,w/1600);ctx.translate(800,778);ctx.scale(.846,.846);
    ctx.fillStyle='#163342';ctx.fillRect(-800,0,1600,180);T.actor(ctx,a,p,r);ctx.restore();
  }else T.render(ctx,a,t,{bones:!!process.env.BONES,clean:!!process.env.CLEAN});
  g.putImageData(ctx.getImageData(0,0,w,h),i%cols*w,Math.floor(i/cols)*h);
  g.save();g.translate(i%cols*w,Math.floor(i/cols)*h);
  if(times.length>1){g.fillStyle='#061829ba';g.fillRect(0,0,51,22);g.fillStyle='#ffffff';g.font='14px Arial';g.fillText(t.toFixed(2),5,16)}g.restore();
 }
 save(sheet,'tmp/tide-view.png');
})().catch(e=>{console.error(e);process.exitCode=1});
