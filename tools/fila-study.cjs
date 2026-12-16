'use strict';
// A view of the shot and the actual rig at the same output frame.
const {F,S,createCanvas}=require('./fila-lib.cjs');
require('../src/fila-scene.js');
const {min,max}=Math;
const cues=[
  [0,'听风','眼神先动，发束与两条围巾各自跟随。'],
  [75,'对峙','从人物近景切回站台，先看清双方的距离。'],
  [120,'接住俯冲','抬起双手，光盾与鸟喙在 2.40 秒相接。'],
  [173,'俯身闪避','膝盖先弯，腰肩接着压低，红色气流掠过头顶。'],
  [238,'起跑','侧身加速，左右脚交替承重。'],
  [299,'近身反击','肩带动上臂，最后几帧将拳面送至胸核。'],
  [340,'腾空追击','蹬离站台后收腿，空中伸展，脚尖与胸核相接。'],
  [416,'翼压回弹','双臂回护，翻转时收紧身体，落地前重新展腿。'],
  [481,'落地卸力','靴底先停，重心继续下沉，发尾最后落下。'],
  [532,'引线成鹤','视线落在指间，光线在两只手之间折成纸鹤。'],
  [599,'跃起','手臂和腿形成对角线，围巾延迟跟随。'],
  [671,'锁定','暂时放慢腾空动作，右手回收，目光对准胸核。'],
  [716,'解印','掌心与胸核相接，等轮廓读清后再展开光效。'],
  [747,'折羽','翼片散开，纸鹤沿各自的轨迹升空。'],
  [792,'回落','落地后弯膝缓冲，身体从侧倾逐渐回正。'],
  [843,'归途','掌心接住最后一只纸鹤，视线跟着它离开。']
];
function study(assets){
  const shot=createCanvas(1120,630),scene=shot.getContext('2d'),N=S.fps*S.duration;
  const poses=Array.from({length:N},(_,j)=>S.state(j/S.fps));
  const speed=poses.map((r,i)=>{
    if(!i)return 0;
    const p=poses[i-1].world;
    return max(F.dist(p.toe,r.world.toe),...p.hands.map((v,j)=>F.dist(v,r.world.hands[j])));
  });
  const white='#fcf3e7',gold='#ffbd80',red='#ff8064',cyan='#79f4ec',muted='#a2b3d0';
  return (g,f)=>{
    const r=poses[f],cue=cues.findLast(k=>k[0]<=f);
    const label=(txt,x,y,size,color=white,font='"Microsoft YaHei"',align='left',strong=false)=>{
      g.font=(strong?'bold ':'')+size+'px '+font;g.textAlign=align;g.fillStyle=color;g.fillText(txt,x,y);
    };
    g.fillStyle='#101429';g.fillRect(0,0,1920,1080);
    F.poly(g,[[48,63],[62,58],[72,32],[82,58],[96,63],[82,69],[72,95],[62,69]],red);
    label('弦 光',118,81,42,white,'"Microsoft YaHei"','left',true);
    label('FILAMENT',270,80,37,gold,'Georgia');
    label('动作拆解',517,78,27,muted);
    label((f/S.fps).toFixed(2).padStart(5,'0')+'  /  16.00 s',1531,75,29,white,'Consolas','right');
    label('F '+String(f).padStart(3,'0')+'  /  959',1874,75,29,cyan,'Consolas','right');
    scene.reset();S.render(scene,assets,r.t);
    g.drawImage(shot,48,124);
    const bx=1196,bw=676,cx=bx+bw/2,cy=572;
    g.save();g.beginPath();g.rect(bx,124,bw,894);g.clip();
    const bg=g.createLinearGradient(0,120,0,1020);bg.addColorStop(0,'#1e2545');bg.addColorStop(1,'#25304a');
    g.fillStyle=bg;g.fillRect(bx,124,bw,894);
    F.halo(g,[cx,603],475,502,'#40698d',.74);
    const zoom=.945;
    for(let i=-8;i<=8;i++){
      const y=cy+i*60,x=cx+i*60;
      F.stroke(g,[[x,124],[x,1018]],i?'#b0eaf413':'#b0eaf439');
      F.stroke(g,[[bx,y],[bx+bw,y]],i?'#b0eaf413':'#b0eaf439');
    }
    const ground=cy+zoom*(S.floor-r.hip[1]);
    F.stroke(g,[[bx,ground],[bx+bw,ground]],'#a2bfce87',2);
    label('铃岚   /   骨骼与挂点',bx+33,186,28,white);
    g.save();g.translate(cx,cy);g.scale(zoom,zoom);g.translate(-r.hip[0],-r.hip[1]);
    const tail=poses.slice(max(0,f-16),f+1);
    for(const key of [0,1,2]){
      const pts=tail.map(v=>key===2?v.world.toe:v.world.hands[key]);
      for(let j=1;j<pts.length;j++){
        g.globalAlpha=.7*j/pts.length;
        F.stroke(g,[pts[j-1],pts[j]],key===1?red:cyan,1.8);
      }
    }
    g.globalAlpha=1;
    S.actor(g,assets,r,{bones:true});g.restore();g.restore();
    for(const [j,name] of ['近侧','远侧','主轴','围巾'].entries()){
      const x=bx+52+j*157;
      F.circle(g,[x,962],6,[cyan,'#ffab66','#ffed90','#ff87b2'][j]);
      label(name,x+16,970,23,white);
    }
    label(cue[1],48,829,37,gold,'"Microsoft YaHei"','left',true);
    label(cue[2],48,879,26,white);
    label('手脚末端最大帧间位移',1168,877,20,muted,'"Microsoft YaHei"','right');
    const px=i=>49+1116*i/(N-1);
    for(let j=0;j<N;j++){
      const hh=min(89,speed[j]*1.3);
      g.fillStyle=j<f?'#63ddcd':'#425176';
      g.fillRect(px(j),1002-hh,1.43,hh+1);
    }
    F.stroke(g,[[48,1004],[1168,1004]],'#647497',2);
    for(const i of [144,307,394,427,720])F.circle(g,[px(i),1015],4.5,red);
    F.stroke(g,[[px(f),908],[px(f),1015]],gold,3);
  };
}
module.exports={study,cues};
