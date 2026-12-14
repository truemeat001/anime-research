// Joint coordinates in the original RGBA atlas. Engine space: x right, y down, degrees clockwise.
(function (F) {
  'use strict';
  const { hypot, cos, sin, atan2, max, min, PI, sqrt } = Math;
  const rad = PI/180, deg = 180/PI;
  const clamp = (v,a=0,b=1) => min(b,max(a,v));
  const lerp = (a,b,k) => a+(b-a)*k;
  const mod = (v,n) => ((v%n)+n)%n;
  const rot = ([x,y],a) => [x*cos(a*rad)-y*sin(a*rad), x*sin(a*rad)+y*cos(a*rad)];
  const add = (p,q) => [p[0]+q[0],p[1]+q[1]];
  const sub = (p,q) => [p[0]-q[0],p[1]-q[1]];
  const move = (p,q,a) => add(p,rot(q,a));
  const dir = (p,q) => atan2(q[1]-p[1],q[0]-p[0])*deg;
  const dist = (p,q) => hypot(...sub(q,p));
  // 'box': source x, y, width, height. 'a' and 'b': actual paint pivots, not box centers.
  // For a two-pivot part, scale comes from bone length. Single-pivot parts have a fixed scale.
  const skin = {
    id:'flux',image:'assets/flux-parts.png', size:[1254,1254],
    parts:{
      head:  {box:[36,18,389,361], a:[238,328], scale:.429, eye:[339,248]},
      chest: {box:[469,11,305,402],a:[638,404], scale:.508},
      upper: {box:[108,425,226,393],a:[234,512], b:[195,746]},
      lower: {box:[533,436,174,368],a:[625,510], b:[619,765]},
      hand:  {box:[935,472,198,275],a:[1011,520],scale:.24},
      thigh: {box:[78,826,246,425],a:[223,889], b:[187,1211]},
      shin:  {box:[514,829,191,417],a:[631,876], b:[605,1209]},
      shoe:  {box:[813,904,418,270],a:[955,1007],scale:.339,
              contact:[[826,1124],[843,1144],[865,1156],[884,1162],[1090,1162],[1140,1160],[1165,1154],[1190,1140],[1214,1123]], lamp:[952,1125]},
      scarf: {box:[824,138,416,150],a:[1208,174], b:[837,276]}
    }
  };
  // A new skin can override any atlas entry without redefining the motion.
  // Align NOX's sole to the same 155-pixel ankle-to-ground measurement as FLUX.
  const skins={
    flux:{...skin},
    nox:{id:'nox',image:'assets/nox-parts.png',size:[1254,1254],parts:{
      ...skin.parts,
      head:{box:[24,1,407,379],a:[235,329],scale:.429,eye:[331,248]},
      chest:{...skin.parts.chest,a:[638,405]},
      shoe:{...skin.parts.shoe,a:[955,1008],lamp:[952,1126],
        contact:skin.parts.shoe.contact.map(([x,y])=>[x,y+1])}
    }}
  };
  function setSkin(id) {
    if(!Object.hasOwn(skins,id))throw Error('Unknown skin');
    Object.assign(skin,skins[id]);
  }
  const body = {
    thigh:163, shin:146, upper:94, lower:78, neck:[-6,-178], knot:[-60,-164],
    shoulder:[-3,-128], belt:[0,-6], headTip:[47,-92], handTip:[2,45], toe:[70,38],
    ribbons:[{length:268,width:.49,segments:9},{length:228,width:.36,segments:8}]
  };
  function sole(angle) {
    const s=skin.parts.shoe;
    return Math.max(...s.contact.map(p=>rot(sub(p,s.a),angle)[1]*s.scale));
  }
  // Analytic two-bone IK. Maintain one bend side, protect against extension singularities.
  function solveLeg(hip,goal,l1,l2,side=1) {
    const delta=sub(goal,hip), raw=hypot(...delta);
    const v=raw>1e-8 ? delta.map(n=>n/raw) : [0,1];
    const d=clamp(raw,Math.abs(l1-l2)+.001,l1+l2-.001);
    const u=(d*d+l1*l1-l2*l2)/(2*d), h=sqrt(max(0,l1*l1-u*u))*side;
    return {knee:add(hip,[u*v[0]+h*v[1],u*v[1]-h*v[0]]),
      ankle:add(hip,[d*v[0],d*v[1]]),error:Math.abs(raw-d)};
  }
  // Spatially delayed wave on constant-length links. No physics state is needed when seeking.
  function ribbons(p,base) {
    return body.ribbons.map(({length,segments},i)=>{
      const out=[base], {wind,phase,roll,flow}=p;
      for (let j=0;j<segments;j++) {
        const s=(j+.5)/segments, wave=phase-s*6.6-i*1.3;
        const drop=lerp(21,1,wind)+i*(14-6*wind);
        const a=180-drop + (12+7*s-6*wind)*sin(wave)+6*sin(wave*2+.5)
              +flow*(.5+s*.75)+roll;
        out.push(move(out[j],[length/segments,0],a));
      }
      return out;
    });
  }
  function solve(p) {
    const {roll,lean,tilt,arms,feet}=p;
    const hip=[p.x,-p.h], spine=lean+roll;
    const neck=move(hip,body.neck,spine), belt=move(hip,body.belt,spine);
    const head=tilt+roll, eye=move(neck,sub(skin.parts.head.eye,skin.parts.head.a).map(d=>d*skin.parts.head.scale),head);
    const knot=move(hip,body.knot,spine);
    const legs=feet.map(([x,lift,a])=>{
      const target=move(hip,[x,p.h-lift],roll);
      const {knee,ankle,error}=solveLeg(hip,target,body.thigh,body.shin);
      const shoe=a+roll, toe=move(ankle,body.toe,shoe);
      const light=move(ankle,sub(skin.parts.shoe.lamp,skin.parts.shoe.a).map(n=>n*skin.parts.shoe.scale),shoe);
      return {knee,ankle,target,error,shoe,toe,light,clearance:-ankle[1]-sole(shoe)};
    });
    const hands=arms.map(([u,f,w],i)=>{
      // Opposite shoulder protraction and retraction in profile.
      const shoulder=move(hip,add(body.shoulder,[11*sin(u*rad),i?0:3]),spine);
      const elbow=move(shoulder,[0,body.upper],roll-u);
      const wrist=move(elbow,[0,body.lower],roll-f);
      const angle=roll-w;
      return {shoulder,elbow,wrist,angle,tip:move(wrist,body.handTip,angle)};
    });
    return {hip,neck,belt,knot,spine,head,eye,legs,hands,
      headTip:move(neck,body.headTip,head),scarves:ribbons(p,knot)};
  }
  // This hierarchy also drives the overlay and the baked JSON export.
  function bones(r) {
    const b=[];
    const push=(name,parent,a,z,group)=>b.push({name,parent,a,z,group});
    push('spine','root',r.hip,r.neck,'main');
    push('head','spine',r.neck,r.headTip,'main');
    for(const [i,key] of ['near','far'].entries()){
      const {shoulder,elbow,wrist,tip}=r.hands[i], {knee,ankle,toe}=r.legs[i];
      push(key+'.upper','spine',shoulder,elbow,key);
      push(key+'.lower',key+'.upper',elbow,wrist,key);
      push(key+'.hand',key+'.lower',wrist,tip,key);
      push(key+'.thigh','root',r.hip,knee,key);
      push(key+'.shin',key+'.thigh',knee,ankle,key);
      push(key+'.shoe',key+'.shin',ankle,toe,key);
    }
    r.scarves.forEach((chain,i)=>{
      const name='ribbon'+i+'.';
      for(let j=1;j<chain.length;j++)push(name+j,j===1?'spine':name+(j-1),chain[j-1],chain[j],'cloth');
    });
    return b;
  }
  Object.assign(F,{rad,deg,clamp,lerp,mod,rot,move,sub,add,dir,dist,skin,skins,setSkin,body,sole,solveLeg,solve,bones});
})(globalThis.Flux = globalThis.Flux || {});
