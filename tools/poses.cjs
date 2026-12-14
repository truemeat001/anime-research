const {load,F,save,createCanvas}=require('./lib.cjs');
async function draw(){
 const A=await load();
 const times=process.argv.slice(2).map(Number);
 const shots=times.length?times:[0,1.25,1.5,1.6,1.7,1.8,1.9,2.0,3.7,4.1,4.39,4.6,4.8,5.15,5.5,7.42,7.65,8.1,10.56,11.22];
 const w=358,h=340,cols=Math.min(shots.length,4);
 const canvas=createCanvas(cols*w,Math.ceil(shots.length/cols)*h);
 const g=canvas.getContext('2d');
 for(let i=0;i<shots.length;i++){
   const t=shots[i],p=F.sample(process.env.CLIP||'show',t),r=F.solve(p);
   g.save();g.translate(i%cols*w,Math.floor(i/cols)*h);
   g.beginPath();g.rect(0,0,w,h);g.clip();g.fillStyle=['#91b0c3','#a5c3d2'][(i+Math.floor(i/cols))%2];g.fillRect(0,0,w,h);
   g.fillStyle='#113254';g.fillRect(0,h-25,w,1);g.font='16px Arial';g.fillText(t.toFixed(3),12,23);
   const s=.444-.14*p.air;g.translate(w*.5-p.x*s,h-25);g.scale(s,s);
   F.drawActor(g,A.mats,r,p,{light:true});if(process.env.BONES)F.skeleton(g,r,1.5);g.restore();
 }
 save(canvas,'tmp/poses.png');
}
draw();
