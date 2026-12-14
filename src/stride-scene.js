(function(F){
  'use strict';
  const {Stride:S,clamp,mod,curve,poly,stroke,halo,circle}=F;
  const {sin,cos,PI,round,max,min}=Math,TAU=2*PI,W=1600,H=900,Y=766;
  const random=i=>mod(sin(425.19*i+812.42)*9295.306,1);
  function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function gradient(g,a,b,palette){
    const f=g.createLinearGradient(0,a,0,b);
    palette.forEach((c,i)=>f.addColorStop(i/(palette.length-1),c));return f;
  }
  // Constant focal length and ground height throughout. The entire environment
  // shares the support feet's translation. Parallax is confined to distant scenery.
  const framing=[[0,678],[76,678],[122,711],[211,768],[277,734],[296,688],
    [307,709],[342,819],[386,748],[440,805],[468,933],[484,1024],[512,930],[570,690],[600,678]];
  function view(p,clip='full',fixed=false){
    const [start,end]=S.clips[clip],loop=p.f>=start?p.f-start:0;
    const x=fixed||clip!=='full'?800:curve(framing,p.f)[0];
    const shift=p.travel-S.advance(start);
    const total=S.advance(end)-S.advance(start);
    // Exactly equal ground phases on looping clips. Start and stop play once.
    const wrap=clip==='idle'||clip==='run'||clip==='walk';
    return {x,offset:x-shift,phase:loop/(end-start),length:total,clip,wrap};
  }
  function repeat(cam,step){
    return cam.length&&cam.clip!=='start'&&cam.clip!=='stop'?cam.length/max(1,round(cam.length/step)):step;
  }
  function strips(cam,step,fn){
    const w=repeat(cam,step);
    for(let x=mod(cam.offset,w)-w;x<W+w;x+=w)fn(x,w);
  }
  function background(g,assets,p,cam){
    const t=cam.phase*TAU,solo=cam.clip!=='full';
    g.drawImage(assets.bg,-79+(solo?0:40*cos(t)),-165,1766,994);
    // The distant sails have a considerably smaller parallax than the seawall.
    for(let i=0;i<7;i++){
      const k=random(i+1),x=mod(1860*random(i+47)+(solo?0:45*cos(t)+21*sin(i+t)),1800)-85,y=538+k*86,a=8+22*k;
      poly(g,[[x-a*.45,y],[x,y-a],[x,y]],'#fffefaab');
      poly(g,[[x+2,y],[x+2,y-.86*a],[x+a*.61,y]],i%3?'#b9eeffcc':'#fda772de');
      stroke(g,[[x-a*.58,y+1],[x+a*.67,y+1]],'#276b9f',1.5);
      stroke(g,[[x-a*.65,y+4],[x+a*.3,y+4]],'#f6fdffb5',1);
    }
    for(let i=0;i<8;i++){
      const x=mod(1900*((solo?0:cam.phase)+random(23+i)),1900)-150;
      const y=143+random(i+99)*210+9*sin(i*5+t*(solo?1:3)),h=3+7*random(i+103);
      const v=(.1+.53*sin(i*13+t*(solo?1:9)))*h;
      poly(g,[[x-h*1.4,y+v],[x-h*.61,y-1.7+v*.44],[x,y],[x+h*.54,y-3+v*.75],
        [x+h*1.22,y-2+v],[x+h*.6,y-.6+v*.75],[x,y+2.4],[x-h*.69,y+.15+v*.44]],'#164872ad');
    }
    for(let i=0;i<45;i++){
      const x=random(i+128)*1600,y=524+random(i+346)*160;
      const glow=clamp(sin(i+(solo?1:6)*t))**5;
      if(glow<.025)continue;
      halo(g,[x,y],16,5,'#ecffff',glow*.73);rect(g,x-5,y,12,1.4,'#ffffffbd');
    }
    rect(g,0,595,W,119,gradient(g,595,714,['#407f9d13','#27496460']));
    // Low painted safety rail. The legs stay legible above the pale deck.
    rect(g,0,568,W,6,'#518398');
    rect(g,0,567,W,2,'#dbf8f7');
    rect(g,0,616,W,5,'#5397ac');rect(g,0,615,W,1.6,'#ecfffb');
    strips(cam,458,(x,w)=>{
      const left=x-86;
      poly(g,[[left,518],[left+23,518],[left+40,686],[left+11,686]],'#477691');
      poly(g,[[left+16,518],[left+23,518],[left+40,686],[left+31,686]],'#def6ee');
      poly(g,[[left+1,520],[left+16,520],[left+24,625],[left+7,625]],'#99c4cc');
      rect(g,left-2,518,26,14,'#507894');
      rect(g,left+2,545,25,10,'#fda84d');
      rect(g,left+1,545,25,2,'#ffdf8d');
      rect(g,left+1,660,48,21,'#395975');rect(g,left+2,660,46,4,'#acd3d4');
      rect(g,left+12,635,10,12,'#497b98');circle(g,[left+17,638],1.6,'#e5fbfd');
    });
    rect(g,0,511,W,14,gradient(g,511,525,['#fffded','#bdd9d9','#6a9bb3','#365879']));
    rect(g,0,675,W,41,gradient(g,675,716,['#8aadb5','#5b8198','#39537a']));
    rect(g,0,675,W,5,'#eff7e7');
    strips(cam,292,(x,w)=>{
      rect(g,x,680,1.9,35,'#3b6183');rect(g,x+w*.14,694,w*.5,5,'#34567a');
      for(let j=0;j<3;j++)rect(g,x+w*.7+j*12,688,7,13,'#567e94');
    });
    rect(g,0,708,W,192,gradient(g,708,890,['#a1b4b5','#f7edd6','#dad5c7','#b1bfc4']));
    rect(g,0,711,W,3,'#405b72');
    rect(g,0,720,W,6,'#fffce9');rect(g,0,725,W,2,'#cadada');
    rect(g,0,814,W,5,'#8a9d9d');rect(g,0,818,W,2,'#eee8d1');
    strips(cam,321,(x,w)=>{
      poly(g,[[x,707],[x+3,707],[x-82,855],[x-88,855]],'#889caa');
      poly(g,[[x+4,707],[x+7,707],[x-78,855],[x-81,855]],'#fffbe3');
      for(let j=0;j<18;j++)rect(g,x+random(6+j)*w,737+random(43+j)*75,random(j+9)*19,random(j+52)*1.8,'#677f932d');
      poly(g,[[x+4,793],[x+w*.68,793],[x+w*.68-7,804],[x-3,804]],'#fbfcf0');
      for(let j=0;j<3;j++){
        const z=x+w*.72+25*j;
        poly(g,[[z,793],[z+13,793],[z+19,799],[z+6,804],[z-8,804],[z+5,799]],'#eb842d');
      }
    });
    strips(cam,458,(x,w)=>poly(g,[[x-85,708],[x-40,708],[x-290,858],[x-338,858]],'#37618b27'));
    rect(g,0,830,W,6,'#ffb02f');rect(g,0,838,W,3,'#e88c39');
    rect(g,0,847,W,53,gradient(g,847,900,['#dee9d9','#4d7088','#34516a','#1a344a']));
    rect(g,0,850,W,4,'#254863');
    strips(cam,392,(x,w)=>{
      rect(g,x,860,4,40,'#203754');rect(g,x+17,869,w*.4,7,'#1e405b');
      for(let j=0;j<7;j++)rect(g,x+w*.64+10*j,863,6,20,'#2c4d63');
    });
  }
  function studio(g,cam,ink){
    rect(g,0,0,W,H,ink?'#eff2f1':gradient(g,0,H,['#cbd6dd','#eef2f2','#d2dde1']));
    for(let j=0;j<16;j++)rect(g,0,Y-j*60,W,1,'#2340620c');
    strips(cam,118,(x,w)=>{
      rect(g,x,0,1,Y,'#1739570b');
      rect(g,x,Y+1,2,18,'#526f84');
      for(let i=1;i<5;i++)rect(g,x+i*w*.2,Y+1,1,8,'#69869a');
    });
    rect(g,0,Y,W,2,'#435c73');
    rect(g,0,Y-10,W,1,'#5c738e60');
  }
  function shadow(g,r,p,ink){
    const lift=min(...r.legs.map(a=>a.clear));
    halo(g,[5,0],229,27,'#254565',ink?.17:.42-.16*clamp(lift/40));
    for(const a of r.legs){
      const k=1-clamp(a.clear/88);
      if(!k)continue;
      halo(g,[a.x+16,a.base+2],91,12,'#152141',.7*k);halo(g,[a.x+20,a.base],68,4,'#121b34',k);
    }
  }
  // All wind-up and braking stances are exposed without camera zoom, trails or screen shake.
  function render(g,assets,frame,opts={}){
    const p=S.sample(frame),r=S.solve(p);
    const {clip='full',mode='stage',bones=false}=opts, ink=mode==='ink';
    const cam=view(p,clip,mode!=='stage');
    g.save();g.scale(g.canvas.width/W,g.canvas.height/H);
    if(mode==='stage')background(g,assets,p,cam);else studio(g,cam,ink);
    g.save();g.translate(cam.x,Y);
    shadow(g,r,p,ink);
    if(ink){
      const buffer=assets.ink??=assets.make(880,840),b=buffer.getContext('2d');
      b.clearRect(0,0,880,840);b.save();b.translate(440,Y);
      S.draw(b,assets.mats,p,r,{light:false});b.restore();
      b.save();b.globalCompositeOperation='source-in';rect(b,0,0,880,840,'#192b3a');b.restore();
      g.drawImage(buffer,-440,-Y);if(bones)S.rig(g,p,r);
    }else S.draw(g,assets.mats,p,r,{bones,light:mode==='stage'});
    g.restore();g.restore();
    return {p,r,cam};
  }
  Object.assign(S,{render,view});
})(globalThis.Flux);
