// Analyze decoded media independently from the motion solver. Requires FFmpeg.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const dir='.local/imageio_ffmpeg/binaries';
const bundled=fs.existsSync(dir)&&fs.readdirSync(dir).find(f=>/^ffmpeg-.*\.exe$/.test(f));
const ff=process.env.FFMPEG||(bundled?path.resolve(dir,bundled):'ffmpeg');
function read(suffix,options){
  const {stdout,stderr,status,error}=spawnSync(ff,[
    '-hide_banner','-nostats','-xerror','-i','output/TIDEMAKER'+suffix+'.mp4',...options,'pipe:1'
  ],{maxBuffer:128*1024*1024,windowsHide:true});
  if(error)throw error;
  assert.equal(status,0,stderr.toString());
  const details=stderr.toString().split('Stream mapping:')[0];
  assert.match(details,/Video: h264.*1920x1080.*60 fps/);
  assert.match(details,suffix==='-turn'?/Duration: 00:00:08\.00/:/Duration: 00:00:12\.00/);
  if(suffix==='')assert.match(details,/Audio: aac.*48000 Hz, stereo/);
  else assert.doesNotMatch(details,/Audio:/);
  return stdout;
}
function video(suffix,w,h,frames){
  const data=read(suffix,['-map','0:v:0','-vf','scale='+w+':'+h+':flags=area,format=gray','-f','rawvideo']);
  assert.equal(data.length,w*h*frames);
  return (x=0,y=0,width=w,height=h)=>{
    let peak=0,at=-1,seam=-1,duplicates=0;
    for(let f=0;f<frames;f++){
      const now=f*w*h,last=((f+frames-1)%frames)*w*h;
      let sum=0;
      for(let j=y;j<y+height;j++)for(let k=j*w+x;k<j*w+x+width;k++){
        sum+=Math.abs(data[now+k]-data[last+k]);
      }
      const delta=sum/(width*height);
      if(f===0){seam=delta;continue}
      if(delta===0)duplicates++;
      if(delta>peak){peak=delta;at=f}
    }
    return {peak,at,seam,duplicates};
  };
}
const film=video('',320,180,720)();
assert.equal(film.duplicates,0,'Repeated entire movie frame');
assert.equal(film.at,480,'Largest change should be the downbeat');
assert(film.seam<2,'Unexpected luminance cut at the loop');
const study=video('-study',320,180,720)();
const arms=video('-arms',320,180,720)();
assert.equal(arms.duplicates,0,'Repeated arm comparison frame');
const panels=video('-turn',640,360,480);
// Equal crops, excluding labels and the animated input track.
const before=panels(18,66,298,225),after=panels(324,66,298,225);
assert(after.peak<before.peak*.4,'Jump still present in the encoded turn');
const audio=read('',['-map','0:a:0','-t','12','-ar','48000','-ac','2','-c:a','pcm_s16le','-f','s16le']);
const source=fs.readFileSync('assets/tide.wav').subarray(44);
assert.equal(audio.length,12*48000*4);
let ab=0,aa=0,bb=0;
const db=[];
for(let frame=0;frame<720;frame++){
  let energy=0;
  for(let j=0;j<1600;j++){
    const k=2*(frame*1600+j),a=audio.readInt16LE(k)/32768,b=source.readInt16LE(k)/32768;
    energy+=a*a;aa+=a*a;bb+=b*b;ab+=a*b;
  }
  db.push(10*Math.log10(energy/1600));
}
const correlation=ab/Math.sqrt(aa*bb);
assert(correlation>.985,'AAC playback drifts relative to source');
assert(db[480]-db[479]>18,'AAC loses the brief release before the impact');
console.log(JSON.stringify({film,study,arms,before,after,correlation,hitDB:db.slice(478,482)},
  (_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
