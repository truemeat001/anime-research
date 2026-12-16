// Local water passes for TIDEMAKER. Positive y points below the waterline.
// Flow paths and ballistic flights use event time, so scrubbing and reverse
// playback never need an emitter history. Reflections are drawn between passes.
(function(F){
  'use strict';
  const {Tide:T,lerp,clamp,mod,ease,pulse,halo,circle}=F;
  const {sin,cos,PI,hypot,min,max,exp}=Math,TAU=PI*2;
  const pearl='#f1ffff',ice='#a3faff',blue='#09a6e3',deep='#092a61';
  const rand=i=>mod(sin(i*73.128+13.8)*18185.7961,1);
  const out=t=>1-(1-clamp(t))**3;
  // Feather the toe of the painted wave as it rolls through the surface.
  // Half-scale copies prefilter the fine foam before it reaches the camera.
  const paint=new WeakMap();
  function waves(a){
    if(!paint.has(a.surge)){
      const sheet=a.make(768,512),cap=a.make(768,512),g=cap.getContext('2d');
      sheet.getContext('2d').drawImage(a.surge,0,0,768,512);
      g.drawImage(sheet,0,0);
      const mask=g.createLinearGradient(0,512,0,272);
      mask.addColorStop(0,'#0000');mask.addColorStop(.72,'#000');mask.addColorStop(1,'#000');
      g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,768,512);
      paint.set(a.surge,{sheet,cap});
    }
    return paint.get(a.surge);
  }

  // Construct an oriented strip along a flow line. Width is in local
  // coordinates. All the paint strokes travel along the same normals.
  function stream(count,path,width){
    const points=[];
    for(let j=0;j<=count;j++)points.push(path(j/count));
    return points.map(([x,y],j)=>{
      const a=points[max(0,j-1)],b=points[min(count,j+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1];
      const scale=width(j/count)/max(.01,hypot(dx,dy));
      return [x,y,-dy*scale,dx*scale];
    });
  }
  function spot(flow,u,k){
    const f=clamp(u)*(flow.length-1),n=min(flow.length-2,Math.floor(f)),a=flow[n],b=flow[n+1];
    return [lerp(a[0]+k*a[2],b[0]+k*b[2],f-n),lerp(a[1]+k*a[3],b[1]+k*b[3],f-n)];
  }
  function stroke(g,flow,color,opacity,start,end,offset,radius){
    if(opacity<=.005||end<=start||start>=1||end<=0)return;
    const n=max(4,Math.ceil((flow.length-1)*(end-start)));
    g.beginPath();
    for(let i=0;i<=2*n+1;i++){
      const v=i<=n?i/n:(2*n+1-i)/n,u=lerp(start,end,v);
      const center=typeof offset==='function'?offset(u,v):offset;
      const w=radius*sin(PI*v),k=center+(i<=n?w:-w);
      const f=clamp(u)*(flow.length-1),j=min(flow.length-2,Math.floor(f)),a=flow[j],b=flow[j+1];
      const x=lerp(a[0]+k*a[2],b[0]+k*b[2],f-j);
      const y=lerp(a[1]+k*a[3],b[1]+k*b[3],f-j);
      if(!i)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.closePath();g.fillStyle=color;g.globalAlpha=opacity;g.fill();
  }

  // The tail is pulled back along the velocity vector and gets shorter
  // as a bead slows near the top of its arc.
  function drop(g,x,y,vx,vy,size,color,opacity){
    if(size<.3||opacity<.01)return;
    g.globalAlpha=opacity;
    if(size<2.1){
      g.strokeStyle=color;g.lineWidth=size*1.5;g.beginPath();
      g.moveTo(x,y);g.lineTo(x-vx*.004,y-vy*.004);g.stroke();return;
    }
    const norm=max(1,hypot(vx,vy)),dx=vx/norm,dy=vy/norm;
    const tail=min(size*4.7,size+norm*.008),nx=-dy*size,ny=dx*size;
    g.beginPath();g.moveTo(x-dx*tail,y-dy*tail);
    g.bezierCurveTo(x+nx*1.4,y+ny*1.4,x+nx+dx*size,y+ny+dy*size,x+dx*size,y+dy*size);
    g.bezierCurveTo(x-nx+dx*size,y-ny+dy*size,x-nx*1.4,y-ny*1.4,x-dx*tail,y-dy*tail);
    g.fillStyle=size>3.8&&color===pearl?'#41c8ed':color;g.fill();
    if(size>3.8)circle(g,[x+nx*.33,y+ny*.33],size*.41,pearl);
  }

  // Broken ellipses run in the pool's perspective. Roll the leading lip
  // through the reflection in front, leaving the rest behind the knuckles.
  function ripple(g,x,y,radius,depth,alpha,phase,front,foam){
    if(alpha<.015||radius<1)return;
    const count=foam?6:3,side=front?0:PI;
    for(let j=0;j<count;j++){
      const f=phase+1.3*j,r=radius*(1+.022*sin(f));
      const a=side+(j+.13+.12*sin(f+.73))*PI/count;
      const b=a+(.53+.19*cos(f))*PI/count;
      g.globalAlpha=alpha*(.71+.23*sin(f));
      g.strokeStyle=foam?(j%2?pearl:ice):'#65d8ff';
      g.lineWidth=foam?2.3+1.5*cos(f):1.35;
      g.beginPath();g.ellipse(x,y,r,depth,0,a,b);g.stroke();
      if(foam){
        g.globalAlpha=alpha*.58;g.lineWidth=1.1;g.strokeStyle=blue;
        g.beginPath();g.ellipse(x,y,r*.95,depth*.9,0,a-.14,b-.06);g.stroke();
      }
    }
  }
  function surface(g,p,r,front){
    const t=p.t,phase=t*TAU/12;
    if(!front){
      g.globalCompositeOperation='multiply';
      halo(g,[0,0],595,82,'#030e32',.97);
    }
    g.globalCompositeOperation='lighter';
    for(let i=0;i<4;i++){
      const hand=i<2,arm=r.arms[i%2],point=hand?arm.tip:r.feet[i-2];
      const wet=hand?arm.hold*(1-ease(0,34,arm.clear)):1;
      if(wet<.01)continue;
      const x=point[0],y=hand?(i?-8:2):point[1]+2;
      const strength=wet*(hand?.86:.53);
      for(let j=0;j<3;j++){
        const u=mod(.5*t+i*.23+j/3,1),rad=(hand?78:66)+132*u;
        ripple(g,x,y,rad,8+u*19,strength*sin(PI*u)**1.5,phase*5+i+j*3,front,false);
      }
      g.globalAlpha=1;
      halo(g,[x,y],hand?113:93,5,'#44defb',strength*(front?.42:.74));
    }
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }

  // A little water hangs on the first rising fist. Record the emission
  // positions from its own pose curve, then let go of the wrist entirely.
  const runoff=[];
  function lift(g,a,p,r){
    if(p.t<2.63||p.t>=3.89)return;
    if(!runoff.length){
      for(let j=0;j<13;j++){
        const time=2.63+.56*j/12,arm=T.solve(T.sample(time)).arms[0];
        runoff.push({time,x:arm.fist[0],h:arm.clear});
      }
    }
    g.save();
    const arm=r.arms[0],amount=pulse(2.63,2.82,2.90,3.09,p.t);
    if(amount>.01){
      const h=arm.clear*.95;
      g.globalAlpha=.88*amount;
      g.drawImage(waves(a).sheet,347,-h,1.29*(arm.fist[0]-322),h+5);
      ripple(g,394,1,112+415*(p.t-2.63),28,amount,8*p.t,true,true);
    }
    for(let i=0;i<52;i++){
      const q=runoff[i%13],age=p.t-q.time;
      if(age<=0)continue;
      const vx=268*rand(i+93)-127,vy=168+176*rand(i+41);
      const x=q.x+93*(rand(i+147)-.5)+age*vx,y=age*(1405*age-vy)-q.h;
      if(y>=0)continue;
      drop(g,x,y,vx,age*2810-vy,1.1+5.3*rand(i+27)**2,ice,
        .85*clamp(-y/19)*ease(0,.023,age)*(1-ease(3.72,3.88,p.t)));
    }
    g.restore();
  }

  // The tide streams curl out from the pool and turn inward at both fists.
  // A broad dark body carries thin changing slivers of caustic light.
  function gather(g,a,p,r,i,front){
    const t=p.t,k=pulse(5.49,6.2,7.49,7.9,t);
    if(k<.002)return;
    const side=i?-1:1,[fx,fy]=r.arms[i].fist,phase=(t-5.5)*6+.77*i;
    const height=-fy,unfurl=ease(65,650,height);
    // While a fist is low, grow the radius in proportion to the rise.
    // Spreading a full-size stream on a tight bend folds the inner edge.
    const grow=ease(175,630,height);
    const poolX=lerp(i?340:377,522+31*sin(phase*.59),ease(5.5,6.44,t));
    const root=lerp(side*fx-.18*height,poolX,grow);
    g.save();g.scale(side,1);
    for(let j=0;j<4;j++){
      const u=mod(t*.94+j*.25,1);
      ripple(g,root,0,335-264*u,56-39*u,k*.85*sin(PI*u),phase+3*j,front,j===2);
    }
    g.globalAlpha=1;g.globalCompositeOperation='lighter';
    halo(g,[root,0],227,25,'#0dcffa',k*.53);
    if(front){g.restore();return}
    const amount=k*ease(35,124,height);
    if(amount<.01){g.restore();return}
    const path=u=>{
      const arc=sin(PI*u),base=lerp(root,fx*side,u);
      const bend=lerp(.41*height,65+206*unfurl+22*sin(phase*.75-7*u)+27*sin(3.8*u+i),grow);
      return [base+arc*bend,-height*(u-.074*sin(TAU*u))];
    };
    const flow=stream(36,path,u=>amount*lerp(.133*height,25+64*sin(PI*u)**.75+10*sin(phase-12*u),grow)*sin(PI*u)**.29);
    halo(g,[fx*side,fy],152,142,'#2bcaff',.68*amount);
    g.globalCompositeOperation='source-over';
    const grad=g.createLinearGradient(0,0,0,fy);
    ['#0af2ff','#076dd2','#04add9','#106bca','#93feff'].forEach((c,j)=>grad.addColorStop(j/4,c));
    stroke(g,flow,deep,.48*amount,0,1,0,1.33);
    stroke(g,flow,grad,.85*amount,0,1,.08,1.05);
    stroke(g,flow,'#58e6ff',.46*amount,0,1,.32,.44);
    stroke(g,flow,'#05357e',.47*amount,.04,.98,u=>.2*sin(phase-8*u),.46);
    stroke(g,flow,'#71edfc',.55*amount,.04,.975,u=>.47*sin(phase-6*u)-.44,.15);
    for(let j=0;j<21;j++){
      const q=mod(t*(.53+rand(j)*.37)+rand(j+12),1),len=.055+.27*rand(j+30);
      const lane=rand(j+131)*1.94-.97;
      stroke(g,flow,[ice,blue,deep,pearl][j%4],amount*sin(PI*q)**.48,q-len,q,
        u=>lane+.16*sin(phase-10*u+j),.012+.10*rand(j+302)**2);
    }
    g.save();g.translate(root,11);g.rotate(-.165-.045*sin(phase));
    g.globalAlpha=amount*.95*unfurl;
    g.drawImage(waves(a).sheet,-36,-height*.43,height*.57,height*.43);g.restore();
    // A cap of painted white water rises into the grip.
    g.globalAlpha=amount*.95*unfurl;
    const [x,y]=spot(flow,.4,.83);
    g.save();g.translate(x,y);g.scale(-1,1);g.rotate(.025-.04*sin(phase));
    g.drawImage(waves(a).cap,-61,-height*.66,height*.66,height*.66);g.restore();
    g.globalCompositeOperation='lighter';
    g.globalAlpha=1;halo(g,spot(flow,.49,0),163,348,'#0a97c5',.37*amount);
    for(let j=0;j<14;j++){
      const u=mod(t*.86+rand(j+71),1);
      const lane=(j%2?1:-1)*(.06+.74*rand(j+152));
      stroke(g,flow,j%3?blue:ice,amount*sin(PI*u)*.56,u-.19,u+.12,
        (q,v)=>lane+.31*sin(6*v+j-.56*phase)+.07*sin(17*v+j),.012+.02*rand(j+120));
    }
    for(let j=0;j<4;j++){
      const sideLane=j%2?1:-1;
      stroke(g,flow,j===0?pearl:ice,.81*amount,0,1,
        u=>sideLane*(.55+sin(PI*u)*(.5+.24*sin(phase-u*9+j*2))),j===0?.051:.024);
    }
    for(let j=0;j<80;j++){
      const seed=247*i+j, u=mod(t*(.87+.56*rand(seed))+rand(seed+25),1);
      const lane=(.42+1.85*rand(seed+134))*(j%2?1:-1);
      const [x,y]=spot(flow,u,lane),[ox,oy]=spot(flow,u-.024,lane);
      const sz=1+6.5*rand(seed+20)**3;
      drop(g,x,y,(x-ox)*31,(y-oy)*31,sz,j%11===4?'#ffcb72':j%3?ice:blue,amount*sin(PI*u)**.44);
    }
    g.restore();
  }

  // The bottom of the rotating glove is not its wrist pivot. At the three
  // scraping frames (233–235) its painted contact patch is centred at
  // x=73, 21, -57 respectively. The pressure front stops following at lift.
  function skimTravel(t){
    const f=clamp(60*t,0,2);
    return f*(39+13*f);
  }
  const strikes=[
    {time:233/60,side:-1,x:73,y:1,skim:true,height:451,peak:.296,reach:730},
    {time:8,side:-1,x:-350,y:-9,height:764,peak:.397,reach:444},
    {time:8,side: 1,x:389,y:1,height:871,peak:.452,reach:463}
  ];
  function flight(age,peak,end){
    return age<peak?1-(1-clamp(age/peak))**2:1-ease(peak,end,age);
  }
  function breaker(g,a,s,t){
    const {height:H,peak,reach,side,skim}=s;
    const end=skim?1.07:(side<0?1.34:1.51);
    if(t>=end||t<=0)return;
    const rise=flight(t,peak,end),fade=pulse(0,.056,peak+.06,end,t);
    const advance=out(t/(peak*1.42)),h=H*rise;
    const x=reach*advance+(skim?311:438)*max(0,t-peak);
    const w=(skim?784:side<0?814:748)*(.56+.44*advance+.1*t);
    g.save();
    g.beginPath();g.rect(-1800,-1600,4200,1610);g.clip();
    g.globalCompositeOperation='lighter';g.globalAlpha=1;
    halo(g,[x-103,-.49*h],w*.62,.73*h+1,'#18a7da',.53*fade);
    g.globalCompositeOperation='source-over';
    // Uncover the rising crest from below the surface. Its lip moves out
    // ahead of the root, then continues to travel while the face falls.
    g.save();
    const shear=(skim?-.37:side<0?-.025:-.134)+.18*(peak-t);
    g.translate(x-.66*w,-h+4);g.transform(1,0,shear,1,0,0);
    g.globalAlpha=fade;
    g.drawImage(waves(a).cap,0,0,w,H*.78+.22*h);
    g.globalCompositeOperation='lighter';
    halo(g,[w*.56,H*.32],w*.47,H*.43,'#0a8ac2',.37);
    halo(g,[w*.69,H*.13],w*.24,H*.26,'#75d9f9',.28);g.restore();
    // A lower, faster curl splits from the main sheet.
    const age=t-(skim?.043:.073);
    if(age>0&&age<end*.71){
      const swell=flight(age,peak*.64,end*.78);
      g.globalAlpha=.87*fade*pulse(0,.086,.47,end*.71,age);
      const size=skim?550:672;
      g.save();g.translate((skim?315:117)*out(age/.206)+age*296,-H*.60*swell+7);
      g.transform(1,0,-.52,1,0,0);
      g.drawImage(waves(a).cap,-size*.27,0,size,H*.61);g.restore();
    }
    g.restore();
  }

  // Water leaves the impact in families of velocities. First it stretches
  // into tapered fingers, then separate beads continue on a gravity arc.
  function jets(g,s,t,front){
    const {side,skim}=s;
    const lifespan=front?.29:.41;
    if(t>=lifespan)return;
    const count=front?3:5;
    g.globalCompositeOperation='lighter';
    const speed=skim?1.43:1, lift=(front?.56:1)*(skim?.61:1);
    for(let i=0;i<count;i++){
      const seed=i+side*17+(front?165:63),age=t-rand(seed+4)*.028;
      if(age<=0)continue;
      const peak=.09+.103*rand(seed+8);
      const fade=pulse(0,.034,peak*.56,lifespan,age);
      const reach=speed*age*(705+1560*rand(seed))+(skim?203:65)*out(age/.08);
      const rise=flight(age,peak,lifespan*1.05);
      const height=lift*(121+444*rand(seed+30))*rise;
      const curl=24+61*rand(seed+25);
      const offset=skim?119:39,bulge=.05+.27*rand(seed+12);
      const width=lift*(18+29*rand(seed+19))*rise;
      const flow=stream(16,u=>[offset+reach*u-curl*rise*sin(PI*u),6-height*(u+bulge*sin(PI*u))],
        u=>width*(1.14-.91*u)*(1+.15*sin(27*u-16*t)));
      stroke(g,flow,blue,.34*fade,0,1,0,1.25);
      stroke(g,flow,ice,.65*fade,.04,1,.36,.19);
      stroke(g,flow,pearl,.68*fade,.075,.92,-.54,.13);
      for(let k=0;k<6;k++){
        const q=rand(seed+k+23),[x,y]=spot(flow,q,(rand(seed+k+11)-.5)*3.4);
        drop(g,x,y,reach*4,-height*(1-q)*5,1.5+2.7*rand(seed+k+4),ice,fade);
      }
      const [x,y]=spot(flow,1,0);
      drop(g,x+12,y-2,1754,-852,5.8*lift,ice,fade);
    }
    g.globalCompositeOperation='source-over';
  }
  function beads(g,s,t,front){
    const {side,skim}=s;
    const count=front?60:100,grav=4520;
    for(let j=0;j<count;j++){
      const seed=j+side*179+(front?786:68),age=t-rand(seed+27)**2*.178;
      if(age<=0)continue;
      const spread=rand(seed),lift=rand(seed+11)**1.18;
      const vx=(skim?670:front?-87:33)+(front?2010:1375)*spread;
      const vy=(front?369+1254*lift:475+2430*lift)*(skim?.78:1);
      const x=(skim?233*rand(seed+49):64*rand(seed+49))+vx*age;
      const y=age*(.5*grav*age-vy);
      if(y>0||x>1350)continue;
      const size=(front?7.2:5.5)*rand(seed+38)**3+1.16;
      const alpha=.95*clamp(-y/37)*(1-.35*age);
      drop(g,x,y,vx,grav*age-vy,size,j%17===0?'#ffd184':j%3?pearl:blue,alpha);
    }
  }

  function shoreFoam(g,a,s,t,front){
    const {skim,side}=s,end=skim?.88:1.14;
    if(t>=end||(!front&&!skim))return;
    const alpha=pulse(0,.055,.22,end,t);
    const advance=out(t/.431),x=skim
      ?skimTravel(t)+86*out((t-1/30)/.12)+572*max(0,t-1/30)
      :47*out(t/.08)+t*381;
    const w=(skim?523:595)*(.30+.78*advance);
    const h=(skim?151:side<0?196:227)*flight(t,.192,end);
    const {sheet,cap}=waves(a);
    // The tall lateral crest passes behind the planted hand. Only its
    // compressed leading edge crosses in front of the fingers.
    if(!front||!skim){
      g.globalAlpha=alpha;g.drawImage(sheet,x-49,-h+14,w,h+15);
    }
    if(front){
      g.globalAlpha=alpha*.91;
      g.drawImage(cap,x-169,-h*(skim?.2:.37)+22,w*.81,h*.45);
    }
  }
  // After the tall sheet breaks, a shorter lip rolls back toward the fists
  // over a much slower patch of foam. Only the outer front enters the shot.
  function backwash(g,a,s,t){
    if(s.skim)return;
    const age=t-(s.side<0?.29:.37);
    if(age<=0||age>=1.13)return;
    const crest=flight(age,.33,1.07),alpha=pulse(0,.20,.46,1.13,age);
    const travel=out(age/1.36),x=684-578*travel,width=493-135*travel;
    g.save();g.translate(x,18);g.scale(-1,1);
    g.globalAlpha=.83*alpha;
    g.drawImage(waves(a).cap,-width*.67,-167*crest,width,166*crest+12);
    g.globalCompositeOperation='lighter';
    halo(g,[0,0],207,31,'#0dbdfa',.39);
    ripple(g,x-35,-9,181+275*age,30+42*age,.59*alpha,6*t,true,false);
    g.restore();
  }
  function pressure(g,s,t,front){
    const duration=s.skim?1.15:1.53;
    if(t>=duration)return;
    const travel=out(t/duration),power=(1-t/duration)**1.63;
    const lead=s.skim?skimTravel(t):0;
    const w=67+(s.skim?737:1160)*travel,depth=w*.152;
    const join=s.skim?0:ease(228,525,w),center=lead-369.5*join;
    const arc=1-.5*join;
    g.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++){
      const d=1-j*.17;
      ripple(g,lead,front?9:0,w*d,depth*d,power*(1-.71*join),1.82*j+t*7,front,true);
    }
    if(front){
      const lip=stream(48,u=>{
        const angle=PI*u*arc,foam=sin(39*u+7*t)+.48*sin(68*u+13*t);
        return [center+(w+369.5*join)*cos(angle),6-s.y*join+depth*sin(angle)*(1+.045*foam)];
      },u=>power*(6+13*travel)*(1+.33*sin(49*u-5*t)));
      stroke(g,lip,blue,.48*power,0,1,0,1.3);
      stroke(g,lip,ice,.78*power,0,1,0,.17);
      for(let j=0;j<22;j++){
        const u=rand(j+23)*.93;
        stroke(g,lip,j%2?pearl:ice,power,u,u+.063,1.6*sin(j+6*t),rand(j+15)*.36+.09);
      }
    }
    const shine=exp(-t*(s.skim?12:9));
    if(shine>.005){
      g.globalAlpha=1;
      halo(g,[lead,0],237+289*travel,front?38:71,'#0acfff',shine*(front?.55:.76));
      halo(g,[lead,2],145+254*travel,13,pearl,shine*.58);
    }
    g.globalCompositeOperation='source-over';
  }

  function impact(g,a,p,front){
    for(const s of strikes){
      // The loop modulo in sample() can move an exact frame by a few ulps.
      if(p.t+1e-9<s.time||p.t>s.time+1.54)continue;
      const age=max(0,p.t-s.time);
      g.save();g.translate(s.x,s.y);g.scale(s.side,1);
      if(!front)breaker(g,a,s,age);
      jets(g,s,age,front);
      shoreFoam(g,a,s,age,front);
      if(front)backwash(g,a,s,age);
      pressure(g,s,age,front);
      beads(g,s,age,front);
      g.restore();
    }
  }

  T.water=function water(g,a,p,r,front){
    g.save();g.lineCap='round';g.lineJoin='round';
    surface(g,p,r,front);
    if(!front)lift(g,a,p,r);
    for(let i=0;i<2;i++)gather(g,a,p,r,i,front);
    impact(g,a,p,front);
    g.restore();
  };
})(globalThis.Flux);
