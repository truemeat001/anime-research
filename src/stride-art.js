// Three drawings at the turn, one motion rig. Articulation is in the plane of play.
(function(F){
  'use strict';
  const {Stride:S,Q,rad,dir,dist,sub,lerp,clamp,rot,move,halo,stroke,circle}=F;
  const {sin,cos,max,min,abs}=Math;
  const artwork={
    headQ:['q',Q.parts.helmet[0],[174,259],.562],
    headM:['m',[76,6,322,384],[216,328],.443],
    headS:['s',[36,18,389,361],[238,328],.437],
    // waist, zipper position in source and deformation center
    chestQ:['q',Q.parts.body[0],[486,307],.63,530],
    chestM:['m',[477,9,295,404],[631,399],.505,718],
    chestS:['s',[469,11,305,402],[638,404],.50,720],
    belt:['q',Q.parts.belt[0],[774,174],.418],
    upper0:['q',Q.parts.upper0[0],[179,407],.43,[134,563]],
    upper1:['q',Q.parts.upper1[0],[762,410],.423,[802,562]],
    fore0:['q',Q.parts.fore0[0],[462,418],.39,[458,579]],
    fore1:['q',Q.parts.fore1[0],[1093,416],.384,[1102,580]],
    thigh0:['s',F.skin.parts.thigh.box,[223,889],.487,[187,1211]],
    thigh1:['q',Q.parts.thigh1[0],[773,685],.486,[825,894]],
    shin0:['q',Q.parts.shin0[0],[478,679],.483,[458,905]],
    shin1:['q',Q.parts.shin1[0],[1100,677],.475,[1096,903]],
    fist0:['q',[65,996,193,235],[155,998],.253],
    fist1:['q',[386,1001,177,230],[466,1003],.253],
    loose0:['m',[89,905,243,334],[201,914],.19],
    loose1:['m',[504,904,235,323],[638,915],.198],
    open0:['m',[877,903,330,334],[1042,912],.195],
    scarf:['s',F.skin.parts.scarf.box,F.skin.parts.scarf.a,1]
  };
  for(const [name,[id,box]] of Object.entries({
    oblique:['q',Q.parts.foot1[0]],stride:['m',[848,69,380,328]],
    heel:['m',[30,476,378,306]],inner:['m',[438,480,393,292]],
    trailing:['m',[870,477,370,297]],profile:['s',F.skin.parts.shoe.box]
  })){
    const [x,y,scale]=S.profiles[name];
    artwork[name]=[id,box,[x,y],scale];
  }
  const eyes={headQ:[[201,194],[259,194]],headM:[[321,248]],headS:[[339,248]]};
  function materials(sheets,make){
    const tiles={};
    for(const [key,[sheet,[x,y,w,h]]] of Object.entries(artwork)){
      const tile=make(w,h),g=tile.getContext('2d');
      g.drawImage(sheets[sheet],x,y,w,h,0,0,w,h);
      if(key.endsWith('1')||key==='inner'){
        g.globalCompositeOperation='source-atop';
        g.fillStyle='#2022484d';g.fillRect(0,0,w,h);
      }
      tiles[key]=tile;
    }
    const tail=make(tiles.scarf.width,tiles.scarf.height),tg=tail.getContext('2d');
    tg.drawImage(tiles.scarf,0,0);tg.globalCompositeOperation='source-atop';
    tg.fillStyle='#300b2460';tg.fillRect(0,0,tail.width,tail.height);
    tiles.ribbon={scarf:[tiles.scarf,tail]};
    return tiles;
  }
  function rigid(g,m,key,pos,angle,size=1){
    const [,[x,y],a,k]=artwork[key];
    g.save();g.translate(...pos);g.rotate(angle*rad);g.scale(k*size,k*size);
    g.drawImage(m[key],x-a[0],y-a[1]);g.restore();
  }
  function link(g,m,key,A,B,volume=1){
    const [,[x,y],a,k,b]=artwork[key];
    const s=dist(A,B)/dist(a,b);
    g.save();g.translate(...A);g.rotate((dir(A,B)-90)*rad);
    g.scale(k*volume,s);g.rotate((90-dir(a,b))*rad);
    g.drawImage(m[key],x-a[0],y-a[1]);g.restore();
  }
  // Weighted jacket surface. Rows bind progressively to the waist, ribcage
  // and collar. A second horizontal weight peaks at the center-front seam.
  // The zipper travels across the chest as the shoulders turn past the hips.
  function jacketGrid(p){
    const {side,twist,chestId:id}=p;
    const [,[x,y,w,h],[,ay],scale,zip]=artwork[id];
    const width=lerp(158,141,side)*(1+.04*twist*(1-side));
    const z=(zip-x)/w;
    const split=[0,.25,z,.945,1];
    function point(u,v){
      const up=clamp((ay-y-v*h)/(ay-y-38));
      const chest=up*up*(3-2*up);
      const waistCov=(1-chest)*.42;
      const localTwist=twist*(chest-waistCov);
      const stretch=1-.06*chest*(1-side)*twist+.035*cos(v*3.14)*twist;
      const weight=u<=z?u/z:(1-u)/(1-z);
      const left=lerp(-84,-81,side)-localTwist*5;
      const center=lerp(25,42,side)-twist*(chest*11-4*waistCov);
      const base=left+u*width*stretch;
      const seamDelta=center-left-z*width*stretch;
      const offset=base+seamDelta*weight-2*(up-.5)*p.coast;
      return [offset,(y+v*h-ay)*scale*p.length];
    }
    return {split,point,x,y,w,h};
  }
  function jacket(g,m,p,r){
    const {split,point,w,h}=jacketGrid(p);
    const img=m[p.chestId],n=30;
    g.save();g.translate(...r.belt);g.rotate(p.lean*rad);
    // A sheared strip per grid cell shares the adjacent cell's Y and center seam.
    for(let j=0;j<n;j++){
      const v=j/n,v2=(j+1)/n,mid=(v+v2)*.5;
      for(let k=1;k<split.length;k++){
        const u=split[k-1],u2=split[k],a=point(u,mid),b=point(u2,mid);
        const up=point((u+u2)/2,v),down=point((u+u2)/2,v2);
        const sx=w*u,sw=(u2-u)*w,sy=v*h,sh=h/n;
        const seamX=k<split.length-1?.85:0,seamY=j<n-1?.96:0;
        g.save();g.transform((b[0]-a[0])/sw,0,(down[0]-up[0])/sh,(down[1]-up[1])/sh,a[0],a[1]);
        g.drawImage(img,sx,sy,sw+seamX,sh+seamY,0,-sh/2,sw+seamX,sh+seamY);
        g.restore();
      }
    }
    g.restore();
  }
  function draw(g,m,p,r,opts={}){
    function arm(i){
      const a=r.arms[i];
      const hand=p.hands==='open'&&i?'loose1':p.hands+i;
      link(g,m,'upper'+i,a.origin,a.elbow);
      link(g,m,'fore'+i,a.elbow,a.wrist);
      circle(g,a.wrist,14,'#151623');
      rigid(g,m,hand,a.wrist,a.angle);
    }
    function leg(i){
      const a=r.legs[i];
      link(g,m,'shin'+i,a.knee,a.ankle);
      link(g,m,'thigh'+i,a.pin,a.knee,1-.054*p.side);
      rigid(g,m,a.id,a.ankle,a.angle);
    }
    g.save();
    if(opts.bones)g.globalAlpha*=.50;
    F.scarf(g,m.ribbon,1,r.tails[1],0,1);F.scarf(g,m.ribbon,0,r.tails[0],0,0);
    arm(1);
    rigid(g,m,'belt',r.hip,-p.twist*4,1-.24*p.side);
    leg(1);leg(0);
    const pitch=p.gaze-3;
    rigid(g,m,p.headId,r.neck,pitch);
    jacket(g,m,p,r);
    arm(0);
    if(opts.light){
      g.save();g.globalCompositeOperation='lighter';
      for(const a of eyes[p.headId]){
        const h=artwork[p.headId],pt=move(r.neck,sub(a,h[2]).map(d=>d*h[3]),pitch);
        halo(g,pt,18,11,'#06ecff',.36);
      }
      g.restore();
    }
    g.restore();
    if(opts.bones)rig(g,p,r);
  }
  function rig(g,p,r){
    function chain(points,c,k=1){
      stroke(g,points,'#0f1725',8*k);stroke(g,points,c,4*k);
      for(const a of points){circle(g,a,6.3*k,'#121933');circle(g,a,4.3*k,c);circle(g,a,1.7*k,'#0e1b2b')}
    }
    g.save();g.lineCap='round';g.lineJoin='round';
    for(const q of r.tails)chain(q,'#f7acff',.5);
    const {point,split}=jacketGrid(p);
    const vtx=(u,v)=>move(r.belt,point(u,v),p.lean);
    for(const u of split)stroke(g,[0,.25,.5,.75,1].map(v=>vtx(u,v)),'#ffca68',1.7);
    for(const v of [0,.25,.5,.75,1])stroke(g,split.map(u=>vtx(u,v)),'#ffca68',1.7);
    chain([r.hip,r.neck,move(r.neck,[36,-75],p.gaze)],'#ffe696');
    for(const i of [1,0]){
      const a=r.arms[i],l=r.legs[i],col=i?'#ff9463':'#4cffe1';
      chain([r.neck,a.origin,a.elbow,a.wrist,a.tip],col);
      chain([r.hip,l.pin,l.knee,l.ankle,l.toe],col);
      if(l.contact)stroke(g,[[l.x-39,l.base+5],[l.x+62,l.base+5]],col,4);
    }
    g.restore();
  }
  Object.assign(S,{draw,rig,artwork,materials,jacketGrid});
})(globalThis.Flux);
