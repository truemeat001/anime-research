const {load,F,save,createCanvas}=require('./lib.cjs');
(async()=>{
 const A=await load(), shots=process.argv.slice(2).map(Number);
 const width=Number(process.env.W||800),height=width*9/16,cols=Math.min(shots.length,+process.env.COLS||2);
 const canvas=createCanvas(cols*width,Math.ceil(shots.length/cols)*height);
 const g=canvas.getContext('2d'), tile=createCanvas(width,height);
 for(let i=0;i<shots.length;i++){
   F.render(tile.getContext('2d'),A,process.env.CLIP||'show',shots[i],{bones:!!process.env.BONES,clean:!!process.env.CLEAN});
   g.drawImage(tile,i%cols*width,Math.floor(i/cols)*height);
 }
 save(canvas,'tmp/view.png');
})();
