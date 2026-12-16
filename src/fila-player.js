// FILAMENT. Frame labels, keyboard entry, the motion solver and exported
// files all use the same zero-based timeline. Audio is opt-in.
(async()=>{
  'use strict';
  const media=globalThis.FILA_MEDIA;
  // A page opened from disk cannot reliably read pixels of sibling PNGs.
  if(location.protocol==='file:'&&!media){
    location.replace(new URL('output/FILAMENT.html',location.href));
    return;
  }

  const S=globalThis.Flux.Fila;
  const $=id=>document.getElementById(id);
  const stage=$('stage'),cinema=$('cinema'),view=$('view'),g=view.getContext('2d');
  const audio=$('track'),time=$('time'),frame=$('frame'),speed=$('rate');
  const {fps,duration,event}=S,count=duration*fps,end=count-1;
  const serial=f=>String(f).padStart(3,'0');
  const seconds=f=>(f/fps).toFixed(2).padStart(5,'0');
  const clamp=f=>Math.min(end,Math.max(0,f));
  const makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  const src=name=>media?media[name]:'assets/'+name;
  const cues=[
    [event.guard,'格挡'],[event.evade,'闪避'],[event.palm,'近击'],[event.heel,'飞踢'],[event.repel,'后翻'],
    [event.land,'落地'],[event.launch,'起跳'],[event.seal,'终击'],[747,'化鹤'],[event.finish,'回落']
  ];
  document.querySelector('main').inert=true;
  time.max=String(end);
  audio.src=src('fila.wav');
  const sources={};
  await Promise.all(['body','face','flow','arms','legs','raven','station'].map(async key=>{
    const image=new Image();
    image.src=src('fila-'+key+'.png');
    await image.decode();
    sources[key]=image;
  }));
  const assets=S.prepare(sources,makeCanvas);
  const state={cursor:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    mode:'film',bones:false,sound:false,repeat:true,drag:false};
  let last=0,active=-1,timer,request=0,animation=0,simulatedFull=false;
  const index=()=>clamp(Math.floor(state.cursor));
  const pressed=(id,flag)=>$(id).setAttribute('aria-pressed',String(flag));
  function notify(message){
    const el=$('notice');
    el.textContent=message;el.hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>{el.hidden=true},2700);
  }
  function render(){
    const f=index(),stamp=seconds(f);
    S.render(g,assets,f/fps,{bones:state.bones,clean:state.mode==='clean',focus:state.mode==='focus',alpha:false});
    time.value=String(f);
    time.setAttribute('aria-valuetext',stamp+' 秒，帧号 '+f);
    $('elapsed').textContent=stamp;
    if(document.activeElement!==frame)frame.value=serial(f);
    $('played').style.width=(100*f/end)+'%';
    const cue=cues.findLastIndex(([at])=>at<=f);
    if(cue!==active){
      const buttons=$('poses').children;
      if(active>=0)buttons[active].removeAttribute('aria-current');
      if(cue>=0)buttons[cue].setAttribute('aria-current','true');
      active=cue;
    }
  }
  const running=()=>state.playing&&!state.drag&&!document.hidden;
  function sync(){
    const stamp=++request;
    last=performance.now();
    cinema.classList.toggle('playing',state.playing);
    $('play').setAttribute('aria-label',state.playing?'暂停':'播放');
    pressed('sound',state.sound);pressed('repeat',state.repeat);
    audio.loop=state.repeat;
    cancelAnimationFrame(animation);
    animation=running()?requestAnimationFrame(tick):0;
    if(!running()||!state.sound){audio.pause();return}
    audio.playbackRate=Number(speed.value);
    audio.currentTime=state.cursor/fps;
    audio.play().catch(error=>{
      if(stamp!==request||error.name==='AbortError')return;
      state.sound=false;sync();notify('声音未能启动，点击扬声器重试');
    });
  }
  function pauseAt(f){
    state.playing=false;state.cursor=clamp(f);state.drag=false;
    sync();render();
  }
  function toggle(){
    if(!state.playing&&index()===end){state.cursor=0;render()}
    state.playing=!state.playing;sync();
  }
  function step(delta){
    const n=index()+delta;
    pauseAt(state.repeat?(n+count)%count:clamp(n));
  }
  function tick(now){
    animation=0;
    const dt=Math.max(0,now-last);
    last=now;
    if(running()){
      const before=index();
      // Use the audio clock when sound is active. A slow frame should not
      // shift an impact relative to its cue or accumulate lag across loops.
      const next=state.sound&&!audio.paused&&audio.readyState>=2?
        audio.currentTime*fps:state.cursor+dt*.001*fps*Number(speed.value);
      if(!state.repeat&&next>=count)pauseAt(end);
      else{
        state.cursor=next%count;
        if(index()!==before)render();
      }
    }
    if(running())animation=requestAnimationFrame(tick);
  }

  for(const [i,[f,name]] of cues.entries()){
    const b=document.createElement('button'),text=document.createElement('span'),stamp=document.createElement('small');
    text.textContent=name;stamp.textContent=seconds(f);
    b.type='button';b.dataset.frame=String(f);b.append(text,stamp);
    b.title=name+' · F'+serial(f)+' · 快捷键 '+((i+1)%10);
    b.setAttribute('aria-label',name+'，'+seconds(f)+' 秒，帧号 '+f);
    b.onclick=()=>pauseAt(f);
    $('poses').append(b);
    const mark=document.createElement('i');mark.style.left=(100*f/end)+'%';$('markers').append(mark);
  }
  stage.onclick=$('play').onclick=toggle;
  stage.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();toggle()}};
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  $('repeat').onclick=()=>{state.repeat=!state.repeat;sync()};
  $('sound').onclick=()=>{state.sound=!state.sound;sync()};
  audio.onended=()=>{if(state.sound&&!state.repeat)pauseAt(end)};
  speed.onchange=sync;
  document.addEventListener('visibilitychange',sync);

  const peek=$('peek');
  function preview(e){
    const rect=time.getBoundingClientRect();
    const x=Math.max(0,Math.min(rect.width,e.clientX-rect.left));
    const f=clamp(Math.round(end*x/rect.width));
    peek.hidden=false;
    peek.textContent=seconds(f)+' s  ·  F'+serial(f);
    const pad=peek.offsetWidth/2;
    peek.style.left=Math.max(pad,Math.min(rect.width-pad,x))+'px';
  }
  time.onpointerdown=e=>{state.drag=true;sync();preview(e)};
  time.onpointermove=preview;
  time.onpointerleave=()=>{peek.hidden=true};
  time.oninput=()=>{
    const f=Number(time.value);
    if(state.drag){state.cursor=f;render()}
    else pauseAt(f);
  };
  function release(){
    if(!state.drag)return;
    peek.hidden=true;state.drag=false;sync();
  }
  for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,release);
  frame.onfocus=()=>{pauseAt(index());frame.select()};
  frame.onblur=()=>{
    if(/^\d{1,3}$/.test(frame.value.trim()))pauseAt(Number(frame.value));
    frame.value=serial(index());
  };
  frame.onkeydown=e=>{
    if(e.key==='Escape'){frame.value=serial(index());frame.blur()}
    if(e.key==='Enter'){e.preventDefault();frame.blur()}
  };
  for(const id of ['film','focus','clean']){
    $(id).onclick=()=>{
      state.mode=state.mode===id?'film':id;
      for(const key of ['film','clean','focus'])pressed(key,state.mode===key);
      render();
    };
  }
  $('bones').onclick=()=>{
    state.bones=!state.bones;pressed('bones',state.bones);render();
  };

  function expanded(){
    const on=simulatedFull||document.fullscreenElement===cinema;
    cinema.classList.toggle('expanded',on);
    document.body.classList.toggle('expanded',on);
    $('full').setAttribute('aria-label',on?'退出全屏':'全屏');
  }
  $('full').onclick=async()=>{
    if(simulatedFull){simulatedFull=false;expanded();return}
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await cinema.requestFullscreen();
    }catch{
      // Some mobile browsers only offer native fullscreen for a video tag.
      simulatedFull=!document.fullscreenElement;
    }
    expanded();
  };
  document.addEventListener('fullscreenchange',expanded);
  $('export').onclick=()=>{
    const f=index(),image=makeCanvas(view.width,view.height);
    const name='FILAMENT-F'+serial(f)+'.png';
    const fail=()=>notify('导出失败，请打开离线版 FILAMENT.html');
    try{
      S.render(image.getContext('2d'),assets,f/fps,{bones:false,clean:false,focus:true,alpha:true});
      image.toBlob(blob=>{
        if(!blob){fail();return}
        const url=URL.createObjectURL(blob),link=document.createElement('a');
        link.download=name;link.href=url;
        document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),12000);
        notify('铃岚 · F'+serial(f)+' 已导出透明 PNG');
      },'image/png');
    }catch{fail()}
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target===speed||e.target===frame)return;
    if(e.key==='Escape'&&simulatedFull){simulatedFull=false;expanded();return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();step((e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1));return;
    }
    if(e.key==='Home'||e.key==='End'){
      e.preventDefault();pauseAt(e.key==='Home'?0:end);return;
    }
    if(/^[0-9]$/.test(e.key)){
      e.preventDefault();pauseAt(cues[(Number(e.key)+9)%10][0]);return;
    }
    const id=e.code==='Space'?'play':{b:'bones',c:'clean',h:'focus',l:'repeat',f:'full',m:'sound'}[e.key.toLowerCase()];
    if(id){e.preventDefault();if(!e.repeat)$(id).click()}
  });
  // On taller portrait screens there is room to browse actual key poses
  // without making the main picture smaller. Paint each thumbnail once.
  const gallery=matchMedia('(orientation: portrait) and (min-height: 720px) and (max-aspect-ratio: 4/5)');
  let galleryReady=false;
  function keyPoses(){
    if(!gallery.matches||galleryReady)return;
    galleryReady=true;
    const width=640,height=360,source=makeCanvas(width,height),ctx=source.getContext('2d',{willReadFrequently:true});
    for(const [i,[f]] of cues.entries()){
      S.render(ctx,assets,f/fps,{alpha:true,focus:true,clean:false,bones:false});
      const data=ctx.getImageData(0,0,width,height).data;
      let x0=width,x1=-1,y0=height,y1=-1;
      for(let j=3;j<data.length;j+=4)if(data[j]>48){
        const x=(j>>2)%width,y=(j>>2)/width|0;
        x0=Math.min(x0,x);x1=Math.max(x1,x);
        y0=Math.min(y0,y);y1=Math.max(y1,y);
      }
      if(x1<x0||y1<y0)continue;
      const panel=makeCanvas(196,160),w=x1-x0+1,h=y1-y0+1,z=Math.min(184/w,152/h);
      panel.className='thumbnail';panel.setAttribute('aria-hidden','true');
      panel.getContext('2d').drawImage(source,x0,y0,w,h,(196-z*w)/2,156-z*h,z*w,z*h);
      $('poses').children[i].prepend(panel);
    }
  }
  keyPoses();
  gallery.addEventListener('change',keyPoses);
  render();
  $('loading').hidden=true;
  document.querySelector('main').inert=false;
  requestAnimationFrame(sync);
})().catch(error=>{
  document.querySelector('main').inert=false;
  document.getElementById('loading').textContent='无法载入影片，请检查角色、场景和音频文件';
  console.error(error);
});
