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
    {box:[631,562,627,581],pin:[945,1081],scale:.485,eyes:[[861,855],[1031,855]]}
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
    [3.22,40,380,.58,10,8,.966,.89],
    [3.58,63,390,.86,9,6,.962,1],
    [3.74,47,375,.65,2,-1,.973,1],
    [3.86,-28,332,-.28,-9,-8,1.035,1],
    [4.04,-103,296,-1,-18,-15,1.092,.97],
    [4.28,-92,290,-.97,-17,-18,1.07,.61],
    [4.63,-61,327,-.78,-10,-5,1,.46],
    [4.96,-24,317,-.27,-3,-8,1.018,.41],
    [5.24,7,299,.15,0,-18,1.06,.46],
    [5.46,2,289,.43,0,-14,1.075,.65],
    [5.96,-1,375,.65,-3,2,.967,.82],
    [6.46,7,409,.91,0,9,.941,.97],
    [6.82,12,426,1,2,13,.923,1],
    [7.25,4,421,1,0,9,.939,1],
    [7.47,0,435,.96,-2,15,.92,1],
    [7.72,-2,399,.78,-2,-3,.95,1],
    [7.91,-6,330,.64,-2,-18,1.04,1],
    [8.00,-9,286,.56,-2,-21,1.10,1],
    [8.105,-10,260,.51,-3,-24,1.105,1],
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
    [2.55,51,6,172,1,.70],[2.85,68,36,175,1.02,0],[3.16,81,96,173,1.06,0],
    [3.45,86,143,170,1.07,0],[3.60,85,153,166,1.07,0],
    [3.74,71,134,152,1.1,0],[3.85,32,63,123,1.12,0],
    [3.915,-17,-27,98,1.2,0],[4.055,-59,-93,166,1.18,0],
    [4.21,-60,-101,173,1.07,0],[4.46,-36,-80,159,1.04,0],
    [4.82,13,-42,128,1.07,0],[5.16,61,-10,161,1.01,.66],
    [5.43,70,12,177,1,1],[5.72,51,19,178,1,0],
    [6.05,75,55,183,1,0],[6.51,97,117,180,1.02,0],
    [6.85,108,148,178,1.04,0],[7.22,103,142,173,1.04,0],
    [7.48,110,155,183,1.06,0],[7.69,97,127,170,1.10,0],
    [7.87,77,60,169,1.16,0],[7.962,58,14,165,1.16,.16],
    [8,59,4,165,1.1,1],[8.17,65,4,160,1.08,1],[8.6,53,4,170,1,1],
    [9.46,47,4,170,1,1],[10.48,46,4,170,1,1],[12,56,4,172,1,1]
  ];
  const farKeys=[
    [0,54,7,164,.91,1],[2,42,7,162,.91,1],[2.63,42,8,163,.91,.86],
    [3.19,51,20,165,.92,0],[3.63,36,4,158,.90,.9],
    [3.91,41,3,138,.84,0],[4.14,46,14,131,.85,0],[4.56,61,15,160,.89,.75],
    [5.2,53,7,168,.91,1],[5.48,65,7,170,.92,1],[5.78,55,15,170,.94,0],
    [6.2,81,64,177,1,0],[6.51,94,110,182,1,0],
    [6.94,104,145,178,1.02,0],[7.26,100,142,181,1.03,0],
    [7.46,108,155,185,1.04,0],[7.67,102,138,180,1.05,0],
    [7.88,75,61,168,1.1,0],[7.958,56,18,168,1.10,.20],
    [8,59,7,170,1.06,1],[8.18,64,7,169,1.01,1],[8.65,54,7,162,.94,1],
    [10.25,48,7,167,.91,1],[12,54,7,164,.91,1]
  ];
  function sample(time){
    const t=mod(time,duration),[x,H,yaw,lean,nod,width,glow]=curve(mass,t);
    const recoil=(at,rate,fall)=>t>=at?sin((t-at)*rate)*exp(-fall*(t-at)):0;
    const wave=recoil(4.02,22,4.1)*.52+recoil(8,24,3.7);
    const swell=width+.068*wave;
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
  // The pole is the sternum. Upper rows of the mesh follow the ribcage, lower
  // rows are weighted toward the pelvis with delayed lateral and vertical motion.
  function bodyPoint(p,u,v){
    const belly=ease(.29,.72,v),floor=ease(.70,1,v),chest=1-belly;
    const d=sin(PI*clamp(v));
    const mid=p.x*(1-.62*floor)+p.drift*belly*d+(v-.32)*p.lean*(-2.1);
    const span=(510+20*p.yaw)*(1+(p.width-1)*belly+.02*p.breath*chest);
    const seam=(54*p.yaw-11)*chest+(26*p.lagYaw-4)*belly;
    const x=mid+(u-.5)*span+seam*(1-Math.abs(u-.47)*1.52);
    const y=-p.H+(v-.28)*(p.H-37)/.72+p.bob*d*belly+floor*(p.wave*9+3*p.breath);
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
    const prehit=p.t<8?pulse(7.62,7.83,8,8.02,p.t)*(8-p.t)*745:0;
    const skim=i?0:pulse(3.835,3.875,3.93,3.99,p.t);
    const lift=(1-hold)*(1-skim)*(16+19*(i?1:0));
    const elbow=[lerp(natural[0],fixed,hold),min(floor-pad-max(lift,prehit),lerp(natural[1],floor-pad,hold))];
    const fist=add(elbow,heel);
    const tip=add(elbow,contact);
    return {base,elbow,fist,tip,angle,size,pivot,hold,clear:floor-pad-elbow[1],depth:scale};
  }
  // One local transform drives both the upper limb and its two woven rope sockets.
  function upperFrame(i,k){
    const A=i?[620,528]:[227,542],B=i?[651,784]:[152,780];
    const twist=dir(k.base,k.elbow)-90,local=90-dir([0,0],[A[0]-B[0],B[1]-A[1]]);
    const sy=max(.49,dist(k.base,k.elbow)/dist(A,B)),sx=(i?.647:.684)*(1+.06*k.depth);
    const at=(x,y)=>{const v=rot([A[0]-x,y-A[1]],local);return move(k.base,[sx*v[0],sy*v[1]],twist)};
    return {A,twist,local,sx,sy,at};
  }
  function solve(p){
    const core=bodyPoint(p,(610-415)/418,(118-5)/409);
    const neck=[core[0]+(p.face-1)*22+11,core[1]-58+p.lean*.55+3*p.wave];
    const turn=clamp(p.face,-1,1);
    const headAngle=p.nod*.60+p.lean*.55;
    const head=heads[p.view];
    const [ox,oy,w,h]=head.box;
    // A gaze rail ties the painted near eye to the same smooth motion across
    // the four mouth / cheek views. The rear plane follows a smaller amount.
    const gaze=curve([[-1,-75],[-.35,-39],[.4,-10],[1,42]],turn)[0];
    const dx=gaze-(head.eyes[0][0]-head.pin[0])*head.scale;
    const dy=lerp(-101,-109,(turn+1)*.5)-(head.eyes[0][1]-head.pin[1])*head.scale;
    function faceUV(u,v){
      const sideWeight=.36+.64*ease(.04,.40,u)*(1-ease(.72,1,u));
      const plane=ease(.13,.42,v)*(1-ease(.72,.97,v));
      return [(ox+w*u-head.pin[0])*head.scale+dx*sideWeight*(.15+.85*plane),
        (oy+h*v-head.pin[1])*head.scale+dy*plane];
    }
    const eyes=head.eyes.map(([x,y])=>move(neck,faceUV((x-ox)/w,(y-oy)/h),headAngle));
    const front=[p.x+177+min(p.yaw,0)*77,p.H*-1-16+11*p.yaw-43*beat(p.t,3.90,.086)];
    const back=[p.x-166+(-1+max(p.yaw,-1))*12,-p.H-18-7*p.yaw];
    const arms=[arm(p,0,front),arm(p,1,back)];
    const shell=[p.x*.7+40-54*turn,-p.H+21+p.bob*.24];
    const feet=[0,1].map(i=>footPoint(p,i,.5,1));
    const root=bodyPoint(p,.5,.8);
    const link=upperFrame(0,arms[0]);
    const ties=[0,1].map(k=>{
      const out=[k?link.at(250,611):link.at(289,597)],N=8;
      for(let j=0;j<N;j++){
        const q=(j+.5)/N,delay=mod(p.t-.036*j-.075*k,duration);
        const [lastX,lastH]=curve(mass,delay);
        const w=sin(delay*TAU*6/duration+k)*5+8*q+clamp((lastX-p.x)*.56,-67,67)+
          (p.H-lastH)*.13+rebound(delay)*18+k*5;
        out.push(move(out.at(-1),[0,(k?117:151)/N],-w));
      }
      return out;
    });
    return {core,root,neck,shell,arms,feet,ties,eyes,headAngle,faceUV};
  }
  function rebound(t){return t<8?0:sin((t-8)*19)*exp(-(t-8)*3)}
  function tile(g,img,box,a,p,angle,sx,sy=sx){
    const [x,y,w,h]=box;
    g.save();g.translate(...p);g.rotate(angle*rad);g.scale(sx,sy);
    g.drawImage(img,x,y,w,h,x-a[0],y-a[1],w,h);g.restore();
  }
  // Scan-convert a weighted 2D surface using affine bands. All cells in a row
  // share the same top and bottom edges. Common-point UVs drive the light pass.
  function surface(g,img,box,point,columns,n){
    const [x,y,w,h]=box;
    g.save();const mat=g.getTransform();
    for(let j=0;j<n;j++){
      const v=j/n,next=(j+1)/n;
      let a=point(columns[0],v),b=point(columns[0],next);
      for(let k=1;k<columns.length;k++){
        const u=columns[k-1],u2=columns[k],c=point(u2,v),d=point(u2,next);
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
  function upper(g,a,i,k){
    const key=i?'distant':'bicep';
    const {A,twist,local,sx,sy}=upperFrame(i,k);
    g.save();g.translate(...k.base);g.rotate(twist*rad);g.scale(sx,sy);g.rotate(local*rad);g.scale(-1,1);
    const [x,y,w,h]=regions[key];
    g.drawImage(i?a.shade:a.atlas,x,y,w,h,x-A[0],y-A[1],w,h);g.restore();
  }
  function tassel(g,a,points){
    const scale=dist(points[0],points[1])/49;
    for(let j=0;j<4;j++){
      const from=points[j],to=points[j+1];
      tile(g,a.atlas,[1009,433+40*j,72,49],[1044,433+40*j],from,dir(from,to)-90,scale,dist(from,to)/40);
    }
    tile(g,a.atlas,[967,570,156,255],[1043,593],points[4],dir(points[4],points[8])-90,scale,scale*.94);
  }
  function actor(g,a,p,r){
    const lower=i=>{const k=r.arms[i];tile(g,i?a.middle:a.atlas,regions[i?'other':'heavy'],k.pivot,k.elbow,k.angle,k.size)};
    const h=heads[p.view];
    tile(g,a.shade,regions.shell,[1034,251],r.shell,p.lean*.57,1.43,1.19);
    upper(g,a,1,r.arms[1]);lower(1);
    for(const i of [1,0])surface(g,i?a.shade:a.middle,regions.leg,(u,v)=>footPoint(p,i,u,v),[0,1],15);
    surface(g,a.atlas,regions.torso,(u,v)=>bodyPoint(p,u,v),[0,.24,.47,.71,1],30);
    g.save();g.translate(...r.neck);g.rotate(r.headAngle*rad);
    surface(g,a.faces,h.box,r.faceUV,[0,.2,.42,.69,.87,1],24);g.restore();
    upper(g,a,0,r.arms[0]);
    tassel(g,a,r.ties[1]);tassel(g,a,r.ties[0]);lower(0);
  }
  function bones(g,p,r){
    const {stroke,circle}=F;
    function path(pts,col,s=1){
      stroke(g,pts,'#092337',8*s);stroke(g,pts,col,3.6*s);
      for(const v of pts){circle(g,v,s*7,'#101832');circle(g,v,s*4.5,col)}
    }
    g.save();g.lineJoin='round';g.lineCap='round';
    for(const v of [.12,.28,.45,.65,.8,.96])stroke(g,[0,.24,.47,.71,1].map(u=>bodyPoint(p,u,v)),'#ffe17b',1.6);
    for(const u of [.08,.24,.47,.71,.92])stroke(g,[.12,.28,.45,.65,.8,.96].map(v=>bodyPoint(p,u,v)),'#ffe17b',1.6);
    for(let i of [1,0]){
      const k=r.arms[i],col=i?'#ff8750':'#53ffea';
      path([r.root,footPoint(p,i,.5,.25),r.feet[i]],col);
      path([r.core,k.base,k.elbow,k.fist],col);
    }
    path([r.root,r.core,r.neck,r.eyes[0]],'#ffdc6d');r.ties.forEach(q=>path(q,'#ff96e7',.58));g.restore();
  }
  F.Tide={prepare,regions,heads,duration,sample,solve,bodyPoint,footPoint,actor,bones};
})(globalThis.Flux);
