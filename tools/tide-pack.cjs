// Offline edition. Preserve literal dollar signs in JavaScript and media payloads.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=(file,encoding='utf8')=>fs.readFileSync(path.join(root,file),encoding);
const media={};
for(const file of ['tide-rig.png','tide-faces.png','tide-bay.png','tide-surge.png','tide-starwhale.png','tide.wav']){
  const name='assets/'+file;
  media[name]='data:'+(name.endsWith('.wav')?'audio/wav':'image/png')+';base64,'+read(name,'base64');
}
const tags=[];
const html=read('tide.html')
  .replace(/<script src="(src\/[\w-]+\.js)"><\/script>/g,(_,file)=>{
    tags.push(file);
    return '<script>\n'+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>';
  })
  .replace('<body>',()=>'<body>\n<script>globalThis.TIDE_MEDIA='+JSON.stringify(media)+'</script>');
if(tags.length!==11||/<script\s+src=|<link\s+rel="stylesheet"/i.test(html))throw Error('An offline dependency was not packed');
const dest=path.join(root,'output','TIDEMAKER.html');
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,html,'utf8');
console.log('output/TIDEMAKER.html',Buffer.byteLength(html),'bytes');
