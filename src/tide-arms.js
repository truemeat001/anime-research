// TIDEMAKER arm controls. Atlas dimensions and cue times are specific to
// this character. The two sleeve axes are measured from hanging vertically.
(function(F){
  'use strict';
  const {sin,cos,abs,PI,hypot,max,min}=Math;
  const {add,sub,move,rot,dist,dir,rad,mod,clamp,lerp,ease,pulse,beat,curve}=F;

  // t, humerus elevation, bracer elevation, projected upper length,
  // angle toward the camera, approach, wrist curl and contact weight.
  // Clavicle, elbow, wrist and knuckles turn on different beats.
  const nearKeys=[
    [0,55,4,177,13,0,0,1],[1.89,53,4,177,15,0,0,1],
    [2.15,48,5,174,11,0,0,1],[2.53,44,10,177,23,.02,-8,.80],
    [2.84,54,43,182,29,.19,-13,0],[3.13,65,109,183,24,.33,-14,0],
    [3.43,81,151,181,21,.40,3,0],[3.55,87,155,182,15,.42,11,0],
    [3.67,71,128,183,24,.52,14,0],[3.78,43,72,181,39,.75,13,0],
    [3.86,6,14,177,46,.94,6,0],[3.90,-16.5,-15,176,48,1,4,0],
    [3.99,-56,-72,182,35,.88,6,0],[4.115,-75,-91,190,25,.70,-13,0],
    [4.26,-68,-83,186,27,.60,-15,0],[4.47,-33,-67,183,38,.54,-9,0],
    [4.67,21,-56,180,45,.51,-10,0],[4.82,52,-36,179,46,.47,-10,0],
    [5.03,65,-10,177,38,.34,-7,.09],[5.20,64,4,178,19,.11,-4,.76],
    [5.38,66,8,180,16,.03,0,1],[5.57,64,9,177,18,.05,0,.90],
    [5.84,58,36,176,31,.23,-9,0],[6.14,88,62,183,42,.36,-10,0],
    [6.46,103,128,182,31,.42,-13,0],[6.79,99,166,186,19,.48,4,0],
    [7.12,96,159,181,25,.45,10,0],[7.28,100,157,179,27,.42,5,0],
    [7.47,116,177,183,14,.51,8,0],[7.63,111,149,184,19,.60,15,0],
    [7.80,93,92,181,39,.81,10,0],[7.91,77,39,179,43,.95,4,.24],
    [7.97,73,10,180,29,.87,-1,.79],[8,71,4,181,21,.77,0,1],
    [8.14,66,4,177,18,.67,0,1],[8.48,54,4,178,14,.18,0,1],
    [8.86,55,4,177,13,0,0,1],[12,55,4,177,13,0,0,1]
  ];
  const farKeys=[
    [0,54,7,174,14,0,0,1],[2,44,7,176,10,0,0,1],
    [3.58,43,7,174,8,.14,0,1],[4.23,47,8,171,19,.08,0,1],
    [5.47,58,6,173,14,.02,0,1],[5.76,54,16,171,22,.09,-6,.60],
    [6.02,71,46,172,31,.20,-10,0],[6.32,94,89,179,36,.33,-13,0],
    [6.61,105,145,181,24,.39,-4,0],[6.95,104,166,185,18,.52,8,0],
    [7.23,103,155,183,22,.53,9,0],[7.485,114,174,184,13,.62,6,0],
    [7.67,108,136,180,23,.68,11,0],[7.81,93,88,175,37,.80,13,0],
    [7.92,78,36,174,39,.89,5,.27],[7.97,71,10,177,26,.84,-2,.73],
    [8,70,6,177,18,.74,0,1],[8.16,65,6,174,18,.58,0,1],
    [8.55,54,7,174,14,.11,0,1],[9.1,52,7,173,14,0,0,1],[12,54,7,174,14,0,0,1]
  ];

  const art=[
    {upper:[76,419,298,409],lower:[477,833,299,418],shoulder:[167,620],end:[152,779],
      pivot:[602,875],wrist:[630,1095],knuckle:[628,1198],sole:[661.5,1244.5],
      rest:1,scale:.695,ground:[389,1],
      hull:[[488,1171],[489,1177],[490,1180],[504,1210],[507,1216],[512,1221],[515,1223],[517,1224],
        [520,1225],[569,1240],[574,1241],[587,1242],[648,1244],[661,1244],[704,1238],[710,1236],
        [714,1234],[734,1222],[740,1216],[742,1213],[746,1205],[759,1175],[760,1171]]},
    {upper:[484,419,292,412],lower:[78,831,270,417],shoulder:[633,609],end:[649,777],
      pivot:[254,875],wrist:[203,1095],knuckle:[201,1199],sole:[158.5,1239.5],
      rest:-3,scale:.618,ground:[-350,-9],
      hull:[[93,1180],[95,1185],[112,1219],[116,1225],[121,1230],[123,1231],[126,1232],
        [158,1239],[200,1241],[210,1241],[258,1238],[268,1237],[273,1236],[277,1235],
        [283,1233],[286,1231],[316,1204],[319,1201],[321,1198],[323,1194],[333,1166],[335,1159]]}
  ];
  function sample(t){return {near:curve(nearKeys,t),far:curve(farKeys,t)}}

  // A short transition zone in the water constraint removes the angular
  // kink of clamping a moving elbow directly to a plane.
  function nonnegative(x,radius){
    if(x<=-radius)return 0;
    if(x>=radius)return x;
    return (x+radius)**2/(4*radius);
  }
  const skimGap=[[3.76,207],[3.81,94],[3.85,18],[3.88,0],[3.926,0],[3.965,49],[4.02,130],[4.08,189]];
  // A key past impact preserves the downward tangent right up to contact.
  const strikeGap=[[7.76,422],[7.85,215],[7.91,105],[7.965,43],[8,0],[8.04,-54]];

  function solveArm(p,i,base){
    const t=p.t,s=i?-1:1,part=art[i],{pivot,wrist:pin,scale,ground}=part;
    const [upper,lower,L,pitch,z,flex,weight]=i?p.far:p.near;
    const hold=clamp(weight),load=clamp(325-p.H,-65,55);
    const brace=i?-9-load*.135-3*beat(t,4.19,.46):3.5+.19*load;
    const swung=(i?-9:5)-s*lower;
    const sleeve=lerp(swung,brace,hold),angle=lerp(swung-s*flex,part.rest,hold);
    const sx=scale*(1+.146*z),sy=scale*(1+.088*z)*cos(pitch*rad);
    const size=scale*(1+.198*z);
    const gauntlet=rot([(pin[0]-pivot[0])*sx,(pin[1]-pivot[1])*sy],sleeve);
    const hand=q=>rot([(q[0]-pin[0])*size,(q[1]-pin[1])*size],angle);
    const tipDelta=hand(part.sole);
    const ax=sin(angle*rad)*size,ay=cos(angle*rad)*size;
    let pad=-Infinity;
    for(const [x,y] of part.hull)pad=max(pad,(x+.5-pin[0])*ax+(y+.5-pin[1])*ay);
    const natural=move(base,[0,L],-s*upper);
    const planted=rot([(part.sole[0]-pin[0])*size,(part.sole[1]-pin[1])*size],part.rest);
    const aligned=rot([(pin[0]-pivot[0])*sx,(pin[1]-pivot[1])*sy],brace);
    const locked=ground[0]-planted[0]-aligned[0];
    const floor=ground[1]-pad-gauntlet[1];
    const margin=i?27:20+23*beat(t,4.81,.20);
    let gap=(1-hold)*(margin+nonnegative(floor-natural[1]-margin,28));
    if(!i&&t>3.76&&t<4.08){
      gap=lerp(gap,curve(skimGap,t)[0],pulse(3.76,3.84,3.96,4.08,t));
    }
    if(t>7.76&&t<8)gap=lerp(gap,curve(strikeGap,t)[0],ease(7.76,7.91,t));
    const elbow=[lerp(natural[0],locked,hold),floor-gap];
    const wrist=add(elbow,gauntlet),fist=add(wrist,hand(part.knuckle)),tip=add(wrist,tipDelta);
    const bend=mod(dir(elbow,wrist)-dir(base,elbow)+180,360)-180;
    return {base,elbow,wrist,fist,tip,angle,sleeve,bend,sx,sy,size,pitch,pivot:pin,hold,clear:gap,depth:z};
  }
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
    const across=pulse(3.645,4.085,4.25,5.16,p.t),raise=pulse(5.67,6.72,7.49,7.94,p.t);
    const front=[p.x*.78+183+min(p.yaw,0)*34-132*across+12*raise,
      -p.H-20-23*raise-55*beat(p.t,3.89,.148)+10*across-34*beat(p.t,4.622,.218)];
    const back=[p.x*.49-180+58*across+11*raise+18*beat(p.t,8.093,.32),-p.H-14-22*raise+23*across];
    const arms=[solveArm(p,0,front),solveArm(p,1,back)];
    const plates=arms.map((k,i)=>pauldron(p,i,k));
    return {arms,plates};
  }
  // Shoulder fittings and muscle come from different contours of the same
  // painting. Round off the proximal end where a high lift exposes the cut.
  const capEdges=[
    [[80,420],[370,420],[370,680],[289,681],[270,673],[249,655],[230,645],[217,621],
     [207,592],[205,567],[180,566],[152,577],[128,597],[119,580],[80,567]],
    [[487,425],[778,425],[778,590],[744,574],[723,549],[701,548],[681,559],
     [667,577],[636,587],[610,582],[596,568],[548,550],[533,531],[509,554],[484,549]]
  ];
  const muscleEdges=[
    [[81,676],[88,634],[104,614],[125,601],[151,588],[178,579],[200,582],[210,617],
     [226,643],[249,663],[275,684],[288,706],[259,831],[74,831]],
    [[494,646],[516,594],[535,571],[553,565],[591,577],[619,592],[656,592],
     [697,572],[720,570],[747,586],[762,624],[773,699],[756,832],[491,832]]
  ];
  function clip(g,poly){
    g.beginPath();g.moveTo(...poly[0]);for(let j=1;j<poly.length;j++)g.lineTo(...poly[j]);
    g.closePath();g.clip();
  }
  function plate(g,a,r,i){
    const c=r.plates[i],box=art[i].upper;
    g.save();g.translate(...c.origin);g.rotate(c.angle*rad);
    g.scale(-c.size,c.size);g.translate(-c.pin[0],-c.pin[1]);clip(g,capEdges[i]);
    g.drawImage(i?a.middle:a.atlas,...box,...box);g.restore();
  }

  // Transverse muscle sections retain girth in a bent or foreshortened arm.
  // The source centreline joins the shoulder and elbow exactly; its two ends
  // are pinned even when the middle bulges or the elbow changes direction.
  function shape(k,i,y){
    const {shoulder:A,end:B}=art[i],u=(y-A[1])/(B[1]-A[1]),L=dist(k.base,k.elbow);
    const belly=pulse(-.27,.29,.48,1,u),joint=pulse(.44,.93,1.02,1.31,u);
    const curl=sin(k.bend*rad),load=clamp((184-L)/190,-.12,.19);
    const sx=(i?.739:.789)*(1+.12*k.depth+.49*load+
      (.06+.15*abs(curl))*belly+(.14+.17*abs(curl))*joint);
    const bow=sin(PI*clamp(u))*((i?-1:1)*(4+11*k.depth)-6*curl*belly);
    return {sx,center:lerp(A[0],B[0],u),bow,along:L*u};
  }
  function upperLocal(k,i,x,y){
    const {sx,center,bow,along}=shape(k,i,y);
    return [bow+(center-x)*sx,along];
  }
  function upperPoint(k,i,x,y){
    return move(k.base,upperLocal(k,i,x,y),dir(k.base,k.elbow)-90);
  }
  const muscleRows=art.map(({shoulder,end,upper},i)=>{
    const limits=[i?563:577,shoulder[1],end[1],upper[1]+upper[3]];
    const cuts=[];
    for(const [n,count] of [4,16,5].entries()){
      for(let j=0;j<count;j++)cuts.push(lerp(limits[n],limits[n+1],j/count));
    }
    return [...cuts,limits[3]];
  });
  function muscle(g,a,r,i){
    const k=r.arms[i],tex=i?a.shade:a.atlas;
    const [x,,w]=art[i].upper,cuts=muscleRows[i];
    g.save();g.translate(...k.base);g.rotate((dir(k.base,k.elbow)-90)*rad);
    clip(g,muscleEdges[i].map(v=>upperLocal(k,i,...v)));
    let first=shape(k,i,cuts[0]);
    for(let j=0;j+1<cuts.length;j++){
      const y=cuts[j],step=cuts[j+1]-y,last=shape(k,i,cuts[j+1]);
      const sx=.5*(first.sx+last.sx),ox=first.bow+(first.center-x)*sx;
      const skew=(last.bow-first.bow+(last.center-first.center)*sx)/step;
      const height=step+(j+2===cuts.length?0:.78);
      g.save();g.transform(-sx,0,skew,(last.along-first.along)/step,ox,first.along);
      g.drawImage(tex,x,y,w,height,0,0,w,height);g.restore();
      first=last;
    }
    g.restore();
  }
  // Under the movable plate use the dark deltoid texture. The rounded
  // bearing covers the flat edge formerly exposed by an overhead reach.
  function shoulder(g,a,r,i){
    const k=r.arms[i],source=i?[646,734]:[147,742];
    const radius=(i?65:63)*(1+.06*k.depth);
    g.save();g.translate(lerp(k.base[0],k.elbow[0],.18),lerp(k.base[1],k.elbow[1],.18));
    g.rotate((dir(k.base,k.elbow)-90)*rad);
    g.beginPath();g.ellipse(0,0,radius,radius*.97,0,0,2*PI);g.clip();
    g.drawImage(a.shade,source[0]-43,source[1]-40,86,80,
      -radius,-radius,2*radius,2*radius);g.restore();
  }
  // A short intermediate joint rounds the outside fold without stretching
  // either the knuckles or the metal shell over the elbow.
  function elbow(g,a,r,i){
    const k=r.arms[i],source=i?[651,747]:[148,748],flex=abs(sin(k.bend*rad));
    const radius=(i?43:47)+5*k.depth+9*flex;
    g.save();g.translate(...k.elbow);g.rotate((dir(k.base,k.elbow)-90+k.bend*.5)*rad);
    g.beginPath();g.ellipse(0,0,radius,radius*.88,0,0,PI*2);g.clip();
    g.drawImage(i?a.shade:a.atlas,source[0]-48,source[1]-44,96,88,
      -radius,-radius*.88,2*radius,1.76*radius);g.restore();
  }

  // Blend two rigid frames at the cuff. Distal rows move entirely with the
  // hand so every contact pixel uses exactly the transform solved above.
  const rows=[990,1018,1046,1074,1095,1116,1137,1158];
  const columns=art.map(({lower:[x,,w],wrist:[cx]})=>[x,(x+cx)/2,cx,(cx+x+w)/2,x+w]);
  function forePoint(k,i,x,y){
    const {pivot,wrist}=art[i];
    const a=move(k.elbow,[(x-pivot[0])*k.sx,(y-pivot[1])*k.sy],k.sleeve);
    const b=move(k.wrist,[(x-wrist[0])*k.size,(y-wrist[1])*k.size],k.angle);
    const weight=ease(rows[0],rows.at(-1),y);
    return [lerp(a[0],b[0],weight),lerp(a[1],b[1],weight)];
  }
  function wristGrid(k,i){
    return rows.map(y=>columns[i].map(x=>forePoint(k,i,x,y)));
  }
  function triangle(g,img,o,x,y,u,v,du,dv){
    const ax=(x[0]-o[0])/du,ay=(x[1]-o[1])/du;
    const bx=(y[0]-o[0])/dv,by=(y[1]-o[1])/dv;
    const su=du>0?1:-1,sv=dv>0?1:-1;
    g.save();g.transform(ax,ay,bx,by,o[0],o[1]);
    g.beginPath();g.moveTo(-1*su,-1*sv);g.lineTo(du+3*su,-1*sv);
    g.lineTo(-1*su,dv+3*sv);g.closePath();g.clip();
    g.drawImage(img,u+min(0,du)-1,v+min(0,dv)-1,abs(du)+2,abs(dv)+2,
      min(0,du)-1,min(0,dv)-1,abs(du)+2,abs(dv)+2);g.restore();
  }
  function lower(g,a,r,i){
    const k=r.arms[i],part=art[i],tex=i?a.middle:a.atlas;
    const [x,y,w,h]=part.lower,u=rows[0]+1,v=rows.at(-1)-1;
    g.save();g.translate(...k.elbow);g.rotate(k.sleeve*rad);g.scale(k.sx,k.sy);
    g.translate(-part.pivot[0],-part.pivot[1]);
    g.drawImage(tex,x,y,w,u-y,x,y,w,u-y);g.restore();
    const grid=wristGrid(k,i),cuts=columns[i];
    for(let j=0;j+1<rows.length;j++)for(let c=0;c+1<cuts.length;c++){
      const dy=rows[j+1]-rows[j],left=cuts[c],dx=cuts[c+1]-left;
      const A=grid[j][c],B=grid[j][c+1],C=grid[j+1][c],D=grid[j+1][c+1];
      triangle(g,tex,A,B,C,left,rows[j],dx,dy);
      triangle(g,tex,D,C,B,left+dx,rows[j+1],-dx,-dy);
    }
    g.save();g.translate(...k.wrist);g.rotate(k.angle*rad);g.scale(k.size,k.size);
    g.translate(-part.wrist[0],-part.wrist[1]);
    g.drawImage(tex,x,v,w,y+h-v,x,v,w,y+h-v);g.restore();
  }
  function upper(g,a,r,i){
    shoulder(g,a,r,i);elbow(g,a,r,i);muscle(g,a,r,i);plate(g,a,r,i);
  }
  function draw(g,a,p,r,i,options={}){
    if(!options.noUpper)upper(g,a,r,i);
    if(!options.noLower)lower(g,a,r,i);
  }
  F.TideArms={art,sample,solve,plateSocket,upperPoint,forePoint,wristGrid,rows,columns,upper,lower,draw};
})(globalThis.Flux);
