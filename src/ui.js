(async function(F){
  'use strict';
  const $=id=>document.getElementById(id), canvas=$('view'), g=canvas.getContext('2d');
  const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const file=name=>(globalThis.FLUX_MEDIA||{})[name]||name;
  const loadImage=async name=>{const image=new Image();image.src=file(name);await image.decode();return image};
  const [image,nox,sky]=await Promise.all([loadImage(F.skin.image),loadImage(F.skins.nox.image),loadImage('assets/night-port.png')]);
  if(image.naturalWidth!==F.skin.size[0]||image.naturalHeight!==F.skin.size[1]) throw Error('分件图尺寸与绑定文件不同');
  const images={flux:image,nox}, textures={flux:F.materials(image,makeCanvas)};
  const assets={image,sky,makeCanvas,mats:textures.flux};
  const audio=$('track'), slider=$('time'), art=$('materials');
  audio.src=file('assets/pulse.wav');audio.volume=.63;
  const s={clip:'show',time:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    sound:false,rate:1,bones:false,clean:false};
  const length=()=>F.clips[s.clip].seconds;
  const fmt=v=>v.toFixed(2).padStart(5,'0');
  const now=()=>performance.now();
  let previous=now(), dragging=false,wasPlaying=false,noteTimer=0;
  function note(message){
    $('note').textContent=message;$('note').hidden=false;clearTimeout(noteTimer);
    noteTimer=setTimeout(()=>{$('note').hidden=true},3200);
  }
  function highlight(id,on){$(id).setAttribute('aria-pressed',String(on))}
  function sound(){
    const active=s.sound&&s.clip==='show';
    highlight('sound',active);$('sound').disabled=s.clip!=='show';
    $('sound').title=s.clip==='show'?'完整演出配乐 (M)':'配乐仅在完整演出中播放';
    if(!active||!s.playing||dragging||art.open||document.hidden){audio.pause();return}
    audio.playbackRate=s.rate;audio.currentTime=s.time;
    audio.play().catch(e=>{
      if(e.name==='AbortError')return;
      s.sound=false;highlight('sound',false);note('配乐未启动，请点击音量按钮重试。');
    });
  }
  function paint(){
    const c=F.clips[s.clip];
    F.render(g,assets,s.clip,s.time,{bones:s.bones,clean:s.clean});
    const phase=c.beats?c.beats.findLastIndex(b=>s.time>=b[0]):Object.keys(F.clips).indexOf(s.clip)-1;
    $('chapter').textContent=String(phase+1).padStart(2,'0');
    $('phase').textContent=c.beats?c.beats[phase][1]:c.name;
    $('progress').style.width=100*s.time/c.seconds+'%';
    slider.value=s.time;slider.setAttribute('aria-valuetext',s.time.toFixed(2)+' 秒');
    $('elapsed').textContent=fmt(s.time);
    $('legend').hidden=!s.bones;
    for(const id of ['bones','clean'])highlight(id,s[id]);
    $('play').classList.toggle('stopped',!s.playing);
    $('play').setAttribute('aria-label',s.playing?'暂停':'播放');
  }
  function setClip(id,play=true){
    s.clip=id;s.time=0;s.playing=play;previous=now();
    const c=F.clips[id];slider.max=c.seconds;
    $('duration').textContent=fmt(c.seconds)+' s';
    for(const button of $('clips').children)button.setAttribute('aria-current',String(button.dataset.clip===id));
    $('dots').replaceChildren();
    for(const [t,label] of (c.beats||[]).slice(1)){
      const dot=document.createElement('i');dot.style.left=100*t/c.seconds+'%';dot.title=label;$('dots').append(dot);
    }
    sound();paint();
  }
  for(const [id,c] of Object.entries(F.clips)){
    const button=document.createElement('button');button.type='button';button.dataset.clip=id;
    button.textContent=c.name;button.onclick=()=>setClip(id);$('clips').append(button);
  }
  function play(on=!s.playing){
    s.playing=on;previous=now();sound();paint();
  }
  function step(delta){
    s.time=F.mod(Math.round(s.time*60)+delta,Math.round(length()*60))/60;
    play(false);
  }
  $('play').onclick=()=>play();canvas.onclick=()=>play();
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  $('rate').onchange=e=>{s.rate=Number(e.target.value);previous=now();sound()};
  $('sound').onclick=()=>{s.sound=!s.sound;sound()};
  for(const name of ['bones','clean'])$(name).onclick=()=>{s[name]=!s[name];paint()};
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await $('player').requestFullscreen()}
    catch{note('当前窗口未开放全屏，请在浏览器中打开。')}
  };
  slider.onpointerdown=()=>{dragging=true;sound()};
  const release=()=>{if(dragging){dragging=false;previous=now();sound()}};
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  slider.oninput=()=>{s.time=Math.min(+slider.value,length()-1/60);paint();if(!dragging)sound()};
  slider.onkeydown=e=>{if(e.key==='Home'||e.key==='End'){e.preventDefault();s.time=e.key==='Home'?0:length()-1/60;play(false)}};
  document.addEventListener('visibilitychange',()=>{previous=now();sound()});
  document.addEventListener('keydown',e=>{
    if(art.open||$('motionFile').open||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
    if(e.code==='Space'){e.preventDefault();play();return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);return}
    if(e.repeat)return;
    const id={b:'bones',c:'clean',m:'sound',f:'full'}[e.key.toLowerCase()];
    if(id)$(id).click();
  });
  for(const b of $('skins').children)b.onclick=()=>{
    const id=b.dataset.skin;
    F.setSkin(id);assets.image=images[id];
    assets.mats=textures[id]??=F.materials(assets.image,makeCanvas);
    for(const other of $('skins').children)other.setAttribute('aria-pressed',String(b===other));
    paint();
  };
  $('art').onclick=()=>{
    wasPlaying=s.playing;play(false);art.showModal();
    if(!$('concept').getAttribute('src'))$('concept').src=file('assets/flux-concept.png');
    const isNox=F.skin.id==='nox';
    $('assembled').hidden=!isNox;$('concept').hidden=isNox;
    $('caption').innerHTML=isNox?'<strong>01　鸦羽装配效果</strong>复用狐面的待机姿势，按新分件调整头部和鞋底锚点。':'<strong>01　角色原画</strong>固定头盔、袖标、鞋底和围巾的轮廓与配色。';
    if(isNox){
      const c=$('assembled').getContext('2d'),p=F.sample('idle',0);c.clearRect(0,0,1000,1000);
      c.save();c.translate(558,942);c.scale(1.34,1.34);F.drawActor(c,assets.mats,F.solve(p),p);c.restore();
    }
    const ctx=$('parts').getContext('2d');
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.drawImage(assets.image,0,0);
    for(let part of Object.values(F.skin.parts)){
      if(part.b){
        F.stroke(ctx,[part.a,part.b],'#0d192f',16);
        F.stroke(ctx,[part.a,part.b],'#fff37d',8);
        F.circle(ctx,part.b,17,'#0d192f');F.circle(ctx,part.b,10,'#fff37d');
      }
      F.circle(ctx,part.a,21,'#0d192f');F.circle(ctx,part.a,14,'#34ffe6');
    }
  };
  $('close').onclick=()=>art.close();art.onclose=()=>play(wasPlaying);
  $('import').onclick=()=>{
    wasPlaying=s.playing;play(false);$('fileError').hidden=true;$('motionFile').showModal();
  };
  $('exit').onclick=()=>$('motionFile').close();
  $('motionFile').onclose=()=>play(wasPlaying);
  $('template').onclick=()=>{
    const a=document.createElement('a');a.download='motion.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(F.custom,null,2)],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  $('browse').onclick=()=>$('motion').click();
  $('motion').onchange=async e=>{
    const input=e.target,src=input.files[0];if(!src)return;
    try{
      if(src.size>160000)throw Error('文件大于 160 KB');
      const data=JSON.parse(await src.text());F.useMotion(data);
      $('clips').lastElementChild.textContent=F.custom.name;
      wasPlaying=true;$('motionFile').close();setClip('custom');
    }catch(err){
      $('fileError').hidden=false;$('fileError').textContent=err instanceof SyntaxError?'无法解析 JSON，请检查括号和逗号。':err.message;
    }finally{input.value=''}
  };
  $('export').onclick=()=>{
    const out=makeCanvas(1600,900),ctx=out.getContext('2d'),p=F.sample(s.clip,s.time);
    ctx.translate(800,805);ctx.scale(.85,.85);F.drawActor(ctx,assets.mats,F.solve(p),p);
    const filename=F.skin.id.toUpperCase()+'-'+s.clip+'-'+String(Math.round(s.time*60)).padStart(3,'0')+'.png';
    try{out.toBlob(blob=>{
      if(!blob){note('导出未完成，请稍后重试。');return}
      const link=document.createElement('a');link.download=filename;link.href=URL.createObjectURL(blob);
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
    })}catch{note('浏览器限制了本地图片导出，请打开独立版 output/FLUX.html。')}
  };
  function animate(ts){
    const elapsed=Math.max(0,(ts-previous)*.001);previous=ts;
    if(s.playing&&!dragging&&!art.open&&!document.hidden){
      s.time=F.mod(s.time+elapsed*s.rate,length());
      if(s.sound&&s.clip==='show'&&!audio.paused&&audio.readyState>=2&&Math.abs(audio.currentTime-s.time)>.055)
        s.time=F.mod(audio.currentTime,length());
      paint();
    }
    requestAnimationFrame(animate);
  }
  $('loading').hidden=true;setClip('show',s.playing);requestAnimationFrame(animate);
})(globalThis.Flux).catch(e=>{document.getElementById('loading').textContent='加载失败 · '+e.message;console.error(e)});
