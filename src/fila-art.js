// Linglan. Hierarchical attachments plus weighted ribbons for the two red
// streamers, ponytail, waistband and pleated hem. All material is original.
(function(F){
  'use strict';
  const {Fila:S,add,sub,rot,move,rad,dir,dist,clamp,lerp,ease,pulse,beat,stroke,circle,halo}=F;
  const {sin,cos,hypot,max,min,abs,PI}=Math;
  const sleeve={box:[117,12,257,491],a:[266,122],b:[235,458],w:.195};
  const fore={box:[690,10,155,491],a:[765,82],b:[763,471],w:.168};
  const thigh={box:[72,82,302,740],a:[212,209],b:[176,740],w:.188};
  const shin={box:[496,66,238,758],a:[629,171],b:[619,788],w:.168};
  const gloves=[
    [[1157,122,268,302],[1240,170],[1290,379],.112],
    [[120,556,228,458],[251,600],[201,967],.115],
    [[524,550,458,465],[759,598],[735,984],.113],
    [[1080,563,455,349],[1125,827],[1510,768],.108]
  ];
  const cloth=[
    {box:[139,19,462,554],origin:[396,720],sx:.231,collar:[[257,82],[295,38],[400,17],[483,82],[473,166],[312,164]]},
    {box:[777,22,366,551],origin:[969,720],sx:.229,collar:[[882,89],[905,38],[1012,45],[1032,98],[1021,176],[950,174]]}
  ];
  const hems=[
    {box:[32,740,604,483],pin:[350,955],sx:.224},
    {box:[695,740,492,490],pin:[990,954],sx:.250}
  ];
  function prepare(sources,make){
    const a={...sources,make};
    for(const [name,alpha] of [['arms',.133],['legs',.16],['flow',.26]]){
      const src=a[name],canvas=make(src.width,src.height),g=canvas.getContext('2d');
      g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';
      g.globalAlpha=alpha;g.fillStyle='#131032';g.fillRect(0,0,canvas.width,canvas.height);
      a[name+'Far']=canvas;
    }
    return a;
  }
  function stamp(g,img,box,pivot,q,angle,sx,sy=sx){
    const [x,y,w,h]=box;
    g.save();g.translate(...q);g.rotate(angle*rad);g.scale(sx,sy);
    g.drawImage(img,...box,x-pivot[0],y-pivot[1],w,h);g.restore();
  }
  function segment(g,img,part,start,end,width=1){
    const {box:[x,y,w,h],a,b}=part,scale=dist(start,end)/dist(a,b);
    g.save();g.translate(...start);g.rotate((dir(start,end)-90)*rad);
    g.scale(part.w*width,scale);g.rotate((90-dir(a,b))*rad);
    g.drawImage(img,x,y,w,h,x-a[0],y-a[1],w,h);g.restore();
  }
  // Roll the heel on the ground, but bend the padded shaft toward the shin.
  // At the opening both surfaces share the exact same axis and pivot.
  function highTop(g,img,b,k,axis){
    const [x,y,w,h]=b.box,[cx,cy]=b.pin;
    function row(v){
      const q=1-ease(cy-154,cy+26,v);
      const angle=k.angle+(F.mod(axis-k.angle+180,360)-180)*q*.86;
      const mid=move(k.ankle,[0,(v-cy)*b.s],angle);
      return [x,cx,x+w].map(u=>({uv:[u,v],pt:move(mid,[(u-cx)*b.s,0],angle)}));
    }
    let prev=row(y);
    for(const v of [cy-142,cy-109,cy-69,cy-38,cy,cy+26,y+h]){
      const next=row(v);
      for(let j=1;j<prev.length;j++)cell(g,img,prev[j-1],prev[j],next[j-1],next[j]);
      prev=next;
    }
  }
  function leg(g,a,k,i){
    const paint=i?a.legsFar:a.legs,shoe=S.boot[k.art];
    const axis=dir(k.knee,k.ankle)-90;
    const end=move(k.ankle,[0,-18.8],axis);
    segment(g,paint,shin,k.knee,end,i?.89:.94);
    segment(g,paint,thigh,k.base,k.knee,i?.973:1.025);
    highTop(g,paint,shoe,k,axis);
  }
  function arm(g,a,k,i){
    const paint=i?a.armsFar:a.arms;
    // The bulb above the ribbed cuff covers the forearm root even at deep flexion.
    const flex=abs(F.mod(dir(k.base,k.elbow)-dir(k.elbow,k.wrist)+180,360)-180);
    segment(g,paint,fore,k.elbow,k.wrist,k.depth);
    segment(g,paint,sleeve,k.base,k.elbow,k.depth*(1+.033*ease(35,139,flex)));
    if(flex>72){
      g.save();g.beginPath();
      const axis=dir(k.elbow,k.wrist);
      const corner=(x,y)=>move(k.elbow,[x,y],axis);
      g.moveTo(...corner(10,-30));g.lineTo(...corner(93,-30));g.lineTo(...corner(93,30));g.lineTo(...corner(10,30));
      g.closePath();g.clip();segment(g,paint,fore,k.elbow,k.wrist,k.depth);g.restore();
    }
    const [box,pin,tip,s]=gloves[k.hand];
    stamp(g,paint,box,pin,k.wrist,k.angle-dir(pin,tip),s*k.depth);
  }
  // Textured triangles. Each joint is a single pair of shared vertices,
  // including at a bend. Thin padding closes subpixel gaps in the raster.
  function triangle(g,img,u,v,w,a,b,c){
    const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
    const i=v[0]-u[0],j=v[1]-u[1],k=w[0]-u[0],l=w[1]-u[1],det=i*l-j*k;
    const m=(bx*l-cx*j)/det,n=(cx*i-bx*k)/det,r=(by*l-cy*j)/det,s=(cy*i-by*k)/det;
    const sign=(bx*cy-by*cx)>0?1:-1;
    const pts=[a,b,c];g.save();g.beginPath();
    for(let t=0;t<3;t++){
      const [x,y]=pts[t],[x1,y1]=pts[(t+1)%3],[x2,y2]=pts[(t+2)%3];
      const dx=x-x2,dy=y-y2,ex=x1-x,ey=y1-y;
      const d=sign*.72/max(.01,hypot(dx,dy)),e=sign*.72/max(.01,hypot(ex,ey));
      if(t===0)g.moveTo(x+dy*d,y-dx*d);else g.lineTo(x+dy*d,y-dx*d);
      g.lineTo(x+ey*e,y-ex*e);
    }
    g.closePath();g.clip();
    g.transform(m,r,n,s,a[0]-m*u[0]-n*u[1],a[1]-r*u[0]-s*u[1]);
    const x=max(0,min(u[0],v[0],w[0])-10),y=max(0,min(u[1],v[1],w[1])-10);
    const sw=min(img.width,max(u[0],v[0],w[0])+10)-x,sh=min(img.height,max(u[1],v[1],w[1])+10)-y;
    g.drawImage(img,x,y,sw,sh,x,y,sw,sh);g.restore();
  }
  const cell=(g,img,a,b,c,d)=>{
    triangle(g,img,a.uv,b.uv,c.uv,a.pt,b.pt,c.pt);
    triangle(g,img,b.uv,d.uv,c.uv,b.pt,d.pt,c.pt);
  };
  function jacket(g,a,r,collar){
    const {box:[x,y,w,h],origin:[cx,cy],sx,collar:pts}=cloth[+r.side];
    if(collar){
      g.save();g.translate(...r.hip);g.rotate(r.lean*rad);g.scale(sx,.22);g.translate(-cx,-cy);
      g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
      g.closePath();g.clip();g.drawImage(a.body,x,y,w,h,x,y,w,h);g.restore();
      return;
    }
    const across=r.palm+r.final+r.cover;
    function point(u,v){
      const q=ease(349,632,v),dx=(u-cx)*sx;
      const travel=across*(r.side?5:13)*ease(180,373,v)*(1-ease(408,566,v));
      const turn=lerp(r.lean,r.belt,q*.42);
      const pos=move(r.hip,[dx+travel,(v-cy)*.22],turn);
      return {uv:[u,v],pt:pos};
    }
    let left=point(x,y),right=point(x+w,y);
    for(const v of [86,178,267,349,400,454,499,534,y+h]){
      const l=point(x,v),b=point(x+w,v);
      cell(g,a.body,left,right,l,b);left=l;right=b;
    }
  }
  function skirt(g,a,r){
    const {box:[x,y,w,h],pin,sx}=hems[+r.side];
    const {f,t}=r;
    const flow=pulse(212,243,303,337,f)+pulse(341,367,421,447,f)+pulse(594,627,752,804,f);
    const kick=r.kick;
    const swing=sin(t*12.5),fan=ease(455,583,r.hip[1]);
    function line(v){
      const bend=ease(.18,1,v);
      const angle=lerp(r.belt,lerp(r.lean,r.belt,.18),1-ease(0,.32,v));
      return [0,.20,.44,.69,.86,1].map(u=>{
        const U=x+w*u,V=y+h*v;
        const dx=(U-pin[0])*sx*(1+.12*fan*bend)-bend*(flow*14+4*swing);
        const rise=bend*(flow*(14-11*u)+fan*(5+12*u)+kick*33*u*u+4.7*sin(t*8-u*4));
        const pt=move(r.hip,[dx,(V-pin[1])*.215-rise],angle);
        return {pt,uv:[U,V]};
      });
    }
    let low=line(0);
    for(const v of [.19,.38,.63,.86,1]){
      const next=line(v);
      for(let i=1;i<low.length;i++)cell(g,a.body,low[i-1],low[i],next[i-1],next[i]);
      low=next;
    }
  }
  const plumes=[
    // Width and length are in character units. Root and free edge are in atlas pixels.
    {root:1716,end:6,top:0,bottom:535,mid:100,length:213,width:.138,delay:10},
    {root:1716,end:8,top:613,bottom:886,mid:684,length:225,width:.14,delay:12},
    {root:1716,end:8,top:613,bottom:886,mid:684,length:176,width:.097,delay:15}
  ];
  // The root inherits acceleration immediately. Progressively later
  // tangent samples carry the wave down a constant-length joint chain.
  function trail(r,key){
    const spec=plumes[key],N=19,out=[];
    let start=key?r.tie:r.headSocket;
    for(let n=0;n<=N;n++){
      const u=n/N,at=r.f-spec.delay*u;
      const sweep=F.curve(S.weight,at)[5];
      const drift=-360*ease(431,474,at)-r.roll;
      const angle=180+sweep*(.63+u*.46)+(key===0?-7:key===1?27:13)+
        (8+7*u)*sin(7.4*r.t-6*u+.9*key)+7*u*sin(12.6*r.t-9*u)+drift*.38;
      if(n>0)start=S.ray(start,spec.length/N,angle);
      out.push({q:start,a:angle});
    }
    return out;
  }
  function stream(g,a,r,key,chain){
    const spec=plumes[key],N=chain.length-1,img=key===2?a.flowFar:a.flow;
    const line=(n)=>{
      const {q,a}=chain[n],u=n/N;
      const x=lerp(spec.root,spec.end,u);
      // Near the tip let the drawing curve naturally away from its shaft.
      const width=spec.width*(1+.048*sin(8*r.t+7*u));
      return [spec.top,spec.bottom].map(v=>({uv:[x,v],pt:move(q,[0,(v-spec.mid)*width],a-180)}));
    };
    let prev=line(0);
    for(let i=1;i<=N;i++){
      const next=line(i);cell(g,img,prev[0],prev[1],next[0],next[1]);prev=next;
    }
  }
  const heads=[
    {box:[7,13,610,544],neck:[314,516],eye:[413,257]},
    {box:[637,13,610,544],neck:[941,516],eye:[1040,257]},
    {box:[7,639,610,553],neck:[314,1143],eye:[413,884]},
    {box:[631,639,620,575],neck:[941,1143],eye:[1116,916]}
  ];
  function face(g,a,r){
    const h=heads[r.face],[x,y,w,H]=h.box,[ox,oy]=h.neck;
    g.save();g.translate(...r.neck);g.rotate(r.head*rad);
    const z=.158;
    g.scale(z,z);g.translate(-ox,-oy);
    const slide=r.side?0:16*r.yaw;
    // An orthographic relief around the eye sockets. The nose and cheeks
    // travel further than the back hair; the neck stays rooted at its collar.
    // The corners of the mouth lift independently on the final catch.
    const smile=pulse(869,892,911,951,r.f);
    const columns=smile?[x,x+138,x+243,x+328,x+410,440,463,484,x+489,x+w]:[x,x+138,x+243,x+328,x+410,x+489,x+w];
    const row=v=>columns.map((u,i)=>{
      const weight=(smile?[0,0,.19,.68,.92,.943,.966,.988,1,.07]:[0,0,.19,.68,.92,1,.07])[i]
        *ease(.11,.42,v)*(1-ease(.78,.98,v));
      const lift=smile*beat(v,.65,.057)*(11*beat(u,440,11)+7*beat(u,484,11)-2*beat(u,463,13));
      return {uv:[u,y+H*v],pt:[u+weight*slide,y+H*v-weight*abs(slide)*.26-lift]};
    });
    if(abs(slide)<.01&&!smile)g.drawImage(a.face,...h.box,...h.box);
    else{
      let prev=row(0);
      for(const v of (smile?[.16,.27,.42,.58,.65,.73,.78,.92,1]:[.16,.27,.42,.58,.78,.92,1])){
        const next=row(v);
        for(let i=1;i<columns.length;i++)cell(g,a.face,prev[i-1],prev[i],next[i-1],next[i]);
        prev=next;
      }
    }
    if(r.face===0&&r.blink>.002){
      // Only the two sockets change on a blink; every hair and the long
      // looped knot keep their original silhouette.
      g.save();
      g.translate(slide*.913,-abs(slide)*.24);
      for(const [cx,cy,rx,ry] of [[400,256,63,36],[502,291,39,29]]){
        g.save();g.beginPath();g.ellipse(cx,cy,rx,ry,.31,0,PI*2);g.clip();
        g.drawImage(a.face,627+325,188,238,152,325,188,238,152);
        // Draw the remaining aperture from its lower lid. The iris never
        // dissolves into a second lash line as the eye closes.
        if(r.blink<.94){
          g.translate(cx,cy+8);g.rotate(.30);g.scale(1,1-r.blink);g.rotate(-.30);g.translate(-cx,-cy-8);
          g.beginPath();g.ellipse(cx,cy,rx,ry,.31,0,PI*2);g.clip();
          g.drawImage(a.face,325,188,238,152,325,188,238,152);
        }
        g.restore();
      }
      g.restore();
    }
    if(r.blink<.15){
      g.save();g.globalCompositeOperation='lighter';
      const v=[h.eye[0]+slide*.9+3,h.eye[1]-abs(slide)*.24+4];
      const glint=beat(r.f,51,8)+beat(r.f,568,9)+beat(r.f,693,11);
      halo(g,v,28,23,'#ff7226',.22+.52*glint);
      halo(g,v,9+108*glint,2.1+2*glint,'#ffc564',.9*glint);g.restore();
    }
    g.restore();
  }
  function rig(g,r,paths){
    const link=(pts,col,bold=1)=>{
      stroke(g,pts,'#0e1838',6*bold);stroke(g,pts,col,2.7*bold);
      for(const v of pts){circle(g,v,5.4*bold,'#111532');circle(g,v,3.4*bold,col)}
    };
    g.save();g.lineJoin='round';g.lineCap='round';
    for(let i=1;i>=0;i--){
      const l=r.legs[i],a=r.arms[i],c=i?'#ffab66':'#63ffee';
      link([r.hip,l.base,l.knee,l.ankle,l.tip],c);
      link([r.neck,a.base,a.elbow,a.wrist,a.center],c);
    }
    link([r.hip,r.neck,r.eye],'#ffed90');
    paths.forEach((path,k)=>link(path.filter((_,j)=>j%3===0).map(p=>p.q),k?'#ff87b2':'#e6e9ff',.51));
    g.restore();
  }
  function actor(g,a,r,options={}){
    g.save();
    if(r.roll){g.translate(...r.hip);g.rotate(r.roll*rad);g.translate(-r.hip[0],-r.hip[1])}
    const paths=[0,1,2].map(k=>trail(r,k));
    stream(g,a,r,0,paths[0]);stream(g,a,r,2,paths[2]);stream(g,a,r,1,paths[1]);
    leg(g,a,r.legs[1],1);leg(g,a,r.legs[0],0);
    arm(g,a,r.arms[1],1);
    jacket(g,a,r,false);skirt(g,a,r);
    face(g,a,r);jacket(g,a,r,true);
    arm(g,a,r.arms[0],0);
    if(options.bones)rig(g,r,paths);
    g.restore();
  }
  Object.assign(S,{prepare,actor,trail,heads,cloth,hems,gloves,triangle,paintArm:arm});
})(globalThis.Flux);
