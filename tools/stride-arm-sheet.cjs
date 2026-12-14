// Rebuild from the two trusted, unchanged files of FLUX commit bb68b05.
// The character and ground origin do not move between the two rows.
const {S,F,createCanvas,save}=require('./stride-lib.cjs');
const {loadImage}=require('@napi-rs/canvas');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {freeze,inspect,report,profileCycle}=require('./stride-arm-audit.cjs');
const folder=path.resolve(process.argv[2]||'tmp/arm-review/before');
const checksums={
  'stride-motion.js':'35184c5921993f5c329a15926aa9d92630caf2af1b189df6776ca0ae4a3a812e',
  'stride-art.js':'25567d0732781da93e1649630bed6fcbfb208a6ba9328259b0e4d8ffc4362e81'
};
for(const [name,expected] of Object.entries(checksums)){
  const filepath=path.join(folder,name);
  const body=fs.readFileSync(filepath,'utf8').replace(/\r\n/g,'\n');
  if(crypto.createHash('sha256').update(body).digest('hex')!==expected)throw Error('Use the reference version of '+name+' from commit bb68b05');
  require(filepath);
}
const old=F.Stride;
F.Stride=S;
// Sample exactly the same original dye pixels for both material passes.
function dye(rgb,q,box){
  const [x,y,w,h]=box;
  const src=rgb.getContext('2d').getImageData(0,0,w,h).data;
  const c=createCanvas(w,h).getContext('2d');c.drawImage(q,x,y,w,h,0,0,w,h);
  const raw=c.getImageData(0,0,w,h).data;
  let count=0;
  const sums=[0,0,0,0,0,0];
  for(let i=0;i<raw.length;i+=4){
    if(raw[i+3]<200||raw[i]<240||raw[i+1]<50||raw[i+1]>120||raw[i+2]>15)continue;
    count++;
    for(let j=0;j<3;j++){sums[j]+=raw[i+j];sums[j+3]+=src[i+j]}
  }
  return {count,sourceAndShaded:sums.map(v=>Math.round(v/count))};
}
const samples=[
  [123,56,-76,'肩部贴合','远肩随外套转动'],
  [346,82,-34,'摆臂交错','两只手在腰前交叉'],
  [350,98,-59,'抬膝前摆','拳头与前臂一起越过膝盖'],
  [355,114,-87,'远袖颜色','减轻冷色罩染，保留深浅']
];
(async()=>{
  const [s,q,m]=await Promise.all(['parts','quarter','turn'].map(f=>loadImage('assets/flux-'+f+'.png')));
  const comparison={};
  const tile=410,H=394,pad=14,top=102,margin=126,rows=2;
  const cv=createCanvas(margin+samples.length*(tile+pad)+18,top+rows*(H+pad)+57);
  const g=cv.getContext('2d');
  const text=(str,x,y,size=23,col='#122b43',font='Microsoft YaHei')=>{
    g.font='bold '+size+'px "'+font+'"';g.fillStyle=col;g.fillText(str,x,y);
  };
  g.fillStyle='#f3f6f8';g.fillRect(0,0,cv.width,cv.height);
  text('FLUX',24,47,27,'#112b43','Arial');
  text('远侧臂',25,78,21);
  for(let j=0;j<rows;j++){
    const rig=j?S:old,tiles=rig.materials({s,q,m},createCanvas);
    const color=dye(tiles.upper1,q,rig.artwork.upper1[1]);await freeze(tiles);
    if(process.argv.includes('--metrics')){
      const rows=[];
      for(let f=0;f<rig.frames;f++){
        const p=rig.sample(f);
        rows.push(inspect(p,rig.solve(p),tiles,1,rig.draw));
        if(f%32===31)await new Promise(resolve=>setImmediate(resolve));
      }
      const summary=report(rows);
      summary.handVisibleFrames=rows.filter(r=>r.hand>=100).length;
      console.log(j?'Revised':'Reference',color,summary);
      comparison[j?'revised':'reference']={color,summary,rows};
    }
    const Y=top+j*(H+pad);
    text(j?'修正后':'原版',25,Y+H/2,24,j?'#17665e':'#78402d');
    for(let i=0;i<samples.length;i++){
      const [f,cx,cy,title,desc]=samples[i],X=margin+i*(tile+pad);
      if(j===0){
        text(title,X,48,28);text('F '+(f+1),X+tile-87,46,23,'#475e77','Consolas');
        text(desc,X,79,20,'#3c526a');
      }
      const p=rig.sample(f),r=rig.solve(p);
      g.save();g.beginPath();g.rect(X,Y,tile,H);g.clip();g.fillStyle='#cadce6';g.fillRect(X,Y,tile,H);
      g.translate(X+tile*.5,Y+H*.5);g.scale(1.28,1.28);g.translate(-cx,p.h-cy);
      rig.draw(g,tiles,p,r);g.restore();
    }
  }
  text('同一时刻、同一位置、同一缩放比例。帧号与播放器一致，首帧为 1。',margin,cv.height-21,21,'#3c526a');
  save(cv,'output/FLUX-arm-review.png');
  if(process.argv.includes('--metrics')){
    comparison.side=await profileCycle();
    fs.mkdirSync('tmp',{recursive:true});
    fs.writeFileSync('tmp/stride-arm-comparison.json',JSON.stringify(comparison,null,2));
  }
})().catch(e=>{console.error(e);process.exitCode=1});
