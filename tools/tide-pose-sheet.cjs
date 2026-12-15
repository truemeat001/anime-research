// Recreate the comparison against the original 9cd65ac motion, on the same atlas.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {F,T,createCanvas,save,loadTide}=require('./tide-lib.cjs');
const {audit}=require('./tide-pose-audit.cjs');
const before=path.resolve(process.argv[2]||'tmp/tide-fix/before/tide.js');
const body=fs.readFileSync(before,'utf8').replace(/\r\n/g,'\n');
if(crypto.createHash('sha256').update(body).digest('hex')!=='bb73ad9918773d0ab423ae7eba81e52b6a0e0b31637cc1e8c7bebdcf1f3319aa'){
  throw Error('Provide the original src/tide.js from commit 9cd65ac');
}
require(before);
const original=F.Tide;
F.Tide=T;
const poses=[
  [234,'单臂掠水','远拳支撑，近肘沿弧线送出'],
  [414,'双臂蓄力','双眼对准胸口，肩甲保持朝上'],
  [486,'触水缓冲','胸徽保持形状，腹部承接重量']
];
const gold='#ffcf8f',teal='#89eddb',white='#ecf6f6';
const canvas=createCanvas(1920,1140),g=canvas.getContext('2d');
function label(msg,x,y,size,color,font='"Microsoft YaHei"'){
  g.font='bold '+size+'px '+font;g.fillStyle=color;g.fillText(msg,x,y);
}
(async()=>{
  const assets=await loadTide();
  g.fillStyle='#07182a';g.fillRect(0,0,1920,1140);
  label('TIDEMAKER',40,62,42,white,'Arial');
  label('潮汐之心   /   姿态修正',325,60,29,gold);
  label('同帧对照     ·     固定机位     ·     关闭特效',1380,59,24,'#a9c9d2');
  for(const [col,[frame,title,note]] of poses.entries()){
    const t=frame/60,x=40+col*618,w=604,h=442;
    label(t.toFixed(2)+' s',x+14,126,26,teal,'Consolas');
    label(title,x+140,127,27,white);
    for(const [row,rig] of [original,T].entries()){
      const y=154+row*454,cy=y+h-31,cx=x+w/2;
      const p=rig.sample(t),r=rig.solve(p);
      g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
      g.fillStyle='#183448';g.fillRect(x,y,w,h);
      F.halo(g,[cx,cy-144],359,285,'#7296ac',.49);
      for(let i=-6;i<=6;i++)F.stroke(g,[[cx+50*i,y],[cx+50*i,y+h]],'#b4e3f11c');
      for(let i=1;i<9;i++)F.stroke(g,[[x,cy-i*50],[x+w,cy-i*50]],'#b4e3f11c');
      F.stroke(g,[[x,cy],[x+w,cy]],'#b4e3f188',2);
      g.translate(cx,cy);g.scale(.515,.515);rig.actor(g,assets,p,r);g.restore();
      label(row?'修正后':'修正前',x+16,y+h-7,21,row?teal:gold);
    }
    label(note,x+14,1099,24,white);
  }
  save(canvas,'output/TIDEMAKER-pose-review.png');
  console.log(JSON.stringify({before:audit(original),after:audit(T)},(_,n)=>
    typeof n==='number'?+n.toFixed(4):n,2));
})().catch(e=>{console.error(e);process.exitCode=1});
