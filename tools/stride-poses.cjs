const {F,S,createCanvas,save,loadStride}=require('./stride-lib.cjs');
(async()=>{
 const a=await loadStride(), frames=process.argv.slice(2).map(Number);
 if(!frames.length)frames.push(0,84,106,120,134,150,164,179,270,296,306,314,323,329,334,340,349,355,462,468,475,484,493,518);
 const cols=Math.min(+process.env.COLS||4,frames.length), w=+process.env.W||337,h=Math.round(w*1.08);
 const cv=createCanvas(cols*w,Math.ceil(frames.length/cols)*h),g=cv.getContext('2d');
 frames.forEach((f,i)=>{
   const p=S.sample(f),r=S.solve(p),s=h*.00134;
   g.save();g.translate(i%cols*w,Math.floor(i/cols)*h);
   g.beginPath();g.rect(0,0,w,h);g.clip();g.fillStyle=['#a8bdc8','#96aab9'][(i+Math.floor(i/cols))%2];g.fillRect(0,0,w,h);
   g.fillStyle='#192e41';g.font='16px Arial';g.fillText(String(f),10,23);
   g.translate(w*.55,h*.927);g.scale(s,s);
   for(const a of r.legs)F.halo(g,[a.x+14,a.base],94,9,'#1e3044',.6*(1-F.clamp(a.clear/160)));
   S.draw(g,a.mats,p,r,{bones:!!process.env.BONES});g.restore();
 });
 save(cv,'tmp/stride-poses.png');
})();
