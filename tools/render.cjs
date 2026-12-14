// Usage: node tools/render.cjs [show|run|idle|flip|dash|custom|quarter|stride] [stage|bones|clean|alpha|study|ink]
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {once}=require('node:events');
const {F,createCanvas,load,save}=require('./lib.cjs');
const [id='show',mode='stage']=process.argv.slice(2);
const quarter=id==='quarter',stride=id==='stride';
const modes=['stage','bones','clean','alpha'];
if(stride)modes.push('ink');
else if(!quarter)modes.push('study');
if((!quarter&&!stride&&!Object.hasOwn(F.clips,id))||!modes.includes(mode))throw Error('Invalid clip or rendering mode');
const QLib=quarter?require('./quarter-lib.cjs'):null;
const strideLib=stride?require('./stride-lib.cjs'):null;
const {studyAssets,study}=require('./study.cjs');
const fps=+(process.env.FPS||60), width=+(process.env.WIDTH||1920), height=width*9/16;
const sound=mode==='stage'&&(id==='show'||quarter||stride),alpha=mode==='alpha';
const w=Number(process.env.SUPER||1.5)*width,h=w*9/16;
if(![w,h,width,height].every(x=>x>0&&x%2===0)||!(fps>0))throw Error('Use even output sizes and positive fps');
const dir='.local/imageio_ffmpeg/binaries';
const bundled=fs.existsSync(dir)&&fs.readdirSync(dir).find(f=>/^ffmpeg-.*\.exe$/.test(f));
const ff=process.env.FFMPEG||(bundled?path.resolve(dir,bundled):'ffmpeg');
async function main(){
 const assets=stride?await strideLib.loadStride():quarter?await QLib.loadQ():mode==='study'?await studyAssets():await load();
 const canvas=createCanvas(w,h),g=canvas.getContext('2d');
 const prefix='output/'+(quarter||stride?'FLUX':F.skin.id.toUpperCase());
 const name=prefix+(id==='show'?'':'-'+id)+(mode==='stage'?'':'-'+mode)+(alpha?'.mov':'.mp4');
 fs.mkdirSync('output',{recursive:true});
 const n=Math.round(fps*(stride?F.Stride.frames/60:quarter?F.Q.duration:F.clips[id].seconds));
 const track=stride?'assets/stride.wav':quarter?'assets/eclipse.wav':'assets/pulse.wav';
 const encoder=spawn(ff,['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,
   '-framerate',String(fps),'-i','pipe:0',...(sound?['-i',track,'-c:a','aac','-b:a','192k']:[]),
   '-vf','scale='+width+':'+height+':flags=lanczos:out_color_matrix=bt709',
   ...(alpha?['-c:v','prores_ks','-profile:v','4','-pix_fmt','yuva444p10le']:
   ['-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart']),name],
   {stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(encoder,'close');
 encoder.stdin.on('error',err=>{throw err});
 for(let i=0;i<n;i++){
   const t=i/fps;
   if(stride&&!alpha){
     F.Stride.render(g,assets,t*60,{mode:mode==='bones'?'studio':mode,bones:mode==='bones'});
   }else if(quarter&&!alpha){
     F.Q.render(g,assets,t,{studio:mode!=='stage',bones:mode==='bones'});
   }else if(mode==='study'){
     study(g,assets,id,t);
     if(i===Math.round(2.935*fps)&&id==='show')save(canvas,'output/FLUX-study.png');
   }else if(alpha){
     g.clearRect(0,0,w,h);g.save();g.scale(w/1600,h/900);g.translate(800,805);g.scale(.85,.85);
     if(stride){
       const p=F.Stride.sample(t*60);F.Stride.draw(g,assets.mats,p,F.Stride.solve(p));
     }else if(quarter){
       const p=F.Q.sample(t);F.Q.actor(g,assets.mats,p,F.Q.solve(p),{light:false});
     }else{
       const p=F.sample(id,t);F.drawActor(g,assets.mats,F.solve(p),p);
     }
     g.restore();
   } else F.render(g,assets,id,t,{clean:mode!=='stage',bones:mode==='bones'});
   if(sound&&i===Math.round(fps*(stride?356/60:quarter?4.28:2.935)))save(canvas,name.replace(/\.mp4$/,'.png'));
   const pixels=alpha?g.getImageData(0,0,w,h).data:canvas.data();
   if(!encoder.stdin.write(pixels))await once(encoder.stdin,'drain');
   if(i%fps===0)console.log(i+'/'+n);
 }
 encoder.stdin.end();
 const [code]=await done;
 if(code!==0)throw Error('ffmpeg stopped with code '+code);
 console.log('OK',name,n,'frames');
}
main().catch(e=>{console.error(e);process.exitCode=1});
