// Tidepool stage and choreography. Times in seconds. FX are seekable functions of
// event time and of the same wrist / crest / foot controls as the clean drawing.
(function(F){
  'use strict';
  const {Tide:T,clamp,lerp,ease,pulse,beat,mod,curve,add,sub,dist,stroke,poly,circle,halo}=F;
  const {sin,cos,PI,exp,max,min,abs,hypot,pow}=Math,TAU=2*PI, W=1600,H=900;
  const rand=i=>mod(sin((i+73)*94.125+28.1)*28531.938,1);
  const gold='#ffac3f',pearl='#fffbc9',foam='#d9ffff',cyan='#27e2ff',blue='#095cfa';
  const radial=(r,a)=>[cos(a)*r,sin(a)*r];
  function fill(g,color,x=0,y=0,w=W,h=H){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function grad(g,y0,y1,colors){
    const c=g.createLinearGradient(0,y0,0,y1);
    colors.forEach((s,i)=>c.addColorStop(i/(colors.length-1),s));return c;
  }
  function oval(g,x,y,rx,ry,color,w=2,a=0,b=TAU,angle=0){
    if(rx<=0||ry<=0)return;
    g.beginPath();g.ellipse(x,y,rx,ry,angle,a,b);g.strokeStyle=color;g.lineWidth=w;g.stroke();
  }
  function spark(g,x,y,size,c){
    const h=size*.79,d=size*.15;
    poly(g,[[x-h,y],[x-d,y-d],[x,y-size],[x+d,y-d],[x+h,y],[x+d,y+d],[x,y+size],[x-d,y+d]],c);
  }
  const shot=[
    [0,848,754,1.01],[1.40,868,813,1.125],[1.90,924,1030,1.61],
    [2.07,953,1161,1.88],[2.26,940,1127,1.78],[2.73,837,790,1.012],
    [3.46,737,781,.941],[3.72,732,793,.99],[3.97,916,787,1.08],
    [4.35,964,742,1.057],[5.07,840,752,1.02],[5.55,815,779,1.085],
    [6.43,802,767,.875],[6.94,800,761,.825],[7.42,800,786,.865],
    [7.77,796,813,.976],[7.975,800,774,1.10],[8.10,808,745,.906],
    [8.48,805,742,.888],[9.32,821,761,.971],[10.25,855,769,1.023],[12,848,754,1.01]
  ];
  function camera(t,clean){
    if(clean)return {x:800,y:778,z:.846,jolt:0};
    const [x,y,z]=curve(shot,t);
    const jolt=beat(t,3.96,.112)*11+(t<8?0:exp(-5.8*(t-8))*23);
    return {x:x+jolt*sin(92*t),y:y+jolt*cos(87*t),z,jolt};
  }
  function sky(g,a,p,cam){
    const t=p.t,s=1+(cam.z-1)*.17,loop=t/12*TAU;
    const offX=(cam.x-800)*.18,offY=(cam.y-750)*.105;
    const w=1750*s;
    g.drawImage(a.bg,800-w*.5+offX,-38-(s-1)*440+offY,w,w*a.bg.height/a.bg.width);
    const dark=.22+.46*(1-p.glow)+.24*pulse(6.05,6.88,7.74,8.18,t);
    g.save();g.globalAlpha=dark;
    fill(g,grad(g,0,900,['#02051f','#071a3b','#000d2d','#04091e']));g.restore();
    // Moving mist between the waterfalls and the character.
    g.save();g.globalCompositeOperation='lighter';
    for(let i=0;i<14;i++){
      const x=mod(rand(i)*2330+2330*t/12,2330)-360;
      const y=559+105*rand(i+15)+offY;
      halo(g,[x,y],260+120*rand(i+65),26+72*rand(i+19),'#4fc9f6',.115);
    }
    for(let j=0;j<116;j++){
      const q=rand(j+19),d=rand(j+133),u=mod(q+loop/TAU,1);
      const x=d*W+18*sin(j+loop*2),y=(1-u)*H;
      g.globalAlpha=.22+.52*sin(j+loop*2)**2;
      const size=.5+1.58*rand(477+j);
      circle(g,[x,y],size,j%4?gold:cyan);
      if(j%5===1)halo(g,[x,y],9,10,'#ff9631',.6);
    }
    g.restore();
  }
  function gate(g,p,r){
    const {t}=p,k=pulse(1.9,2.25,2.33,2.86,t)*.44+pulse(5.38,6.61,7.77,8.5,t);
    if(k<.002)return;
    g.save();g.translate(r.core[0]*.38,-369);g.globalCompositeOperation='lighter';
    const radius=(342+81*k)*(1+beat(t,8.12,.28)*.53);
    halo(g,[0,0],radius*1.7,radius*1.65,'#077bba',k*.58);
    for(let i=0;i<36;i++){
      const angle=i*TAU/36+t*.052;
      const a=radius*.78,b=radius*(1.29+rand(i+301)*.64);
      g.globalAlpha=k*(.028+.07*rand(i+11));
      poly(g,[radial(a,angle-.009),radial(b,angle-.036),radial(b,angle+.027),radial(a,angle+.011)],i%4?'#53a7da':gold);
    }
    for(let i=0;i<3;i++){
      const R=radius+i*26, spin=t*(i===1?-.22:.13)+i*.4;
      g.globalAlpha=.9*k;
      oval(g,0,0,R,R,i===1?'#ffda6e':'#64d8fb',i===1?2.5:1.25);
      const n=i===1?12:36;
      for(let j=0;j<n;j++){
        const a=spin+j*TAU/n;
        if(i===1){
          const q=radial(R,a);
          g.save();g.translate(...q);g.rotate(a);g.fillStyle='#10254d';
          const diamond=[[-22,0],[0,9],[22,0],[0,-9]];
          stroke(g,diamond,gold,2,true);poly(g,[[-11,0],[0,4],[11,0],[0,-4]],pearl);
          halo(g,[0,0],23,19,gold,.65);g.restore();
          oval(g,0,0,R-12,R-12,'#ffae45',1.3,a+.06,a+TAU/n-.06);
          oval(g,0,0,R+12,R+12,'#ffae45',1.3,a+.06,a+TAU/n-.06);
        }else{
          stroke(g,[radial(R-5,a),radial(R+((j%3)?6:22),a)],i?gold:cyan,1.6);
          if(j%3===0)oval(g,0,0,R+7,R+7,cyan,3,a+.02,a+.25);
        }
      }
    }
    g.restore();
  }
  // A chain of sampled positions yields a taper that hugs the actual curved
  // motion. The normal is derived from the adjacent key positions.
  function ribbon(g,points,color,width){
    const left=[],right=[];
    for(let i=0;i<points.length;i++){
      const d=sub(points[min(i+1,points.length-1)],points[max(i-1,0)]);
      const size=width*(sin(PI*i/(points.length-1))**.78)/max(1e-3,hypot(...d));
      const a=[-d[1]*size,d[0]*size];left.push(add(points[i],a));right.push(sub(points[i],a));
    }
    poly(g,left.concat(right.reverse()),color);
  }
  function arcs(g,p,r){
    const {t}=p;
    const k=pulse(3.745,3.91,4.09,4.45,t),both=pulse(7.56,7.85,8,8.16,t);
    if(max(k,both)<.01)return;
    g.save();g.globalCompositeOperation='lighter';
    const power=max(k,both);
    for(const i of both>0?[0,1]:[0]){
      let pts=[];
      const start=max(both?7.50:3.635,t-.412),head=t+.024;
      for(let j=0;j<30;j++){
        const time=lerp(head,start,j/29);
        const q=T.solve(T.sample(time)).arms[i].fist;
        pts.push([q[0],q[1]-12*j/30]);
      }
      // Smooth the high velocity change where the knuckles graze the water.
      for(let j=0;j<6;j++)pts=pts.map((pt,n)=>n===0||n===pts.length-1?pt:
        pt.map((v,m)=>v*.46+.27*(pts[n-1][m]+pts[n+1][m])));
      const strength=clamp(dist(pts[0],pts.at(-1))/430);
      for(const [c,w,a] of [['#1064c9',74,.40],['#08b9e0',35,.66],[foam,8,.81],[gold,2.1,.86]]){
        g.globalAlpha=a*power;ribbon(g,pts,c,w*strength);
      }
      for(let j=0;j<5;j++){
        g.globalAlpha=power*.81;
        const edge=pts.map(([x,y],n)=>[x+(both?(j*26-52)*strength:0),y+(both?0:(j*15-30)*strength)+6*sin(j+n*.45)]);
        ribbon(g,edge,j%2?gold:foam,j%2?1.7:3.5);
      }
    }
    g.restore();
  }
  function rising(g,p,r){
    const t=p.t,k=pulse(5.58,6.43,7.58,7.95,t);
    if(k<.003)return;
    g.save();g.globalCompositeOperation='lighter';
    for(let i=0;i<2;i++){
      const s=i?-1:1,hand=r.arms[i].fist;
      const path=(u,delta)=>{
        const wave=sin(u*8+t*3.6+delta*.46);
        return [lerp(s*537,hand[0],u)+s*sin(PI*u)*(wave*61+72+delta),lerp(2,hand[1],u)-sin(u*PI)*delta*.36];
      };
      for(let line=0;line<6;line++){
        const edge=Array.from({length:34},(_,j)=>path(j/33,(line-3)*13));
        g.globalAlpha=k*(line===0?.22:.62);ribbon(g,edge,line===3?gold:cyan,line===0?27:1.6);
      }
      for(let j=0;j<114;j++){
        const u=mod(t*(.57+.52*rand(j+13))+rand(j+71),1);
        const [x,y]=path(u,146*(rand(105+j)-.5)),size=rand(j+178)**3*5+.75;
        g.globalAlpha=k*sin(PI*u)**.32;
        stroke(g,[[x,y],[x+size*.46,y+size*2]],j%6?foam:gold,size);
        if(j%11===0)halo(g,[x,y],19,26,cyan,.59);
      }
      halo(g,hand,142,141,'#139cfe',.73*k);halo(g,[s*537,0],230,34,cyan,.87*k);
    }
    g.restore();
  }
  function pool(g,p,r){
    const t=p.t;
    g.save();g.globalCompositeOperation='multiply';
    halo(g,[0,0],615,88,'#061333',.98);g.restore();
    g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
    for(let i=0;i<2;i++){
      const a=r.arms[i];
      const pts=[r.feet[i],a.clear<55?a.tip:null];
      for(let j=0;j<pts.length;j++){
        if(!pts[j])continue;
        const [x,y]=pts[j];
        for(let n=0;n<4;n++){
          const u=mod(t*.50+n/4+i*.07,1),radius=57+155*u;
          g.globalAlpha=(1-u)*.68;
          oval(g,x,y+3,radius,8+u*16,'#5adffd',1.6,1.6+t+n*5,4.4+t+n*5);
          oval(g,x,y+3,radius,8+u*16,'#749ccf',1.3,5.1+t+n*5,7.2+t+n*5);
        }
        g.globalAlpha=.55;halo(g,[x,y+3],116,5,'#6affff',.68);
      }
    }
    g.restore();
  }
  function chestLight(g,p,r){
    const {t,eye}=p, charge=pulse(5.5,6.6,7.99,8.53,t);
    g.save();g.globalCompositeOperation='lighter';
    const energy=eye*(.68+.32*sin(t*PI*4)**2);
    for(const [i,[x,y]] of r.eyes.entries()){
      g.globalAlpha=i&&p.view===1?.12:1;
      const a=beat(t,2.075,.136)+beat(t,7.5,.125);
      halo(g,[x,y],36,21,'#ff6916',eye);halo(g,[x,y],44+108*a,2+3*a,'#ffad34',eye*(.75+.25*a));
      if(a>.03)spark(g,x,y,16*a,pearl);
    }
    g.globalAlpha=1;
    halo(g,r.core,118,117,'#ff5710',.77*energy);
    halo(g,r.core,50,52,gold,energy*.72);
    halo(g,r.core,218+82*charge,4.4,'#ffd054',energy*charge);
    g.globalAlpha=energy*.88;
    const [x,y]=r.core;
    for(let j=0;j<9;j++){
      const a=t*1.66+TAU*j/9;
      oval(g,x,y,53,47,pearl,1.6,a,a+.29,p.lean*.012);
    }
    g.restore();
  }
  function armLight(g,p,r){
    const t=p.t,charge=pulse(5.5,6.6,7.99,8.53,t);
    if(!charge)return;
    g.save();g.globalCompositeOperation='lighter';
    for(const arm of r.arms){
      g.globalAlpha=1;
      halo(g,arm.fist,148,138,blue,charge*.52);
      halo(g,arm.elbow,152,131,cyan,charge*.3);
      for(let j=0;j<18;j++){
        const q=mod(t+rand(j),1),a=t*1.76+j*TAU/18;
        g.globalAlpha=charge*sin(q*PI);
        const c=add(arm.fist,radial(158-53*q,a));
        spark(g,...c,3+11*rand(670+j),j%2?gold:foam);
      }
    }
    g.restore();
  }
  // Sprays use ballistic launches and a second, lower foam front. The painted
  // crest follows a short path behind the character, and never covers the face.
  function surge(g,a,p,front){
    const {t}=p;
    for(const [start,side,origin,force] of [[3.89,-1,-15,.88],[8,-1,-350,1],[8,1,389,1.035]]){
      const age=t-start;
      if(age<0||age>2.32)continue;
      const hit=start===8;
      const u=age/(hit?1.63:1.30);
      g.save();g.translate(origin,0);g.scale(side,1);
      if(!front&&u<1){
        for(let j=0;j<2;j++){
          const q=clamp((age-j*.105)/(hit?1.44:1.08));
          if(q<.001||q>=1)continue;
          const rise=1-(1-clamp(q*3.7))**3;
          const height=rise*(1-ease(.36,1,q));
          const h=(hit?676:447)*force*height*(j?.54:1);
          const w=(hit?709:803)*(j?.82:1)*(.50+.70*rise);
          g.save();g.globalAlpha=(j?.75:.95)*pulse(0,.065,.44,.97,q);
          g.translate(-190+248*q,15);
          g.transform(1,0,j?-.51:-.12,1,0,0);
          g.drawImage(a.surge,-w*.15,-h,w,h);g.restore();
        }
      }
      if(front&&u<.93){
        const f=u/.93,w=366+f*552;
        const h=(hit?195:136)*pulse(0,.12,.19,.92,f)*(1-.45*f);
        g.save();g.globalAlpha=.88*(1-f);g.translate(-69+f*405,15+f*34);
        g.drawImage(a.surge,-97,-h,w,h);g.restore();
      }
      g.globalCompositeOperation='lighter';
      const n=front?84:153;
      for(let i=0;i<n;i++){
        const seed=i+(side===1?278:18)+(front?783:0);
        const s=age-rand(seed+23)**2*.148;
        if(s<=0)continue;
        const vx=rand(seed+52)*(front?1020:884)-(front?289:147);
        const vy=(front?190:460)+rand(seed+67)*(front?643:1482)*force;
        const grav=2450,x=s*vx,y=s*(s*.5*grav-vy);
        if(y>0)continue;
        const size=(front?5:3.7)*rand(179+seed)**2+1.3;
        const c=i%8===0?gold:i%3?foam:'#16bcfa';
        g.globalAlpha=.85*clamp(-y/51);
        const dt=.005+size*.00073;
        stroke(g,[[x,y],[x+vx*dt,y+(grav*s-vy)*dt]],c,size);
        if(i%10===0)halo(g,[x,y],size*3,size*3,c,.5);
      }
      if(front){
        const f=clamp(age/1.37),scale=1-(1-f)**2,glow=beat(age,.05,.10);
        for(let n=0;n<6;n++){
          const w=61+(1040-97*n)*scale;
          g.globalAlpha=clamp(1-f)*(.83-.081*n);
          oval(g,0,0,w,w*(.142+n*.005),n===2?gold:cyan,n===0?6:2,n%2?.13:2,n%2?3:5.9,.006*n);
        }
        g.globalAlpha=1;
        halo(g,[13,-3],391,77,'#24d8ff',glow);
        halo(g,[0,-3],270,14,pearl,glow);
      }
      g.restore();
    }
  }
  function reflect(g,a,cam,t){
    if(cam.y>=H||cam.y<535)return;
    const pool=a.reflection??=a.make(800,149),q=pool.getContext('2d');
    const y=Math.round(cam.y),d=g.canvas.height/H;
    q.clearRect(0,0,800,149);
    q.drawImage(g.canvas,0,(y-295)*d,g.canvas.width,295*d,0,0,800,149);
    g.save();g.translate(0,y);g.scale(1,-1);g.globalAlpha=.46;
    for(let k=0;k<H-y;k+=4){
      const dx=sin(k*.32+t*TAU)*(.13*k+1)+cos(k*.61-t*TAU*2)*k*.09;
      g.drawImage(pool,0,145-k*.82,800,3.7,dx,-k-4,1600,4.2);
    }
    g.restore();
  }
  function shimmer(g,cam,p){
    const t=p.t;
    g.save();g.globalCompositeOperation='lighter';
    for(let i=0;i<161;i++){
      const v=rand(i+912),x=rand(i)*W+sin(t*PI+14*i)*16;
      const y=cam.y-50+v*(H-cam.y+52)+sin(i+t*PI)*5;
      const k=rand(i+600);
      g.globalAlpha=.11+.31*sin(t*PI*.5+i)**2;
      fill(g,i%6?'#63d9ef':'#ffb92d',x,y,5+k**2*78,.66+k*1.72);
    }
    halo(g,[cam.x,cam.y+47],96,40,'#fe731a',p.glow*.43);
    g.restore();
  }
  function render(g,a,time,opts={}){
    const p=T.sample(time),r=T.solve(p),{t}=p;
    const clean=opts.clean||opts.alpha,cam=camera(t,clean);
    g.clearRect(0,0,g.canvas.width,g.canvas.height);g.save();
    g.scale(g.canvas.width/W,g.canvas.height/H);
    if(!clean)sky(g,a,p,cam);
    else if(!opts.alpha){
      fill(g,grad(g,0,H,['#203756','#496883']));
      for(let i=0;i<28;i++){
        fill(g,'#a6ced113',i*64-32,0,1,H);fill(g,'#a6ced113',0,i*64+10,W,1);
      }
      fill(g,'#0b213975',0,cam.y,W,H-cam.y);fill(g,'#b4f2ff88',0,cam.y,W,1.5);
    }
    function local(fn){
      g.save();g.translate(cam.x,cam.y);g.scale(cam.z,cam.z);fn();g.restore();
    }
    local(()=>{
      if(!clean){gate(g,p,r);rising(g,p,r);surge(g,a,p,false);pool(g,p,r)}
      T.actor(g,a,p,r,clean?null:chestLight);
      if(!clean){arcs(g,p,r);armLight(g,p,r)}
    });
    if(!clean){
      reflect(g,a,cam,t);shimmer(g,cam,p);
      local(()=>surge(g,a,p,true));
      const haloMask=g.createRadialGradient(800,407,230,800,407,946);
      haloMask.addColorStop(0,'#07133000');haloMask.addColorStop(1,'#000518ae');
      fill(g,haloMask);
      g.globalAlpha=.23*(1-ease(1.35,2.06,t)+ease(10,12,t));fill(g,'#00142c');
      const flare=.107*beat(t,3.937,.07)+.30*beat(t,8.024,.06)+.077*beat(t,2.071,.07);
      g.globalAlpha=flare;fill(g,'#cbfaff');g.globalAlpha=1;
    }
    if(opts.bones)local(()=>T.bones(g,p,r));
    g.restore();return {p,r,cam};
  }
  Object.assign(T,{render,camera});
})(globalThis.Flux);
