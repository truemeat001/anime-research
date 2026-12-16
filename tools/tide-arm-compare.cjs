// Same camera and art, different arm rig. Both sides use the continuous
// head from dfb9dd4. Only the SHA-256 pinned previous motion can be loaded.
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {runInNewContext}=require('node:vm');
const {T,F,createCanvas,save,loadTide}=require('./tide-lib.cjs');
const {dist}=F;
const gold='#ffcb83',mint='#80ecd8',ink='#081727',white='#edf6f5',faint='#accecf';
function previous(file){
  const ref='dfb9dd4b6c5cf178a29bd2c0cc00c4db03441154:src/tide.js';
  const src=file&&file!=='--baseline'?fs.readFileSync(file,'utf8'):
    execFileSync('git',['show',ref],{encoding:'utf8',windowsHide:true});
  const body=src.replace(/\r\n/g,'\n');
  if(crypto.createHash('sha256').update(body).digest('hex')!=='e65a4e3a97043cbbfa9abef27aca1079419f92fd5106f513a52e6e76d429e736'){
    throw Error('Use the unmodified src/tide.js from dfb9dd4');
  }
  const Flux={...F,Tide:null};
  runInNewContext(body,{Flux},{filename:'dfb9dd4/tide.js'});
  return Flux.Tide;
}
function label(g,text,x,y,size,color=white,align='left',font='"Microsoft YaHei"'){
  g.font='bold '+size+'px '+font;g.fillStyle=color;g.textAlign=align;g.fillText(text,x,y);
}
function panel(g,a,rig,t,cx,floor,w,h,z){
  const p=rig.sample(t),r=rig.solve(p),x=cx-w*.5,y=floor-h+31;
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  g.fillStyle='#122d41';g.fillRect(x,y,w,h);
  F.halo(g,[cx,floor-h*.46],w*.71,h*.77,'#75a2ae',.56);
  for(let i=-10;i<=10;i++)F.stroke(g,[[cx+i*56,y],[cx+i*56,floor]],'#bae2e31b',1);
  for(let i=1;i<=13;i++)F.stroke(g,[[x,floor-i*56],[x+w,floor-i*56]],'#bae2e31b',1);
  F.stroke(g,[[x,floor],[x+w,floor]],'#afdbdba9',1.5);
  F.halo(g,[cx,floor],340*z,15*z,'#071125',.95);
  g.translate(cx,floor);g.scale(z,z);rig.actor(g,a,p,r);g.restore();
  return r;
}
function header(g,width,subtitle){
  g.fillStyle=ink;g.fillRect(0,0,width,g.canvas.height);
  label(g,'TIDEMAKER',49,65,40,white,'left','Arial');
  label(g,'唤鲸    /    双臂动作对照',338,64,28,gold);
  label(g,subtitle,width-46,62,24,faint,'right');
}
const samples=[
  [3.90,'横挥掠水','近拳前送，护臂随透视缩短'],
  [4.65,'回收','肘先转向，腕部随后回正'],
  [6.70,'双臂上举','近臂先抬，远臂稍后跟上'],
  [8.10,'触水卸力','拳缘固定，双肘向外承重']
];
function sheet(a,old){
  const cv=createCanvas(2224,1080),g=cv.getContext('2d');
  header(g,cv.width,'上排为前版    ·    下排为新版    ·    两排使用相同时间和比例');
  for(const [j,[t,name,note]] of samples.entries()){
    const x=43+538*j;
    label(g,t.toFixed(2)+' s',x+12,127,27,mint,'left','Consolas');
    label(g,name,x+138,128,26);
    for(const [v,rig] of [old,T].entries()){
      const y=146+v*414;
      panel(g,a,rig,t,x+262,y+371,524,402,[.495,.507,.412,.51][j]);
      label(g,v?'新版':'前版',x+14,y+31,21,v?mint:gold);
    }
    label(g,note,x+11,1022,23,white);
  }
  save(cv,'output/TIDEMAKER-arms.png');
}
function comparison(a,file){
  const old=previous(file);
  sheet(a,old);
  return (g,seconds)=>{
    const t=2.7+seconds*.5;
    header(g,1920,'固定机位    ·    净场    ·    0.5 倍速');
    for(const [j,rig] of [old,T].entries()){
      const x=j?1427:493,c=j?mint:gold;
      const r=panel(g,a,rig,t,x,768,906,696,.628);
      label(g,j?'02    新版    /    独立腕部':'01    前版    /    护臂与拳头同步旋转',x-421,155,24,c);
      const k=r.arms[0],diff=j?Math.round(k.angle-k.sleeve):0;
      const stats=[['肩至肘',Math.round(dist(k.base,k.elbow))],['肘至拳',Math.round(dist(k.elbow,k.fist))],['腕部相对转角',diff+'°']];
      for(const [n,[name,value]] of stats.entries()){
        const left=x-420+266*n;
        label(g,name,left,855,21,faint);
        label(g,String(value),left+(n===2?165:88),858,29,c,'left','Consolas');
      }
    }
    const cue=t<3.63?'蓄势时肘部先抬，拳头稍晚转向。':t<4.22?'横挥时近拳迎向镜头，护臂的投影缩短。':
      t<5.51?'回收时先转肘，手腕稍后跟上。':t<7.5?'举臂时两肩先后发力，拳头向内收紧。':
      t<8?'拍落时让手肘和拳头依次加速。':'双拳稳住水面，屈肘承接身体重量。';
    label(g,t.toFixed(3)+' s',53,937,38,white,'left','Consolas');
    label(g,cue,282,932,27);
    label(g,'读数取近臂，长度为画面投影',1864,932,22,faint,'right');
    const px=v=>56+(v-2.7)/6*1808;
    F.stroke(g,[[56,988],[1864,988]],'#315066',6);
    F.stroke(g,[[56,988],[px(t),988]],mint,6);
    for(const [u,word] of samples){
      const x=px(u);
      F.stroke(g,[[x,981],[x,995]],gold,2.5);
      label(g,word,x,1036,21,faint,'center');
    }
    F.circle(g,[px(t),988],13,ink);F.circle(g,[px(t),988],8,mint);
  };
}
module.exports={previous,comparison,sheet};
if(require.main===module)loadTide().then(a=>sheet(a,previous(process.argv[2]))).catch(e=>{console.error(e);process.exitCode=1});
