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
  const heads=[
    {box:[10,5,605,535],pin:[315,485],scale:.513,eyes:[[166,292]]},
    {box:[643,7,609,540],pin:[937,488],scale:.514,eyes:[[860,285],[679,294]]},
    {box:[6,567,619,576],pin:[314,1080],scale:.481,eyes:[[293,855],[104,859]]},
    // The first eye is always the same anatomical eye. At full face it is
    // on screen right, not the first eye encountered from the left of the atlas.
    {box:[631,562,627,581],pin:[945,1081],scale:.485,eyes:[[1031,855],[861,855]]}
  ];
  // The brightest and darkest layers use identical UVs. Paint darkness selectively
  // on the far side, and keep the saturated corals and ivory areas intact.
  function prepare({atlas,faces,bg,surge},make){
    const tinted=(color,amount)=>{
      const target=make(atlas.width,atlas.height),g=target.getContext('2d');
      g.drawImage(atlas,0,0);g.globalCompositeOperation='source-atop';
      g.globalAlpha=amount;g.fillStyle=color;g.fillRect(0,0,atlas.width,atlas.height);return target;
    };
    return {atlas,faces,bg,make,surge,shade:tinted('#091c3e',.24),middle:tinted('#0d243a',.09)};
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
  // FK arcs. Column 1 is the angle from hanging straight down, positive outwards.
  // Column 2 is the forearm direction. Then projected bicep length, depth scale,
  // and the mix of the contact constraint (locked hand on the water's surface).
  const nearKeys=[
    [0,56,4,172,1,1],[1.89,53,4,172,1,1],[2.15,48,7,170,1,1],
    [2.55,45,12,169,1,.72],[2.85,58,46,175,1.02,0],[3.16,76,106,176,1.06,0],
    [3.42,89,143,174,1.07,0],[3.55,92,149,174,1.07,0],
    [3.67,78,131,176,1.08,0],[3.78,48,81,167,1.08,0],
    [3.86,8,20,145,1.06,0],[3.9,-15,-12,147,1.065,0],
    [3.985,-53,-67,165,1.095,0],[4.115,-71,-98,182,1.09,0],
    [4.26,-66,-95,178,1.07,0],[4.46,-38,-86,168,1.04,0],
    [4.72,24,-65,166,1.02,0],[4.98,59,-25,166,1,.02],
    [5.2,57,0,166,1,.63],[5.38,68,9,177,1,1],[5.62,65,12,171,1,.81],
    [5.89,62,37,174,1,0],[6.16,78,73,180,1,0],[6.51,102,131,180,1.02,0],
    [6.85,111,158,178,1.04,0],[7.21,107,154,175,1.04,0],
    [7.47,118,169,180,1.06,0],[7.68,101,136,172,1.08,0],
    [7.84,98,71,170,1.10,0],[7.95,89,22,164,1.11,.46],
    [8,59,4,165,1.1,1],[8.17,65,4,160,1.08,1],[8.6,53,4,170,1,1],
    [9.46,47,4,170,1,1],[10.48,46,4,170,1,1],[12,56,4,172,1,1]
  ];
  const farKeys=[
    // The off arm takes the weight of the sweeping torso. Release it only
    // when both shoulders actually initiate the second lift.
    [0,54,7,164,.91,1],[2,42,7,162,.91,1],[3.58,46,7,164,.96,1],
    [4.25,50,7,165,.91,1],[5.47,59,6,170,.92,1],[5.72,55,19,167,.95,.59],
    [6,66,44,165,.97,0],[6.25,80,89,175,.99,0],[6.58,104,135,180,1.01,0],
    [6.94,111,160,178,1.02,0],[7.26,107,155,181,1.03,0],
    [7.45,116,171,179,1.04,0],[7.69,100,139,180,1.05,0],
    [7.86,96,65,170,1.08,0],[7.95,89,24,163,1.085,.38],
    [8,59,7,170,1.06,1],[8.18,64,7,169,1.01,1],[8.65,54,7,162,.94,1],
    [10.25,48,7,167,.91,1],[12,54,7,164,.91,1]
  ];
  function sample(time){
    const t=mod(time,duration),[x,H,yaw,lean,nod,width,glow]=curve(mass,t);
    const recoil=(at,rate,fall)=>t>=at?sin((t-at)*rate)*exp(-fall*(t-at)):0;
    const wave=recoil(4.02,22,4.1)*.52+recoil(8,24,3.7);
    const swell=width+.052*wave;
    const [lagX,lagH,lagYaw]=curve(mass,mod(t-.105,duration));
    const drift=clamp((lagX-x)*.32,-43,43);
    const bob=clamp((H-lagH)*.16,-14,14)+wave*12;
    const [,,face]=curve(mass,mod(t+.067,duration));
    const view=face<-.68?0:face<.05?1:face<.72?2:3;
    const eye=clamp(glow+beat(t,2,.09)*.48);
    const breath=sin(tau(t)*3);
    return {t,x,H,yaw,lean,nod,width:swell,glow,bob,drift,wave,face,view,eye,lagYaw,breath,
      near:curve(nearKeys,t),far:curve(farKeys,t)};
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
  function arm(p,i,base){
    const s=i?-1:1,[upper,lower,L,scale,mix]=i?p.far:p.near,hold=clamp(mix);
    // Uppers and forearms do not inherit the squashing scale of the soft belly.
    const natural=move(base,[0,L],-s*upper);
    const inclination=lerp(lower,i?6:4,hold);
    const angle=(i?-9:5)-s*inclination;
    const size=(i?.662:.695)*scale;
    const pivot=i?[254,875]:[602,875],knuckle=i?[201,1199]:[628,1198];
    const hull=i?[[93,1180],[95,1185],[112,1219],[116,1225],[121,1230],[123,1231],[126,1232],[158,1239],[200,1241],[210,1241],[258,1238],[268,1237],[273,1236],[277,1235],[283,1233],[286,1231],[316,1204],[319,1201],[321,1198],[323,1194],[333,1166],[335,1159]]:
      [[488,1171],[489,1177],[490,1180],[504,1210],[507,1216],[512,1221],[515,1223],[517,1224],[520,1225],[569,1240],[574,1241],[587,1242],[648,1244],[661,1244],[704,1238],[710,1236],[714,1234],[734,1222],[740,1216],[742,1213],[746,1205],[759,1175],[760,1171]];
    const pad=max(...hull.map(q=>rot(sub(q,pivot).map(v=>(v+.5)*size),angle)[1]));
    const floor=i?-9:1;
    const heel=move([0,0],sub(knuckle,pivot).map(v=>v*size),angle);
    const contact=rot(sub(i?[158.5,1239.5]:[661.5,1244.5],pivot).map(v=>v*size),angle);
    const fixed=s*(i?350:389)-contact[0];
    // Keep the descent above the surface until the hit cue, even when
    // foreshortening makes the unrestrained FK solution reach it too early.
    const prehit=p.t<8?pulse(7.62,7.83,8,8.02,p.t)*(8-p.t)*1080:0;
    const skim=i?0:pulse(3.835,3.875,3.93,3.99,p.t);
    const lift=(1-hold)*(1-skim)*(i?38:24+21*beat(p.t,4.82,.18));
    const elbow=[lerp(natural[0],fixed,hold),min(floor-pad-max(lift,prehit),lerp(natural[1],floor-pad,hold))];
    const fist=add(elbow,heel);
    const tip=add(elbow,contact);
    return {base,elbow,fist,tip,angle,size,pivot,hold,clear:floor-pad-elbow[1],depth:scale};
  }
  // Independent shoulder plates sit on the clavicles. Only part of upper-arm
  // elevation reaches a plate; the woven cord inherits this same transform.
  function pauldron(p,i,k){
    const s=i?-1:1,d=sub(k.elbow,k.base);
    const raise=Math.atan2(s*d[0],d[1])/rad;
    const shrug=ease(52,113,raise);
    const angle=.32*p.lean-s*clamp(.25*(raise-20),-16,26);
    const pin=i?[629,546]:[224,543],size=i?.649:.682;
    const origin=add(k.base,[(13+16*shrug)*s,-9-23*shrug]);
    return {origin,angle,pin,size};
  }
  function plateSocket({origin,angle,pin,size},x,y){
    return move(origin,[(pin[0]-x)*size,(y-pin[1])*size],angle);
  }
  function solve(p){
    const core=bodyPoint(p,...coreUV);
    const turn=clamp(p.face,-1,1);
    const frontal=ease(-.6,.95,turn),bow=-p.nod*frontal;
    const neck=[core[0]+(turn-1)*14,core[1]-70+.36*bow+2*p.wave];
    // A nod becomes vertical travel when looking directly at the camera.
    const headAngle=p.nod*lerp(.56,.045,frontal)+p.lean*.36;
    const head=heads[p.view];
    const [ox,oy,w,h]=head.box;
    // A gaze rail ties the painted near eye to the same smooth motion across
    // the four mouth / cheek views. The rear plane follows a smaller amount.
    const [gaze,farGaze]=curve([[-1,-76,-141],[-.35,-39,-132],[.4,-10,-101],[1,41.71,-40.74]],turn);
    // Match the mask's red ridge independently of the eye spacing. Without this
    // third anchor the ridge moves by 25 units even with both pupils registered.
    const ridgeX=[73,716,147,946][p.view],ridgeU=(ridgeX-ox)/w;
    const ridgeGoal=curve([[-1,-123],[-.35,-114],[.05,-99],[.4,-80],[.72,-32],[1,0]],turn)[0];
    const ridgeShift=ridgeGoal-(ridgeX-head.pin[0])*head.scale;
    const dx=gaze-(head.eyes[0][0]-head.pin[0])*head.scale;
    const fx=head.eyes.length===2?farGaze-(head.eyes[1][0]-head.pin[0])*head.scale:dx;
    const dy=lerp(-101,-109,(turn+1)*.5)-(head.eyes[0][1]-head.pin[1])*head.scale;
    const eyeU=head.eyes.map(q=>(q[0]-ox)/w);
    const faceColumns=[0,...(eyeU.length===2?[eyeU[1]]:[]),ridgeU,eyeU[0],.82,1];
    function faceUV(u,v){
      const focus=p.view===0?dx:u<ridgeU
        ?lerp(fx,ridgeShift,clamp((u-eyeU[1])/(ridgeU-eyeU[1])))
        :lerp(ridgeShift,dx,clamp((u-ridgeU)/(eyeU[0]-ridgeU)));
      const plane=ease(.13,.42,v)*(1-ease(.72,.97,v));
      return [(ox+w*u-head.pin[0])*head.scale+focus*(.10+.90*plane),
        (oy+h*v-head.pin[1])*head.scale+(dy+.42*bow)*plane];
    }
    const eyes=head.eyes.map(([x,y])=>move(neck,faceUV((x-ox)/w,(y-oy)/h),headAngle));
    const across=pulse(3.645,4.085,4.25,5.16,p.t),raise=pulse(5.65,6.74,7.50,7.94,p.t);
    const front=[p.x*.78+188+min(p.yaw,0)*36-140*across,
      -p.H-17-10*raise-55*beat(p.t,3.89,.148)+12*across];
    const back=[p.x*.46-186+51*across+10*raise,-p.H-12-16*raise+18*across];
    const arms=[arm(p,0,front),arm(p,1,back)];
    const shell=[p.x*.65+38*(1-p.yaw),-p.H+21+p.bob*.24];
    const feet=[0,1].map(i=>footPoint(p,i,.5,1));
    const root=bodyPoint(p,.5,.8);
    const plates=arms.map((arm,i)=>pauldron(p,i,arm));
    const link=plates[0];
    const ties=[0,1].map(k=>{
      const out=[k?plateSocket(link,252,611):plateSocket(link,291,624)],N=8;
      for(let j=0;j<N;j++){
        const q=(j+.5)/N,delay=mod(p.t-.036*j-.075*k,duration);
        const [lastX,lastH]=curve(mass,delay);
        const w=sin(delay*TAU*6/duration+k)*5+8*q+clamp((lastX-p.x)*.56,-67,67)+
          (p.H-lastH)*.13+rebound(delay)*18+k*5;
        out.push(move(out.at(-1),[0,(k?117:151)/N],-w));
      }
      return out;
    });
    return {core,root,neck,shell,arms,feet,ties,eyes,headAngle,faceUV,faceColumns,plates};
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
  // The two parts share atlas space but have separate silhouettes and pivots.
  const capEdges=[
    [[80,420],[370,420],[370,680],[289,681],[270,673],[249,655],[230,645],[217,621],
     [207,592],[205,567],[180,566],[152,577],[128,597],[119,580],[80,567]],
    [[487,425],[778,425],[778,590],[744,574],[723,549],[701,548],[681,559],
     [667,577],[636,587],[610,582],[596,568],[548,550],[533,531],[509,554],[484,549]]
  ];
  const muscleEdges=[
    [[71,602],[200,602],[216,631],[230,651],[253,670],[279,682],[305,694],[305,830],[70,830]],
    [[491,565],[551,565],[591,577],[619,592],[656,592],[705,568],[773,576],[773,832],[491,832]]
  ];
  function piece(g,img,box,pts){
    g.beginPath();g.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);
    g.closePath();g.clip();g.drawImage(img,...box,...box);
  }
  function upper(g,a,i,r){
    const key=i?'distant':'bicep',k=r.arms[i],c=r.plates[i];
    const A=i?[637,603]:[164,620],B=i?[649,777]:[152,779];
    const local=90-dir([0,0],[A[0]-B[0],B[1]-A[1]]);
    const sy=dist(k.base,k.elbow)/dist(A,B),sx=(i?.70:.765)*(1+.05*k.depth);
    g.save();g.translate(...k.base);g.rotate((dir(k.base,k.elbow)-90)*rad);
    g.scale(-sx,sy);g.rotate(-local*rad);g.translate(-A[0],-A[1]);
    piece(g,i?a.shade:a.atlas,regions[key],muscleEdges[i]);g.restore();
    g.save();g.translate(...c.origin);g.rotate(c.angle*rad);
    g.scale(-c.size,c.size);g.translate(-c.pin[0],-c.pin[1]);
    piece(g,i?a.middle:a.atlas,regions[key],capEdges[i]);g.restore();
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
    const lower=i=>{const k=r.arms[i];tile(g,i?a.middle:a.atlas,regions[i?'other':'heavy'],k.pivot,k.elbow,k.angle,k.size)};
    const h=heads[p.view];
    tile(g,a.shade,regions.shell,[1034,251],r.shell,p.lean*.57,1.43,1.19);
    upper(g,a,1,r);lower(1);
    for(const i of [1,0])surface(g,i?a.shade:a.middle,regions.leg,(u,v)=>footPoint(p,i,u,v),[0,1],15);
    // At the level of the shoulders the neighboring head's antlers extend
    // into the rectangular torso UV. Exclude them at the mesh boundary.
    surface(g,a.atlas,regions.torso,(u,v)=>bodyPoint(p,u,v),bodyCols,36,y=>y<110?31/418:y<128?15/418:0);
    g.save();g.translate(...r.neck);g.rotate(r.headAngle*rad);
    surface(g,a.faces,h.box,r.faceUV,r.faceColumns,28);g.restore();
    // The raised leading edge of the breastplate covers the neck seam.
    g.save();g.translate(...r.core);g.scale(1.17*(.93+.07*(p.yaw+1)*.5),1.17);
    g.translate(-610,-118);
    piece(g,a.atlas,regions.torso,[[557,116],[568,92],[578,83],[576,68],[591,77],
      [606,71],[624,48],[628,71],[641,76],[655,68],[648,88],[660,99],[660,125],[627,145],[580,142]]);
    g.restore();
    // Keep the luminous medallion behind the front arm, including its rim.
    if(lightChest)lightChest(g,p,r);
    upper(g,a,0,r);
    tassel(g,a,r.ties[1]);tassel(g,a,r.ties[0]);lower(0);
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
      path([r.core,k.base,k.elbow,k.fist],col);
      const cap=r.plates[i];
      path([move(cap.origin,[-43,0],cap.angle),cap.origin,move(cap.origin,[43,0],cap.angle)],'#ffdc6d',.66);
    }
    path([r.root,r.core,r.neck,r.eyes[0]],'#ffdc6d');r.ties.forEach(q=>path(q,'#ff96e7',.58));g.restore();
  }
  F.Tide={prepare,regions,heads,duration,bodyCols,coreUV,sample,solve,bodyPoint,footPoint,actor,bones};
})(globalThis.Flux);
