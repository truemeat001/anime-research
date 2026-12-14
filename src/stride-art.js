// Three drawings at the turn, one motion rig. Articulation is in the plane of play.
(function(F){
  'use strict';
  const {Stride:S,Q,rad,dir,dist,sub,move,halo,stroke,circle}=F;
  const artwork={
    headQ:['q',Q.parts.helmet[0],[174,259],.562],
    headM:['m',[76,6,322,384],[216,328],.443],
    headS:['s',[36,18,389,361],[238,328],.437],
    ...S.chests,
    belt:['q',Q.parts.belt[0],[774,174],.418],
    upper0:['q',Q.parts.upper0[0],[179,407],.43,[134,563]],
    upper1:['q',Q.parts.upper1[0],[762,405],.438,[801,578]],
    // Keep the painted ribbing above the glove. End both source rectangles at
    // the top lip, before the black ellipse drawn inside an empty sleeve.
    fore0:['q',[377,363,175,219],[462,418],.39,[458,562]],
    fore1:['q',[1014,358,171,223],[1093,429],.401,[1102,564]],
    thigh0:['s',F.skin.parts.thigh.box,[223,889],.487,[187,1211]],
    thigh1:['q',Q.parts.thigh1[0],[773,685],.486,[825,894]],
    shin0:['q',Q.parts.shin0[0],[478,679],.483,[458,905]],
    shin1:['q',Q.parts.shin1[0],[1100,677],.475,[1096,903]],
    fist0:['q',[65,996,193,235],[155,998],.253],
    fist1:['q',[386,1001,177,230],[466,1020],.26],
    loose0:['m',[89,905,243,334],[201,914],.19],
    loose1:['m',[504,904,235,323],[638,930],.202],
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
  // Occlusion is handled geometrically. Preserve the orange dye and black ink
  // instead of mixing a single blue cast into skin, fabric and shoes.
  const shades={upper1:'#10070018',fore1:'#10070018',fist1:'#07070916',loose1:'#07070916',
    thigh1:'#2022484d',shin1:'#2022484d',inner:'#15192c30',farShoeTrailing:'#15192c30'};
  function materials(sheets,make){
    const tiles={};
    for(const [key,[sheet,[x,y,w,h]]] of Object.entries({...artwork,farShoeTrailing:artwork.trailing})){
      const tile=make(w,h),g=tile.getContext('2d');
      g.drawImage(sheets[sheet],x,y,w,h,0,0,w,h);
      if(shades[key]){
        g.globalCompositeOperation='source-atop';
        g.fillStyle=shades[key];g.fillRect(0,0,w,h);
      }
      tiles[key]=tile;
    }
    const tail=make(tiles.scarf.width,tiles.scarf.height),tg=tail.getContext('2d');
    tg.drawImage(tiles.scarf,0,0);tg.globalCompositeOperation='source-atop';
    tg.fillStyle='#300b2460';tg.fillRect(0,0,tail.width,tail.height);
    tiles.ribbon={scarf:[tiles.scarf,tail]};
    return tiles;
  }
  function rigid(g,m,key,pos,angle,size=1,paint=key){
    const [,[x,y],a,k]=artwork[key];
    g.save();g.translate(...pos);g.rotate(angle*rad);g.scale(k*size,k*size);
    g.drawImage(m[paint],x-a[0],y-a[1]);g.restore();
  }
  function link(g,m,key,A,B,volume=1){
    const [,[x,y],a,k,b]=artwork[key];
    const s=dist(A,B)/dist(a,b);
    g.save();g.translate(...A);g.rotate((dir(A,B)-90)*rad);
    g.scale(k*volume,s);g.rotate((90-dir(a,b))*rad);
    g.drawImage(m[key],x-a[0],y-a[1]);g.restore();
  }
  function jacket(g,m,p,r){
    const {split,point,w,h}=r.jacket;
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
      // Let the painted cuff cover the wrist stub. No circular placeholder.
      rigid(g,m,hand,a.wrist,a.angle);
      link(g,m,'fore'+i,a.elbow,a.wrist);
    }
    function leg(i){
      const a=r.legs[i];
      link(g,m,'shin'+i,a.knee,a.ankle);
      link(g,m,'thigh'+i,a.pin,a.knee,1-.054*p.side);
      rigid(g,m,a.id,a.ankle,a.angle,1,i&&a.id==='trailing'?'farShoeTrailing':a.id);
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
    const {point,split}=r.jacket;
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
  Object.assign(S,{draw,rig,artwork,materials});
})(globalThis.Flux);
