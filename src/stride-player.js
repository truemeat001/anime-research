(async function(F){
  'use strict';
  const S=F.Stride,$=id=>document.getElementById(id);
  const file=name=>(window.FLUX_MEDIA||{})['assets/'+name]||'assets/'+name;
  const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  async function load(name){
    const img=new Image();img.src=file(name);await img.decode();return img;
  }
  const [q,m,s,bg]=await Promise.all(['flux-quarter.png','flux-turn.png','flux-parts.png','morning-bay.png'].map(load));
  const assets={make,bg,mats:S.materials({q,m,s},make)};
  const view=$('view'),g=view.getContext('2d'),audio=$('track'),slider=$('time');
  const state={clip:'full',mode:'stage',bones:false,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,sound:false};
  let previous=performance.now(),cursor=0,drag=false,wasPlaying=false,timer=0;
  const bounds=()=>S.clips[state.clip], count=()=>bounds()[1]-bounds()[0];
  const globalFrame=()=>bounds()[0]+Math.min(count()-1,Math.floor(cursor));
  const single=()=>['start','stop'].includes(state.clip);
  const number=i=>String(i).padStart(3,'0');
  const press=(b,pressed)=>b.setAttribute('aria-pressed',String(pressed));
  audio.src=file('stride.wav');audio.volume=.7;
  function note(msg){
    $('note').hidden=false;$('note').textContent=msg;clearTimeout(timer);
    timer=setTimeout(()=>$('note').hidden=true,3300);
  }
  function sync(){
    previous=performance.now();
    const audible=state.sound&&state.clip==='full';
    press($('sound'),audible);$('sound').disabled=state.clip!=='full';
    $('sound').title=state.clip==='full'?'配乐与脚步声 (M)':'声音仅在连续动作中播放';
    if(!audible||!state.playing||document.hidden||drag||$('poses').open){audio.pause();return}
    audio.currentTime=cursor/60;audio.playbackRate=Number($('rate').value);
    audio.play().catch(e=>{if(e.name!=='AbortError'){state.sound=false;sync();note('请点击扬声器重新开启声音')}});
  }
  function paint(){
    const frame=globalFrame(),{p}=S.render(g,assets,frame,state);
    const chapter=S.cues.findLastIndex(([f])=>f<=frame);
    $('chapter').textContent=String(chapter+1).padStart(2,'0');
    $('phase').textContent=S.cues[chapter][1];
    $('direction').textContent=p.chestId==='chestQ'?'3/4':p.chestId==='chestM'?'转身':'侧身';
    $('play').classList.toggle('stopped',!state.playing);
    $('play').setAttribute('aria-label',state.playing?'暂停':'播放');
    $('elapsed').textContent=number(Math.floor(cursor)+1);
    slider.value=Math.floor(cursor);slider.setAttribute('aria-valuetext','第 '+(Number(slider.value)+1)+' 帧');
    $('progress').style.width=100*Math.min(1,cursor/(count()-1))+'%';
    press($('bones'),state.bones);$('readout').hidden=!state.bones;
    const label=f=>f.contact?(f.angle>1?'提踵':f.angle<-1?'足跟触地':'贴地'):'离地';
    $('near').textContent='近脚 · '+label(p.feet[0]);$('far').textContent='远脚 · '+label(p.feet[1]);
  }
  function play(on=!state.playing) {
    if(on&&cursor>=count()-1&&single())cursor=0;
    state.playing=on;sync();paint();
  }
  function select(clip,autoplay=true,local=0){
    state.clip=clip;cursor=local;
    for(const b of $('clips').children)b.setAttribute('aria-current',String(clip===b.dataset.clip));
    $('duration').textContent=number(count());slider.max=count()-1;$('dots').replaceChildren();
    if(clip==='full')for(const [f] of S.cues.slice(1)){
      const dot=document.createElement('i');dot.style.left=f/(count()-1)*100+'%';$('dots').append(dot);
    }
    play(autoplay);
  }
  for(const [id,[,,label]] of Object.entries(S.clips)){
    const b=document.createElement('button');b.textContent=label;b.dataset.clip=id;
    b.title=id==='start'||id==='stop'?'单次播放，末帧停住':'循环播放';
    b.onclick=()=>select(id);$('clips').append(b);
  }
  const modes=Array.from($('stance').children);
  for(const b of modes)b.onclick=()=>{
    state.mode=b.dataset.mode;for(const k of modes)press(k,k===b);paint();
  };
  function step(n){cursor=F.mod(Math.floor(cursor)+n,count());play(false)}
  view.onclick=$('play').onclick=()=>play();
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  $('bones').onclick=()=>{state.bones=!state.bones;paint()};
  $('sound').onclick=()=>{state.sound=!state.sound;sync()};
  $('rate').onchange=sync;
  slider.onpointerdown=()=>{drag=true;sync()};
  slider.oninput=()=>{cursor=Number(slider.value);if(!drag)sync();paint()};
  function finish(){if(drag){drag=false;sync()}}
  window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);
  document.addEventListener('visibilitychange',sync);
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await $('player').requestFullscreen()}
    catch{note('请在浏览器窗口中使用全屏')}
  };
  function transparent(f,w,h,z) {
    const canvas=make(w,h),ctx=canvas.getContext('2d'),p=S.sample(f);
    ctx.translate(w*.535,h*.925);ctx.scale(z,z);S.draw(ctx,assets.mats,p,S.solve(p));return canvas;
  }
  function buildStrip(){
    for(const [f,label] of [[0,'待机'],[121,'迈步'],[296,'下沉'],[307,'转身'],[356,'蹬伸'],[468,'制动']]){
      const b=document.createElement('button'),caption=document.createElement('span');
      caption.textContent=number(f+1)+' F　'+label;
      b.append(transparent(f,440,424,.54),caption);$('filmstrip').append(b);
      b.onclick=()=>{wasPlaying=false;$('poses').close();select('full',false,f)};
    }
  }
  $('keyframes').onclick=()=>{
    wasPlaying=state.playing;play(false);if(!$('filmstrip').childElementCount)buildStrip();
    $('poses').showModal();
  };
  $('poses').onclose=()=>play(wasPlaying);$('close').onclick=()=>$('poses').close();
  $('export').onclick=()=>{
    const f=globalFrame(),png=transparent(f,1024,1024,1.33);
    try{png.toBlob(blob=>{
      if(!blob){note('导出失败，请重试。');return}
      const link=document.createElement('a');link.href=URL.createObjectURL(blob);
      link.download='FLUX-stride-'+number(f+1)+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
    })}catch{note('请使用 output/FLUX-stride.html 独立版导出图片。')}
  };
  document.addEventListener('keydown',e=>{
    if($('poses').open||e.target.tagName==='SELECT'||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)play();return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);return}
    if(e.repeat)return;
    const key=e.key.toLowerCase();
    if(key==='c')modes[(modes.findIndex(b=>b.dataset.mode===state.mode)+1)%modes.length].click();
    const action={m:'sound',b:'bones',f:'full'}[key];if(action)$(action).click();
  });
  function animate(ts){
    const dt=Math.max(0,ts-previous)/1000;previous=ts;
    if(state.playing&&!drag&&!document.hidden&&!$('poses').open){
      const prior=Math.floor(cursor);
      cursor+=dt*60*Number($('rate').value);
      if(cursor>=count()&&single()){
        cursor=count()-1;state.playing=false;sync();
      }else cursor=F.mod(cursor,count());
      if(!audio.paused&&audio.readyState>=2&&state.clip==='full'&&Math.abs(cursor-audio.currentTime*60)>4)
        cursor=F.mod(audio.currentTime*60,count());
      if(prior!==Math.floor(cursor)||!state.playing)paint();
    }
    requestAnimationFrame(animate);
  }
  $('loading').hidden=true;select('full',state.playing);requestAnimationFrame(animate);
})(globalThis.Flux).catch(e=>{document.getElementById('loading').textContent='加载失败 · '+e.message;console.error(e)});
