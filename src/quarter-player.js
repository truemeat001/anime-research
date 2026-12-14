(async function(F){
  'use strict';
  const {Q}=F,$=id=>document.getElementById(id);
  const file=f=>(window.FLUX_MEDIA||{})['assets/'+f]||'assets/'+f;
  const image=async f=>{const im=new Image();im.src=file(f);await im.decode();return im};
  const [atlas,bg]=await Promise.all([image('flux-quarter.png'),image('eclipse-bay.png')]);
  const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  const a={mats:Q.materials(atlas,make),bg},view=$('view'),g=view.getContext('2d');
  const audio=$('track'),range=$('time'),dur=Q.duration,frames=Math.round(60*dur);
  audio.volume=.61;audio.src=file('eclipse.wav');$('atlas').src=atlas.src;
  const state={playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,studio:false,bones:false,sound:false};
  const cues=[[0,'蓄势'],[1.5,'斜向冲刺'],[3.6,'腾空跨步'],[5.4,'落地制动'],[6.26,'回稳']];
  let t=0,previous=performance.now(),drag=false,restore=false;
  function paint(){
    Q.render(g,a,t,state);
    const i=cues.findLastIndex(cue=>cue[0]<=t);
    $('chapter').textContent='0'+(i+1);$('phase').textContent=cues[i][1];
    $('elapsed').textContent=t.toFixed(2).padStart(5,'0');
    $('progress').style.width=t/dur*100+'%';range.value=t;
    $('legend').hidden=!state.bones;
    for(const k of ['bones','studio','sound'])$(k).setAttribute('aria-pressed',String(state[k]));
    $('play').classList.toggle('stopped',!state.playing);$('play').setAttribute('aria-label',state.playing?'暂停':'播放');
    cues.forEach((_,j)=>$('cue'+j).setAttribute('aria-current',String(i===j)));
  }
  function notice(msg){$('note').textContent=msg;$('note').hidden=false;setTimeout(()=>$('note').hidden=true,2900)}
  function sync(){
    previous=performance.now();
    if(!state.playing||document.hidden||drag||!state.sound){audio.pause();return}
    audio.playbackRate=+$('rate').value;audio.currentTime=t;
    audio.play().catch(err=>{if(err.name!=='AbortError'){state.sound=false;notice('请再次点击扬声器播放配乐');paint()}});
  }
  function play(on=!state.playing){state.playing=on;sync();paint()}
  cues.forEach(([start,label],i)=>{
    const button=document.createElement('button');button.id='cue'+i;button.textContent=label;
    button.onclick=()=>{t=start;sync();paint()};$('clips').append(button);
    if(i){const tick=document.createElement('i');tick.style.left=start/dur*100+'%';$('dots').append(tick)}
  });
  function step(n){t=F.mod(Math.round(t*60)+n,frames)/60;play(false)}
  $('play').onclick=view.onclick=()=>play();
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  for(const k of ['bones','studio','sound'])$(k).onclick=()=>{state[k]=!state[k];if(k==='sound')sync();paint()};
  $('rate').onchange=sync;
  range.onpointerdown=()=>{drag=true;sync()};
  function release(){if(drag){drag=false;sync()}}
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  range.oninput=()=>{t=Math.min(dur-1/60,+range.value);if(!drag)sync();paint()};
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('player').requestFullscreen()}catch{notice('可在浏览器窗口中使用全屏')}};
  $('showAtlas').onclick=()=>{restore=state.playing;play(false);$('material').showModal()};
  $('close').onclick=()=>$('material').close();$('material').onclose=()=>play(restore);
  $('export').onclick=()=>{
    const c=make(1600,900),ctx=c.getContext('2d'),p=Q.sample(t),frame=Math.floor(t*60);
    ctx.translate(800,805);ctx.scale(.85,.85);Q.actor(ctx,a.mats,p,Q.solve(p),{light:false});
    try{c.toBlob(blob=>{
      const link=document.createElement('a');link.download='FLUX-quarter-'+String(frame).padStart(3,'0')+'.png';
      link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000);
    })}catch{notice('请使用独立版 output/FLUX-quarter.html 导出图片')}
  };
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('keydown',e=>{
    if($('material').open||e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)play()}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
    const action={m:'sound',f:'full',b:'bones',c:'studio'}[e.key.toLowerCase()];
    if(action&&!e.repeat)$(action).click();
  });
  function loop(time){
    if(state.playing&&!document.hidden&&!drag){
      t=F.mod(t+Math.max(0,time-previous)*.001*Number($('rate').value),dur);
      if(!audio.paused&&audio.readyState>=2&&Math.abs(audio.currentTime-t)>.065)t=F.mod(audio.currentTime,dur);
      paint();
    }
    previous=time;requestAnimationFrame(loop);
  }
  $('loading').hidden=true;paint();previous=performance.now();requestAnimationFrame(loop);
})(globalThis.Flux).catch(e=>{document.getElementById('loading').textContent='载入失败 · '+e.message;console.error(e)});
