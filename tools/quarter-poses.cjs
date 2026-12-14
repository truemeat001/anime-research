const {Q,F,save,createCanvas,loadQ}=require('./quarter-lib.cjs');
(async()=>{
 const a=await loadQ(), ts=process.argv.slice(2).map(Number);
 if(!ts.length)ts.push(0,.9,1.25,1.5,1.6,1.7,1.8,1.9,2,3.7,4,4.35,4.6,4.95,5.3,5.55,5.85,6.3,6.6,7.12);
 const w=333,h=345,c=createCanvas(w*4,Math.ceil(ts.length/4)*h),g=c.getContext('2d');
 ts.forEach((t,i)=>{
   const p=Q.sample(t),r=Q.solve(p);g.save();g.translate(i%4*w,Math.floor(i/4)*h);
   g.fillStyle=['#a9c4d5','#93afc7'][(i+Math.floor(i/4))%2];g.fillRect(0,0,w,h);
   g.fillStyle='#223355';g.font='15px Arial';g.fillText(t.toFixed(2),8,20);
   const z=.437-p.air*.095;g.translate(w*.5,305);g.scale(z,z);
   for(const l of r.legs)F.halo(g,l.floor.slice(0,2),94,10,'#061324',.55);
   Q.actor(g,a.mats,p,r,{bones:!!process.env.BONES});g.restore();
 });
 save(c,'tmp/quarter-poses.png');
})();
