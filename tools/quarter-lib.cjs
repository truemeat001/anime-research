const {F,save,createCanvas}=require('./lib.cjs'),{loadImage}=require('@napi-rs/canvas');
require('../src/quarter.js');
require('../src/quarter-scene.js');
const {Q}=F;
async function loadQ(){
 const atlas=await loadImage('assets/flux-quarter.png');
 if(atlas.width!==1254||atlas.height!==1254)throw Error('Unexpected quarter atlas dimensions');
 return {atlas,mats:Q.materials(atlas,createCanvas),bg:await loadImage('assets/eclipse-bay.png')};
}
module.exports={Q,F,save,createCanvas,loadQ};
