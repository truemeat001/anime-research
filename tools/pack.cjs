// Pack one file that works offline, including transparent frame downloads under file://.
const fs=require('node:fs'), path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const quarter=process.argv.includes('--quarter'),stride=process.argv.includes('--stride');
let html=fs.readFileSync(stride?'stride.html':quarter?'quarter.html':'index.html','utf8');
const files={};
const media=stride?['flux-quarter.png','flux-turn.png','flux-parts.png','morning-bay.png','stride.wav']:
  quarter?['flux-quarter.png','eclipse-bay.png','eclipse.wav']:['flux-parts.png','nox-parts.png','flux-concept.png','night-port.png','pulse.wav'];
for(const name of media){
 const file='assets/'+name;
 files[file]='data:'+(name.endsWith('.wav')?'audio/wav':'image/png')+';base64,'+fs.readFileSync(file).toString('base64');
}
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/,(_,f)=>'<style>'+fs.readFileSync(f,'utf8')+'</style>');
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+fs.readFileSync(f,'utf8')+'\n</script>');
html=html.replace('<body>',()=>'<body><script>globalThis.FLUX_MEDIA='+JSON.stringify(files)+'</script>');
fs.mkdirSync('output',{recursive:true});
const dest=stride?'output/FLUX-stride.html':quarter?'output/FLUX-quarter.html':'output/FLUX.html';
fs.writeFileSync(dest,html);console.log(dest,html.length,'chars');
