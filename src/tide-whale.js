// The sky whale. Section lengths are measured along the spine in the original
// texture. One anchored head, an articulated caudal chain and two independent
// shoulder joints. The orientation wave travels from the trunk to the flukes.
(function(F){
  'use strict';
  const {Tide:T,curve,clamp,ease,pulse,beat,lerp,rad,mod,halo,circle,poly,stroke}=F;
  const {abs,min,max,sin,cos,hypot,PI}=Math;
  const rand=i=>mod(9914.53167*sin(i*276.275+32.367),1);
  const white='#e9ffff',ice='#5eefff',gold='#ffd887';
  // Time, eye x/y projected in the distant plane, scale, body inclination,
  // overall bend, near flipper elevation, roll and lift of the tail stock.
  const flight=[
    [4.38,1643,990,.39,53,0,24,-31,4],
    [4.72,1520,757,.439,49,9,33,-22,28],
    [5.07,1415,503,.50,43,14,28,-6,-12],
    [5.42,1248,351,.553,34,17,17,8,-33],
    [5.93,984,225,.617,23,23,13,16,27],
    [6.31,770,148,.637,10,28,25,11,5],
    [6.65,579,132,.661,-1,18,33,1,-21],
    [6.93,419,162,.68,-8.6,20,32,-11,13],
    [7.21,235,263,.735,-22,24,20,-19,30],
    [7.49,68,451,.744,-46,32,9,-22,-14],
    [7.8,-275,793,.735,-50,24,3,-5,-28],
    [8.18,-760,1052,.66,-45,5,10,22,12]
  ];
  const stations=[0,175,320,412,528,586,644,704,764,824,884,944,1004,1064,1124,
    1184,1244,1304,1364,1424,1484,1532,1620,1774];
  const axis=296;
  function pose(t){
    const [ex,ey,size,tilt,bend,fin,roll,swing]=curve(flight,t);
    const power=pulse(4.51,5.28,7.49,7.955,t);
    function angle(x){
      const s=clamp((x-532)/936);
      const phase=(t-4.52)*5.55-s*4.61;
      // Vertebral motion increases along the tail. The flukes keep their
      // shape past the final joint; they cannot swim independently.
      return (tilt+bend*ease(0,.9,s)+s*swing*.52+
        sin(phase)*s*s*19+10*s*s*sin(phase*.5+.8))*rad;
    }
    const rot=tilt*rad;
    let px=ex+size*(-412*cos(rot)-31*sin(rot)),py=ey+size*(-412*sin(rot)+31*cos(rot));
    let prior=0;
    const spine=stations.map(x=>{
      const a=angle(.5*(prior+x)),length=(x-prior)*size;
      px+=length*cos(a);py+=length*sin(a);prior=x;
      const theta=angle(x),call=roll*rad+.67*sin((t-4.5)*4.3-.6);
      const scale=size*lerp(1,.42+.46*abs(cos(call)),ease(1410,1690,x));
      return {x,p:[px,py],n:[-sin(theta)*scale,cos(theta)*scale]};
    });
    function pin(u,v){
      let i=0;while(i<spine.length-2&&spine[i+1].x<u)i++;
      const a=spine[i],b=spine[i+1],q=(u-a.x)/(b.x-a.x);
      return a.p.map((x,j)=>lerp(x,b.p[j],q)+(v-axis)*lerp(a.n[j],b.n[j],q));
    }
    const fins=[-1,1].map(side=>{
      const near=side>0;
      const rollY=(near?1:-1)*sin(roll*rad)*101;
      const joint=pin(near?567:531,(near?323:358)+rollY);
      const swing=tilt+(near?fin:70-.52*fin);
      const away=(near?21+roll:35-roll)*rad;
      return {joint,angle:swing,xscale:.72*size*cos(away),yscale:.70*size*(near?1:.88)};
    });
    return {t,power,size,tilt,spine,pin,fins,roll,eye:pin(412,265)};
  }
  // Each quad is cut into two triangles. Expand the clip by a subpixel along
  // shared edges to close antialiased hairlines in the opaque skin.
  function blit(g,img,src,dst){
    const [[u,v],[s,w],[a,b]]=src,[[x,y],[l,m],[n,o]]=dst;
    const det=(s-u)*(b-v)-(w-v)*(a-u);
    const xx=((l-x)*(b-v)-(n-x)*(w-v))/det,xy=((n-x)*(s-u)-(l-x)*(a-u))/det;
    const yx=((m-y)*(b-v)-(o-y)*(w-v))/det,yy=((o-y)*(s-u)-(m-y)*(a-u))/det;
    const sign=(l-x)*(o-y)-(n-x)*(m-y)>0?1:-1;
    g.save();g.beginPath();
    for(let k=0;k<3;k++){
      const [px,py]=dst[k],[bx,by]=dst[(k+2)%3],[cx,cy]=dst[(k+1)%3];
      const dx=px-bx,dy=py-by,ex=cx-px,ey=cy-py;
      const f=sign*.82/max(1,hypot(dx,dy)),q=sign*.82/max(1,hypot(ex,ey));
      if(!k)g.moveTo(px+f*dy,py-f*dx);
      else g.lineTo(px+f*dy,py-f*dx);
      g.lineTo(px+q*ey,py-q*ex);
    }
    g.closePath();g.clip();
    g.transform(xx,yx,xy,yy,x-u*xx-v*xy,y-u*yx-v*yy);
    const x0=max(0,min(u,s,a)-6),x1=min(img.width,max(u,s,a)+6);
    g.drawImage(img,x0,0,x1-x0,548,x0,0,x1-x0,548);
    g.restore();
  }
  function skin(g,img,b){
    for(let i=0;i<b.spine.length-1;i++){
      const a=b.spine[i],d=b.spine[i+1];
      // Shorten hidden triangle ends around the thin caudal peduncle so
      // changes of curvature cannot invert a corner well outside the skin.
      const band=u=>u<1140?227:u<1320?153:u<1450?103:u<1510?151:254;
      const lo=[a.x,axis-band(a.x)],hi=[a.x,axis+band(a.x)];
      const right=[d.x,axis-band(d.x)],bottom=[d.x,axis+band(d.x)];
      const lt=b.pin(...lo),lb=b.pin(...hi),rt=b.pin(...right),rb=b.pin(...bottom);
      blit(g,img,[lo,hi,right],[lt,lb,rt]);
      blit(g,img,[right,hi,bottom],[rt,lb,rb]);
    }
  }
  function wing(g,img,joint,near){
    const {joint:q,angle,xscale,yscale}=joint;
    g.save();g.translate(...q);g.rotate(angle*rad);g.scale(xscale,yscale);
    const u=near?0:888;
    g.drawImage(img,u,574,884,294,-92,-121,884,294);g.restore();
  }
  function star(g,p,r,col,theta=0){
    g.save();g.translate(...p);g.rotate(theta);
    poly(g,[[0,-r],[.13*r,-.12*r],[r*.72,0],[.13*r,.12*r],[0,r],[-.13*r,.12*r],[-r*.72,0],[-.13*r,-.12*r]],col);
    g.restore();
  }
  function tailLight(g,b){
    const {t}=b;
    // The tips shed two counter-curving streaks. Integrate at absolute times
    // from the same fluke joints so pausing and skipping do not change a wake.
    const wake=Array.from({length:19},(_,k)=>pose(t-k*.028));
    g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
    for(let i=0;i<2;i++){
      const begin=b.pin(1755,i?461:52),axis=b.spine.at(-1).n;
      const tip=Math.atan2(-axis[0],axis[1])+(i?.16:-.14);
      const trail=wake.map((state,k)=>{
        const [x,y]=state.pin(1755,i?461:52),follow=ease(0,9,k);
        return [lerp(begin[0]+k*33*cos(tip),x+k*12,follow),
          lerp(begin[1]+k*33*sin(tip),y+k*k*.24,follow)];
      });
      for(let j=0;j<5;j++){
        const top=[],bottom=[];
        for(let k=0;k<trail.length;k++){
          const [x,y]=trail[k],a=trail[max(0,k-1)],c=trail[min(18,k+1)];
          const d=max(1,hypot(c[0]-a[0],c[1]-a[1]));
          const vx=(a[1]-c[1])/d,vy=(c[0]-a[0])/d;
          const sweep=k*(j<2?.35*sin(k*.48+i):sin(k*.46+i+j)*1.45);
          const w=[19,7,2,.8,1.1][j]*(1-k/18)**1.35;
          top.push([x+vx*(sweep+w),y+vy*(sweep+w)]);
          bottom.push([x+vx*(sweep-w),y+vy*(sweep-w)]);
        }
        g.globalAlpha=b.power*[.17,.40,.85,.72,.79][j];
        poly(g,top.concat(bottom.reverse()),['#0462e3','#14bcec',white,gold,ice][j]);
      }
      for(let n=0;n<96;n++){
        const f=18*mod(rand(n+4)+t*1.9,1),k=f|0,a=trail[k],q=trail[k+1];
        const p=[lerp(a[0],q[0],f-k)+12*sin(n),lerp(a[1],q[1],f-k)+f*8*(rand(n)-.5)];
        g.globalAlpha=b.power*(1-f/18)**.78;
        circle(g,p,.6+rand(n+13)**3*4.5,n%5?ice:gold);
        if(n%12===0)star(g,p,9.5,white,.33);
      }
    }
    g.restore();
  }
  const stars=[[603,199],[716,246],[903,215],[1036,255],[1163,296],[833,268]];
  function draw(g,a,t){
    const b=pose(t);
    if(!b.power||!a.whale)return;
    const {pin,power,eye}=b;
    const factor=min(1.5,g.canvas.width/1600);
    const w=Math.round(1600*factor),h=Math.round(900*factor);
    if(!a.spirit||a.spirit.width!==w)a.spirit=a.make(w,h);
    const q=a.spirit.getContext('2d');
    q.reset();q.setTransform(factor,0,0,factor,0,0);q.imageSmoothingEnabled=true;
    wing(q,a.whale,b.fins[0],false);skin(q,a.whale,b);
    q.save();q.globalCompositeOperation='source-atop';
    halo(q,pin(623,384),133,88,'#041248',.53);q.restore();
    wing(q,a.whale,b.fins[1],true);
    q.save();q.globalCompositeOperation='source-atop';
    const light=q.createLinearGradient(0,60,0,600);
    light.addColorStop(0,'#48e1fc32');light.addColorStop(.33,'#00175111');
    light.addColorStop(.76,'#138eff45');light.addColorStop(1,'#95ffff63');
    q.fillStyle=light;q.fillRect(0,0,1600,900);
    const crest=pin(554,240);
    halo(q,crest,512,282,'#25aeff',.23);
    q.globalCompositeOperation='destination-in';
    const mist=q.createLinearGradient(0,518,0,726);
    mist.addColorStop(0,'#fff');mist.addColorStop(.6,'#ffffff75');mist.addColorStop(1,'#ffffff00');
    q.fillStyle=mist;q.fillRect(0,0,1600,900);
    q.restore();
    g.save();
    g.globalCompositeOperation='lighter';g.globalAlpha=power;
    halo(g,pin(496,300),603,335,'#0976b9',.69);
    halo(g,pin(1120,300),397,285,'#0062be',.68);
    tailLight(g,b);
    g.globalCompositeOperation='source-over';g.globalAlpha=power*.88;
    g.drawImage(a.spirit,0,0,1600,900);
    g.globalCompositeOperation='lighter';g.globalAlpha=power*.24;
    g.drawImage(a.spirit,0,0,1600,900);
    for(const [i,s] of stars.entries()){
      const p=pin(...s),k=.28+.72*beat(t,5.8+.19*i,.17);
      g.globalAlpha=power*k;
      halo(g,p,40,40,'#ffb851',.75);star(g,p,11+9*k,gold,t*.12-.78);
      star(g,p,7+6*k,white,t*.12-.78);
    }
    g.globalAlpha=power;
    halo(g,eye,61,31,'#ff8005',.86);halo(g,eye,138,2.8,gold,.98);
    star(g,eye,15,white,.11);
    // Droplets leave the underside of the lifting body at different times.
    // The longer-lived ones turn from icy flecks into warm motes as they fall.
    const rise=power*(1-ease(6.88,7.36,t));
    for(let j=0;j<92;j++){
      const u=rand(j+31),age=mod(t*1.23+rand(389+j),1);
      const [x,y]=pin(190+899*u,404+89*sin(PI*u));
      const d=1+rand(j+103)**3*3.4;
      const dx=86*age+43*age*rand(j+33),dy=190*age*age;
      g.globalAlpha=.85*rise*sin(age*PI)*(1-ease(503,691,y+dy));
      if(age<.5)stroke(g,[[x+dx,y+dy],[x+dx+3,y+dy+11*age]],ice,d);
      else if(j%7===0)star(g,[x+dx,y+dy],d*2.86,gold,.3);
      else circle(g,[x+dx,y+dy],d*.62,white);
    }
    g.restore();
  }
  T.whale={pose,draw};
})(globalThis.Flux);
