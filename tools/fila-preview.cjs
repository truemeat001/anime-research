'use strict';
const {S,F,createCanvas,save,loadFila}=require('./fila-lib.cjs');
require('../src/fila-scene.js');
(async()=>{
  const portraits=process.argv.slice(2).map(Number);
  if(!portraits.length)portraits.push(38,88,144,216,268,307,394,427,450,485,567,648,693,720,751,792,887,946);
  const w=Number(process.env.W)||512,h=w*9/16,n=Math.min(portraits.length,Number(process.env.COLS)||3);
  const factor=Number(process.env.SS)||2;
  const a=await loadFila(),cv=createCanvas(w*factor,h*factor),ctx=cv.getContext('2d');
  const sheet=createCanvas(w*n,h*Math.ceil(portraits.length/n)),g=sheet.getContext('2d');
  g.imageSmoothingQuality='high';
  for(const [index,f] of portraits.entries()){
    ctx.reset();
    const x=index%n*w,y=Math.floor(index/n)*h;
    S.render(ctx,a,f/60,{bones:!!process.env.BONES,clean:!!process.env.CLEAN,focus:!!process.env.FOCUS});
    g.drawImage(cv,x,y,w,h);
    if(portraits.length>1){
      g.fillStyle='#070b21c2';g.fillRect(x,y,42,23);
      g.fillStyle='#fff';g.font='14px Consolas';g.fillText(f,x+7,y+16);
    }
  }
  save(sheet,process.env.FILE||'tmp/fila/view.png');
})().catch(e=>{console.error(e);process.exitCode=1});
