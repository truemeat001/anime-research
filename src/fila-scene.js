// 弦光 / FILAMENT. One continuous world action photographed from a short
// sequence of cameras. Every effect is sampled from time, never accumulated.
(function(F){
  'use strict';
  const {Fila:S,curve,dir,dist,rot,move,add,sub,lerp,ease,clamp,beat,pulse,stroke,poly,halo,circle,mod,rad}=F;
  const {min,max,abs,exp,cos,sin,hypot,sqrt,PI}=Math,TAU=PI*2;
  const W=1600,H=900,ice='#5fffee',light='#eeffff',ember='#ff421e',gold='#ffce77';
  const rand=k=>mod(sin(k*93.133+155.62)*41271.632,1);
  const vec=(a,L)=>[cos(a)*L,sin(a)*L];
  const mix=S.union;
  function fill(g,c,x=0,y=0,w=W,h=H){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function gradient(g,y1,y2,colors){
    const c=g.createLinearGradient(0,y1,0,y2);
    colors.forEach((t,i)=>c.addColorStop(i/(colors.length-1),t));return c;
  }
  function star(g,q,size,color,angle=0,aspect=1){
    if(size<.15)return;
    g.save();g.translate(...q);g.rotate(angle);g.scale(size*aspect,size);
    poly(g,[[-.86,0],[-.126,-.11],[0,-1],[.126,-.11],[.86,0],[.126,.11],[0,1],[-.126,.11]],color);
    g.restore();
  }
  function arc(g,q,rx,ry,angle,from,to,c,w){
    if(rx<=0||ry<=0)return;
    g.beginPath();g.ellipse(q[0],q[1],rx,ry,angle,from,to);
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function line(g,pts,width,col){
    const a=[],b=[];
    for(let i=0;i<pts.length;i++){
      const t=i/(pts.length-1),d=sub(pts[min(i+1,pts.length-1)],pts[max(i-1,0)]);
      const l=max(.0001,hypot(...d)),s=(typeof width==='number'?width*sin(PI*t)**.67:width(t))/l;
      const v=[-d[1]*s,d[0]*s];a.push(add(pts[i],v));b.push(sub(pts[i],v));
    }
    poly(g,a.concat(b.reverse()),col);
  }
  function chain(n,fn){return Array.from({length:n},(_,i)=>fn(i/(n-1),i))}
  // Optical cuts are timed to changes of action or point of view. Lens
  // position, magnification and roll, sometimes relative to the actor's gaze.
  const shots=[
    {at:0,eye:true,k:[[0,47,9,5.06,-3],[29,44,12,4.83,-2.3],[56,55,29,3.72,.4],[75,69,51,3.16,1.9]]},
    {at:75,k:[[75,795,434,1.01,0],[107,776,426,1.06,-1.2],[122,763,417,1.13,-1.85],
      [136,654,444,1.43,-3],[144,638,445,1.70,-2],[147,638,445,1.70,-2],
      [161,691,441,1.18,.9],[179,749,426,1.02,.6],[200,726,428,1.13,1.8],
      [219,579,486,1.37,3],[241,539,500,1.48,2.6]]},
    {at:241,k:[[241,440,512,1.65,-4.3],[260,614,490,1.54,-4.4],[280,767,476,1.43,-3],
      [300,925,485,1.32,-1.3],[304,927,482,1.31,-.9]]},
    {at:304,k:[[304,1003,456,2.25,4.1],[307,1066,442,2.37,3],[310,1066,442,2.37,3],
      [321,1040,445,1.51,1],[340,1040,447,1.30,-2],[358,1031,362,1.22,-3],
      [378,1075,310,1.35,-3.8],[394,1078,341,1.62,-6],[397,1078,341,1.62,-6],
      [407,1070,346,1.35,-2.1],[427,1045,333,1.30,.8],[439,940,304,1.12,2],
      [451,766,320,1.08,3.1],[469,653,417,1.14,1],[485,566,515,1.58,-1.3],
      [495,495,536,1.63,-1.1],[518,449,479,1.61,-1],[532,439,436,1.61,0]]},
    {at:532,eye:true,k:[[532,49,29,3.65,1],[557,34,12,5.5,-3.9],[573,33,10,5.65,-4.5],[597,54,31,3.66,-2]]},
    {at:597,k:[[597,711,465,1.12,-1],[616,724,459,1.064,.89],[618,720,455,1.06,1]]},
    {at:618,k:[[618,527,489,1.54,3],[631,695,392,1.41,4.4],[655,905,277,1.25,3.25],
      [670,960,265,1.21,2.85],[671,961,265,1.21,2.85]]},
    {at:671,eye:true,k:[[671,57,36,3.11,-6],[693,32,15,4.82,-8.1],[708,25,14,5.14,-8.1],[716,26,12,5.2,-8]]},
    {at:716,k:[[716,1032,320,1.44,4.6],[720,1058,335,1.66,4.5],[725,1058,335,1.66,4.5],
      [736,1037,352,1.05,1.5],[749,994,375,.974,.2],[769,978,414,1.043,0],
      [792,934,477,1.243,-.7],[806,942,481,1.23,-.35],[843,934,425,1.17,0]]},
    {at:843,k:[[843,985,394,2.26,-1.8],[875,1007,359,2.86,-1.3],[900,996,338,2.88,-.8],
      [930,929,363,1.64,-.3],[954,822,424,1.07,0],[960,819,424,1.063,0]]}
  ];
  function lens(r){
    const f=r.f,shot=shots.findLast(s=>s.at<=f+.00001);
    let [x,y,z,angle]=curve(shot.k,f);
    if(shot.eye){x+=r.world.eye[0];y+=r.world.eye[1]}
    for(const [at,amplitude,axis] of [[144,11,.08],[216,6,-.08],[307,16,.18],[394,19,-.54],[427,13,-.12],[485,9,1.52],[622,7,1.55],[720,27,-.18],[792,12,1.61]]){
      const t=(f-at)/60;if(t<0||t>.68)continue;
      const l=amplitude*exp(-9*t),amount=sin(64*t)*l;
      x+=cos(axis)*amount/z;y+=sin(axis)*amount/z;angle+=amount*.036;
    }
    return {x,y,z,angle,close:!!shot.eye,at:shot.at};
  }
  const imagePoint=(cam,p)=>add([800,450],rot([cam.z*(p[0]-cam.x),cam.z*(p[1]-cam.y)],cam.angle));
  function world(g,cam){g.translate(800,450);g.rotate(cam.angle*rad);g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y)}
  function shadow(g,q,w,h,al){
    g.save();g.globalAlpha*=al;halo(g,q,w,h,'#1b0e29',.92);halo(g,q,w*.54,h*.70,'#100b22',.68);g.restore();
  }
  function background(g,a,r,b,cam){
    const {f,t}=r,twilight=pulse(396,429,481,546,f)*.3+pulse(541,621,723,788,f)*.69;
    const ray=pulse(701,717,726,749,f),held=beat(f,145,7)+beat(f,307,6)+beat(f,395,7)+beat(f,427,8);
    const night=clamp(twilight+.19*held+.2*ray);
    // Keep the distant sky almost fixed in the frame. The platform and
    // contact shadows turn faster with the camera.
    g.save();g.translate(800,450);g.rotate(cam.angle*rad);
    const z=cam.z,horizon=min((688-cam.y)*z,615);
    const s=max(1.18+.2*(z-1),(horizon+607)/690,(575-horizon)/209);
    const w=W*s,h=H*s,x=clamp((800-cam.x)*.39*s,889-w/2,w/2-889)-w/2;
    const top=horizon-h*718/941;
    const blur=ease(1.075,2.98,z);
    g.fillStyle='#0c2354';g.fillRect(-1200,-920,2400,1840);
    g.drawImage(a.station,x,top,w,h);
    if(blur>.0001){
      if(!a.soft){
        a.soft=a.make(660,371);
        const q=a.soft.getContext('2d');q.imageSmoothingQuality='high';
        q.filter='blur(3.4px)';q.drawImage(a.station,-2,-2,664,375);
      }
      g.globalAlpha=.87*blur;g.drawImage(a.soft,x,top,w,h);g.globalAlpha=1;
    }
    const sun=[x+1139/1672*w,top+608/941*h];
    // Reflected light on the tiles and the light in the air are independent.
    fill(g,gradient(g,-454,513,['#08123825','#260d330e','#18163622','#130d32ac']),-1100,-710,2200,1420);
    g.globalAlpha=.12+night*.92;
    fill(g,gradient(g,-566,586,['#020825','#0d1246','#2e1547','#080f2e']),-1100,-780,2200,1560);
    g.globalAlpha=1;
    g.globalCompositeOperation='lighter';
    halo(g,sun,530*s,270*s,'#ff8229',.24*(1-night));
    halo(g,sun,895*s,22*s,'#ffba56',.42*(1-night));
    for(let i=0;i<5;i++){
      const dx=mod(i*493+220*t,2350)-1210;
      halo(g,[dx,horizon-152+38*sin(i+t)],410,82,'#ff9993',.063*(1-night));
    }
    for(let i=0;i<61;i++){
      const u=mod(rand(i)+.31*t,1),k=rand(21+i);
      const p=[-1140+u*2260,horizon-110-rand(31+i)*917+sin(2*t+i)*37];
      g.globalAlpha=sin(PI*u)*(.33+.4*k);
      circle(g,p,.65+k*1.1,i%5?gold:light);
      if(blur>.1&&i%2===0){g.globalAlpha*=.43*blur;halo(g,p,12+k*17,12+k*17,'#ff8844',.6)}
    }
    if(night>.03){
      for(let j=0;j<116;j++){
        const p=[rand(420+j)*2130-1040,-652+rand(48+j)*1110-8*t];
        g.globalAlpha=night*(.33+.63*sin(t*1.73+j*.35)**2);
        if(j%9===0)star(g,p,2+rand(j+296)*6,light,.36);
        else circle(g,p,.45+rand(j+907)*1.9,j%4?ice:gold);
      }
    }
    g.restore();
    if(horizon<530){
      g.save();world(g,cam);
      const air=max(0,min(...r.legs.map(q=>S.floor-q.sole)));
      const fade=1-ease(65,407,air);
      shadow(g,[r.hip[0],S.floor-1],217+air*.32,24+air*.031,.74*fade);
      if(!r.roll||r.roll===-360)for(let i=0;i<2;i++){
        const leg=r.legs[i],q=[leg.ankle[0]+14,S.floor-8*i];
        shadow(g,q,78,10,1-ease(6,105,S.floor-leg.sole));
      }
      shadow(g,[b.core[0],S.floor-10],307,26,.42*b.alpha);
      g.restore();
    }
  }
  // The same pair of strands materializes around the hands, stretches into
  // ribbons, and forms a ring of folded diamonds on interception.
  function silk(g,pts,power,hue=false,weight=1){
    if(power<.004)return;
    g.save();g.globalCompositeOperation='lighter';
    const tones=hue?['#b90a2c','#ff211e','#ffb347','#ffffc0']:['#0360af','#02ecf9','#9cfff0','#ecffff'];
    for(const [i,w] of [29,8.3,2.9,1.24].entries()){
      g.globalAlpha=power*[.34,.54,.81,.97][i];
      line(g,pts,w*weight,tones[i]);
    }
    g.restore();
  }
  function lattice(g,r,center,s,tilt,shear,k){
    const {t}=r;
    g.save();g.translate(...center);g.rotate(tilt);g.scale(shear,1);
    g.globalCompositeOperation='lighter';g.globalAlpha=k;
    halo(g,[0,0],s*1.6,s*1.6,'#0cbccd',.46);
    for(let j=0;j<3;j++){
      const start=t*(j===1?1.43:-.69)+.55*j;
      const radius=s*(1+.068*j);
      g.globalAlpha=k*(j===1?.8:.66);
      arc(g,[0,0],radius,radius,0,0,TAU,j===1?gold:ice,j===0?3.2:1.52);
      const nodes=[];
      for(let i=0;i<8;i++){
        const angle=start+i*TAU/8,v=vec(angle,radius);
        nodes.push(v);
        if(j===2){
          g.save();g.translate(...v);g.rotate(angle);
          poly(g,[[13,0],[0,4],[-17,0],[0,-4]],i%2?gold:ice);
          halo(g,[0,0],23,20,ice,.58);g.restore();
        }else if(j===1){
          for(let h=1;h<6;h++){
            const a=angle+h*.13;
            stroke(g,[vec(a,radius+3),vec(a,radius+(h===3?10:5))],light,1.35);
          }
        }
        arc(g,[0,0],radius-8,radius-8,0,angle+.14,angle+.54,ice,j===0?3.3:1.12);
      }
      if(j<2){
        g.globalAlpha=k*.47;
        for(const offset of [0,1])stroke(g,nodes.filter((_,i)=>i%2===offset),j?gold:ice,1.93,true);
      }
    }
    g.restore();
  }
  function feathers(g,r,b){
    const f=r.f;
    const power=pulse(111,136,146,167,f)+pulse(175,193,204,230,f)+pulse(398,421,430,461,f);
    if(power<.001)return;
    g.save();g.globalCompositeOperation='lighter';
    halo(g,b.core,343,278,'#c60633',.58*power);
    for(let n=0;n<51;n++){
      const u=mod(rand(n+847)+r.t*(.66+.69*rand(n+344)),1);
      const x=b.core[0]+u*643,y=b.core[1]-78+u*134+(rand(n+360)-.5)*(243+220*u);
      g.globalAlpha=power*(1-u);
      const size=2+rand(n+19)*4;
      poly(g,[[x,y],[x+size*4,y-size],[x+size*11,y-3*size],[x+size,y-2*size]],n%3?ember:gold);
    }
    g.restore();
    if(f>=113&&f<165){
      const edge=chain(28,u=>{
        const q=S.raven.pose(max(110,r.t*60-u*11)/60);
        return add(q.beak,[4+202*u,-78*u]);
      });
      silk(g,edge,power*.94,true,1.13);
    }
  }
  function scarlet(g,r){
    const f=r.f,go=pulse(184,197,218,233,f);
    if(go<.002)return;
    const [bx,by]=S.raven.pose(198/60).beak;
    const age=clamp((f-198)/34),x=lerp(bx,-172,age**1.13),y=lerp(by,452,age)+16*sin(age*PI);
    if(f<207){
      const k=pulse(184,198,199,207,f);
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha=k;
      halo(g,[bx,by],267,59,'#ff2919',.83);halo(g,[bx,by],296,3.6,gold,.87);
      star(g,[bx,by],35,light,-.32);g.restore();
    }
    if(f<198)return;
    const s=ease(198,203,f);
    g.save();g.translate(x,y);g.scale(s,s);g.rotate(-.107);
    const edge=chain(32,u=>[u*u*605,8+36*sin(4.7*u)-u*54]);
    g.globalAlpha=.93*go;line(g,edge,34,'#551234');
    g.globalCompositeOperation='lighter';
    halo(g,[50,0],357,88,'#be1028',.64);
    for(let j=0;j<6;j++){
      const plume=chain(41,u=>[u*756,24+6*sin(j+9*u+f*.2)-72*u+(j-3)*u*17]);
      silk(g,plume,go*(j===2?.9:.51),true,j===2?1.26:.37);
    }
    // A hot leading crescent crosses the old head height, just over the duck.
    const lead=chain(38,u=>[121*(u*2-1)**2,224*(u-.54)]);
    silk(g,lead,go,true,1.39);
    for(let j=0;j<94;j++){
      const u=rand(j+311),off=mod(u*964+f*14,974);
      const h=rand(j+840)*119-62-.085*off,d=14+rand(411+j)**2*91;
      g.globalAlpha=go*(1-off/980);
      poly(g,[[off,h],[off+d,h-d*.18],[off+4,h+2+rand(j)*2]],j%4?ember:gold);
    }
    g.restore();
  }
  const repel=S.state(S.event.repel/S.fps).world.hands[1];
  // The counterwave and the burst have one shared destination. The artist
  // can retime the far glove without leaving the two effects a frame apart.
  function counter(f){
    return curve([[414,1241,358],[420,1207,331],[427,...repel],
      [430,986,257],[437,805,283],[451,438,363],[462,172,392]],f);
  }
  function bound(g,r){
    const f=r.f;
    if(f>=121&&f<=176){
      const k=pulse(121,141,147,176,f),s=132*(.22+.78*ease(121,144,f))*(1+.49*ease(147,165,f));
      const center=f<=147?r.brace:[623+(f-147)*4.1,471-2*(f-147)];
      g.save();g.translate(...center);g.rotate(.23);g.scale(.4,1);
      g.beginPath();g.ellipse(0,0,s,s,0,0,TAU);g.globalAlpha=k*.76;
      g.fillStyle=gradient(g,-s,s,['#174d84','#163864','#006571']);g.fill();g.restore();
      lattice(g,r,center,s,.23,.40,k*.73);
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha=k;
      halo(g,r.world.hands[0],97,89,'#0ad9f1',.61);
      for(let i=0;i<3;i++){
        const q=r.world.rings[i%2];
        const to=move(center,[14,(i-1)*s],13);
        const pts=chain(23,u=>add(mix(q,to,u),[32*sin(u*PI),sin(u*PI)*(-26+i*27)]));
        silk(g,pts,.64*k,false,.28);
      }
      g.restore();
    }
    if(f>414&&f<462){
      const z=clamp((f-426)/34),k=pulse(414,428,435,462,f);
      const q=counter(f);
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha=k;
      halo(g,q,225,222,'#ff1835',k*.56);
      for(let j=0;j<5;j++){
        const a=chain(41,u=>[q[0]+(u-.5)**2*(646+212*z)+j*18,q[1]+(u-.5)*(401+625*z)]);
        silk(g,a,k*(1-j*.13),true,j===0?1.9:.61);
      }
      for(let j=0;j<57;j++){
        const a=rand(j+404)*1.9-1,y=a*(130+402*z),x=q[0]+rand(j+72)*429+a*a*99;
        const length=87+207*rand(j+7);
        g.globalAlpha=k*(1-j/58);
        poly(g,[[x,q[1]+y],[x+length,q[1]+.91*y-5],[x+length*.29,q[1]+y-1]],j%3?ember:gold);
      }
      g.restore();
    }
  }
  const sweeps=[
    // Base time, attack, release, end, emitter, sample period and thickness.
    [230,249,279,302,0,10,.7],[292,306,314,334,0,13,1.2],[340,355,375,388,1,14,.62],
    [375,393,401,428,2,18,1.76],[425,433,460,490,0,12,.82],
    [597,620,669,702,0,17,1.05],[609,623,661,684,1,14,.78],[698,717,728,765,0,24,2.27]
  ];
  function motion(g,r){
    const {f}=r;
    for(const [a,b,c,d,emitter,span,gain] of sweeps){
      const k=pulse(a,b,c,d,f);
      if(k<.004)continue;
      const pts=chain(25,u=>{
        const q=S.state(max(0,f-u*span)/60).world;
        return add(emitter===2?q.toe:q.rings[emitter],[-u*u*(f>596?240:73),6*sin(u*PI*2)]);
      });
      const len=clamp(dist(pts[0],pts.at(-1))/180);
      silk(g,pts,k,false,gain*len);
      for(let h=0;h<4;h++){
        const edge=pts.map(([x,y],i)=>{
          const u=i/24,q=sin(u*PI);
          return [x+q*sin(7*u-h)*11,y+q*(24*cos(8*u+2*h+f*.12)+13*(h-2))*gain];
        });
        silk(g,edge,k*.76,h===1,.18*gain);
      }
    }
  }
  // Ground response. Feet lift droplets from the recent contact positions,
  // then each droplet continues independently under gravity.
  const steps=[[144,0,.79],[151,1,.61],[214,0,.49],[247,0,.51],[268,1,.62],[289,0,.63],
    [307,1,.81],[347,0,1],[485,0,1.2],[487,1,1.08],[494,0,.64],[622,0,1.44],
    [792,0,1.06],[793,1,1.27],[801,1,.56],[857,1,.22]];
  function ground(g,r,front){
    const {f}=r;
    for(const [at,side,scale] of steps){
      const t=(f-at)/60;
      if(t<0||t>.94)continue;
      const q=S.state(at/60),foot=q.legs[side],x=foot.ankle[0]+14;
      g.save();g.translate(x,S.floor-8*side);g.globalCompositeOperation='lighter';
      const k=exp(-4*t)*min(1,scale);
      if(!front){
        g.globalAlpha=k;halo(g,[0,0],326,38,'#ff924d',.77);
        for(let j=0;j<3;j++){
          const w=(35+(1-exp(-6*t))*235*scale)*(1-.19*j);
          arc(g,[0,0],w,w*.086,0,j-.48,4.7+j,j%2?ice:light,2.36);
        }
      }
      for(let i=0;i<(front?23:44);i++){
        const seed=i+at*12+(front?917:0);
        const vx=(rand(seed+44)-.57)*831,vy=-(77+397*rand(seed+60))*scale*(front?.57:1);
        const y=t*(vy+531*t),x=t*vx*scale+67*(rand(seed)-.52);
        if(y>=0)continue;
        const s=.28+3.41*rand(seed+9)**3;
        g.globalAlpha=.95*ease(0,16,-y)*(1-t);
        stroke(g,[[x,y],[x+vx*.012,y+(vy+1062*t)*.012]],i%6?light:gold,s);
        if(i%9===1)halo(g,[x,y],s*5,s*5,ice,.39);
      }
      g.restore();
    }
  }
  // In the charge the loose threads sketch the shape which later returns
  // as a real paper bird. The two folds open with a short phase offset.
  function constellation(g,position,z,power,phase){
    g.save();g.translate(...position);g.scale(z,z);
    const tip=sin(phase)*8,mid=[0,1],tail=[39,-18],neck=[-24,-19],beak=[-42,-16];
    const paths=[
      [[-11,-3],[16+tip,-37],[12,0],mid],
      [beak,neck,[-18,-17],[-4,3],[-9,7],neck,beak],
      [[-13,-2],mid,[21,1],tail,[16,15],[-8,11]],
      [[-8,3],[-10,10],[16,15],[26,20],mid],
      [[-8,3],mid,[9+tip*.48,-23],[15,1]]
    ];
    g.globalCompositeOperation='lighter';
    halo(g,mid,65,56,'#118ae3',power*.43);
    paths.forEach((pts,j)=>{
      g.globalAlpha=power*(j===4?.52:.21);
      poly(g,pts,j===3?gold:ice);
      g.globalAlpha=power*.95;
      stroke(g,pts,j%2?light:ice,.85,true);
    });
    for(const q of [neck,mid,tail,paths[0][1]]){
      halo(g,q,6,7,ice,power*.68);star(g,q,2.2,light,.18);
    }
    g.restore();
  }
  function wake(g,r,cam){
    const f=r.f,k=pulse(672,696,715,731,f);
    if(!k)return;
    const center=add(r.world.rings[1],[0,-48]);
    if(cam.close){
      g.save();g.globalCompositeOperation='lighter';
      halo(g,r.world.hands[1],81,71,'#0aa5c6',.48*k);g.restore();
      return;
    }
    // A diamond of inward rushing rays closes around the two fighters.
    const origin=[1095,330],span=320+abs(f-720)*20;
    g.save();g.globalCompositeOperation='lighter';
    for(let j=0;j<24;j++){
      const a=TAU*j/24,radius=span+150*rand(j+43);

      const trail=chain(24,u=>add(origin,vec(a+.19*(1-u)+u*u*.37,radius*(.61+u*1.05))));
      g.globalAlpha=k*(.15+.24*rand(j+16));
      line(g,trail,.93+4*rand(86+j)**2,j%4?ice:gold);
    }
    g.restore();
  }
  function threading(g,r,front){
    const f=r.f,t=r.t,k=pulse(509,565,711,745,f);
    if(!k)return;
    const held=pulse(533,556,587,608,f);
    const [near,far]=r.world.hands;
    if(held>.001){
      const span=sub(far,near),gap=dist(near,far);
      const motif=add(far,[-6,-44-4*sin(t*6)]);
      if(!front){
        lattice(g,r,motif,50*held,.06,.91,held*.198);
        constellation(g,motif,.90,held,t*9);
      }
      for(let j=0;j<5;j++){
        const v=(j-2)*7;
        const pts=chain(29,u=>{
          const p=mix(near,motif,u),h=sin(PI*u)*(v*1.70+sin(12.1*t+6*u+j)*3.6+14);
          return [p[0]+h*span[1]/gap,p[1]-h*span[0]/gap];
        });
        if((j===1)!==front)continue;
        silk(g,pts,held*(j===1?.81:.51),false,j===1?.16:.081);
        g.save();g.globalCompositeOperation='lighter';g.globalAlpha=held;
        const q=pts[1+(mod(t*1.92+.20*j,1)*26|0)];
        star(g,q,4,j?light:gold,.24);halo(g,q,9,9,ice,.67);g.restore();
      }
    }
    const rise=pulse(569,627,712,736,f);
    if(rise<.001)return;
    const focus=mix(r.hip,r.world.neck,.72);
    if(!front){
      const big=156+215*pulse(583,619,707,733,f);
      lattice(g,r,focus,big,-.316,.93,rise*.73);
    }
    // Two sloping bands exchange depth at their crossings. The camera-facing
    // arcs stay below the line of sight, even during the close-up.
    for(let index=0;index<3;index++){
      if(front&&index===1)continue;
      const size=(191+84*index)*(1+.08*cos(4*t+index));
      const strand=(u,d)=>{
        const a=(front?0:PI)+u*PI,v=cos(a)*size;
        return [focus[0]+v,focus[1]+(front?86:52)+sin(a)*(93+index*32)
          -.263*v+17*sin(3*a+t*6+index)+d];
      };
      const pts=chain(65,u=>strand(u,0));
      silk(g,pts,rise*(front?.58:.77),false,front?.25:.59);
      g.save();g.globalCompositeOperation='lighter';
      g.globalAlpha=rise*.89;
      for(let j=0;j<15;j++){
        const u=mod(j/15+t*(.53+index*.115),1),v=strand(u,8*sin(t*9+j));
        star(g,v,1.1+5.8*rand(j+18*index),j%3?light:gold,.38);
      }
      g.restore();
    }
  }
  const hits=[
    // Frame, world-space point of contact, directional axis, radius, hue.
    [144,[623,471],-.18,1,true],[307,[1060,458],-.14,1.02,false],
    [394,[1240,293],-.52,1.29,false],[427,repel,2.92,.71,true],
    [720,[1095,330],-.18,1.67,false]
  ];
  function burst(g,r,front){
    for(const [frame,pin,axis,scale,warm] of hits){
      const t=(r.f-frame)/60;
      if(t<0||t>1.06)continue;
      const flare=exp(-26*t),hot=exp(-9.1*t),attack=.37+.63*ease(0,.0166,t);
      g.save();g.translate(...pin);g.rotate(axis);g.scale(scale,scale);
      g.globalCompositeOperation='lighter';
      const fiery=warm?'#ff5627':'#15d2ff';
      if(!front){
        const radius=54+327*(1-exp(-t*7));
        halo(g,[0,0],415,374,fiery,hot*(frame===144?.28:.65));
        g.globalAlpha=hot;
        for(let m=0;m<5;m++){
          const h=radius*(1+m*.06);
          arc(g,[0,0],h*.503,h,.1*sin(m),m*.63+t*3,m*.63+1.0+t*3,m%2?ice:gold,m%2?1.6:6);
        }
      }else{
        g.globalAlpha=attack*flare*.86;
        halo(g,[0,0],116,101,fiery,.78);halo(g,[0,0],42,36,light,.82);
        halo(g,[0,0],299,3.2,'#ffcb75',.94);halo(g,[0,0],185,11,fiery,.58);
        star(g,[0,0],68,light,.26,1.14);star(g,[0,0],39,gold,-.63);
      }
      for(let i=0;i<(front?39:78);i++){
        const j=i+frame+(front?600:0);
        const z=rand(96+j);
        const theta=(i%5===0?TAU:3.05)*(rand(j)-.5);
        const speed=207+1230*rand(j+141),v=vec(theta,speed);
        const life=.216+.795*rand(j+123);
        const pos=add(vec(theta,(front?21:11)+z*43),[v[0]*t,v[1]*t+376*t*t]);
        const len=min(319,17+speed*(front?.096:.144))*(hot+.03);
        g.globalAlpha=clamp(1-t/life)*(.51+.49*z)*(front?.71*attack:frame===144?.45:1);
        if(t>=life)continue;
        const col=i%4===0?gold:i%2?light:fiery;
        if(i%3){
          const a=add(pos,vec(theta,len)),b=add(pos,vec(theta+PI*.5,1.3+3*z));
          poly(g,[pos,a,b],col);
          if(i%6===2)halo(g,a,13,13,col,.65);
        }else{
          g.save();g.translate(...pos);g.rotate(i+t*(i%2?-7:9));
          const d=3+rand(j+80)*7;
          poly(g,[[0,-d],[d*.37,0],[0,d*1.3],[-d*.26,0]],col);
          halo(g,[0,0],d*2,d*2,col,.51);g.restore();
        }
      }
      g.restore();
    }
  }
  function backFX(g,a,r,b,cam){
    const f=r.f;
    if(!cam.close)ground(g,r,false);
    feathers(g,r,b);
    if(f>=667&&f<=715&&cam.close){
      g.save();g.globalAlpha=.55;halo(g,r.world.eye,201,162,'#221138');g.restore();
    }
    threading(g,r,false);wake(g,r,cam);
    burst(g,r,false);
    if(f<190)bound(g,r);
  }
  function middleFX(g,a,r,b,cam){
    scarlet(g,r);if(r.f>=190)bound(g,r);motion(g,r);
    const charge=pulse(535,593,694,750,r.f);
    if(charge){
      g.save();g.globalCompositeOperation='lighter';
      for(const v of r.world.rings)halo(g,v,53,53,'#21e5ee',charge*.83);
      g.restore();
    }
  }
  function frontFX(g,a,r,b,cam){
    const {f,t}=r;
    if(!cam.close)ground(g,r,true);
    threading(g,r,true);
    const strength=.21+.62*(pulse(117,139,147,175,f)+pulse(239,298,309,333,f)+pulse(516,556,735,804,f));
    g.save();g.globalCompositeOperation='lighter';
    for(const [j,v] of r.world.rings.entries()){
      const q=(1-.34*j)*strength;
      halo(g,v,21,22,'#00cff1',q);halo(g,v,42,1.3,'#2dfde2',q*.93);
      g.globalAlpha=q;star(g,[v[0]+6.4,v[1]-.6],3+4*sin(t*5+j)**2,light,.1);
    }
    const glare=beat(f,61,5)+beat(f,562,8)+beat(f,696,7);
    if(glare>.006){
      const q=r.world.eye;g.globalAlpha=glare*.59;
      halo(g,q,46,1.3,'#ff7132',.89);halo(g,q,7.7,7.8,'#ff7126',.82);
      star(g,q,2.6,light,.26);
    }
    g.restore();
    burst(g,r,true);
  }
  function finish(g,r,b,cam){
    const {f,t}=r;
    const rush=pulse(130,142,145,157,f)+pulse(234,251,293,312,f)+pulse(349,357,369,377,f)
      +pulse(419,431,447,468,f)+pulse(607,622,646,670,f)+pulse(685,709,716,736,f);
    g.save();
    g.globalCompositeOperation='lighter';
    if(rush>.001){
      const slope=cam.at===618?-.68:cam.at===671?-.32:.06;
      g.save();g.translate(800,450);g.rotate(slope);
      for(let j=0;j<100;j++){
        const h=(j%2?1:-1)*(83+579*rand(49+j));
        const x=1146-2487*mod(rand(840+j)+t*(1.03+rand(724+j)*2),1);
        const l=59+521*rand(j+70),w=.48+rand(44+j)**4*5.89;
        g.globalAlpha=rush*ease(93,389,abs(h))*(.09+rand(j+184)*.5);
        poly(g,[[x,h],[x+l*.29,h-w],[x+l,h-2.7],[x+l*.46,h+.32*w]],j%6?ice:gold);
      }
      g.restore();
    }
    for(const [at,pin,axis,amp,warm] of hits){
      const age=(f-at)/60;
      if(age<0||age>.35)continue;
      const q=imagePoint(cam,pin),k=exp(-10.2*age);
      for(let j=0;j<73;j++){
        const a=j*2.399963,l=166+rand(j)*533+age*2319;
        g.globalAlpha=k*.37*amp*rand(j+183);
        const w=j%5?.003:.015;
        poly(g,[add(q,vec(a,l)),add(q,vec(a-w,1720)),add(q,vec(a+w,1700))],warm?'#ff6937':ice);
      }
    }
    g.globalAlpha=1;
    for(let j=0;j<16;j++){
      const u=mod(rand(j+167)+t*.22,1),s=10+23*rand(j+602);
      const v=[-150+u*1924,693+179*sin(j+4*u+.43*t)];
      const al=(.07+.16*rand(j+171))*sin(PI*u);
      halo(g,v,s*2.31,s*2.31,gold,al);
      g.globalAlpha=.48*al;circle(g,v,.78*s,gold);g.globalAlpha=1;
    }
    g.restore();
    const shade=g.createRadialGradient(805,437,278,805,437,1008);
    shade.addColorStop(0,'#0a0b2500');shade.addColorStop(.61,'#10092931');shade.addColorStop(1,'#0c092daf');
    fill(g,shade);
    fill(g,gradient(g,0,900,['#19133442','#0c174100','#02032700','#0a0c2540']));
    // The last cut holds her gaze before cutting back to the empty horizon.
    const out=ease(949,960,f);
    if(out){g.globalAlpha=out;fill(g,'#0b0e26')}
  }
  function courier(g,a,r){
    const f=r.f;
    if(f<802)return;
    const hand=r.arms[1],lift=pulse(836,877,896,918,f);
    const q=move(hand.wrist,[28,-7],hand.angle);
    const pos=curve([[802,1560,155],[832,1324,214],[855,1141,360],[875,1104,392],
      [902,1127,337],[927,1215,205],[960,1433,64]],f);
    const angle=lerp(7+11*sin(f*.115),-6,lift),scale=lerp(.098,.145,lift);
    const pin=sub(q,rot([-107*scale,91*scale],angle));
    const phase=lerp(.68+.86*sin(.284*f),.68,lift);
    const P=mix(pos,pin,lift);
    g.save();g.globalCompositeOperation='lighter';halo(g,P,72,62,'#ff942b',.27);g.restore();
    S.raven.drawPaper(g,a.raven,{pos:P,angle,scale,a:sin(phase),b:cos(phase),alpha:ease(802,830,f)},false);
  }
  function render(g,a,time,opts={}){
    const r=S.state(time),b=S.raven.pose(r.t),focus=opts.alpha||opts.focus,clean=opts.clean||focus;
    const cam=focus?{x:r.hip[0],y:r.hip[1]-8,z:1.23,angle:0}:clean?{x:800,y:412,z:.885,angle:0}:lens(r);
    g.save();g.clearRect(0,0,g.canvas.width,g.canvas.height);g.scale(g.canvas.width/W,g.canvas.height/H);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';g.lineJoin='round';g.lineCap='round';
    if(clean&&!opts.alpha){
      fill(g,gradient(g,0,H,['#2a3458','#49668a','#334364']));
      g.save();world(g,cam);
      const x=focus?r.hip[0]:800;
      for(let i=-12;i<=12;i++){
        stroke(g,[[x+i*80,-550],[x+i*80,1500]],'#b0e1f423',1);
        stroke(g,[[x-1100,S.floor+i*80],[x+1100,S.floor+i*80]],i?'#b0e1f423':'#b0e1f488',1.3);
      }
      fill(g,'#0a112a54',-500,S.floor,2700,900);g.restore();
    }
    if(!clean)background(g,a,r,b,cam);
    g.save();world(g,cam);
    if(!clean)backFX(g,a,r,b,cam);
    if(!focus)S.raven.draw(g,a,b,opts);
    if(!clean)middleFX(g,a,r,b,cam);
    S.actor(g,a,r,opts);
    if(!clean){frontFX(g,a,r,b,cam);courier(g,a,r)}
    g.restore();
    if(!clean)finish(g,r,b,cam);
    g.restore();
    return {r,b,cam};
  }
  Object.assign(S,{render,lens,imagePoint,counter,hits});
})(globalThis.Flux);
