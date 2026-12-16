// Bundle the same source entry into one network-independent file.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=(filename,encoding='utf8')=>fs.readFileSync(path.join(root,filename),encoding);
const expect=['rig','custom','motion','draw','fila-motion','fila-art','fila-raven','fila-scene','fila-player'].map(k=>'src/'+k+'.js');
const names=['body','face','flow','arms','legs','raven','station'].map(k=>'fila-'+k+'.png').concat('fila.wav');
const media=Object.fromEntries(names.map(name=>{
  const mime=name.endsWith('.png')?'image/png':'audio/wav';
  return [name,'data:'+mime+';base64,'+read('assets/'+name,'base64')];
}));
const tags=[];
const html=read('filament.html')
  .replace(/<script src="(src\/[\w-]+\.js)"><\/script>/g,(_,name)=>{
    if(name!==expect[tags.length])throw Error('Unexpected script '+name);
    tags.push(name);
    return '<script>\n'+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>';
  })
  .replace('<body>',()=>'<body>\n<script>globalThis.FILA_MEDIA='+JSON.stringify(media)+'</script>');
if(tags.length!==expect.length||/<script\s+src=|<link\s+rel="stylesheet"/i.test(html)||!html.includes('globalThis.FILA_MEDIA={')){
  throw Error('Missing self-contained FILAMENT dependency');
}
const dest=path.join(root,'output','FILAMENT.html');
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,html,'utf8');
console.log('output/FILAMENT.html',Buffer.byteLength(html),'bytes');
