// Export a fixed-pivot sequence with matching bone endpoints. No camera or FX in this asset.
const {F,load,save,createCanvas}=require('./lib.cjs'),fs=require('node:fs');
const id=process.argv[2]||'run',clip=F.clips[id];
if(!clip)throw Error('Unknown clip');
const fps=60,seconds=id==='run'?F.STEP:clip.seconds;
const count=Math.round(seconds*fps), side=512, cols=6, pageSize=36;
const scale=id==='run'?.684:.465, origin=[256,473];
const short=n=>Math.round(n*1000)/1000;
async function bake(skin){
 F.setSkin(skin);
 const {mats}=await load();
 const prefix=skin.toUpperCase()+'-'+id;
 const record={
  schema:'flux-baked-v1',clip:id,skin,fps,seconds,loop:true,cell:[side,side],origin,scale,
  coordinateSystem:'Cell pixels, right and down positive. Pose centered on ground anchor. Excludes camera offset.',
  stride:id==='run'?F.STRIDE:null,
  bones:F.bones(F.solve(F.sample(id,0))).map(({name,parent,group})=>({name,parent,group})),
  pages:[],frames:[]
 };
 for(let start=0;start<count;start+=pageSize){
   const page=record.pages.length, n=Math.min(count-start,pageSize), filename=prefix+(count>pageSize?'-'+page:'')+'.png';
   const texture=createCanvas(cols*side,Math.ceil(n/cols)*side),g=texture.getContext('2d');
   for(let j=0;j<n;j++){
     const index=start+j,t=index/fps,x=j%cols*side,y=Math.floor(j/cols)*side;
     const p=F.sample(id,t), r=F.solve(p);
     const cell=q=>[short((q[0]-p.x)*scale+origin[0]),short(q[1]*scale+origin[1])];
     g.save();g.translate(x+origin[0],y+origin[1]);g.scale(scale,scale);g.translate(-p.x,0);
     F.drawActor(g,mats,r,p);g.restore();
     record.frames.push({index,page,xywh:[x,y,side,side],travel:short(p.travel),
       joints:F.bones(r).map(b=>[...cell(b.a),...cell(b.z)]),footClearance:r.legs.map(l=>short(l.clearance*scale))});
   }
   // A transparent border guards against texture bleeding at the edge of a cell.
   const pixels=g.getImageData(0,0,texture.width,texture.height).data;
   for(let y=0;y<texture.height;y++)for(let x=0;x<texture.width;x++){
     if(x%side>1&&x%side<side-2&&y%side>1&&y%side<side-2)continue;
     if(pixels[4*(y*texture.width+x)+3]>35)throw Error('Atlas margin too small, reduce scale for '+prefix);
   }
   save(texture,'output/'+filename);record.pages.push(filename);
 }
 fs.writeFileSync('output/'+prefix+'.json',JSON.stringify(record));
 console.log(prefix,record.frames.length+' frames',record.bones.length+' bones');
}
(async()=>{
 fs.mkdirSync('output',{recursive:true});
 for(const skin of process.env.SKIN?[F.skin.id]:Object.keys(F.skins))await bake(skin);
})().catch(err=>{console.error(err);process.exitCode=1});
