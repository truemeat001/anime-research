// Full-file decode test. A stage frame lasts 800 stereo samples.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const dir='.local/imageio_ffmpeg/binaries';
const local=fs.existsSync(dir)&&fs.readdirSync(dir).find(f=>/^ffmpeg-.*\.exe$/.test(f));
const ff=process.env.FFMPEG||(local?path.resolve(dir,local):'ffmpeg');
function decode(suffix,opts){
  const p=spawnSync(ff,['-hide_banner','-nostats','-loglevel','info','-xerror','-i',
    'output/FILAMENT'+suffix+'.mp4',...opts,'pipe:1'],{maxBuffer:90*1024*1024,windowsHide:true});
  if(p.error)throw p.error;
  assert.equal(p.status,0,p.stderr.toString());
  const streams=p.stderr.toString().split('Stream mapping:')[0];
  assert.match(streams,/Video: h264.*1920x1080.*60 fps/);
  assert.match(streams,/Duration: 00:00:16\.00/);
  if(suffix==='')assert.match(streams,/Audio: aac.*48000 Hz, stereo/);
  else assert.doesNotMatch(streams,/Audio:/);
  return p.stdout;
}
function film(suffix){
  const data=decode(suffix,['-map','0:v:0','-vf','scale=320:180:flags=area,format=gray','-f','rawvideo']);
  const N=320*180;
  assert.equal(data.length,N*960);
  const stats={frames:data.length/N,duplicates:0,whitePeak:0,whiteFrame:0,peakDelta:0,fastest:0};
  for(let f=0;f<960;f++){
    let light=0,white=0,delta=0;
    for(let i=0;i<N;i++){
      const k=f*N+i,v=data[k];
      if(f)delta+=Math.abs(data[k-N]-v);
      light+=v;if(v>=247)white++;
    }
    if(f&&delta===0)stats.duplicates++;
    if(white/N>stats.whitePeak){stats.whitePeak=white/N;stats.whiteFrame=f}
    if(delta/N>stats.peakDelta){stats.peakDelta=delta/N;stats.fastest=f}
    assert(light/N>9||f>=949,'Unexpected black frame '+f);
  }
  assert(stats.whitePeak<.08,'Overexposed impact');
  assert.equal(stats.duplicates,0,'Duplicate frame');
  return stats;
}
function sound(){
  const track=decode('',['-map','0:a:0','-t','16','-ar','48000','-ac','2','-c:a','pcm_s16le','-f','s16le']);
  const wav=fs.readFileSync('assets/fila.wav').subarray(44);
  assert.equal(track.length,48000*4*16);assert.equal(wav.length,track.length);
  let ab=0,aa=0,bb=0;
  const peaks=[];
  for(let f=0;f<960;f++){
    let m=0;
    for(let j=0;j<1600;j++){
      const k=(f*1600+j)*2,a=track.readInt16LE(k)/32768,b=wav.readInt16LE(k)/32768;
      ab+=a*b;aa+=a*a;bb+=b*b;m=Math.max(m,Math.abs(a));
    }
    peaks.push(m);
  }
  const correlation=ab/Math.sqrt(aa*bb);
  assert(correlation>.985,'AAC timing drift');
  const cues=[144,307,394,427,720,792];
  const at=cues.map(f=>{
    const peak=Math.max(...peaks.slice(f,f+3));
    assert(peak>.22,'Missing transient '+f);
    return {frame:f,peak:peaks.indexOf(peak,f),dB:20*Math.log10(peak)};
  });
  assert(peaks[720]>5*peaks[718],'Missing breath before release');
  return {correlation,at};
}
console.log(JSON.stringify({stage:film(''),study:film('-study'),audio:sound()},(_,v)=>
  typeof v==='number'?+v.toFixed(5):v,2));
