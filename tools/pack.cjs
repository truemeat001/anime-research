// Pack one file that works offline, including transparent frame downloads under file://.
const fs=require('node:fs'), path=require('node:path');
process.chdir(path.join(__dirname,'..'));
let html=fs.readFileSync('index.html','utf8');
const files={};
for(const name of ['flux-parts.png','nox-parts.png','flux-concept.png','night-port.png','pulse.wav']){
 const file='assets/'+name;
 files[file]='data:'+(name.endsWith('.wav')?'audio/wav':'image/png')+';base64,'+fs.readFileSync(file).toString('base64');
}
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/,(_,f)=>'<style>'+fs.readFileSync(f,'utf8')+'</style>');
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+fs.readFileSync(f,'utf8')+'\n</script>');
html=html.replace('<body>',()=>'<body><script>globalThis.FLUX_MEDIA='+JSON.stringify(files)+'</script>');
fs.mkdirSync('output',{recursive:true});
fs.writeFileSync('output/FLUX.html',html);console.log('output/FLUX.html',html.length,'chars');
