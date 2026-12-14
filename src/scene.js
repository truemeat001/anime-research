(function(F){
  'use strict';
  const {PI,sin,cos,max,min,abs,round,ceil,floor}=Math, TAU=2*PI;
  const {solve,sample,drawActor,skeleton,rad,lerp,sub,add,clamp,mod,stroke,poly,halo,circle,beat,pulse,ease}=F;
  const W=1600,H=900;
  const rand=i=>mod(sin(i*924.27+517.32)*13257.212,1);
  const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function gradient(g,y1,y2,cols) {
    let f=g.createLinearGradient(0,y1,0,y2);
    cols.forEach((c,i)=>f.addColorStop(i/(cols.length-1),c));return f;
  }
  function frame(p,clean){
    const {id,t,air,boost,slide}=p, show=id==='show', custom=id==='custom';
    const impact=clean?0:show?beat(t,1.45,.09)+beat(t,5.47,.14)+beat(t,7.54,.13)+beat(t,10.49,.16):id==='flip'?beat(t,5.47,.14):0;
    const z=clean?1-.215*air:show?1.018-.084*p.wind+.094*beat(t,1.16,.35)+.15*beat(t,2.98,.49)-.035*air+.135*beat(t,4.6,.23)+.085*beat(t,5.52,.20)+.135*beat(t,7.4,.22)+.03*boost+.1*slide+.064*beat(t,11.2,.39):1-.087*p.wind-.03*air;
    const y=clean?770:755+impact*10*sin(83*t)+(custom?143:192)*air-56*boost-14*slide;
    const x=clean?800:800+impact*8*cos(t*77)-80*p.wind+66*boost+35*air;
    return {x,y,z,impact};
  }
  function backdrop(g,p,sky,cam) {
    const travel=p.local/p.c.seconds;
    const sway=cos(travel*TAU), ph=sin(travel*TAU);
    const skyW=1740+28*p.air;
    g.drawImage(sky,-69+44*sway-19*p.air,-56+35*p.air+9*ph,skyW,skyW*sky.height/sky.width);
    rect(g,0,0,W,H,gradient(g,0,900,['#030a2945','#00145421','#063e7338','#030e3280']));
    // A row of landing beacons and distant trains in parallax.
    g.save();g.globalCompositeOperation='lighter';
    for(let i=0;i<42;i++){
      const x=rand(i+5)*1720-50+44*sway,y=480+rand(60+i)*220+30*p.air+8*ph;
      const blink=.35+.27*sin(i+travel*TAU*round(p.c.seconds*1.4));
      halo(g,[x,y],14,10,i%4?'#0c7de7':'#fb2946',blink);
      circle(g,[x,y],1.6,i%4?'#68fbff':'#ff7183');
    }
    for(let i=0;i<5;i++){
      const x=mod(rand(i+300)*2020-travel*2020*(1+floor(p.c.seconds/7))*(i%2?1:-1),2020)-200;
      const y=350+rand(431+i)*220+18*p.air;
      halo(g,[x,y],93,2,i%2?'#06eaff':'#fc5c3c',.53);
      circle(g,[x,y],1.2,'#e3faff');
    }
    halo(g,[752,540],550,410,'#209bd7',.26);
    g.restore();
  }
  // Lock periodic detail to integral travel, including when a short clip loops.
  function period(p,w,depth=1) {
    const d=p.c.distance*depth;
    return d?d/max(1,round(d/w)):w;
  }
  function viaduct(g,p) {
    const extent=1700, panel=period(p,427,.55), k=p.d*.55;
    rect(g,-extent,-82,2*extent,88,gradient(g,-82,0,['#123557','#091835','#09162f']));
    rect(g,-extent,-85,2*extent,6,'#80ebff');
    rect(g,-extent,-80,2*extent,3,'#009dcb');
    for(let x=-extent-mod(k-extent+200,panel);x<extent;x+=panel){
      g.save();g.translate(x,-84);
      poly(g,[[0,0],[16,-27],[39,-27],[57,0]],'#0c2544');
      poly(g,[[15,-25],[34,-25],[45,-6],[5,-6]],'#04152e');
      rect(g,10,-29,28,5,'#f34c48');
      halo(g,[22,-27],45,12,'#ff233a',.67);rect(g,15,-28,18,2,'#ffe7a9');
      poly(g,[[15,7],[panel-35,7],[panel-11,40],[37,40]],'#0c213d');
      stroke(g,[[20,5],[44,39],[panel-80,39]],'#276194',2);
      for(let i=0;i<5;i++)rect(g,65+i*11,17,6,14,'#061328');
      for(let i=0;i<3;i++){
        const a=panel-101+i*21;
        poly(g,[[a,12],[a+12,12],[a+23,23],[a+12,34],[a,34],[a+11,23]],'#1988ae');
      }
      rect(g,panel*.4,9,panel*.23,3,'#2c769c');g.restore();
    }
    // A low rail, luminous broken strip and skewed support posts.
    const w=period(p,773,.82);
    for(let yy of [-152,-120]){
      rect(g,-extent,yy,extent*2,6,'#07192f');
      rect(g,-extent,yy-1,extent*2,1.5,'#44bff3');
    }
    for(let x=-extent-mod(p.d*.82-extent,w);x<extent;x+=w){
      poly(g,[[x,-161],[x+25,-161],[x+71,-70],[x+42,-70]],'#071831');
      stroke(g,[[x,-160],[x+45,-69]],'#3974ab',4);
      rect(g,x+98,-150,178,2,'#13edff');rect(g,x+232,-151,36,4,'#d0ffff');
    }
    rect(g,-extent,-44,extent*2,10,'#001326');
    rect(g,-extent,-43,extent*2,2,'#26b1d0');
  }
  function track(g,p) {
    const w=period(p,572);
    rect(g,-1800,-34,3600,450,gradient(g,-34,245,['#142d50','#155487','#0c2c56','#061432','#020920']));
    rect(g,-1800,-35,3600,5,'#021127');
    rect(g,-1800,-31,3600,2,'#19e7ff');
    rect(g,-1800,-23,3600,13,'#0c2341');
    for(let x=-1800-mod(p.d-1800,w);x<1800;x+=w){
      g.save();g.translate(x,0);
      poly(g,[[0,-29],[8,-29],[161,290],[140,290]],'#030f25');
      stroke(g,[[9,-29],[165,290]],'#2178a4',2);
      rect(g,47,-27,w*.65,6,'#0ba9c7');rect(g,48,-26,w*.48,3,'#a9ffff');
      rect(g,w*.77,-27,w*.11,5,'#fb4529');
      halo(g,[w*.82,-23],100,11,'#ff3617',.69);
      halo(g,[w*.36,-25],190,21,'#03dcff',.43);
      // Reflections broken up by horizontal ripples.
      for(let i=0;i<43;i++){
        const a=rand(i+15)*83, v=rand(i+162), u=rand(i+13);
        const red=i%3===1;
        rect(g,(red?w*.825:w*.35)+(u-.5)*(red?65:190)-a*.5,-22+v*126,
          a+15,rand(i+311)*3+.35,red?'#ff633534':'#26d6ff44');
      }
      for(let i=0;i<20;i++){
        const y=7+rand(i+97)*176;
        rect(g,w*rand(i+27),y,rand(i)*112+3,1+i%3,i%2?'#87d5f12e':'#010f2790');
      }
      rect(g,0,56,w+1,7,'#061531');rect(g,0,62,w+1,1,'#1ea1cf');
      rect(g,0,110,w+1,3,'#020f25');
      poly(g,[[93,72],[w-60,72],[w-47,85],[101,85]],'#123969');
      poly(g,[[103,73],[w-104,73],[w-98,78],[105,78]],'#368ec7');
      for(let j=0;j<6;j++){
        const x=w-152+j*11;
        poly(g,[[x,119],[x+5,119],[x+15,134],[x+10,134]],'#fe652d');
      }
      rect(g,154,119,w*.33,4,'#f45335');
      halo(g,[w*.48,120],110,18,'#fa4717',.28);
      g.restore();
    }
    rect(g,-1800,153,3600,10,'#061227');rect(g,-1800,155,3600,2,'#1674a3');
    rect(g,-1800,177,3600,350,'#030a1e');
  }
  function actorShadow(g,p,r,assets){
    const lift=clamp(min(...r.legs.map(l=>l.clearance))/310);
    halo(g,[p.x+12,5],245-60*lift,23-8*lift,'#000517',.86-lift*.6);
    for(let l of r.legs){
      const opacity=1-clamp(l.clearance/135);
      if(opacity){
        halo(g,[l.ankle[0]+12,3],98,9,'#00010e',opacity);
        halo(g,[l.light[0],6],38,6,'#1cffff',opacity*.64);
      }
    }
    if(lift<.2){
      g.save();g.beginPath();g.rect(-650,1,1300,108);g.clip();g.scale(1,-.46);
      g.globalAlpha=.19*(1-lift*5);
      for(const l of r.legs){
        F.link(g,assets.mats,'shin',1,l.knee,l.ankle);
        F.attach(g,assets.mats,'shoe',0,l.ankle,l.shoe);
      }
      g.restore();
    }
  }
  function speedlines(g,p) {
    const power=p.wind*.26+p.boost*.63;
    const travel=p.local/p.c.seconds;
    g.save();g.globalCompositeOperation='lighter';
    for(let i=0;i<74;i++){
      let u=rand(i+171), depth=rand(i+322);
      const cy=round(p.c.seconds*(.3+.8*depth));
      const x=mod(u*2300-travel*2300*cy,2300)-380;
      const y=rand(i+531)*880, h=depth*2+.4, w=(1+power*power*(40+depth*380));
      g.globalAlpha=(.12+power*.55)*(.25+.75*rand(i+701));
      poly(g,[[x,y],[x+w,y-.5*h],[x+w*1.1,y],[x+w,y+.5*h]],i%4?'#6cdcff':'#ff6039');
    }
    g.restore();
  }
  function effects(p) {
    const {t,id}=p, show=id==='show';
    const launch=show?pulse(1.24,1.49,1.59,1.91,t):0;
    const leap=(show||id==='flip')?pulse(3.8,4.08,5.25,5.55,t):0;
    const land=(show||id==='flip')?beat(t,5.49,.125):0;
    const charge=show?beat(t,1.28,.085)+beat(t,7.44,.12):id==='dash'?beat(t,7.44,.1):0;
    return {launch,leap,land,charge};
  }
  // History is reconstructed with the same solver. It does not depend on previous RAFs.
  function trails(g,p,r,assets,fx) {
    const {boost,wind,slide,id,local}=p, {leap,launch}=fx;
    const k=max(launch,boost);
    if(k>.02){
      for(let j=3;j>0;j--){
        const prev=sample(id,local-j*.046);
        const rig=solve(prev);
        g.save();g.translate(prev.d-p.d,0);g.globalAlpha=(4-j)*.095*k;
        drawActor(g,assets.mats,rig,prev,{tint:j%2?2:3});g.restore();
      }
    }
    if(wind<.001 && !leap && !slide) return;
    const history=[];
    const n=11+round(leap*15);
    const delay=leap*.012+.008;
    for(let j=0;j<=n;j++){
      const prev=sample(id,local-j*delay), b=j?solve(prev):r;
      let dx=prev.d-p.d;
      if(prev.local>local)dx-=p.c.distance;
      history.push([b.eye,b.legs[0].light,b.legs[1].light,b.scarves[0].at(-1)].map(q=>[q[0]+dx*(1-.67*leap),q[1]]));
    }
    g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
    for(let m=0;m<4;m++){
      const color=['#00eaff','#08eaff','#039cff','#ff310e'][m];
      const intensity=m===3?.18*wind+.55*boost+.33*leap:.36*wind+.52*leap+.48*boost+.22*slide;
      for(let j=n;j>0;j--){
        const s=(1-(j-1)/n), width=(m===0?2.3:4)+6*k+4*leap;
        const line=[history[j][m],history[j-1][m]];
        g.globalAlpha=clamp(s*intensity*.21);stroke(g,line,color,width*s*3.3);
        g.globalAlpha=clamp(s*intensity);stroke(g,line,color,width*s);
        if(intensity>.43)stroke(g,line,'#fff5cd',width*s*.32);
      }
    }
    g.restore();
  }
  function waves(g,p,fx) {
    const {boost,t}=p, {launch,charge,leap}=fx;
    const pow=max(boost,launch,charge);
    g.save();g.globalCompositeOperation='lighter';
    if(pow>.01){
      g.save();g.translate(p.x,-p.h);g.rotate(-.18);
      for(let j=0;j<3;j++){
        const k=mod(t*3+j/3,1), rx=36+82*k, ry=117+264*k;
        g.globalAlpha=clamp(pow*(1-k)*.86);
        g.beginPath();g.ellipse(-18-k*505,0,rx,ry,0,0,TAU);
        g.strokeStyle='#49f4ff';g.lineWidth=4*(1-k)+.5;g.stroke();
      }
      g.restore();
      halo(g,[p.x-111,-p.h],481,245,'#0074ff',pow*.85);
      for(let j=0;j<19;j++){
        const a=mod(rand(23+j)+t*2.5,1), y=-p.h+sin(j*2.85+t*4)*191;
        const x=p.x+170-1000*a;
        g.globalAlpha=pow*(1-a)*.8;
        poly(g,[[x,y-2],[x-45,y-4-j%5],[x-260-j*23,y+16],[x-44,y+1]],j%4?'#16c5ff':'#ff5729');
      }
    }
    if(leap>.02) {
      g.globalAlpha=leap*.82;g.translate(p.x,-p.h);
      const f=pulse(4.09,4.45,4.81,5.12,t);
      for(let i=0;i<3;i++){
        const a=p.roll*rad+i*TAU/3, radius=283+36*i;
        g.beginPath();g.arc(0,0,radius,a-1.8,a);
        g.lineWidth=1+f*2;g.strokeStyle=i?'#11ffff':'#ff6022';g.globalAlpha=.58*leap*f;g.stroke();
        for(let j=0;j<13;j++){
          const v=a-j*.13, h=radius+rand(j+34)*47;
          g.globalAlpha=f*(1-j/13);circle(g,[h*cos(v),h*sin(v)],j%3+1,i?'#99ffff':'#ff9552');
        }
      }
    }
    g.restore();
  }
  function spray(g,p,r,fx) {
    const {slide,boost,t,local,id}=p;
    g.save();g.globalCompositeOperation='lighter';
    const power=max(slide,boost,fx.land,fx.launch);
    // Deterministic ballistic droplets from touchdown events in world space.
    const hits={show:[1.5,1.8,2.1,2.4,2.7,3,3.3,3.6,5.4,5.7,6,6.3,6.6,6.9,7.2,8.7,9,9.3,9.6,9.9,10.2],
      flip:[3.3,3.6,5.4],run:[1.5,1.8,2.1,2.4,2.7,3],dash:[6.6,6.9,7.2,8.7],custom:[],idle:[]}[id];
    for(let hit of hits){
      let dt=t-hit;
      if(dt<0 && id!=='show')dt+=p.c.seconds;
      if(dt<0||dt>.33)continue;
      const q=sample(id,local-dt);
      const x0=q.x+85+q.d-p.d-(q.local>local+.00001?p.c.distance:0);
      const heavy=hit===5.4||id==='custom';
      for(let j=0;j<(heavy?56:15);j++){
        const v=rand(j+71)*(heavy?1290:680), x=x0+(rand(j+41)-.58)*dt*1640;
        const y=dt*(3230*dt-v);
        if(y>0)continue;
        g.globalAlpha=clamp(1-dt*3.1);
        stroke(g,[[x,y],[x-dt*31,y+(v-6460*dt)*.009]],j%3?'#30eaff':'#e9fdff',.8+rand(j+10)*2.4);
      }
      halo(g,[x0,0],70+dt*430,10+dt*80,'#14bcff',clamp(1-dt*6));
    }
    if(power>.02){
      const contact=r.legs.reduce((a,b)=>a.clearance<b.clearance?a:b);
      let base=contact.ankle[0]+46;
      for(let j=0;j<55;j++){
        const h=rand(j+414),a=mod(t*(3+rand(j+63)*2)+j/55,1);
        let x=base-a*(220+780*h), y=-5-4*a*(1-a)*(8+118*rand(43+j)**3);
        g.globalAlpha=power*(1-a);
        const c=j%3?'#ff6527':'#fff496';
        poly(g,[[x,y],[x+30*h,y+2],[x-86*h,y-1.6],[x,y-3.6*h]],c);
      }
      g.globalAlpha=power;
      halo(g,[base-39,0],162,22,'#ff6321',.96);halo(g,[base,0],79,7,'#fff388',.97);
    }
    g.restore();
  }
  function studio(g,cam) {
    rect(g,0,0,W,H,gradient(g,0,900,['#142031','#233044']));
    g.save();g.translate(cam.x,cam.y);
    for(let i=-14;i<=14;i++){
      const c=i%5===0?'#bde4ff1b':'#bde4ff0a';
      rect(g,i*64,-900,1,1800,c);rect(g,-900,i*64,1800,1,c);
    }
    rect(g,-800,0,1600,2,'#62d4dd98');
    for(let x=-780;x<=780;x+=20)rect(g,x,3,1,x%100?5:13,'#51b4d9');
    g.restore();
  }
  function render(g,assets,id,time,opts={}){
    const p=sample(id,time), r=solve(p), fx=effects(p), cam=frame(p,opts.clean);
    g.save();g.scale(g.canvas.width/W,g.canvas.height/H);
    if(opts.clean) studio(g,cam);
    else {
      backdrop(g,p,assets.sky,cam);
      g.save();g.translate(cam.x,cam.y);g.scale(cam.z,cam.z);
      viaduct(g,p);track(g,p);actorShadow(g,p,r,assets);g.restore();
      if(opts.fx!==false)speedlines(g,p);
    }
    g.save();g.translate(cam.x,cam.y);g.scale(cam.z,cam.z);
    const effectsOn=!opts.clean && opts.fx!==false;
    if(effectsOn){waves(g,p,fx);trails(g,p,r,assets,fx)}
    g.save();if(opts.bones)g.globalAlpha=.66;
    drawActor(g,assets.mats,r,p,{light:effectsOn});g.restore();
    if(effectsOn)spray(g,p,r,fx);
    if(opts.bones)skeleton(g,r,1.1/cam.z);
    g.restore();
    if(!opts.clean){
      const vig=g.createRadialGradient(800,449,392,800,449,928);
      vig.addColorStop(0,'#04052400');vig.addColorStop(1,'#02072290');
      rect(g,0,0,W,H,vig);
      if(effectsOn){
        g.globalAlpha=cam.impact*.085;rect(g,0,0,W,H,'#86edff');
      }
    }
    g.restore();
    return {p,r,cam};
  }
  Object.assign(F,{render,frame});
})(globalThis.Flux);
