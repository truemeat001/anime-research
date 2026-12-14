const {createCanvas,loadImage} = require('@napi-rs/canvas');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
process.chdir(root);
for(const filename of ['rig','custom','motion','draw','scene'])require('../src/'+filename+'.js');
const F=globalThis.Flux;
F.setSkin(process.env.SKIN||'flux');
if(process.env.MOTION)F.useMotion(JSON.parse(fs.readFileSync(process.env.MOTION,'utf8').replace(/^\uFEFF/,'')));
async function load() {
  let image=await loadImage(F.skin.image);
  if(image.width!==F.skin.size[0]||image.height!==F.skin.size[1])throw Error('Atlas size mismatch');
  const mats=F.materials(image,createCanvas);
  const sky=await loadImage('assets/night-port.png');
  return {mats,sky,concept:await loadImage('assets/flux-concept.png'),image,makeCanvas:createCanvas};
}
const save=(canvas,name)=>{fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,canvas.toBuffer('image/png'))};
module.exports={F,load,createCanvas,save,root};
