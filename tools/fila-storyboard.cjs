// A set of camera frames from the same timeline, for the production notes.
'use strict';
const {S,createCanvas,loadFila,save}=require('./fila-lib.cjs');
require('../src/fila-scene.js');
(async()=>{
  const a=await loadFila();
  const board=createCanvas(2064,1472),g=board.getContext('2d');
  const shot=createCanvas(1600,900),q=shot.getContext('2d');
  g.imageSmoothingQuality='high';
  g.fillStyle='#101427';g.fillRect(0,0,2064,1472);
  function text(msg,x,y,size,col,font='"Microsoft YaHei"'){
    g.fillStyle=col;g.font='bold '+size+'px '+font;g.fillText(msg,x,y);
  }
  text('弦 光',46,77,45,'#fff4df');text('F I L A M E N T',210,74,36,'#ffb779','Georgia');
  text('镜头与动作',1654,75,28,'#f6eee3');
  text('16 s  /  60 fps',1808,75,24,'#9ededa','Consolas');
  const cues=[[36,'听风'],[144,'接住俯冲'],[216,'俯身避让'],[306,'近身反击'],[392,'空中追击'],[568,'引线成鹤'],[699,'锁定'],[723,'解印'],[886,'归途']];
  for(const [i,[frame,label]] of cues.entries()){
    const x=48+i%3*664,y=126+Math.floor(i/3)*445;
    q.reset();S.render(q,a,frame/S.fps);
    g.drawImage(shot,x,y,640,360);
    text('F'+String(frame).padStart(3,'0'),x+1,y+407,24,'#7ceada','Consolas');
    text(label,x+100,y+407,26,'#fff1e2');
    text((frame/60).toFixed(2).padStart(5,'0')+' s',x+532,y+406,24,'#aab5d3','Consolas');
  }
  save(board,'output/FILAMENT-shots.png');
})().catch(e=>{console.error(e);process.exitCode=1});
