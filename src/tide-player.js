(async function(){
  'use strict';
  // File origins cannot reliably read neighboring PNG pixels. The packed
  // copy contains the same JS and textures in a single local document.
  if(location.protocol==='file:'&&!globalThis.TIDE_MEDIA){
    location.replace(new URL('output/TIDEMAKER.html',location.href));
    return;
  }
  const T=globalThis.Flux.Tide;
  const fps=60,total=12*fps;
  // Frame numbers below start at zero. UI and exported files count from one.
  const poses=[[0,'开场'],[120,'苏醒'],[234,'横挥'],[414,'唤鲸'],[480,'触水'],[498,'浪起'],[618,'回息']];
  const byId=id=>document.getElementById(id);
  const player=byId('player'),view=byId('view'),ctx=view.getContext('2d');
  const audio=byId('track'),scrub=byId('time'),speed=byId('rate');
  const makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  const file=name=>globalThis.TIDE_MEDIA?.['assets/'+name]||'assets/'+name;
  const load=async name=>{const image=new Image();image.src=file(name);await image.decode();return image};
  audio.src=file('tide.wav');
  const [atlas,faces,bg,surge,whale]=await Promise.all(['tide-rig.png','tide-faces.png','tide-bay.png','tide-surge.png','tide-starwhale.png'].map(load));
  const assets=T.prepare({atlas,faces,bg,surge,whale},makeCanvas);
  const state={
    cursor:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    bones:false,clean:false,focus:false,sound:false,face:null
  };
  const signedFrame=()=>Math.floor(state.cursor);
  const serial=i=>String(i+1).padStart(3,'0');
  const heading=byId('heading'),turnBar=byId('turn-bar');
  const seconds=i=>(i/fps).toFixed(2).padStart(5,'0');
  let last=performance.now(),dragging=false,noticeTimer=0,activePose=-1;
  function notify(text){
    const n=byId('notice');n.textContent=text;n.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{n.hidden=true},3500);
  }
  function render(){
    const f=signedFrame();
    const {p,r}=T.render(ctx,assets,f/fps,{bones:state.bones,clean:state.clean,focus:state.focus,face:state.face});
    turnBar.hidden=!state.focus;
    if(state.focus){
      if(state.face===null)heading.value=String(p.face);
      const degrees=(r.head.yaw*180/Math.PI).toFixed(1)+'°';
      byId('turn-value').value=degrees;
      heading.setAttribute('aria-valuetext','朝左 '+degrees);
      byId('restore').disabled=state.face===null;
    }
    scrub.value=String(f);
    scrub.setAttribute('aria-valuetext','第 '+(f+1)+' 帧，'+seconds(f)+' 秒');
    byId('played').style.width=(100*f/(total-1))+'%';
    byId('elapsed').textContent=seconds(f);
    byId('frames').textContent=serial(f)+' / '+total+' F';
    const pose=poses.findLastIndex(([at])=>at<=f);
    if(pose!==activePose){
      const buttons=byId('poses').children;
      if(activePose>=0)buttons[activePose].removeAttribute('aria-current');
      buttons[pose].setAttribute('aria-current','true');activePose=pose;
    }
  }
  function clock(){
    last=performance.now();
    const playing=state.playing;
    player.classList.toggle('playing',playing);
    byId('play').setAttribute('aria-label',playing?'暂停':'播放');
    byId('sound').setAttribute('aria-pressed',String(state.sound));
    if(!playing||dragging||document.hidden||!state.sound){audio.pause();return}
    audio.playbackRate=Number(speed.value);audio.currentTime=state.cursor/fps;
    audio.play().catch(error=>{
      if(error.name==='AbortError')return;
      state.sound=false;clock();notify('配乐未能启动，请再次点击扬声器。');
    });
  }
  function pauseAt(frame){
    state.face=null;state.cursor=(frame+total)%total;state.playing=false;clock();render();
  }
  for(const [frame,name] of poses){
    const button=document.createElement('button'),label=document.createElement('span'),time=document.createElement('small');
    label.textContent=name;time.textContent=seconds(frame)+' s';
    button.type='button';button.dataset.frame=String(frame);
    button.title='暂停在第 '+(frame+1)+' 帧';
    button.append(label,time);button.onclick=()=>pauseAt(frame);byId('poses').append(button);
    if(frame>0){
      const marker=document.createElement('i');marker.style.left=100*frame/(total-1)+'%';byId('ticks').append(marker);
    }
  }
  turnBar.onclick=e=>e.stopPropagation();
  heading.oninput=()=>{
    state.playing=false;state.face=Number(heading.value);clock();render();
  };
  byId('restore').onclick=()=>{state.face=null;render()};
  byId('stage').onclick=byId('play').onclick=()=>{
    if(state.face!==null){state.face=null;render()}
    state.playing=!state.playing;clock();
  };
  byId('prev').onclick=()=>pauseAt(signedFrame()-1);
  byId('next').onclick=()=>pauseAt(signedFrame()+1);
  for(const key of ['bones','clean','focus']){
    const button=byId(key);
    button.onclick=()=>{
      state[key]=!state[key];button.setAttribute('aria-pressed',String(state[key]));
      if(state[key]&&key!=='bones'){
        const other=key==='clean'?'focus':'clean';
        state[other]=false;byId(other).setAttribute('aria-pressed','false');
      }
      if(!state.focus)state.face=null;
      render();
    };
  }
  byId('sound').onclick=()=>{state.sound=!state.sound;clock()};
  speed.onchange=clock;
  scrub.onpointerdown=()=>{dragging=true;clock()};
  scrub.oninput=()=>{state.face=null;state.cursor=Number(scrub.value);render();if(!dragging)clock()};
  function release(){if(dragging){dragging=false;clock()}}
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',clock);
  byId('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await player.requestFullscreen();
    }catch{notify('请在支持全屏的浏览器中打开。')}
  };
  byId('export').onclick=()=>{
    const frame=signedFrame(),png=makeCanvas(view.width,view.height);
    try{
      const pose=T.render(png.getContext('2d'),assets,frame/fps,{bones:false,clean:true,alpha:true,face:state.face});
      const angle=state.face===null?'':'-'+(pose.r.head.yaw*180/Math.PI).toFixed(1)+'deg';
      png.toBlob(blob=>{
        if(!blob){notify('无法导出当前帧。');return}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download='TIDEMAKER-'+serial(frame)+angle+'.png';
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),8000);
      },'image/png');
    }catch{notify('请打开独立版 output/TIDEMAKER.html 导出透明图片。')}
  };
  document.addEventListener('keydown',e=>{
    if(e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.target===heading&&/^(Arrow|Home|End|Page)/.test(e.key))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();pauseAt(signedFrame()+(e.key==='ArrowRight'?1:-1));return;
    }
    if(e.key==='Home'||e.key==='End'){
      e.preventDefault();pauseAt(e.key==='Home'?0:total-1);return;
    }
    const command=e.code==='Space'?'play':{m:'sound',b:'bones',c:'clean',h:'focus',f:'full'}[e.key.toLowerCase()];
    if(command){e.preventDefault();if(!e.repeat)byId(command).click()}
  });
  function tick(now){
    const dt=Math.max(0,(now-last)/1000);last=now;
    if(state.playing&&!dragging&&!document.hidden){
      const before=signedFrame();
      // Use the audio clock whenever audible, including after a loop or a slow render.
      const follow=state.sound&&!audio.paused&&audio.readyState>=2;
      state.cursor=(follow?audio.currentTime*fps:state.cursor+dt*fps*Number(speed.value))%total;
      if(signedFrame()!==before)render();
    }
    requestAnimationFrame(tick);
  }
  render();byId('loading').hidden=true;
  // Prime the texture and font caches before starting either clock.
  requestAnimationFrame(()=>{clock();requestAnimationFrame(tick)});
})().catch(error=>{
  document.getElementById('loading').textContent='载入失败，请检查角色和场景资源。';
  console.error(error);
});
