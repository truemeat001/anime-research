// node tools/tide-render.cjs [stage|clean|bones|study|alpha|turn|arms].
const fs=require('node:fs'),path=require('node:path'),{once}=require('node:events'),{spawn}=require('node:child_process');
const {T,F,createCanvas,loadTide,save}=require('./tide-lib.cjs');
require('../src/tide-scene.js');
const mode=process.argv[2]||'stage',stage=mode==='stage',alpha=mode==='alpha',study=mode==='study',turn=mode==='turn';
if(!['stage','clean','bones','study','alpha','turn','arms'].includes(mode))throw Error('Unknown mode');
const dir='.local/imageio_ffmpeg/binaries';
const bundled=fs.existsSync(dir)&&fs.readdirSync(dir).find(f=>/^ffmpeg-.*\.exe$/.test(f));
const ff=process.env.FFMPEG||(bundled?path.resolve(dir,bundled):'ffmpeg');
const width=stage?2880:1920,height=width*9/16,fps=60;
function compare(g,a,t){
 const p=T.sample(t),r=T.solve(p);
 const bg=g.createLinearGradient(0,0,0,1080);
 bg.addColorStop(0,'#081524');bg.addColorStop(.81,'#193c4b');bg.addColorStop(1,'#07111e');
 g.fillStyle=bg;g.fillRect(0,0,1920,1080);
 const text=(msg,x,y,font,c='#ecf3f0')=>{g.font=font;g.fillStyle=c;g.fillText(msg,x,y)};
 text('TIDEMAKER',58,77,'bold 39px Arial');
 text('潮汐之心    /    动作拆解',329,76,'26px "Microsoft YaHei"','#f6c783');
 text(String(Math.round(t*60)+1).padStart(3,'0')+'   /   720',1640,73,'27px Consolas','#b0d9d8');
 for(let i=0;i<2;i++){
   const x=480+960*i;
   g.save();g.beginPath();g.rect(x-463,118,926,800);g.clip();
   g.fillStyle=i?'#214153':'#142c40';g.fillRect(x-463,118,926,800);
   F.halo(g,[x,480],580,462,'#5689a1',.44);
   for(let k=-10;k<=10;k++){
     F.stroke(g,[[x+k*55,118],[x+k*55,918]],'#b0ece819');
     F.stroke(g,[[x-463,838+k*55],[x+463,838+k*55]],'#b0ece819');
   }
   F.stroke(g,[[x-463,838],[x+463,838]],'#b2e3e1aa',2);
   F.halo(g,[x,838],330,20,'#071125',.94);
   g.translate(x,838);g.scale(.66,.66);T.actor(g,a,p,r);
   if(i){g.fillStyle='#03112855';g.fillRect(-710,-1120,1420,1300);T.bones(g,p,r)}
   g.restore();
   text(i?'02  /  转头、肩肘腕链和胸腹网格':'01  /  原画分件与受力姿势',x-424,984,'28px "Microsoft YaHei"',i?'#7aedde':'#ffd18f');
 }
 F.stroke(g,[[54,1025],[1866,1025]],'#2f5569',5);
 F.stroke(g,[[54,1025],[54+1812*t/T.duration,1025]],'#ffc272',5);
}
(async()=>{
 const a=await loadTide(),cv=createCanvas(width,height),g=cv.getContext('2d');
 const testTurn=turn&&await require('./tide-turn-compare.cjs').comparison(a,process.argv[3]);
 const testArms=mode==='arms'&&require('./tide-arm-compare.cjs').comparison(a,process.argv[3]);
 const total=fps*(turn?8:T.duration);
 const name='output/TIDEMAKER'+(stage?'':'-'+mode)+(alpha?'.mov':'.mp4');
 fs.mkdirSync('output',{recursive:true});
 const out=spawn(ff,['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
   '-framerate',String(fps),'-i','pipe:0',...(stage?['-i','assets/tide.wav','-c:a','aac','-b:a','224k']:[]),
   '-vf','scale=1920:1080:flags=lanczos:out_color_matrix=bt709',
   ...(alpha?['-c:v','prores_ks','-profile:v','4','-pix_fmt','yuva444p10le']:
   ['-c:v','libx264','-threads','6','-crf',stage?'15':'17','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart']),name],
   {stdio:['pipe','ignore','inherit'],windowsHide:true});
 let err=null;out.stdin.on('error',e=>err=e);
 const done=once(out,'close');
 for(let i=0;i<total;i++){
   g.reset();
   if(turn)testTurn(g,i/fps);
   else if(testArms)testArms(g,i/fps);
   else if(study)compare(g,a,i/fps);
   else T.render(g,a,i/fps,{bones:mode==='bones',clean:!stage,alpha});
   if(err)throw err;
   if(stage&&i===414){
     const c=createCanvas(1600,900);
     T.render(c.getContext('2d'),a,i/fps);
     save(c,'output/TIDEMAKER.png');
   }
   if(turn&&i===116)save(cv,'output/TIDEMAKER-turn.png');
   if(study&&i===212)save(cv,'output/TIDEMAKER-study.png');
   const data=alpha?g.getImageData(0,0,width,height).data:cv.data();
   if(!out.stdin.write(data))await once(out.stdin,'drain');
   if(i%120===0)console.log(name,i,'/',total);
 }
 out.stdin.end();const [code]=await done;
 if(code||err)throw err||Error('FFmpeg exited with '+code);
 console.log('Rendered',name,fs.statSync(name).size,'bytes');
})().catch(e=>{console.error(e);process.exitCode=1});
