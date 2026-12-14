// Three-quarter rig. The bones are solved in (lateral, height, forward) space.
// The parts remain 2D illustrations, with fixed front three-quarter artwork.
(function(F){
  'use strict';
  const {sin,cos,hypot,min,max,abs,sqrt,PI}=Math;
  const {lerp,clamp,mod,ease,pulse,beat,rad,curve,add,sub,dir,dist,move}=F;
  const duration=7.2, yaw=39*rad, C=cos(yaw), S=sin(yaw);
  const sum=(a,b)=>a.map((v,i)=>v+b[i]), minus=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0), times=(a,s)=>a.map(x=>x*s);
  const norm=a=>times(a,1/max(.000001,hypot(...a)));
  const lens=2040, level=446;
  function project([x,h,z]) {
    const depth=z*C-x*S, s=lens/(lens-depth);
    return [(x*C+z*S)*s,(level-h)*s-level,s];
  }
  function legIK(start,target,pole) {
    const v=minus(target,start),raw=hypot(...v),A=160,B=153;
    const D=clamp(raw,A-B+.01,A+B-.01),a=norm(v),b=norm(minus(pole,times(a,dot(pole,a))));
    const d=(A*A-B*B+D*D)/(2*D);
    const knee=sum(start,sum(times(a,d),times(b,sqrt(max(0,A*A-d*d)))));
    return {knee,ankle:sum(start,times(a,D)),error:abs(raw-D)};
  }
  const parts={
    helmet:[[53,0,238,303],[174,259],.558],
    body:[[331,10,283,310],[486,307],.616,[486,47]],
    belt:[[636,93,283,197],[774,174],.504],
    silk:[[926,101,324,132],[1215,147],.58,[939,217]],
    upper0:[[54,326,216,295],[179,407],.454,[134,563]],
    upper1:[[680,326,206,294],[762,410],.45,[802,562]],
    fore0:[[377,363,175,251],[462,418],.414,[458,579]],
    fore1:[[1014,358,171,260],[1093,416],.412,[1102,580]],
    hand0:[[65,951,193,280],[155,998],.246],
    hand1:[[386,963,177,271],[466,1003],.25],
    thigh0:[[45,626,217,313],[168,684],.506,[144,895]],
    thigh1:[[676,626,221,312],[773,685],.505,[825,894]],
    shin0:[[382,625,164,315],[478,679],.492,[458,905]],
    shin1:[[1015,626,160,314],[1100,677],.487,[1096,903]],
    foot0:[[670,948,205,285],[775,1051],.381],
    foot1:[[947,959,287,275],[1073,1058],.385]
  };
  // Ankle heights on the two different sole profiles. The anchors belong to the
  // projected foot, so a flat foot's lowest point coincides with its ground point.
  const profile=[
    [[-87,123],[-77,144],[-58,166],[-38,170],[49,170],[68,163],[84,137]],
    [[-111,101],[-95,122],[-13,151],[42,161],[98,157],[130,146],[144,130]]
  ];
  function sole(i,a){
    return parts['foot'+i][2]*max(...profile[i].map(([x,y])=>x*sin(a*rad)+y*cos(a*rad)));
  }
  function ankleDrop(i,x,z,a,h) {
    const s=project([x,0,z])[2];
    return h-sole(i,a)*s**(-.35);
  }
  // Key rows [time, hip height, lean, head angle, side bend, shoulder twist,
  //     near / far [foot lateral, forward, drop from hip, toe angle],
  //     near / far [upper pitch, lower pitch, outward sweep], scarf elevation].
  const row=(t,p)=>[t,p.h,p.lean,p.tilt,p.bend,p.twist,...p.feet.flat(),...p.arms.flat(),p.flow];
  function base(t){
    const f=F.sample('show',t),k=ease(.68,1.54,t), stance=1-k;
    const run=sin((t-1.5)*PI/.3);
    const arms=f.arms.map(([u,l],i)=>[u,l,lerp(i?14:15,14+max(0,-u)*.10,k)]);
    const h=f.h-5;
    const feet=f.feet.map(([v,lift,angle],i)=>{
      const side=i?1:-1, x=side*lerp(i?99:102,40,k);
      const z=lerp(v*(i?.56:.32),v,k),a=angle*(i?.71:.38);
      const free=max(0,lift-F.sole(angle));
      return [x,z,ankleDrop(i,x,z,a,h)-free,a];
    });
    return {h,lean:f.lean,tilt:f.tilt-2,bend:-2*stance+k*3*run,
      twist:clamp((arms[1][0]-arms[0][0])*.123,-15,15),arms,feet,flow:f.flow+24*beat(t,1.25,.15)};
  }
  const keys=[
    row(3.6,base(3.6)),
    [3.70,228,46,10,-10, 8,  -68,-67,118,18,    51,-72,null,6, -80,-19,29, -39, 25,28, 16],
    [3.81,310,27,-5, -7, 9,  -51, 96,104,11,    49,-178,234,28,-95,-42,30,  47,124,16,-11],
    [4.04,  0,18,-9, -8, 8,  -44,188,107, 5,    50,-235,158,32,-98,-56,42,  73,138,19,-15],
    [4.34,  0, 9,-8,-11, 3,  -85,257,102,-9,    60,-225,145,28,-74,-46,67, 110,159,36,  6],
    [4.58,  0, 2, 0, -3,-9, -118,165,155, 6,   105,  15,111,16,  8, 13,77,  65,115,69, 12],
    [4.89,  0, 9, 3,  4,-14, -133,-92,140,23,  106, 131, 82, 1, 22, 46,42, -64,-21,58, 15],
    [5.14,  0,16, 4,  9, -5, -118,-142,166,20, 105, 172,147,-6, 34,102,12, -86,-41,39, 24],
    [5.40,301,22, 4, 12, -8, -132,-130,182,16,  93,115,null, 0, 17, 81,19, -70,-18,31, 29],
    [5.55,175,62,19, 12,  9, -164,-159,null,12, 86, 52,null, 1,-51, 13,28,-100,-65,44, 36],
    [5.74,195,52,11,  5, 12, -198,-184,null, 7, 98, 29,null, 0,-93,-68,55, -34, 72,23, 17],
    [5.98,207,41, 1, -7,  3, -208,-162,null, 5,105, 36,null, 0,-91,-66,63,  10,105,22,  6],
    [6.26,245,32, 2, -6, -7, -185,-124,null, 2,101, 45,null, 0,-45, 15,39,  15,102,15,-10],
    [6.54,311,14,-7, -3,-11, -143,-52,189,13,   99, 48,null, 0,  6, 96,17,   0, 53,13, -7],
    [6.83,337, 1,-6, -2,  1, -102,-31,null, 0,  99, 48,null, 0,-23,  4,14,  11, 39,14,  6],
    row(duration,base(0))
  ];
  for(let k of keys)for(let i=0;i<2;i++){
    const j=6+4*i;
    if(k[j+2]===null)k[j+2]=ankleDrop(i,k[j],k[j+1],k[j+3],k[1]);
  }
  const speeds=[[0,0],[1.25,0],[1.50,1],[3.82,1],[4.25,.25],[4.9,.25],[5.39,1],[5.55,.54],[5.96,.12],[6.29,0],[duration,0]];
  function travel(t){
    let d=0,speed=0;
    for(let i=1;i<speeds.length;i++){
      const [a,u]=speeds[i-1],[b,v]=speeds[i];
      const dt=clamp(t-a,0,b-a);
      speed=lerp(u,v,dt/(b-a));d+=dt*(u+speed)*.5;
      if(t<=b)break;
    }
    return [d*F.STRIDE/F.STEP,speed];
  }
  function sample(time){
    const t=mod(time,duration), air=pulse(3.62,4.26,4.98,5.62,t);
    let p;
    if(t<3.6)p=base(t);
    else {
      const a=curve(keys,t);
      let [h,lean,tilt,bend,twist]=a;
      if(t>=3.81&&t<=5.4){
        const s=(t-3.81)/1.59;h=lerp(310,301,s)+4*s*(1-s)*263;
      }else h=curve(t<3.81?keys.slice(0,3):keys.slice(8),t)[0];
      p={h,lean,tilt,bend,twist,feet:[a.slice(5,9),a.slice(9,13)],arms:[a.slice(13,16),a.slice(16,19)],flow:a[19]};
    }
    const [d,speed]=travel(t);
    const wind=clamp(speed+air*.6);
    const phase=t/duration*PI*32;
    return {...p,t,d,speed,wind,phase,air};
  }
  function solve(p){
    const {lean,tilt,bend,twist,h,phase,wind}=p;
    const H=[0,h,0], spineAxis=[sin(bend*rad)*cos(lean*rad),cos(bend*rad)*cos(lean*rad),sin(lean*rad)];
    const shoulderAxis=[cos(twist*rad)*cos(bend*rad),-sin(bend*rad)*cos(twist*rad),sin(twist*rad)];
    const hip=project(H),neck=project(sum(H,times(spineAxis,173)));
    const belt=project(sum(H,times(spineAxis,5))), head=tilt*.74+bend*.38;
    const chestAngle=dir(belt,neck)+90;
    const knot=move(neck,[-56,15],chestAngle);
    const legs=p.feet.map(([x,z,drop,a],i)=>{
      const side=i?1:-1;
      const c=sum(H,[side*34,side*bend*.23,side*-sin(twist*rad)*26]);
      const foot=[x,max(h-drop,h-ankleDrop(i,x,z,a,h)),z];
      const spread=(1-p.wind)*.62+clamp((abs(x)-61)/129)*.46+.115;
      const l=legIK(c,foot,[side*spread,.02,1]);
      const ankle=project(l.ankle),knee=project(l.knee),start=project(c);
      const scale=ankle[2]**.65;
      const soleY=ankle[1]+scale*sole(i,a);
      const floor=project([x,0,z]);
      const toe=move(ankle,i?[51*scale,42*scale]:[0,55*scale],a);
      const lamp=move(ankle,i?[-19*scale,39*scale]:[-25*scale,45*scale],a);
      return {i,start,knee,ankle,toe,lamp,scale,a,floor,clear:floor[1]-soleY,source:[c,l.knee,l.ankle],err:l.error};
    });
    const arms=p.arms.map(([u,f,out],i)=>{
      const side=i?1:-1;
      const root=sum(sum(H,times(spineAxis,130)),times(shoulderAxis,side*60));
      const reach=(v,b,l)=>[sin(b*rad)*l, -cos(v*rad)*cos(b*rad)*l,sin(v*rad)*cos(b*rad)*l];
      const elbow=sum(root,reach(u,side*out,104));
      const sweep=lerp(lerp(-4,-25,clamp((f-15)/105)),(out-34)*1.65,ease(28,52,out));
      const wrist=sum(elbow,reach(f,side*sweep,87));
      const [start,mid,end]=[root,elbow,wrist].map(project);
      const angle=dir(mid,end)-90+side*6;
      const tip=move(end,[0,44*end[2]],angle);
      return {i,start,mid,end,angle,tip,source:[root,elbow,wrist]};
    });
    const scarves=[9,8].map((n,k)=>{
      const chain=[knot];
      for(let j=0;j<n;j++){
        const q=(j+.5)/n;
        const a=180-(19+14*k)*(1-wind)-7*k*wind+p.flow*(.65+q*.65)+
          (16-8*wind+4*q)*sin(phase-7*q-1.4*k)+5*cos(phase*2-11*q);
        chain.push(move(chain[j],[(k?227:266)/n,0],a));
      }
      return chain;
    });
    const eyes=[[201,194],[259,194]].map(a=>move(neck,times(sub(a,parts.helmet[1]),.558*neck[2]),head));
    return {hip,neck,head,belt,knot,chestAngle,arms,legs,scarves,eyes};
  }
  function materials(atlas,make){
    const result={};
    for(const [name,[[x,y,w,h]]] of Object.entries(parts)){
      result[name]=[null,'#1218454c','#00dffddb','#fa394eda'].map(color=>{
        const c=make(w,h),g=c.getContext('2d');g.drawImage(atlas,x,y,w,h,0,0,w,h);
        if(color){g.globalCompositeOperation='source-atop';g.fillStyle=color;g.fillRect(0,0,w,h)}
        return c;
      });
    }
    return result;
  }
  function actor(g,m,p,r,{bones=false,tint=0,light=true}={}){
    const near=tint,far=tint||1;
    function tile(name,k,a,angle,scale){
      const [box,src,w]=parts[name],s=w*scale;
      g.save();g.translate(a[0],a[1]);g.rotate(angle*rad);g.scale(s,s);
      g.drawImage(m[name][k],box[0]-src[0],box[1]-src[1]);g.restore();
    }
    // Shorten along the long axis only. Rounded endcaps keep their full width.
    function link(name,k,a,b){
      const [box,src,w,end]=parts[name], D=dist(a,b);
      const x=w*(a[2]+b[2])/2, y=max(D/dist(src,end),x*.41);
      g.save();g.translate((a[0]+b[0])/2,(a[1]+b[1])/2);
      g.rotate((dir(a,b)-90)*rad);g.scale(x,y);g.rotate((90-dir(src,end))*rad);
      g.drawImage(m[name][k],box[0]-(src[0]+end[0])*.5,box[1]-(src[1]+end[1])*.5);g.restore();
    }
    function cloth(i,k){
      const chain=r.scarves[i],n=chain.length-1, [box,src,,end]=parts.silk;
      const [x,y,w,h]=box,dy=i?.415:.58;
      for(let j=0;j<n;j++){
        const a=chain[j],b=chain[j+1],u=lerp(src[0],end[0],j/n),v=lerp(src[0],end[0],(j+1)/n);
        const Y=j=>lerp(src[1],end[1],j/n)+7*sin(j/n*PI);
        const L=j===n-1?x:v-.9,R=j===0?x+w:u+.9;
        g.save();g.transform((b[0]-a[0])/(v-u),(b[1]-a[1]-dy*(Y(j+1)-Y(j)))/(v-u),0,dy,...a);
        g.drawImage(m.silk[k],L-x,0,R-L,h,L-u,y-Y(j),R-L,h);g.restore();
      }
    }
    function lower(i,k){
      const {mid,end,angle}=r.arms[i];
      tile('hand'+i,k,end,angle,end[2]);link('fore'+i,k,mid,end);
    }
    function leg(i,k){
      const {start,knee,ankle,a,scale}=r.legs[i];
      link('shin'+i,k,knee,ankle);
      link('thigh'+i,k,start,knee);
      tile('foot'+i,k,ankle,a,scale);
    }
    const {neck,head,belt,hip,arms,eyes}=r;
    g.save();if(bones)g.globalAlpha*=.57;
    cloth(1,far);cloth(0,near);
    link('upper1',far,arms[1].start,arms[1].mid);
    lower(1,far);
    tile('belt',near,hip,-p.bend*.35,.816);
    leg(1,far);
    const kneeUp=1-ease(-18,30,r.legs[0].knee[1]-hip[1]);
    leg(0,near);
    tile('helmet',near,neck,head,neck[2]);
    link('body',near,belt,neck);
    if(kneeUp>0){g.save();g.globalAlpha*=kneeUp;leg(0,near);g.restore()}
    link('upper0',near,arms[0].start,arms[0].mid);
    lower(0,near);
    if(light&&!bones&&!tint){
      g.save();g.globalCompositeOperation='lighter';
      for(const q of eyes){F.halo(g,q,19,15,'#00faff',.62);F.halo(g,q,34,2,'#51ffff',.57)}
      for(const l of r.legs)F.halo(g,l.lamp,22,13,'#00faff',.62);
      g.restore();
    }
    g.restore();
    if(bones){
      function chain(q,col,size=1){
        const pts=q.map(v=>v.slice(0,2));
        F.stroke(g,pts,'#07111b',8*size);F.stroke(g,pts,col,4*size);
        for(const a of pts){F.circle(g,a,7*size,'#11162b');F.circle(g,a,4.8*size,col);F.circle(g,a,2*size,'#151a2a')}
      }
      for(const q of r.scarves)chain(q,'#f590ff',.57);
      chain([hip,neck,eyes[0]],'#ffe674');
      for(const i of [1,0]){
        const col=i?'#ff8c46':'#57ffdc', l=r.legs[i],arm=arms[i];
        chain([hip,l.start,l.knee,l.ankle,l.toe],col);
        chain([neck,arm.start,arm.mid,arm.end,arm.tip],col);
      }
    }
  }
  F.Q={duration,parts,sample,solve,project,actor,materials,travel,yaw,level,lens,profile};
})(globalThis.Flux);
