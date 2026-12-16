// Tidepool stage and choreography. Times in seconds. FX are seekable functions of
// event time and of the same wrist / crest / foot controls as the clean drawing.
(function(F){
  'use strict';
  const {Tide:T,clamp,lerp,ease,pulse,beat,mod,curve,add,sub,dist,stroke,poly,circle,halo}=F;
  const {sin,cos,PI,exp,max,min,abs,hypot,pow}=Math,TAU=2*PI, W=1600,H=900;
  const rand=i=>mod(sin((i+73)*94.125+28.1)*28531.938,1);
  const gold='#ffac3f',pearl='#fffbc9',foam='#d9ffff',ice='#63eaff',cyan='#27e2ff',blue='#095cfa';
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
    [0,864,746,1.028],[.98,840,781,1.095],[1.55,856,938,1.415],
    [1.885,968,1366,2.21],[2.075,1008,1782,2.65],[2.262,984,1573,2.38],
    [2.7,854,813,1.1],[3.02,777,775,.978],[3.52,717,777,.954],
    [3.66,729,784,.986],[3.91,880,779,1.061],[4.17,979,778,1.133],
    [4.40,973,767,1.115],[4.92,868,765,1.041],[5.28,825,789,1.093],
    [5.57,797,790,1.027],[6.1,800,800,.80],[6.87,800,807,.674],
    [7.21,803,798,.69],[7.46,800,799,.737],[7.77,800,791,.882],
    [7.972,798,769,1.037],[8.034,798,768,1.042],[8.18,800,745,.862],
    [8.447,799,734,.73],[8.67,797,738,.749],[9.36,811,753,.866],
    [10.28,845,768,1.009],[11.05,859,761,1.037],[12,864,746,1.028]
  ];
  function camera(t,clean){
    if(clean)return {x:800,y:778,z:.846,jolt:0};
    const [x,y,z]=curve(shot,t);
    const hit=max(0,t-8.015),swipe=max(0,t-3.895);
    // Preserve the contact frame. A lateral recoil for the skim, vertical
    // compression for the downbeat; both decay without independent x/y noise.
    const push=18*sin(39*swipe)*exp(-10*swipe);
    const drop=32*sin(49*hit)*exp(-9*hit);
    return {x:x+push+.20*drop*sin(24*hit),y:y+drop-push*.26,z,jolt:abs(push)+abs(drop)};
  }
  function sky(g,a,p,cam){
    const t=p.t,s=1+(cam.z-1)*.17,loop=t/12*TAU;
    const offX=(cam.x-800)*.18,offY=(cam.y-750)*.105;
    const w=1750*s;
    const left=800-w*.5+offX,top=-38-(s-1)*440+offY,height=w*a.bg.height/a.bg.width;
    g.drawImage(a.bg,left,top,w,height);
    // Thin threads stay attached to the two falls in the far camera plane.
    g.save();g.globalCompositeOperation='lighter';
    for(let n=0;n<52;n++){
      const u=mod(rand(n+34)+t*(n%4+12)/12,1);
      const side=n%2?1:-1,spread=rand(n+1);
      const x=left+w*(.5+side*(.379-.022*spread-.017*u*u));
      const y=top+height*(.436+.24*u+.052*spread);
      g.globalAlpha=.20*sin(u*PI)**.7;
      stroke(g,[[x,y],[x-side*2*u,y+12+23*rand(n+21)]],foam,.64+1.73*rand(n+131));
    }
    g.restore();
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
  // Eclipse and wind: spatial frequencies and brightness fall away from
  // the focal action. The arch occupies the negative space behind the fists.
  function heavens(g,a,p,cam){
    const {t}=p,k=pulse(4.12,5.87,7.85,9.74,t);
    const shadow=pulse(7.49,7.86,8.036,8.34,t);
    if(k<.001)return;
    g.save();
    g.globalAlpha=.924*k;
    fill(g,grad(g,0,811,['#080d29','#0e1c4b','#092350','#14649a','#07427500']));
    g.globalCompositeOperation='lighter';g.globalAlpha=k*.92;
    halo(g,[783,369],730,510,'#0c3f98',.67);
    // Long slanting luminous curtains, with a short crest above each temple.
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      const points=[];
      for(let j=0;j<=84;j++){
        const u=j/84,x=800+s*(44+865*u);
        const y=354-113*u+89*sin(5*u+t*1.1+2*i)+33*sin(9*u-t*1.3+i);
        const h=(138+116*rand(j+812*i))*(.61+.26*cos(j*.4+i));
        const tint=j%6?'#0bcbe8':'#4b79d2';
        g.globalAlpha=.019*k*(1-shadow*.68);
        poly(g,[[x,y],[x+13*s,y],[x+62*s,y-h],[x+37*s,y-h-36]],tint);
        points.push([x,y]);
      }
      g.globalAlpha=.11*k;stroke(g,points,'#558ae5',1.3);
    }
    for(let n=0;n<239;n++){
      const x=1650*rand(n+760)-20+13*(t-5.6),y=532*rand(n+566)-44+15*sin(t*.75+n);
      const z=.46+1.42*rand(883+n)**4;
      g.globalAlpha=k*(.32+.6*sin(2.69*t+n)**2)*(1-shadow*.81);
      circle(g,[x,y],z,n%12?'#bbe9ff':gold);
      if(n%24===0)spark(g,x,y,4+z*3.3,'#eeffff');
    }
    g.restore();
    T.whale.draw(g,a,t);
  }
  function gate(g,p,r){
    const {t}=p,light=pulse(1.89,2.12,2.22,2.86,t)*.44+pulse(5.38,6.65,7.91,8.37,t);
    if(light<.002)return;
    const hit=ease(8.012,8.46,t);
    const R=230+light*193+hit*408,y=-372;
    g.save();g.translate(r.core[0]*.38,y);
    g.globalCompositeOperation='lighter';g.globalAlpha=light;
    halo(g,[0,0],R*1.62,R*1.50,'#073283',.67);
    // Spin the broken gilded rim independently from the orbiting pearls.
    const clear=1-pulse(5.58,6.2,7.12,7.63,t)*.70;
    for(let i=0;i<2;i++){
      const spin=(i?1:-1)*(.21*t+1.07*hit)+i*.75;
      const radius=R+i*22;
      for(let j=0;j<12;j++){
        const angle=spin+TAU*j/12,phase=(angle+TAU)%TAU;
        const visibility=lerp(clear,1,ease(-.80,-.28,sin(phase)));
        g.globalAlpha=light*visibility*(i?.61:.87);
        oval(g,0,0,radius,radius,i?'#4fe3ff':'#ffbf55',i?1.52:2.9,angle+.02,angle+.48);
        oval(g,0,0,radius-8,radius-8,i?'#a1edfd':'#f9dc9b',1.2,angle+.18,angle+.50);
        const q=radial(radius,angle);
        if(i===0){
          for(let l=0;l<6;l++){
            const a=angle+.074*l;
            stroke(g,[radial(R+3,a),radial(R+(l===0?26:11),a)],'#ffd684',1.7);
          }
          g.save();g.translate(...q);g.rotate(angle);
          poly(g,[[28,0],[0,6],[-24,0],[0,-6]],'#eb943a');
          circle(g,[0,0],3.3,pearl);
          halo(g,[0,0],27,22,gold,.65);g.restore();
        }else{
          const q=radial(radius+21,angle+.14);
          spark(g,...q,10+8*rand(j),pearl);
          halo(g,q,24,24,cyan,.83);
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
  function arcPath(t,i,both){
    const start=max(both?7.57:3.645,t-(both?.295:.348)),head=min(t,both?8:4.15);
    const pts=[];
    for(let j=0;j<25;j++){
      const time=lerp(head,min(head,start),j/24);
      const q=T.solve(T.sample(time)).arms[i].fist;
      pts.push([q[0],q[1]]);
    }
    for(let j=0;j<4;j++)for(let k=1;k<pts.length-1;k++){
      pts[k]=pts[k].map((v,m)=>v*.52+.24*(pts[k-1][m]+pts[k+1][m]));
    }
    return pts;
  }
  function arcs(g,p,r){
    const {t}=p;
    const k=pulse(3.702,3.868,4.037,4.334,t),both=pulse(7.56,7.84,7.968,8.093,t);
    if(max(k,both)<.01)return;
    g.save();g.globalCompositeOperation='lighter';
    for(const i of both>0?[0,1]:[0]){
      const pts=arcPath(t,i,both>0);
      const strength=clamp(dist(pts[0],pts.at(-1))/460);
      const power=max(k,both);
      for(const [c,w,a] of [['#1161d1',85,.36],['#029cd6',45,.62],['#8bfbff',14,.69],[foam,4.4,.94]]){
        g.globalAlpha=a*power;ribbon(g,pts,c,w*strength);
      }
      for(let j=0;j<11;j++){
        g.globalAlpha=power*(.31+.67*rand(517+j));
        const edge=pts.map(([x,y],n)=>{
          const f=n/(pts.length-1),d=(j-5)*strength*(7+6*f)*sin(PI*f)**.42;
          const s=sin(f*12+j*1.5-21*t)*11*strength;
          return [x+(both?d+s:s),y+(both?s:d+s)];
        });
        ribbon(g,edge,j===2||j===8?gold:foam,j%3?1.6:4.1);
      }
      // Trace the exact history behind the knuckle. Particles peel off the
      // convex edge, getting wider and less luminous toward the old end.
      for(let j=0;j<102;j++){
        const s=mod(rand(j+874)+t*2.36,1),n=1+(s*22|0),v=pts[n];
        const cross=(rand(j+17)-.5)*199*strength;
        const x=v[0]+(both?cross:0),y=v[1]+(both?0:cross)-28*s;
        g.globalAlpha=power*(1-s);
        const d=.64+rand(j)**3*3.3;
        stroke(g,[[x,y],[x+(v[0]-pts[n-1][0])*.4,y+(v[1]-pts[n-1][1])*.43]],j%5?foam:gold,d);
      }
    }
    g.restore();
  }
  function chestLight(g,p,r){
    const {t,eye}=p,charge=pulse(5.5,6.6,7.84,8.12,t);
    g.save();g.globalCompositeOperation='lighter';
    const energy=eye*(.70+.23*sin(t*PI*2.1)**2);
    for(const [i,[x,y]] of r.eyes.entries()){
      g.globalAlpha=r.eyeLight[i];
      const a=beat(t,2.074,.093)+beat(t,7.5,.125);
      const u=x+3.9*p.gaze*(i?-1:1);
      halo(g,[u,y],27+15*a,16,'#ff5909',eye*.85);
      halo(g,[u,y],33+154*a,1.45+1.5*a,'#ffab2c',eye*(.55+.41*a));
      if(a>.025){
        g.save();g.translate(u,y);g.rotate(.26);spark(g,0,0,11*a,pearl);g.restore();
        halo(g,[u-91,y+6],27,2.3,'#ff9043',.5*a);
      }
    }
    const surge=beat(t,2.21,.142)+beat(t,3.876,.16)+beat(t,7.62,.284)+beat(t,8.16,.113);
    g.globalAlpha=1;
    halo(g,r.core,129,129,'#ff530d',(.57+.34*surge)*energy);
    halo(g,r.core,51,51,gold,energy*(.56+.3*surge));
    halo(g,r.core,164+121*charge,2.75,'#ffd054',energy*charge*.93);
    g.globalAlpha=energy*.72;
    const [x,y]=r.core;
    for(let j=0;j<6;j++){
      const a=t*1.66+TAU*j/6;
      oval(g,x,y,53,51,pearl,1.6,a,a+.43,p.lean*.012);
    }
    // A fine strand survives over the belly, under the sweeping gauntlet.
    // The wider turbulent wake is in the back plane.
    const skim=pulse(3.74,3.92,4.052,4.26,t);
    if(skim){
      const pts=arcPath(t,0,false);
      for(const [w,c,k] of [[22,'#00a5ec',.57],[5,ice,.9],[1.5,foam,1]]){
        g.globalAlpha=skim*k;ribbon(g,pts,c,w);
      }
      g.globalAlpha=skim*.72;
      ribbon(g,pts.map(([x,y],j)=>[x,y+15+6*sin(.56*j+12*t)]),gold,1.6);
    }
    g.restore();
  }
  function armLight(g,p,r){
    const t=p.t,charge=pulse(5.5,6.6,7.99,8.53,t),gather=pulse(6.34,7.40,7.82,8.055,t);
    if(!charge)return;
    g.save();g.globalCompositeOperation='lighter';
    for(const [index,arm] of r.arms.entries()){
      g.globalAlpha=1;
      halo(g,arm.fist,148,138,blue,charge*.37);
      halo(g,arm.elbow,132,116,cyan,charge*.21);
      for(let j=0;j<18;j++){
        const q=mod(t+rand(j),1),a=t*1.76+j*TAU/18;
        g.globalAlpha=charge*sin(q*PI);
        const c=add(arm.fist,radial(158-53*q,a));
        spark(g,...c,3+11*rand(670+j),j%2?gold:foam);
      }
      if(!gather)continue;
      g.save();g.translate(lerp(arm.fist[0],arm.elbow[0],.098),lerp(arm.fist[1],arm.elbow[1],.098));
      g.scale(index?-1:1,1);g.globalAlpha=1;
      halo(g,[54,-42],116,118,'#ff7025',.48*gather);
      for(let k=0;k<4;k++){
        const phase=3.62*t+.39*index,progress=.5+.5*sin(k*2.81+t*4.3);
        const length=.61+1.67*rand(k+17),sweep=phase+TAU*k/4;
        const points=Array.from({length:32},(_,n)=>{
          const q=n/31,s=sweep+q*length,d=116+34*progress-42*q+2*sin(3*s+7*t);
          return [cos(s)*d,sin(s)*d*.88+.08*cos(s)*d];
        });
        g.globalAlpha=gather*.47;ribbon(g,points,'#f77813',11);
        g.globalAlpha=gather*.90;ribbon(g,points,k%2?gold:foam,2.55);
        halo(g,points[26],24,28,gold,.52);
        spark(g,...points[26],8,pearl);
      }
      g.restore();
    }
    g.restore();
  }
  // Light the original colors in their own layer. Render the derived rim
  // behind that layer, so the hard silhouette stays intact during a flare.
  function hero(g,a,cam,p,r){
    const {t}=p;
    const charge=pulse(5.42,6.51,7.86,8.24,t),dusk=pulse(7.535,7.91,8.025,8.24,t);
    const snap=t<8?0:exp(-(t-8)*20);
    const sweep=beat(t,3.934,.183),wake=beat(t,2.1,.27);
    const foamRise=pulse(8,8.105,8.5,9.44,t);
    const intensity=.32+.40*charge+.71*dusk+.5*sweep+.34*wake+.5*foamRise;
    const w=g.canvas.width,h=g.canvas.height;
    if(!a.body||a.body.width!==w||a.body.height!==h)a.body=a.make(w,h);
    const q=a.body.getContext('2d');
    q.reset();q.setTransform(w/W,0,0,h/H,0,0);
    q.save();q.translate(cam.x,cam.y);q.scale(cam.z,cam.z);
    T.actor(q,a,p,r,chestLight);q.restore();
    q.save();q.globalCompositeOperation='source-atop';
    q.globalAlpha=.07+.045*charge+.27*dusk+.22*snap;
    fill(q,grad(q,58,742,['#040828','#061733','#060e2d']));
    q.globalAlpha=.25+.28*charge+.15*foamRise;
    fill(q,grad(q,460,806,['#03072200','#0b214d66','#041634']));
    q.globalAlpha=1;
    if(foamRise)halo(q,[800,826],1005,286,'#10cfff',.44*foamRise);
    q.restore();
    const edge=a.edge??=a.make(800,450),m=edge.getContext('2d');
    m.reset();m.setTransform(.5,0,0,.5,0,0);m.drawImage(a.body,0,0,W,H);
    m.globalCompositeOperation='source-in';
    const warm=clamp(beat(t,7.55,.33)+snap);
    fill(m,grad(m,68,780,['rgb('+Math.round(128+127*warm)+',222,'+Math.round(255-85*warm)+')','#68ddff','#1960f7','#b6fafa']));
    g.save();g.globalCompositeOperation='lighter';
    for(const [size,mix] of [[8,.15],[3.1,.62]]){
      const d=size*(.63+.58*intensity+.54*snap);
      g.globalAlpha=min(1,mix*intensity);
      g.drawImage(edge,-d,-.75*d,W+d*2,H+1.42*d);
    }
    g.restore();g.drawImage(a.body,0,0,W,H);
  }
  // Delay the burst until the contour touches water. All lines radiate
  // from the contacts or from the corresponding point in the image plane.
  function pressure(g,p,r){
    const t=p.t,pull=pulse(7.32,7.933,7.994,8.092,t);
    const age=t-8,hit=age>=0&&age<.62?exp(-7.28*age):0;
    const wind=pulse(3.68,3.896,3.965,4.285,t);
    if(max(hit,pull,wind)<.002)return;
    g.save();
    g.globalCompositeOperation='lighter';
    if(wind){
      for(let n=0;n<47;n++){
        const u=mod(rand(n+150)+t*1.7,1);
        const x=1430-2700*u,y=-770+rand(n+703)*810;
        const q=110+rand(n+12)*368,k=1+2*rand(n);
        g.globalAlpha=.22*wind*sin(PI*u)**.6;
        poly(g,[[x,y],[x+q,y-.26*q],[x+q*.26,y-.082*q+k]],n%6?ice:gold);
      }
    }
    if(pull||hit){
      for(let n=0;n<91;n++){
        const angle=n*2.39996;
        const v=mod(rand(n+321)+t*1.82,1);
        const inside=hit?260+age*1241+308*rand(n+270):480+v*350;
        const len=120+405*rand(n+345);
        const w=(n%5===0?.010:.003)*(hit?1.7:1);
        const a=add([0,-268],radial(inside,angle));
        const b=add([0,-268],radial(inside+len,angle+w));
        const c=add([0,-268],radial(inside+len*1.17,angle-w));
        g.globalAlpha=(hit?.66*hit:.33*pull)*(.25+rand(n+17)*.75);
        poly(g,[a,b,c],n%9?ice:gold);
      }
    }
    if(hit){
      for(const [i,k] of r.arms.entries()){
        const [cx,cy]=k.tip;
        g.save();g.translate(cx,cy);g.scale(i?-1:1,1);
        g.globalAlpha=hit;
        halo(g,[0,-8],568,404,'#009af5',1);
        halo(g,[0,-8],519,31,'#fff9e1',1);
        for(let j=0;j<34;j++){
          const angle=-1.38+rand(j+139)*1.41;
          const len=(116+rand(j+65)**2*811)*(1.01+age*1.2);
          const d=.009+.04*rand(195+j);
          g.globalAlpha=hit*(.48+.5*rand(763+j));
          poly(g,[[0,1],radial(len*.33,angle-d),radial(len,angle),radial(len*.36,angle+d)],j%5?foam:gold);
        }
        g.restore();
      }
    }
    g.restore();
  }
  function aftershock(g,p,r,cam){
    const age=p.t-8;
    if(age<0||age>.94)return;
    const pin=v=>[cam.x+v[0]*cam.z,cam.y+v[1]*cam.z];
    g.save();g.globalCompositeOperation='lighter';
    const burst=exp(-age*14);
    const q=pin(r.core);
    g.globalAlpha=burst;
    halo(g,q,85,90,'#ff6113',.81);
    halo(g,q,263,2.3,'#ffad25',.75);
    spark(g,...q,30,pearl);
    for(const arm of r.arms){
      const [x,y]=pin(arm.tip);
      g.globalAlpha=burst;
      halo(g,[x,y],270,128,'#00c5ff',.89);halo(g,[x,y],674,12,pearl,1);
      halo(g,[x,y],16,166,gold,.73);spark(g,x,y,79,foam);
    }
    // A widening ring passes much closer to the lens than the actor.
    const w=108+1338*(1-exp(-3.21*age));
    g.globalAlpha=.65*exp(-age*3.83);
    oval(g,800,cam.y,w,w*.168,foam,6);
    oval(g,800,cam.y,w*1.062,w*.181,ice,1.65);
    g.restore();
  }
  // A slow field of defocused glints over the near water. A few larger
  // fragments of the golden arc ride the spray on the two outside edges.
  function residue(g,p,cam){
    const {t}=p;
    g.save();g.globalCompositeOperation='lighter';
    const age=t-8;
    if(age>0&&age<2.61){
      for(let i=0;i<93;i++){
        const s=age-.34*rand(i+67),side=i%2?-1:1;
        if(s<=0)continue;
        const phase=rand(i+31),vy=364+phase*1206;
        const y=cam.y+s*(657*s-vy);
        const x=cam.x+side*(228+105*rand(i+55)+s*(49+381*rand(i)))+18*sin(i+7*s);
        if(y>cam.y||x<-15||x>1615)continue;
        g.globalAlpha=.86*ease(0,.29,s)*ease(.01,135,cam.y-y)*(1-ease(1.38,2.22,s));
        const size=(.7+4.8*rand(i+510)**2)*(.61+.33*sin(i+13*s));
        circle(g,[x,y],size,gold);
        if(i%4===0){spark(g,x,y,4.2*size,pearl);halo(g,[x,y],size*8,size*8,'#ff8735',.43)}
      }
    }
    for(let i=0;i<26;i++){
      const u=mod(rand(i+847)+t*(1+(i%3))/12,1),s=sin(u*PI);
      const x=(i%2?1459:124)+228*sin(u*TAU+i*.33),y=886-u*(163+295*rand(i+486));
      const d=5+rand(i+712)**2*20;
      g.globalAlpha=.19*s*s*(1-.88*pulse(3.5,4,8.54,9.4,t));
      halo(g,[x,y],d,d,i%4?gold:ice,.66);
      circle(g,[x,y],.22*d,i%4?gold:ice);
    }
    g.restore();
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
    const p=T.sample(time,opts.face),r=T.solve(p),{t}=p;
    const clean=opts.clean||opts.alpha||opts.focus;
    const cam=opts.focus?{x:800-2.79*r.neck[0],y:744-2.79*r.neck[1],z:2.79,jolt:0}:camera(t,clean);
    g.clearRect(0,0,g.canvas.width,g.canvas.height);g.save();
    g.scale(g.canvas.width/W,g.canvas.height/H);
    if(!clean){sky(g,a,p,cam);heavens(g,a,p,cam)}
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
    if(clean)local(()=>T.actor(g,a,p,r));
    else{
      local(()=>{gate(g,p,r);T.water(g,a,p,r,false);arcs(g,p,r)});
      const dark=pulse(7.53,7.92,8.01,8.28,t);
      if(dark)fill(g,'rgba(1,6,28,'+(.82*dark)+')');
      local(()=>pressure(g,p,r));
      hero(g,a,cam,p,r);
      local(()=>armLight(g,p,r));
      reflect(g,a,cam,t);shimmer(g,cam,p);
      local(()=>T.water(g,a,p,r,true));aftershock(g,p,r,cam);residue(g,p,cam);
      const haloMask=g.createRadialGradient(800,407,230,800,407,946);
      haloMask.addColorStop(0,'#07133000');haloMask.addColorStop(1,'#000518ae');
      fill(g,haloMask);
      g.globalAlpha=.23*(1-ease(1.35,2.06,t)+ease(10,12,t));fill(g,'#00142c');
    }
    if(opts.bones)local(()=>T.bones(g,p,r));
    g.restore();return {p,r,cam};
  }
  Object.assign(T,{render,camera});
})(globalThis.Flux);
