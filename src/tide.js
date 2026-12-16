// TIDEMAKER. Angles in degrees; coordinates relative to the waterline, Y down.
// All deformation and secondary motion can be evaluated at any time, also backwards.
(function(F){
  'use strict';
  const {sin,cos,PI,max,min,hypot,exp}=Math;
  const {add,sub,rot,move,lerp,dir,dist,rad,mod,clamp,ease,pulse,beat,curve}=F;
  const duration=12,TAU=PI*2;
  const regions={
    shell:[835,54,417,341], torso:[415,5,418,409],
    bicep:[76,419,298,409], distant:[484,419,292,412],tie:[967,420,156,405],
    heavy:[477,833,299,418], other:[78,831,270,417], leg:[898,833,312,400]
  };
  const headRig=F.TideHead,armRig=F.TideArms;
  // The brightest and darkest layers use identical UVs. Paint darkness selectively
  // on the far side, and keep the saturated corals and ivory areas intact.
  function prepare({atlas,faces,bg,surge,whale},make){
    const tinted=(color,amount)=>{
      const target=make(atlas.width,atlas.height),g=target.getContext('2d');
      g.drawImage(atlas,0,0);g.globalCompositeOperation='source-atop';
      g.globalAlpha=amount;g.fillStyle=color;g.fillRect(0,0,atlas.width,atlas.height);return target;
    };
    return {atlas,faces,bg,make,surge,whale,shade:tinted('#091c3e',.24),middle:tinted('#0d243a',.09)};
  }
  // Time, body X, chest height, yaw (-1 profile to +1 frontal),
  // bend from the hips, nod, shape of the belly, eye and core intensity.
  const mass=[
    [0,0,325,-.35,0,-10,1.02,.08],
    [.82,5,332,-.32,1,-9,1,.09],
    [1.56,-3,320,-.34,-2,-14,1.026,.07],
    [1.89,-6,315,-.38,-2,-16,1.04,.32],
    [2.09,-12,354,-.37,-4,3,.97,1],
    [2.48,-4,347,-.18,1,1,1,.62],
    [2.82,14,368,.12,5,6,.975,.71],
    [3.22,31,375,.50,6,8,.975,.89],
    [3.55,47,388,.82,7,6,.966,1],
    [3.69,34,379,.735,3,-1,.973,1],
    [3.86,-19,349,-.28,-6,-6,1.025,1],
    [4.06,-78,310,-1,-12,-10,1.055,.97],
    [4.28,-76,303,-.97,-12,-11,1.06,.61],
    [4.63,-48,322,-.78,-7,-5,1,.46],
    [4.96,-24,317,-.27,-3,-8,1.018,.41],
    [5.24,7,299,.15,0,-18,1.06,.46],
    [5.46,2,289,.43,0,-14,1.075,.65],
    [5.96,-1,375,.65,-3,2,.967,.82],
    [6.46,7,409,.91,0,9,.941,.97],
    [6.82,7,410,1,1,11,.962,1],
    [7.25,4,405,1,0,9,.965,1],
    [7.47,0,418,.99,-2,13,.95,1],
    [7.72,-2,399,.78,-2,-3,.95,1],
    [7.91,-6,333,.64,-2,-16,1.026,1],
    [8.00,-9,298,.56,-2,-19,1.057,1],
    [8.105,-10,276,.51,-3,-23,1.066,1],
    [8.40,-3,321,.5,-1,-9,1.003,.84],
    [8.65,4,300,.54,2,-13,1.043,.64],
    [9.08,9,329,.50,2,-6,1.007,.58],
    [9.64,12,343,.27,1,0,.987,.42],
    [10.32,7,350,-.14,0,2,.989,.32],
    [11.16,-2,317,-.33,-2,-11,1.029,.14],
    [12,0,325,-.35,0,-10,1.02,.08]
  ];
  // Head direction, additional pitch, roll and gaze offset. On the pickup
  // the eyes find the arc before the shoulders move. The head drops through
  // the fast turn, then looks up to follow the animal across the sky.
  const intent=[
    [0,.204,-.8,-.65,0],[.74,.245,0,-.59,-.24],
    [1.45,-.017,-1.9,-.60,-.60],[1.82,-.347,-2.2,-.30,-.42],
    [1.97,-.401,1.6,.18,.88],[2.21,-.30,2.6,1.08,.77],
    [2.47,-.131,-1.0,.91,.32],[2.77,.18,-2.35,1.0,.48],
    [3.14,.686,-1.45,1.45,.24],[3.44,.954,1.5,.28,-.36],
    [3.56,.875,-.16,-.65,-1],[3.73,.218,-3.9,-2.1,-.96],
    [3.92,-.767,-1.35,-.84,-.38],[4.082,-.994,1.24,.65,0],
    [4.29,-.926,.27,.9,.06],[4.55,-.839,-1.25,.4,.93],
    [4.91,-.332,-1.42,-.1,.95],[5.23,.20,-1.7,-1.1,.39],
    [5.43,.444,.78,-1.4,.64],[5.84,.681,2.86,.12,.56],
    [6.24,.929,2.1,.75,.30],[6.61,1,1.15,.08,-.16],
    [6.90,.999,.1,-.23,-.34],[7.18,.933,-.52,-.35,-.42],
    [7.48,.951,1.22,.4,0],[7.67,.859,-1,-.7,-.67],
    [7.95,.559,-2.2,-1.1,-.27],[8.115,.49,-1.52,-.31,0],
    [8.426,.592,1.32,.77,.25],[8.69,.528,-.6,.20,.39],
    [9.37,.42,.6,-.41,-.26],[9.78,.118,-1,-.62,-.78],
    [10.32,.079,-1.1,-.83,-.14],[10.87,.135,.8,-.05,.2],
    [11.42,.182,-.26,-.45,0],[12,.204,-.8,-.65,0]
  ];
  function sample(time,faceOverride){
    const t=mod(time,duration),[x,H,yaw,lean,nod,width,glow]=curve(mass,t);
    const recoil=(at,rate,fall)=>t>=at?sin((t-at)*rate)*exp(-fall*(t-at)):0;
    const wave=recoil(4.02,22,4.1)*.52+recoil(8,24,3.7);
    const swell=width+.052*wave;
    const [lagX,lagH,lagYaw]=curve(mass,mod(t-.105,duration));
    const drift=clamp((lagX-x)*.32,-43,43);
    const bob=clamp((H-lagH)*.16,-14,14)+wave*12;
    const [facing,dip,roll,gaze]=curve(intent,t);
    const face=Number.isFinite(faceOverride)?clamp(faceOverride,-1,1):facing;
    // A label for the four orientation sectors retained by the pose audit.
    // No renderer selects a drawing or changes opacity from this integer.
    const view=face<-.68?0:face<.05?1:face<.72?2:3;
    const aperture=(.14+.86*pulse(1.87,2.022,10.47,11.63,t))*
      (1-.65*beat(t,3.732,.066)-.84*beat(t,5.328,.09)-.64*beat(t,8.064,.105));
    const eye=clamp(glow+beat(t,2,.09)*.48);
    const breath=sin(tau(t)*3);
    return {t,x,H,yaw,lean,nod,width:swell,glow,bob,drift,wave,face,view,eye,lagYaw,breath,dip,roll,gaze,aperture,
      ...armRig.sample(t)};
  }
  function tau(t){return TAU*t/duration}
  // Register both axes of the embossed disk to a rigid chest patch. The lower
  // ribs can now squash without squeezing the metal into an ellipse.
  const coreUV=[(610-415)/418,(118-5)/409];
  const bodyCols=[0,.18,.33,coreUV[0],.60,.79,1];
  function bodyPoint(p,u,v){
    const [uc,vc]=coreUV;
    const belly=ease(.42,.73,v),foot=ease(.72,1,v);
    const sphere=sin(PI*clamp(v));
    const rim=lerp(-80,0,(p.yaw+1)*.5);
    const metal=418*1.17*(.93+.07*(p.yaw+1)*.5);
    const span=(509+14*p.yaw)*(1+.014*p.breath);
    const left=rim+(.33-uc)*metal,right=rim+(.60-uc)*metal;
    const chest=u<.33?lerp(-span*.5,left,u/.33):
                u>.60?lerp(right,span*.5,(u-.60)/.40):rim+(u-uc)*metal;
    const mid=p.x*(1-.78*foot)+p.drift*sphere-(v-.32)*p.lean*1.15;
    const soft=mid+(u-.5)*(510+20*p.yaw)*p.width+(20*p.lagYaw-5)*(1-Math.abs(u-.47)*1.52);
    const x=lerp(p.x+chest,soft,belly);
    const fixed=-p.H+(v-vc)*409*1.17;
    const heel=-37+p.wave*7+2.5*p.breath;
    const y=fixed+(heel-(-p.H+(1-vc)*409*1.17))*max(0,(v-.42)/.58)
              +p.bob*sphere*belly*.62;
    return [x,y];
  }
  function footPoint(p,i,u,v){
    const lock=ease(.12,.84,v),s=i?-1:1;
    const center=lerp(p.x*.48+156*s,178*s,lock);
    const h=lerp(175,269,clamp((p.H-260)/178)),width=175+9*(1-lock);
    return [center+(u-.5)*width,-(1-v)*h+(i?-8:0)];
  }
  function solve(p){
    const core=bodyPoint(p,...coreUV);
    const head=headRig.pose(p,core);
    const {arms,plates}=armRig.solve(p);
    const shell=[p.x*.65+38*(1-p.yaw),-p.H+21+p.bob*.24];
    const feet=[0,1].map(i=>footPoint(p,i,.5,1));
    const root=bodyPoint(p,.5,.8);
    const link=plates[0];
    const ties=[0,1].map(k=>{
      const out=[k?armRig.plateSocket(link,252,611):armRig.plateSocket(link,291,624)],N=8;
      for(let j=0;j<N;j++){
        const q=(j+.5)/N,delay=mod(p.t-.036*j-.075*k,duration);
        const [lastX,lastH]=curve(mass,delay);
        const w=sin(delay*TAU*6/duration+k)*5+8*q+clamp((lastX-p.x)*.56,-67,67)+
          (p.H-lastH)*.13+rebound(delay)*18+k*5;
        out.push(move(out.at(-1),[0,(k?117:151)/N],-w));
      }
      return out;
    });
    return {core,root,shell,arms,feet,ties,plates,...head};
  }
  function rebound(t){return t<8?0:sin((t-8)*19)*exp(-(t-8)*3)}
  function tile(g,img,box,a,p,angle,sx,sy=sx){
    const [x,y,w,h]=box;
    g.save();g.translate(...p);g.rotate(angle*rad);g.scale(sx,sy);
    g.drawImage(img,x,y,w,h,x-a[0],y-a[1],w,h);g.restore();
  }
  // Scan-convert a weighted 2D surface using affine bands. All cells in a row
  // share the same top and bottom edges. Common-point UVs drive the light pass.
  function surface(g,img,box,point,columns,n,trim){
    const [x,y,w,h]=box;
    g.save();const mat=g.getTransform();
    for(let j=0;j<n;j++){
      const v=j/n,next=(j+1)/n;
      const start=trim?trim(y+v*h):0;
      let a=point(start,v),b=point(start,next);
      for(let k=1;k<columns.length;k++){
        const u=k===1?start:columns[k-1],u2=columns[k],c=point(u2,v),d=point(u2,next);
        const sw=w*(u2-u),sh=h/n,ox=k===columns.length-1?0:.66,oy=j===n-1?0:.81;
        g.setTransform(mat.a,mat.b,mat.c,mat.d,mat.e,mat.f);
        const shear=(b[0]+d[0]-a[0]-c[0])/2;
        g.transform((c[0]+d[0]-a[0]-b[0])/(2*sw),0,shear/sh,(b[1]-a[1])/sh,
                    (a[0]+b[0]-shear)*.5,a[1]);
        g.drawImage(img,x+u*w,y+v*h,sw+ox,sh+oy,0,0,sw+ox,sh+oy);
        a=c;b=d;
      }
    }
    g.restore();
  }
  function piece(g,img,box,pts){
    g.beginPath();g.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);
    g.closePath();g.clip();g.drawImage(img,...box,...box);
  }
  function tassel(g,a,points){
    const scale=dist(points[0],points[1])/49;
    for(let j=0;j<4;j++){
      const from=points[j],to=points[j+1];
      tile(g,a.atlas,[1009,433+40*j,72,49],[1044,433+40*j],from,dir(from,to)-90,scale,dist(from,to)/40);
    }
    tile(g,a.atlas,[967,570,156,255],[1043,593],points[4],dir(points[4],points[8])-90,scale,scale*.94);
  }
  function actor(g,a,p,r,lightChest){
    tile(g,a.shade,regions.shell,[1034,251],r.shell,p.lean*.57,1.43,1.19);
    armRig.draw(g,a,p,r,1);
    for(const i of [1,0])surface(g,i?a.shade:a.middle,regions.leg,(u,v)=>footPoint(p,i,u,v),[0,1],15);
    // At the level of the shoulders the neighboring head's antlers extend
    // into the rectangular torso UV. Exclude them at the mesh boundary.
    surface(g,a.atlas,regions.torso,(u,v)=>bodyPoint(p,u,v),bodyCols,36,y=>y<110?31/418:y<128?15/418:0);
    if(lightChest)F.halo(g,add(r.neck,[3,7]),138,59,'#071329',.78);
    g.save();g.translate(...r.neck);g.rotate(r.headAngle*rad);
    headRig.paint(g,a,r);g.restore();
    // The raised leading edge of the breastplate covers the neck seam.
    g.save();g.translate(...r.core);g.scale(1.17*(.93+.07*(p.yaw+1)*.5),1.17);
    g.translate(-610,-118);
    piece(g,a.atlas,regions.torso,[[557,116],[568,92],[578,83],[576,68],[591,77],
      [606,71],[624,48],[628,71],[641,76],[655,68],[648,88],[660,99],[660,125],[627,145],[580,142]]);
    g.restore();
    // Keep the luminous medallion behind the front arm, including its rim.
    if(lightChest)lightChest(g,p,r);
    armRig.upper(g,a,r,0);
    tassel(g,a,r.ties[1]);tassel(g,a,r.ties[0]);armRig.lower(g,a,r,0);
  }
  function bones(g,p,r){
    const {stroke,circle}=F;
    function path(pts,col,s=1){
      stroke(g,pts,'#092337',8*s);stroke(g,pts,col,3.6*s);
      for(const v of pts){circle(g,v,s*7,'#101832');circle(g,v,s*4.5,col)}
    }
    g.save();g.lineJoin='round';g.lineCap='round';
    const guide=[.12,coreUV[1],.42,.65,.8,.96];
    for(const v of guide)stroke(g,bodyCols.map(u=>bodyPoint(p,u,v)),'#ffe17b',1.6);
    for(const u of bodyCols.slice(1,-1))stroke(g,guide.map(v=>bodyPoint(p,u,v)),'#ffe17b',1.6);
    for(let i of [1,0]){
      const k=r.arms[i],col=i?'#ff8750':'#53ffea';
      path([r.root,footPoint(p,i,.5,.25),r.feet[i]],col);
      path([r.core,k.base,k.elbow,k.wrist,k.fist],col);
      const cap=r.plates[i];
      path([move(cap.origin,[-43,0],cap.angle),cap.origin,move(cap.origin,[43,0],cap.angle)],'#ffdc6d',.66);
    }
    path([r.root,r.core,r.neck,r.ridge,r.nose],'#ffdc6d',.89);
    const at=q=>move(r.neck,q,r.headAngle);
    for(const i of [1,0]){
      const c=r.corals[i],colour=i?'#ff9a70':'#75ffeb';
      path([r.neck,at(c.root),at(c.tip)],colour,.60);
      g.globalAlpha=i?.20+.80*r.eyeLight[1]:1;
      path([r.ridge,r.eyes[i]],colour,.64);
      g.globalAlpha=1;
    }
    r.ties.forEach(q=>path(q,'#ff96e7',.58));g.restore();
  }
  F.Tide={prepare,regions,headRig,armRig,drawArm:armRig.draw,duration,bodyCols,coreUV,sample,solve,bodyPoint,footPoint,actor,bones};
})(globalThis.Flux);
