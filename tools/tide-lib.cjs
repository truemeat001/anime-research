const {F,createCanvas,save}=require('./lib.cjs'),{loadImage}=require('@napi-rs/canvas');
require('../src/tide.js');
const T=F.Tide;
async function loadTide(){
 const [atlas,faces,bg,surge]=await Promise.all(['rig','faces','bay','surge'].map(key=>loadImage('assets/tide-'+key+'.png')));
 const a=T.prepare({atlas,faces,bg,surge},createCanvas);
 // Give Skia immutable sources for repeated texture reads during long offline bakes.
 for(const k of ['shade','middle'])a[k]=await loadImage(a[k].toBuffer('image/png'));
 return a;
}
module.exports={F,T,createCanvas,save,loadTide};
