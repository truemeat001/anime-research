'use strict';
const {F,createCanvas,save}=require('./lib.cjs'),{loadImage}=require('@napi-rs/canvas');
require('../src/fila-motion.js');
require('../src/fila-art.js');
require('../src/fila-raven.js');
const S=F.Fila;
const layers=['body','face','flow','arms','legs','raven','station'];
async function loadFila(){
  const sources=Object.fromEntries(await Promise.all(layers.map(async k=>[k,await loadImage('assets/fila-'+k+'.png')])));
  const a=S.prepare(sources,createCanvas);
  a.ravenFar=S.raven.farSurface(a);
  if(S.raven.goldSurface)a.ravenGold=S.raven.goldSurface(a);
  for(const key of ['ravenFar','ravenGold','armsFar','flowFar','legsFar'])if(a[key])a[key]=await loadImage(a[key].toBuffer('image/png'));
  return a;
}
module.exports={S,F,createCanvas,save,loadFila,layers};
