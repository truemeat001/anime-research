const {Q,F,save,createCanvas,loadQ}=require('./quarter-lib.cjs');
(async()=>{
 const a=await loadQ(), times=process.argv.slice(2).map(Number);
 if(!times.length)times.push(0,1.27,1.73,2.92,4.31,4.95,5.58,6.33);
 const cols=Math.min(2,times.length),W=+process.env.W||704,H=9*W/16,strip=createCanvas(cols*W,H*Math.ceil(times.length/cols)),canvas=createCanvas(W,H);
 for(let i=0;i<times.length;i++){
    Q.render(canvas.getContext('2d'),a,times[i],{studio:!!process.env.CLEAN,bones:!!process.env.BONES});
    strip.getContext('2d').drawImage(canvas,(i%cols)*W,Math.floor(i/cols)*H);
 }
 save(strip,'tmp/qscene.png');
})();
