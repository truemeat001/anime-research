// Side-by-side exposure test, separate from the production actor. Read a
// pinned blob from local Git history or use an explicitly supplied copy.
'use strict';
const {T,F,createCanvas}=require('./tide-lib.cjs');
const {loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {runInNewContext}=require('node:vm');
const cuts=[-.68,.05,.72];
function loadPrevious(file){
  const ref='e1284895265f54ec5f0f2426ef6be6f273ca9764:src/tide.js';
  const src=file&&file!=='--baseline'?fs.readFileSync(file,'utf8'):
    execFileSync('git',['show',ref],{encoding:'utf8',windowsHide:true});
  const body=src.replace(/\r\n/g,'\n');
  if(crypto.createHash('sha256').update(body).digest('hex')!=='4ec0248813c96bc3392ba0ee201be99565b1f4f1800c8c061c8f62c8dd18c8fb'){
    throw Error('Use src/tide.js from e128489, see docs/tide-turn.md');
  }
  const Flux={...F,Tide:null};
  runInNewContext(body,{Flux},{filename:'e128489/tide.js'});
  return Flux.Tide;
}
async function hideBody(assets){
  const blank=await loadImage(createCanvas(assets.atlas.width,assets.atlas.height).toBuffer('image/png'));
  return {...assets,atlas:blank,middle:blank,shade:blank};
}
function drawHead(g,rig,art,face,time){
  const p=time===undefined?{...rig.sample(6.9),face,view:cuts.filter(cut=>face>=cut).length}:rig.sample(time);
  const r=rig.solve(p);
  g.save();
  // Both solutions use the same input. Remove global translation and roll
  // so the viewer can attribute every visible change to the turn.
  if(time===undefined)g.rotate(-r.headAngle*Math.PI/180);
  g.translate(-r.neck[0],-r.neck[1]);
  rig.actor(g,art,p,r);
  g.restore();
}
const gold='#ffd294',mint='#7ff4de',ivory='#eff5f5',cool='#a0c6d3';
async function comparison(assets,file){
  const old=loadPrevious(file),art=await hideBody(assets);
  return (g,t)=>{
    const turn=Math.cos(Math.PI*t/4);
    const label=(msg,x,y,size,col,font='"Microsoft YaHei"',align='left')=>{
      g.fillStyle=col;g.font='600 '+size+'px '+font;g.textAlign=align;g.fillText(msg,x,y);
    };
    g.fillStyle='#061324';g.fillRect(0,0,1920,1080);
    label('TIDEMAKER',60,77,42,ivory,'Arial');
    label('潮汐之心    /    转头对照',356,75,30,gold);
    label('相同转向输入    ·    固定颈部    ·    关闭特效',1852,73,25,cool,'"Microsoft YaHei"','right');
    for(const [i,rig] of [old,T].entries()){
      const x=i?1420:500,y=756,c=i?mint:gold;
      g.save();g.beginPath();g.rect(x-449,123,898,752);g.clip();
      g.fillStyle='#153346';g.fillRect(x-449,123,898,752);
      F.halo(g,[x,450],533,478,'#5a889c',.67);
      for(let j=-10;j<=10;j++){
        F.stroke(g,[[x+j*50,123],[x+j*50,875]],j?'#d7f6fc14':'#d7f6fc42');
        F.stroke(g,[[x-449,y+j*50],[x+449,y+j*50]],'#d7f6fc14');
      }
      g.translate(x,y);g.scale(2.31,2.31);drawHead(g,rig,art,turn);g.restore();
      label(i?'02':'01',x-417,173,24,c,'Consolas');
      label(i?'新版    连续转向':'前版    四张画稿切换',x-365,174,24,c);
    }
    const dx=f=>960+732*f;
    label('侧面',65,959,26,ivory);label('正面',1798,959,26,ivory);
    F.stroke(g,[[dx(-1),948],[dx(1),948]],'#396379',4);
    for(const u of cuts){
      const x=dx(u);
      F.stroke(g,[[x,933],[x,963]],gold,3);
    }
    F.circle(g,[dx(turn),948],13,'#0b283d');F.circle(g,[dx(turn),948],9,mint);
    label('转向位置',689,1026,22,cool);
    F.circle(g,[666,1018],7,mint);
    F.stroke(g,[[946,1007],[946,1029]],gold,3);
    label('前版切换画稿的位置',968,1026,22,cool);
  };
}
module.exports={comparison,cuts,drawHead,hideBody,loadPrevious};
