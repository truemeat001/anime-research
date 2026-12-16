// node tools/fila-render.cjs [stage|study|clean|alpha]
// Same 60 Hz clock as the player. The final film samples a short shutter on
// the fastest runs only. The contact frames and pose studies are always sharp.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events'),{spawn}=require('node:child_process');
const {S,F,loadFila,createCanvas,save}=require('./fila-lib.cjs');
require('../src/fila-scene.js');
const dir='.local/imageio_ffmpeg/binaries';
const local=fs.existsSync(dir)&&fs.readdirSync(dir).find(s=>/^ffmpeg-.*\.exe$/.test(s));
const ff=process.env.FFMPEG||(local?path.resolve(dir,local):'ffmpeg');
const mode=process.argv[2]||'stage',stage=mode==='stage',study=mode==='study',alpha=mode==='alpha';
if(![stage,study,alpha,mode==='clean'].some(Boolean))throw Error('Unsupported mode');
const width=stage?2880:1920,height=width*9/16,fps=S.fps;
const file='output/FILAMENT'+(stage?'':'-'+mode)+(alpha?'.mov':'.mp4');
const moving=[[118,142],[149,166],[203,222],[232,300],[303,306],[315,334],[343,368],[378,391],[402,420],
  [431,481],[491,505],[602,665],[709,719],[732,745],[769,789],[800,822]];
function shutter(f){
  if(!moving.some(([a,b])=>f>=a&&f<=b))return 0;
  const l=S.state((f-.19)/fps),r=S.state((f+.19)/fps);
  if(l.side!==r.side||l.face!==r.face||S.lens(l).at!==S.lens(r).at
    ||l.arms.some((a,i)=>a.hand!==r.arms[i].hand||l.legs[i].art!==r.legs[i].art))return 0;
  const motion=Math.max(...l.world.hands.map((v,i)=>F.dist(v,r.world.hands[i])),
    F.dist(l.world.toe,r.world.toe),F.dist(l.world.eye,r.world.eye));
  if([144,307,394,427,720].some(at=>Math.abs(f-at)<=1))return 0;
  return motion>5.65?Math.min(.134,motion*.012):0;
}
(async()=>{
  const a=await loadFila(),cv=createCanvas(width,height),g=cv.getContext('2d'),total=S.duration*fps;
  const phase=study?require('./fila-study.cjs').study(a):null;
  const buffer=stage?createCanvas(width,height):null,ctx=buffer?.getContext('2d');
  fs.mkdirSync('output',{recursive:true});
  const movie=spawn(ff,['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba',
    '-video_size',width+'x'+height,'-framerate',''+fps,'-i','pipe:0',
    ...(stage?['-i','assets/fila.wav','-c:a','aac','-b:a','224k']:[]),
    '-vf','scale=1920:1080:flags=lanczos:out_color_matrix=bt709',
    ...(alpha?['-c:v','prores_ks','-profile:v','4','-pix_fmt','yuva444p10le']:
     ['-c:v','libx264','-preset','fast','-threads','6','-g','120','-crf',stage?'16':'17','-pix_fmt','yuv420p',
      '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart']),file],
    {stdio:['pipe','ignore','inherit'],windowsHide:true});
  const done=once(movie,'close');
  let err=null,sampled=0;
  movie.stdin.on('error',e=>{err=e});
  try{
    for(let f=0;f<total;f++){
      g.reset();
      if(study)phase(g,f);
      else{
        S.render(g,a,f/fps,{clean:!stage,alpha});
        const delta=stage?shutter(f):0;
        if(delta){
          g.save();sampled++;
          for(const [offset,weight] of [[-delta,1/3],[delta,.25]]){
            ctx.reset();S.render(ctx,a,(f+offset)/fps);
            g.globalAlpha=weight;g.drawImage(buffer,0,0);
          }
          g.restore();
        }
      }
      if(err)throw err;
      if(stage&&f===392){
        const poster=createCanvas(1920,1080),dst=poster.getContext('2d');
        dst.imageSmoothingQuality='high';dst.drawImage(cv,0,0,1920,1080);save(poster,'output/FILAMENT.png');
      }
      if(study&&f===394)save(cv,'output/FILAMENT-study.png');
      const raw=alpha?g.getImageData(0,0,width,height).data:cv.data();
      if(!movie.stdin.write(raw))await once(movie.stdin,'drain');
      if(f%120===0)console.log(file,f,total);
    }
  }finally{movie.stdin.end()}
  const [exit]=await done;if(exit||err)throw err||Error('FFmpeg exited '+exit);
  console.log(file,fs.statSync(file).size,'bytes',sampled,'shutter frames');
})().catch(e=>{console.error(e);process.exitCode=1});
