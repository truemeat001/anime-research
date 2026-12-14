const {S,createCanvas,loadStride,save}=require('./stride-lib.cjs');
(async()=>{
 const a=await loadStride(), frames=process.argv.slice(2).map(Number);
 if(!frames.length)frames.push(0,118,154,296,311,355,462,484);
 const n=Math.min(frames.length,Number(process.env.COLS||2)),w=Number(process.env.W||704),h=w*9/16;
 const tile=createCanvas(w,h), sheet=createCanvas(w*n,Math.ceil(frames.length/n)*h);
 for(let i=0;i<frames.length;i++){
   S.render(tile.getContext('2d'),a,frames[i],{mode:process.env.MODE||'stage',bones:!!process.env.BONES});
   sheet.getContext('2d').drawImage(tile,i%n*w,Math.floor(i/n)*h);
 }
 save(sheet,'tmp/stride-preview.png');
})();
