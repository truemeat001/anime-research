// Fixed-origin RGBA sprite pages, plus two short transitions so the five actions
// can be assembled into the original performance without dropping an in-between.
const {F,S,createCanvas,save,loadStride,drawFrame}=require('./stride-lib.cjs');
const fs=require('node:fs'),path=require('node:path');
const side=512, origin=[256,475],scale=.66,cols=6,page=36;
const folder='tmp/FLUX-stride-atlas';
const slices={
 idle:S.clips.idle, walkIn:[72,156,'迈出第一步'],walk:S.clips.walk,walkOut:[216,270,'由行走转入蓄势'],
 start:S.clips.start,run:S.clips.run,stop:S.clips.stop
};
const sequence=['idle','walkIn','walk','walkOut','start','run','run','run','stop','idle'];
const record={format:'flux-stride-v1',fps:60,origin,scale,cell:[side,side],sequence,clips:{}};
const short=v=>Math.round(v*1000)/1000;
function margins(c){
 const {width:w,height:h}=c,bytes=c.getContext('2d').getImageData(0,0,w,h).data;
 for(let j=0;j<h;j++){
   const y=j%side;
   for(let x=0;x<w;x+=(x%side===2&&y>1&&y<side-2?side-4:1)){
     if(bytes[(j*w+x)*4+3]>48)throw Error('Not enough padding at '+x+','+j);
   }
 }
}
async function bake(){
 const {mats}=await loadStride();
 fs.mkdirSync(folder,{recursive:true});
 for(const [key,[a,b,name]] of Object.entries(slices)){
   const n=b-a,travel=S.advance(b)-S.advance(a);
   const clip={name,loop:['idle','walk','run'].includes(key),duration:n/60,travel:short(scale*travel),frames:[]};
   for(let i=0;i<n;i+=page){
     const size=Math.min(n-i,page),png=key+'-'+(1+i/page)+'.png';
     const c=createCanvas(side*cols,side*Math.ceil(size/cols)),ctx=c.getContext('2d');
     for(let j=0;j<size;j++){
       const f=a+i+j,p=S.sample(f),x=j%cols*side,y=Math.floor(j/cols)*side;
       drawFrame(ctx,mats,f,[origin[0]+x,origin[1]+y],scale);
       clip.frames.push({png,frame:f,xywh:[x,y,side,side],x:short((p.travel-S.advance(a))*scale),
         dx:short((S.advance(f+1)-p.travel)*scale),contact:p.feet.map(l=>l.contact)});
     }
     margins(c);save(c,path.join(folder,png));
   }
   record.clips[key]=clip;
   console.log(key,n,'frames',clip.travel,'px');
 }
 const total=sequence.reduce((n,key)=>n+record.clips[key].frames.length,0);
 if(total!==S.frames)throw Error('Clip order is incomplete');
 fs.writeFileSync(path.join(folder,'atlas.json'),JSON.stringify(record,null,2));
 fs.copyFileSync('docs/stride-atlas.md',path.join(folder,'README.md'));
}
bake().catch(err=>{console.error(err);process.exitCode=1});
