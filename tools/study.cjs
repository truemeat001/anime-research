// Comparison plate. All three views use the same pose; only the artwork changes.
const {F,load}=require('./lib.cjs');
async function studyAssets(){
 const items={};
 for(const id of ['flux','nox']){
   F.setSkin(id);
   items[id]=(await load()).mats;
 }
 F.setSkin('flux');
 return items;
}
function study(g,items,id,t){
 const p=F.sample(id,t), frame=Math.round(t*60), length=Math.round(p.c.seconds*60);
 const w=1920,h=1080;
 g.save();g.scale(g.canvas.width/w,g.canvas.height/h);
 const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#0a1120');bg.addColorStop(1,'#14273d');
 g.fillStyle=bg;g.fillRect(0,0,w,h);
 function text(s,x,y,size,color='#eef4ff',bold=false){
   g.font=(bold?'bold ':'')+size+'px Arial';g.fillStyle=color;g.fillText(s,x,y);
 }
 const margin=54,cw=604,ground=894;
 const accent='#ff7041', mint='#32f6d3',gray='#849db9';
 text('FLUX',margin,75,46,'#ffffff',true);
 text('MOTION STUDY     /     2D',margin+165,72,21,gray,true);
 text('FRAME   '+String(frame).padStart(3,'0')+'   /   '+length,w-283,72,21,'#bbcbdd',true);
 F.stroke(g,[[margin,102],[w-margin,102]],'#42627f',1);
 for(let i=0;i<3;i++){
   const x=margin+i*cw, cx=x+cw*.5;
   g.save();g.beginPath();g.rect(x,113,cw,845);g.clip();
   g.fillStyle=i===1?'#223b54':'#15273b';g.fillRect(x+1,115,cw-2,843);
   F.halo(g,[cx,568],414,540,i===1?'#2f5877':'#29496c',.8);
   for(let j=-18;j<19;j++){
     const c=j%4?'#95caff10':'#95caff21';
     F.stroke(g,[[cx+48*j,115],[cx+48*j,960]],c,1);
     F.stroke(g,[[x,ground+j*48],[x+cw,ground+j*48]],c,1);
   }
   const col=[accent,mint,'#ffce43'][i];
   g.fillStyle=col;g.fillRect(x+33,152,10,25);
   text(['FLUX','SKELETON','NOX'][i],x+58,176,29,'#ffffff',true);
   F.stroke(g,[[x+18,ground],[x+cw-18,ground]],'#7fb3c8',2);
   for(let j=-5;j<=5;j++)F.stroke(g,[[cx+j*48,ground],[cx+j*48,ground+(j===0?18:8)]],gray,1);
   const skin=i===2?'nox':'flux';F.setSkin(skin);
   const r=F.solve(p), scale=.805-.09*p.air;
   F.halo(g,[cx,ground+4],155,15,'#000714',.7-.5*p.air);
   g.translate(cx-p.x*scale+5,ground);g.scale(scale,scale);
   g.save();if(i===1)g.globalAlpha=.34;F.drawActor(g,items[skin],r,p,{light:i!==1});g.restore();
   if(i===1)F.skeleton(g,r,1.45);
   g.restore();
 }
 F.setSkin('flux');
 text('01',margin,1016,22,accent,true);text('FOX   /   09 PARTS',margin+49,1016,20,'#c8d8ea');
 text('02',margin+cw,1016,22,mint,true);text('31 BONES   /   FK + IK',margin+cw+49,1016,20,'#c8d8ea');
 text('03',margin+2*cw,1016,22,'#ffce43',true);text('RAVEN   /   09 PARTS',margin+2*cw+49,1016,20,'#c8d8ea');
 F.stroke(g,[[margin,1048],[w-margin,1048]],'#294059',4);
 F.stroke(g,[[margin,1048],[margin+(w-2*margin)*frame/length,1048]],accent,4);
 g.restore();
}
module.exports={studyAssets,study};
