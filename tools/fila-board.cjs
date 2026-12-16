// FILAMENT character board. The left figure is the original concept.
// All poses and face details on the right are from the production rig.
'use strict';
const {F,S,loadFila,createCanvas,save}=require('./fila-lib.cjs');
const {loadImage}=require('@napi-rs/canvas');
const ink='#182039',red='#d94a3a',cream='#fff6ec';
const w=2240,h=1440;
const cv=createCanvas(w,h),g=cv.getContext('2d');
function text(title,x,y,px,col=ink,f='"Microsoft YaHei"',bold=false,align='left'){
  g.font=(bold?'bold ':'')+px+'px '+f;g.textAlign=align;g.fillStyle=col;g.fillText(title,x,y);
}
function rule(x,y,X,Y,c=ink,size=1){F.stroke(g,[[x,y],[X,Y]],c,size)}
function spark(x,y,q,c){F.poly(g,[[x-q,y],[x-.2*q,y-.21*q],[x,y-q],[x+.2*q,y-.21*q],[x+q,y],[x+.2*q,y+.21*q],[x,y+q],[x-.2*q,y+.21*q]],c)}
function portrait(a,frame,x,y,z){
  const r=S.state(frame/S.fps);
  g.save();g.translate(x,y);g.scale(z,z);g.translate(-r.world.eye[0],-r.world.eye[1]);
  S.actor(g,a,r);g.restore();
}
function take(a,frame,x,y,z){
  const r=S.state(frame/S.fps);
  g.save();g.translate(x,y);g.scale(z,z);g.translate(-r.hip[0],-r.hip[1]);S.actor(g,a,r);g.restore();
}
(async()=>{
 const [assets,concept]=await Promise.all([loadFila(),loadImage('assets/fila-concept.png')]);
 g.imageSmoothingQuality='high';
 const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#fcf7f0');sky.addColorStop(1,'#f3e9db');
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 const sun=g.createLinearGradient(0,196,0,937);sun.addColorStop(0,'#ffb172');sun.addColorStop(1,'#ed6050');
 F.circle(g,[484,596],408,sun);
 for(const r of [418,434]){
   g.beginPath();g.arc(484,596,r,-1.76,3.59);g.strokeStyle='#dc735a';g.lineWidth=1.4;g.stroke();
 }
 for(let i=0;i<8;i++){
   const a=i*.63;const x=484+434*Math.cos(a),y=596+434*Math.sin(a);
   spark(x,y,i%2?5:12,red);
 }
 F.poly(g,[[0,1264],[957,1074],[913,1440],[0,1440]],'#e7dcd1');
 F.poly(g,[[0,1331],[941,1140],[922,1160],[0,1349]],'#d3c7bc');
 rule(61,110,936,110,'#d8c6b3',1.5);
 text('弦 光',61,82,41,ink,'"Microsoft YaHei"',true);
 text('F I L A M E N T',222,81,34,ink,'Georgia');
 text('01    /    CHARACTER',918,79,21,red,'Arial',true,'right');
 g.drawImage(concept,59,124,839,1258.5);
 text('01',71,1359,48,red,'Georgia');
 rule(155,1350,247,1350,red,2);
 g.fillStyle=ink;g.fillRect(995,0,1245,h);
 const p=g.createLinearGradient(963,161,1928,1190);
 p.addColorStop(0,'#1e2644');p.addColorStop(.59,'#1e2844');p.addColorStop(1,'#16223e');
 g.fillStyle=p;g.fillRect(996,0,1244,1440);
 text('铃 岚',1062,171,118,cream,'"SimSun"',true);
 text('L I N G L A N',1400,154,42,'#ffbd89','Georgia');
 text('24 岁    /    海线信使',2167,150,28,'#d8dfee','"Microsoft YaHei"',false,'right');
 rule(1068,223,2169,223,'#52657c',1.5);
 const swatches=['#e4effd','#8894c1','#55e6ea','#da372d','#ebaf53','#39354e','#12172b'];
 for(const [i,c] of swatches.entries()){
   g.fillStyle=c;g.fillRect(1069+i*65,256,56,15);
 }
 text('银蓝高马尾    ·    朱红风巾    ·    青光双环',2169,277,26,'#ffdec0','"Microsoft YaHei"',false,'right');
 for(const [i,[f,title]] of [[0,'凝神'],[18,'合眼'],[695,'解印'],[271,'疾行']].entries()){
   const x=1068+i*281;
   g.save();g.beginPath();g.rect(x,337,257,297);g.clip();
   const grad=g.createLinearGradient(x,337,x+224,658);
   grad.addColorStop(0,i%2?'#4a6486':'#345070');grad.addColorStop(1,i%2?'#955868':'#944d59');
   g.fillStyle=grad;g.fillRect(x,326,258,320);
   F.halo(g,[x+95,491],253,201,'#ffbb78',.53);
   portrait(assets,f,x+164,486,i===3?2.50:2.70);g.restore();
   text('0'+(i+1),x+1,681,22,'#feaa79','Consolas');
   text(title,x+60,682,25,cream);
 }
 rule(1068,740,2169,740,'#52657c',1.5);
 text('动作姿势',1068,800,29,cream,'"Microsoft YaHei"',true);
 text('M O T I O N    /    6 0   F P S',2168,795,19,'#93aeca','Arial',false,'right');
 F.halo(g,[1646,1090],735,350,'#385486',.61);
 rule(1068,1245,2169,1245,'#466386',1);
 take(assets,216,1228,1131,.73);take(assets,394,1628,1064,.739);take(assets,720,2016,1084,.68);
 for(const [i,[f,title,x]] of [[216,'闪避',1216],[394,'腾空',1612],[720,'终击',2012]].entries()){
   spark(x-66,1313,8,'#63ede9');text(title,x-44,1322,27,cream);
   text('F'+f,x+37,1321,23,'#fcac76','Consolas');
 }
 rule(1068,1380,2169,1380,'#52657c');
 save(cv,'output/FILAMENT-character.png');
})().catch(e=>{console.error(e);process.exitCode=1});
