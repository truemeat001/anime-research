const {F,createCanvas,save}=require('./lib.cjs'),{loadImage}=require('@napi-rs/canvas');
require('../src/tide-head.js');
require('../src/tide-arms.js');
require('../src/tide.js');
require('../src/tide-whale.js');
require('../src/tide-water.js');
const T=F.Tide;
async function loadTide(){
 const [atlas,faces,bg,surge,whale]=await Promise.all(['rig','faces','bay','surge','starwhale'].map(key=>loadImage('assets/tide-'+key+'.png')));
 const a=T.prepare({atlas,faces,bg,surge,whale},createCanvas);
 // Give Skia immutable sources for repeated texture reads during long offline bakes.
 for(const k of ['shade','middle'])a[k]=await loadImage(a[k].toBuffer('image/png'));
 return a;
}
module.exports={F,T,createCanvas,save,loadTide};
