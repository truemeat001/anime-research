(function(F){
  'use strict';
  const {rad,add,sub,lerp,rot,dist,dir,body,skin}=F;
  const ink='#0b1120', mint='#34ffdf', orange='#ff8046';
  function stroke(g,pts,color,width=1,close=false){
    g.beginPath();g.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
    if(close)g.closePath();
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  function poly(g,pts,color){
    g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function circle(g,p,r,color){
    g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fillStyle=color;g.fill();
  }
  function halo(g,p,rx,ry,color,strength=1){
    g.save();g.translate(...p);g.scale(rx,ry);g.globalAlpha*=strength;
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  // Cache lighting per attachment, preserving each PNG's edge alpha.
  function materials(atlas,makeCanvas) {
    const mats={};
    for(const [name,s] of Object.entries(skin.parts)){
      const [x,y,w,h]=s.box;
      mats[name]=[null,'#0a163d73','#00ceffda','#ff4024de'].map(tint=>{
        const tile=makeCanvas(w,h),g=tile.getContext('2d');
        g.drawImage(atlas,x,y,w,h,0,0,w,h);
        if(tint){g.globalCompositeOperation='source-atop';g.fillStyle=tint;g.fillRect(0,0,w,h)}
        return tile;
      });
    }
    return mats;
  }
  function attach(g,mats,name,index,p,angle,scale){
    const s=skin.parts[name], [x,y]=s.box;
    const sz=scale||s.scale;
    g.save();g.translate(...p);g.rotate(angle*rad);g.scale(sz,sz);
    g.drawImage(mats[name][index],x-s.a[0],y-s.a[1]);g.restore();
  }
  function link(g,mats,name,index,a,b){
    const s=skin.parts[name];
    attach(g,mats,name,index,a,dir(a,b)-dir(s.a,s.b),dist(a,b)/dist(s.a,s.b));
  }
  // Affine UV strips follow the solved ribbon links. Neighbouring strips share the same
  // transverse axis so every vertex on a common seam maps to a common position.
  function scarf(g,mats,k,points,roll,index){
    const tex=skin.parts.scarf, img=mats.scarf[index], width=body.ribbons[k].width;
    const [bx,by,bw,bh]=tex.box, n=points.length-1;
    const [vx,vy]=rot([0,width],roll), us=tex.a[0], span=us-tex.b[0];
    function center(s){return lerp(tex.a[1],tex.b[1],s)-19*Math.sin(s*Math.PI)}
    for(let j=0;j<n;j++){
      const a=points[j],b=points[j+1], u=us-span*j/n, v=u-span/n;
      const h=center(j/n), dh=center((j+1)/n)-h;
      const ax=(b[0]-a[0]-vx*dh)/(v-u),ay=(b[1]-a[1]-vy*dh)/(v-u);
      const left=j===n-1?bx:v-.9, right=j===0?bx+bw:u+.9;
      g.save();g.transform(ax,ay,vx,vy,a[0],a[1]);
      g.drawImage(img,left-bx,0,right-left,bh,left-u,by-h,right-left,bh);g.restore();
    }
  }
  function drawActor(g,mats,r,p,opts={}){
    const variant=opts.tint||0, far=variant||1, near=variant;
    function arm(i,m){
      const s=r.hands[i];
      attach(g,mats,'hand',m,s.wrist,s.angle);
      link(g,mats,'upper',m,s.shoulder,s.elbow);
      link(g,mats,'lower',m,s.elbow,s.wrist);
    }
    function leg(i,m){
      const l=r.legs[i];
      link(g,mats,'shin',m,l.knee,l.ankle);
      link(g,mats,'thigh',m,r.hip,l.knee);
      attach(g,mats,'shoe',m,l.ankle,l.shoe);
    }
    scarf(g,mats,1,r.scarves[1],p.roll,far);scarf(g,mats,0,r.scarves[0],p.roll,near);
    arm(1,far);leg(1,far);
    g.save();g.translate(...r.hip);g.rotate(r.spine*rad);
    g.beginPath();g.ellipse(1,1,43,37,0,0,Math.PI*2);
    g.fillStyle=variant===2?'#00cfff':variant===3?'#ff4a23':'#23202b';g.fill();g.restore();
    leg(0,near);
    attach(g,mats,'head',near,r.neck,r.head);
    attach(g,mats,'chest',near,r.belt,r.spine);
    arm(0,near);
    if(opts.light && !variant){
      g.save();g.globalCompositeOperation='lighter';
      const eye=r.eye;
      const gold=skin.id==='nox';
      halo(g,eye,23,21,gold?'#ffba00':'#00eaff',.61);
      halo(g,eye,35+52*p.boost,2.6,gold?'#ffee36':'#5efcff',.57+p.boost*.35);
      for(const l of r.legs) halo(g,l.light,24,12,gold?'#ffcc09':'#16fafa',.5);
      g.restore();
    }
  }
  function skeleton(g,r,weight=1){
    g.save();g.lineJoin='round';g.lineCap='round';
    const colors={near:mint,main:'#fff4a2',far:orange,cloth:'#fba3ff'};
    const all=F.bones(r), w=weight;
    for(const group of ['cloth','far','main','near']){
      const color=colors[group], small=group==='cloth';
      for(const b of all.filter(b=>b.group===group)){
        const {a,z}=b, d=dist(a,z);
        g.save();g.translate(...a);g.rotate(dir(a,z)*rad);
        const y=small?2.1*w:4.5*w;
        const shape=[[0,0],[d*.21,-y],[d,0],[d*.21,y]];
        stroke(g,shape,ink,3*w,true);poly(g,shape,color);g.restore();
        for(const q of [a,z]){
          circle(g,q,(small?3.2:6)*w,ink);circle(g,q,(small?1.7:4)*w,color);
          if(!small)circle(g,q,1.6*w,ink);
        }
      }
    }
    for(const [i,l] of r.legs.entries()){
      g.save();g.translate(...l.target);g.rotate(Math.PI/4);
      g.lineWidth=2*w;g.strokeStyle=i?orange:mint;g.strokeRect(-10*w,-10*w,20*w,20*w);g.restore();
    }
    g.restore();
  }
  Object.assign(F,{stroke,poly,circle,halo,materials,attach,link,scarf,drawActor,skeleton});
})(globalThis.Flux);
