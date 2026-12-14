(function(F){
  'use strict';
  const {Q,clamp,lerp,mod,curve,stroke,poly,halo,circle,beat,pulse}=F;
  const {min,max,cos,sin,PI,floor,round}=Math,TAU=2*PI;
  const W=1600,H=900,rand=n=>mod(sin(n*189.614+42.721)*7783.49,1);
  const travel=Q.travel(Q.duration)[0];
  const xy=q=>q.slice(0,2);
  function fill(g,c,x=0,y=0,w=W,h=H){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function grad(g,y,z,colors){
    const v=g.createLinearGradient(0,y,0,z);
    colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v;
  }
  function camera(p,studio){
    if(studio)return {x:800,y:778,z:.935-.183*p.air};
    const {t,air}=p;
    const [x,y,z]=curve([
      [0,724,738,.975],[.8,712,726,.955],[1.26,565,684,.89],
      [1.77,679,732,.983],[2.56,808,768,1.065],[3.12,828,765,1.074],
      [3.70,554,680,.827],[4.12,630,889,.946],[4.48,775,958,.966],
      [4.94,923,899,.973],[5.39,961,774,1.045],[5.62,1013,729,1.113],
      [6.15,880,742,1.056],[6.8,741,757,1.004],[7.2,724,738,.975]
    ],t);
    const shake=beat(t,1.415,.069)*5+beat(t,5.505,.118)*11;
    return {x:x+shake*sin(124*t),y:y+shake*cos(97*t),z};
  }
  function sky(g,bg,p,cam){
    const phase=p.t/Q.duration*TAU;
    const wide=1760+64*(cam.z-1);
    g.drawImage(bg,-100+48*cos(phase),-23+18*p.air+5*sin(phase),wide,wide*(bg.height/bg.width));
    fill(g,grad(g,0,H,['#08102812','#16063648','#11093286','#000518ef']));
    g.save();g.globalCompositeOperation='lighter';
    for(let j=0;j<27;j++){
      const x=mod(1790*rand(j)+p.t*248.6111*(j%2?1:-1),1790)-95;
      const y=370+152*rand(j+32)+p.air*48;
      halo(g,[x,y],38+rand(53+j)*76,1.6,j%3?'#13dfff':'#ff7738',.48);
      circle(g,[x,y],1.1,'#afffff');
    }
    g.restore();
  }
  function plane(g,p,cam){
    const {x,y,z}=cam;
    const horizon=y-Q.level*z;
    const back=y-167*z;
    // Rail and edge beacons on the far edge. Lines on the deck below use the
    // same projective transform and accumulated displacement as the feet.
    fill(g,grad(g,back-25,back+4,['#121d3960','#070d23']),0,back-25,W,28);
    fill(g,'#176290',0,back-26,W,3);fill(g,'#40deff',0,back-24,W,1.6);
    const moving=p.d/travel;
    for(let i=-1;i<8;i++){
      const bx=(i-mod(moving*16,1))*280;
      fill(g,'#08122a',bx,back-33,22,35);fill(g,'#83ecfe',bx+1,back-34,20,4);
      fill(g,'#fd5071',bx+42,back-13,93,3);halo(g,[bx+87,back-13],83,12,'#ff2963',.55);
    }
    fill(g,grad(g,back,back+370,['#0d2341','#162845','#213866','#0b1637','#060c21']),0,back,W,500);
    g.save();g.beginPath();g.rect(0,back,W,H-back);g.clip();
    // Cross-section of the plane at a screen Y. The two coordinates are
    // lateral (U) and distance along the lane (V).
    const C=cos(Q.yaw),S=sin(Q.yaw);
    function at(type,q,Y){
      const k=(Y-horizon)/(Q.level*z),depth=Q.lens*(1-1/k);
      const h=type==='U'?(q+depth*S)/C:(q-depth*C)/S;
      return [x+h*z*k,Y];
    }
    function band(type,a,b,color){
      poly(g,[at(type,a,back),at(type,b,back),at(type,b,930),at(type,a,930)],color);
    }
    const period=travel/28;
    for(let i=-6;i<=7;i++){
      const u=i*310+155;
      band('U',u-3,u+3,'#070c23');band('U',u+3,u+4.5,'#428da7');
    }
    for(let i=-8;i<=8;i++){
      const v=i*period-mod(p.d,period);
      band('V',v-3,v+3,'#020f27');band('V',v+3,v+6,'#377c9d');
      band('V',v-55,v-52,'#254a697c');
      for(const side of [-1,1]){
        const u=side*327;
        const point=(a,b)=>{
          const q=Q.project([a,0,b]);return [x+q[0]*z,y+q[1]*z];
        };
        const color=side<0?'#f84e52':'#34e8fd';
        const panel=(u1,u2,v1,v2,c)=>poly(g,[point(u1,v1),point(u2,v1),point(u2,v2),point(u1,v2)],c);
        panel(u-46,u+46,v,v+period,'#061228');
        panel(u-33,u+33,v+12,v+period-12,'#172842');
        panel(u-18,u-4,v+30,v+period-48,color);
        panel(u-16,u-12,v+36,v+period-76,'#fff9cf');
        const a=point(u,v+period*.5);
        halo(g,a,125,27,color,.28);
        for(let j=0;j<4;j++)panel(u+10,u+25,v+50+j*19,v+60+j*19,'#779abb');
      }
    }
    for(let k of [-1,1]){
      const c=k===1?'#52eaff':'#ff4865';
      band('U',k*458,k*458+27,'#04122e');
      band('U',k*458+3,k*458+9,c);
      band('U',k*458+14,k*458+16,c);
    }
    // Short reflected streaks in the wet surface.
    g.globalCompositeOperation='lighter';
    for(let i=0;i<140;i++){
      const X=mod(rand(82+i)*1810-p.d/travel*1810*(i%3+1),1810)-105;
      const Y=back+rand(39+i)*330;
      fill(g,i%4?'#36afff23':'#ff4d992a',X,Y,3+rand(235+i)**2*111,.5+rand(693+i)*2);
    }
    halo(g,[915,back+7],780,94,'#0c80bd',.3);
    g.restore();
  }
  function shadow(g,r,p,mats){
    halo(g,[0,0],223-p.air*52,36,'#020517',.82-.45*p.air);
    for(const l of r.legs){
      const k=clamp(1-l.clear/110);
      halo(g,xy(l.floor),92,20,'#010417',k);
      halo(g,xy(l.floor),83,5,'#03091f',k);
      halo(g,[l.lamp[0],l.floor[1]+4],50,9,'#24eefc',k*.52);
      if(k>0){
        g.save();g.globalAlpha=.21*k;
        const [box,a,s]=Q.parts['foot'+l.i];
        g.translate(l.ankle[0],l.floor[1]+(l.floor[1]-l.ankle[1])*.50);
        g.scale(s*l.scale,-s*l.scale*.50);g.rotate(l.a*F.rad);
        g.drawImage(mats['foot'+l.i][1],box[0]-a[0],box[1]-a[1]);g.restore();
      }
    }
  }
  function wind(g,p){
    g.save();g.globalCompositeOperation='lighter';
    for(let j=0;j<103;j++){
      const k=rand(43+j),r=mod(rand(j+59)+p.t/Q.duration*(2+j%6),1);
      const a=rand(j+67)*TAU;
      const x=674+cos(a)*(182+1140*r*r),y=421+sin(a)*(167+660*r*r);
      const len=2+k*114*r*p.wind*p.wind;
      g.globalAlpha=clamp(4*r*(1-r)*(.18+p.wind*.51));
      stroke(g,[[x,y],[x+len*cos(a),y+len*.62*sin(a)]],j%4?'#48c9ff':'#f56b69',1+k*1.8);
    }
    g.restore();
  }
  // Orbital trails describe the hang time at the apex.
  function corona(g,p){
    const k=pulse(3.79,4.23,4.91,5.36,p.t),a=p.t*2.8;
    if(k<.003)return;
    g.save();g.translate(7,-p.h-44);g.globalCompositeOperation='lighter';
    halo(g,[0,0],526,460,'#2c8bff',k*.5);
    for(let n=0;n<3;n++){
      const radius=[308,331,346][n]*lerp(.64,1,k);
      const c=['#23efff','#ff473d','#73adff'][n];
      for(let j=0;j<3;j++){
        const start=a*(n===1?1:-1)+j*TAU/3;
        for(let i=0;i<21;i++){
          const ang=start+i*.073, zoom=(i+1)/21;
          const pt=v=>[cos(v)*radius,sin(v)*radius];
          g.globalAlpha=zoom*.89*k;
          stroke(g,[pt(ang),pt(ang+.076)],c,zoom*(n===0?7:2.7));
          if(n===0)stroke(g,[pt(ang),pt(ang+.076)],'#f4ffff',zoom*2.1);
        }
        halo(g,[cos(start+1.53)*radius,sin(start+1.53)*radius],34,32,c,k*.81);
      }
    }
    for(let i=0;i<72;i++){
      const angle=a*1.25+rand(i)*TAU, radius=(312+rand(i+4)*115)*k;
      const x=radius*cos(angle),y=radius*sin(angle);
      g.globalAlpha=k*(.2+rand(i+61)*.8);
      stroke(g,[[x,y],[x-7*sin(angle),y+7*cos(angle)]],i%3?'#8efffb':'#ff9a5a',1+3*rand(i+83));
    }
    g.restore();
  }
  function trail(g,p,r,mats){
    const boost=pulse(1.24,1.47,1.59,1.91,p.t)+pulse(3.62,3.89,3.97,4.2,p.t);
    if(p.wind<.001 && boost<.001)return;
    const count=15,history=[];
    for(let i=0;i<=count;i++){
      const last=Q.sample(p.t-i*(.009+.009*p.air));
      const q=i===0?r:Q.solve(last);
      const dz=last.d-p.d;
      const x=dz*.53,y=dz*.144;
      if(i>0&&i%5===0&&boost>.02){
        g.save();g.translate(x,y);g.scale(1-i*.006,1-i*.006);g.globalAlpha=boost*.23*(1-i*.037);
        Q.actor(g,mats,last,q,{tint:i===10?3:2,light:false});g.restore();
      }
      history.push([q.eyes[0],q.legs[0].lamp,q.legs[1].lamp,q.arms[0].tip,q.arms[1].tip,q.scarves[0].at(-1)].map(v=>[v[0]+x,v[1]+y]));
    }
    g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
    for(let j=0;j<6;j++){
      const col=j>=3?'#ff522b':'#13faff';
      const power=j<3?.41*p.wind+.44*p.air+boost*.4:j===5?p.wind*.42:.93*p.air;
      if(power<.01)continue;
      for(let i=count;i>0;i--){
        const a=history[i][j],b=history[i-1][j],s=1-(i-1)/count;
        g.globalAlpha=s*power*.17;stroke(g,[a,b],col,16*s);
        g.globalAlpha=min(1,s*power);stroke(g,[a,b],col,5*s);
        if(power>.45)stroke(g,[a,b],'#fffccb',1.6*s);
      }
    }
    g.restore();
  }
  function impact(g,p,r){
    g.save();g.globalCompositeOperation='lighter';
    for(let event of [1.38,1.5,1.8,2.1,2.4,2.7,3,3.3,3.6,3.81,5.4,5.57]){
      const age=p.t-event, big=event===5.4||event===3.81||event===1.38;
      if(age<0||age>(big?.55:.241))continue;
      const past=Q.sample(event),feet=Q.solve(past).legs;
      const land=feet[0].clear<feet[1].clear?feet[0]:feet[1];
      const [u,,v]=land.source[2],base=Q.project([u,0,v+past.d-p.d]);
      const q=age/(big?.55:.241);
      g.globalAlpha=1-q;
      halo(g,xy(base),big?285:119,big?47:19,'#16b3ff',.92);
      for(let k=0;k<2;k++){
        const r=22+(1-(1-q)**2)*(big?484:105)*(k?.75:1);
        g.beginPath();g.ellipse(base[0],base[1],r,r*.157,0,0,TAU);
        g.strokeStyle=k?'#ff773e':'#31ecff';g.lineWidth=(big?6:3)*(1-q);g.stroke();
      }
      for(let j=0;j<(big?81:13);j++){
        const v=rand(j+29),d=rand(j+32)*2-1;
        const x=base[0]+d*q*(big?867:248);
        const y=base[1]-4*q*(1-q)*v*v*(big?180:46)+sin(j)*q*43;
        stroke(g,[[x,y],[x-21*d,y+8*(1-2*q)]],j%3?'#37eeff':'#ff8856',1+3.5*v);
      }
    }
    g.restore();
  }
  function render(g,a,t,opts={}){
    const p=Q.sample(t),r=Q.solve(p),cam=camera(p,opts.studio);
    g.save();g.scale(g.canvas.width/W,g.canvas.height/H);
    if(opts.studio){
      fill(g,grad(g,0,H,['#111f32','#273952']));
      for(let i=0;i<32;i++){
        fill(g,'#91beff17',i*64-32,0,1,H);fill(g,'#91beff17',0,i*64+10,W,1);
      }
      fill(g,'#89cfe343',0,cam.y,W,1.6);
    }else{
      sky(g,a.bg,p,cam);plane(g,p,cam);wind(g,p);
    }
    g.save();g.translate(cam.x,cam.y);g.scale(cam.z,cam.z);
    if(!opts.studio){shadow(g,r,p,a.mats);corona(g,p);trail(g,p,r,a.mats)}
    else for(const l of r.legs)halo(g,xy(l.floor),77,11,'#071322',.7);
    Q.actor(g,a.mats,p,r,{bones:opts.bones,light:!opts.studio});
    if(!opts.studio)impact(g,p,r);
    g.restore();
    if(!opts.studio){
      const shade=g.createRadialGradient(800,430,375,800,430,946);
      shade.addColorStop(0,'#06042900');shade.addColorStop(1,'#030322ac');fill(g,shade);
      g.globalAlpha=.12*(beat(p.t,5.45,.069)+beat(p.t,1.42,.047));fill(g,'#bdfeff');
    }
    g.restore();return {p,r,cam};
  }
  Object.assign(Q,{camera,render});
})(globalThis.Flux);
