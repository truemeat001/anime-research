// FILAMENT • The keeper of the folded sky. All coordinates in world pixels.
// Every secondary joint is evaluated from authored motion at a known time.
(function(F){
  'use strict';
  const {PI,cos,sin,max,min,abs}=Math;
  const {curve,clamp,lerp,ease,pulse,beat,rot,add,sub,move,dir,dist,rad,stroke,circle,halo}=F;
  const TAU=2*PI;
  const atlas={
    mask:[122,5,514,568],wing:[782,13,730,523],tail:[26,621,801,363],crane:[905,584,598,426]
  };
  const crest=[339,353],beak=[133,302],eye=[296,185],shoulder=[828,318],outer=[1492,22],rump=[99,699];
  const mul=(v,z)=>[v[0]*z,v[1]*z];
  const limit=(v,low,high)=>{const span=v<0?low:high;return span*Math.tanh(v/span)};
  const at=(p,v,a,z)=>move(p,mul(v,z),a);
  const contact=mul(rot(sub(beak,crest),-31),.635);
  const strike=[623-contact[0],471-contact[1]];
  // Time, solar seal, pitch, perspective scale. The short holds are intentional:
  // the director's times and the nearest 60Hz exposures agree on contact.
  const flight=[
    [0,1252,360,2,.586],[.53,1224,411,-9,.584],[.98,1230,350,-1,.592],
    [1.5,1210,395,-8,.604],[1.76,1229,376,-11,.598],[2.02,1282,311,-18,.576],
    [2.19,1208,307,-31,.588],[2.31,972,366,-33,.621],
    [2.4,...strike,-31,.635],[2.46,...strike,-31,.635],
    [2.555,824,397,4,.626],[2.76,1168,337,17,.604],[2.94,1305,372,4,.562],
    [3.13,1250,411,-17,.588],[3.23,1226,375,-21,.608],
    [3.3,1164,356,-9,.626],[3.41,1125,423,-19,.643],[3.68,1181,448,-8,.618],
    [4.05,1237,366,3,.593],[4.33,1189,345,-11,.616],[4.65,1131,445,-23,.628],
    [4.97,1071,437,-13,.622],[5.108,1060,458,-10,.622],[5.17,1060,458,-10,.622],
    [5.256,1132,407,13,.628],[5.48,1300,336,19,.57],[5.65,1318,365,5,.554],
    [5.92,1262,407,-12,.582],[6.21,1199,323,-7,.601],[6.37,1206,290,1,.597],
    [6.55,1240,293,-8,.608],[6.605,1240,293,-8,.608],
    [6.75,1317,246,16,.57],[6.91,1304,278,4,.574],[7.03,1271,311,-8,.588],
    [7.105,1240,356,-12,.598],[7.145,1240,356,-12,.598],
    [7.32,1178,419,-20,.631],[7.52,1190,394,-9,.624],[7.8,1244,321,1,.596],
    [8.08,1223,384,-10,.602],[8.47,1199,340,2,.608],[8.83,1216,393,-5,.607],
    [9.23,1249,348,-8,.589],[9.58,1273,399,-16,.579],[9.93,1310,338,-15,.573],
    [10.15,1322,295,-9,.56],[10.36,1286,327,-18,.59],[10.62,1193,392,-27,.628],
    [10.94,1155,336,-15,.624],[11.25,1133,318,-9,.63],[11.94,1105,326,-12,.639],
    [12,1095,330,-14,.642],[12.085,1095,330,-14,.642],[12.18,1148,310,3,.648],
    [12.32,1161,330,10,.642],[12.48,1153,364,13,.613],[12.8,1134,393,-2,.556],
    [13.1,1104,366,-17,.441],[13.5,1040,321,-24,.34],[16,850,170,0,.1]
  ];
  // Scapular elevation and the backward sweep of the primaries are independent.
  const strokes=[
    [0,.66,.15],[.31,-.54,.11],[.65,.88,.22],[1.03,-.47,.07],
    [1.42,.82,.08],[1.64,.41,.17],[1.88,-.46,.37],[2.115,.83,.48],
    [2.31,.21,.96],[2.44,.15,.94],[2.565,.99,.14],[2.84,-.64,.18],
    [3.08,.34,.2],[3.203,1,.03],[3.337,-.27,0],[3.47,-.96,.12],[3.71,-.27,.36],
    [3.95,.85,.25],[4.22,-.4,.13],[4.59,.72,.15],[4.855,-.53,.34],
    [5.11,.37,.25],[5.17,.38,.25],[5.31,.99,.02],[5.565,-.79,.12],
    [5.89,.77,.34],[6.13,-.65,.12],[6.38,.21,.22],[6.55,.08,.2],
    [6.603,.08,.2],[6.74,-.6,.4],[6.974,.99,.06],[7.055,.71,.07],[7.26,-.87,.02],
    [7.34,-.94,.24],[7.71,.8,.26],[8.04,-.61,.11],[8.39,.77,.15],[8.78,-.55,.2],
    [9.14,.89,.27],[9.525,-.76,.28],[9.875,.65,.46],[10.16,1,.08],
    [10.36,.51,.14],[10.565,-.74,.58],[10.934,.19,.72],[11.25,.74,.46],
    [11.94,.43,.23],[12,.27,.26],[12.085,.27,.26],[12.211,.96,.12],
    [12.46,.79,.06],[12.69,.5,.21],[12.81,.05,.39],[13.34,-.87,1],[16,0,1]
  ];
  const wingRibs=[828,955,1107,1278,1492],wingY=[318,303,158,99,22],wingN=24;
  // Preserve area on the broad downstroke. The wrist and outer feathers fold
  // on the return, with the distal remiges lagging the shoulder by 7 frames.
  const fit=(reach,limit)=>1/Math.pow(1+Math.pow(max(0,reach)/max(1,limit),6),1/6);
  // Leave a sliver of sky between the two faces at the close-range beats.
  const recoilGuard=t=>pulse(4.694,4.997,5.21,5.48,t)+pulse(11.48,11.919,12.216,12.55,t);
  function wingPose(p,i){
    const side=i?-1:1,t=p.t-i*.036;
    const [lift,sweep]=curve(strokes,t);
    const [wrist]=curve(strokes,t-.061),[tip]=curve(strokes,t-.122);
    const repel=i?pulse(6.754,7.061,7.32,7.61,p.t):0;
    const furl=i?pulse(2.015,2.298,2.442,2.698,t)+.56*pulse(10.365,10.90,11.05,11.57,t)
      +.954*(pulse(4.692,4.948,5.187,5.481,t)+pulse(11.53,11.892,12.116,12.381,t))
      +.17*repel:0;
    const root=at(p.core,i?[-116+83*furl,-97-18*furl]:[158,-76],p.pitch,p.z);
    const low=1-ease(-.95,0,lift);
    const angle=-22*lift-10*wrist+6+17*low+.24*p.pitch*side+(i?-5:0)-103*furl;
    const z=p.z*(i?.918:1.04),span=z*(i?.8-.2*furl:.985),thick=z*(1-.45*sweep);
    const ca=cos(angle*rad),sa=sin(angle*rad);
    const fan=14*low-11*sweep+11*(wrist-tip);
    const depth=i?1-.34*sweep-.17*recoilGuard(p.t)-.45*repel:1;
    function project(x,y,blade){
      const u=(x-828)/664;
      const flex=-69*4*u*(1-u)*(lift-.44*wrist)+110*(lift-tip)*u*u;
      const dy=(blade-1)*fan*ease(1354,1490,x);
      const L=(x-828)*span,H=(y-318+flex+dy)*thick;
      return [side*(ca*L-sa*H)*depth,sa*L+ca*H];
    }
    const limits=[[1492,22,0],[1485,137,1],[1501,214,2],[1440,325,3],[1348,398,3],
      [1240,401,3],[1150,462,3],[995,486,3],[831,527,3]].map(q=>project(...q));
    const dx=max(...limits.map(q=>q[0])),dy=max(...limits.map(q=>-q[1]));
    const sx=fit(dx,1582-root[0]),sy=fit(dy,root[1]-26);
    const Y=[-side*sa*thick*depth*sx,ca*thick*sy];
    function point(x,y,blade=1){
      const [u,v]=project(x,y,blade);
      return [root[0]+u*sx,root[1]+v*sy];
    }
    const lines=Array.from({length:wingN+1},(_,k)=>{
      const x=828+664*k/wingN;
      return [0,1,2,3].map(b=>point(x,318,b));
    });
    return {i,root,lines,Y,tip:point(...outer,0),
      joints:wingRibs.map((x,j)=>point(x,wingY[j],j===4?0:1)),lift,sweep};
  }
  // Each silk strip starts exactly at the end of the feathered tail cover.
  // Source meridians bound the three separate strands in the original atlas.
  const thread=[
    [274,777,832,918],[300,790,852,938],[340,799,866,952],[380,794,871,956],
    [420,785,867,949],[460,773,859,938],[500,759,849,930],[540,744,841,932],
    [580,730,837,946],[620,725,843,975],[660,734,862,983],
    [700,754,884,983],[746,791,909,983],[784,810,918,983],[826,833,921,983]
  ];
  const threadEnds=[751,826,628];
  const threadMesh=threadEnds.map((x1,k)=>{
    const count=Math.ceil((x1-274)/13);
    return Array.from({length:count+1},(_,j)=>{
      const x=lerp(274,x1,j/count),ys=curve(thread,x);
      const top=(ys[0]+ys[1])/2+2*ease(470,615,x),bottom=(ys[1]+ys[2])/2;
      return {x,y:ys[k],lo:[621,top,bottom][k],hi:[top,bottom,984][k]};
    });
  });
  function tailPose(p){
    const [x,y]=p.core,[x0,y0,a0]=curve(flight,p.t-.105);
    const sway=limit((x-x0)*.125,-23,33),lag=limit((y0-y)*.088,-12,12);
    const angle=19+.28*a0+sway+lag+4*sin(5.1*p.t)+9*ease(1205,1320,x)+12*beat(p.t,2.38,.1);
    const z=p.z*.84,X=rot([z,0],angle),Y=rot([0,z],angle);
    const streams=threadMesh.map((mesh,k)=>{
      const pts=[rot([(274-rump[0])*z,(mesh[0].y-rump[1])*z],angle)];
      for(let j=1;j<mesh.length;j++){
        const u=(j-.5)/(mesh.length-1),s=p.t-.32*u-.055*k;
        const [px,py,pa]=curve(flight,s);
        const follow=.22*(pa-a0)+limit((x-px)*.06+(py-y)*.085,-18,17);
        const wave=(11+10*u)*sin(7.7*s-4.1*u+.56*k)+8*sin(5.63*s+1.7*k);
        const a=angle+(follow+wave)*ease(0,.34,u);
        const dx=mesh[j].x-mesh[j-1].x,dy=mesh[j].y-mesh[j-1].y;
        pts.push(at(pts[j-1],[dx,dy],a,z));
      }
      return {pts};
    });
    const all=streams.flatMap(k=>k.pts);
    const sx=fit(max(...all.map(q=>q[0])),1582-p.rump[0]);
    const sy=fit(max(...all.map(q=>q[1])),727-p.rump[1]);
    const proj=([u,v])=>[sx*u,sy*v];
    for(const s of streams){
      s.pts=s.pts.map(v=>add(p.rump,proj(v)));s.end=s.pts.at(-1);
    }
    return {root:p.rump,X:proj(X),Y:proj(Y),streams};
  }
  // A cut along the feather tips, with an underlap for the moving collar.
  // The two gold weights and the brocade strip articulate at the red rosette.
  const neck=[341,236],rosette=[409,185];
  const breastEdge=[[188,411],[214,342],[229,338],[242,285],[258,259],[278,252],[283,280],
    [301,262],[329,230],[371,218],[415,210],[459,211],[488,228],[636,235],[636,575],[115,575],[115,409]];
  const capEdge=[[120,5],[636,5],[636,229],[496,230],[461,217],[439,208],
    [425,198],[410,197],[399,216],[393,217],
    [391,239],[365,226],[379,252],[352,235],[356,256],[334,239],[330,262],
    [324,246],[312,272],[304,251],[293,258],[284,275],[281,242],[228,241],
    [188,261],[151,303],[120,310]];
  const smallKnot=[[404,192],[414,194],[414,229],[421,243],[418,254],
    [426,311],[422,317],[390,317],[395,267],[397,243],[403,235]];
  const longKnot=[[411,194],[421,193],[441,242],[449,243],[453,252],[460,260],
    [461,272],[451,271],[432,280],[428,266],[428,255],[431,244]];
  const pendant=[[433,277],[444,272],[452,267],[459,269],[477,316],[493,392],
    [501,435],[448,403],[442,355],[438,281]];
  const farKnot=[[231,239],[242,239],[241,280],[224,341],[210,343],
    [201,340],[191,331],[219,274],[220,260]];
  const nods=[
    [0,1],[.8,-5],[1.47,-2],[1.87,-9],[2.12,-3],[2.4,0],[2.46,0],[2.595,8],[2.84,-6],
    [3.13,-4],[3.3,0],[3.57,7],[4.07,-9],[4.63,-5],[4.9,4],[5.11,0],[5.21,10],
    [5.47,-5],[5.97,-7],[6.21,5],[6.55,0],[6.72,9],[6.96,-9],[7.1,-4],[7.47,-2],
    [7.86,-9],[8.185,-3],[8.56,-7],[9.1,-3],[9.62,-7],[10.23,-8],[10.58,2],
    [10.9,6],[11.6,5],[12,0],[12.079,0],[12.24,10],[12.45,3],[12.9,-9],[16,0]
  ];
  function maskPose(p){
    const [nod]=curve(nods,p.t);
    const tuck=recoilGuard(p.t),size=p.z*(1-.078*tuck);
    const base=at(p.core,add(sub(neck,crest),[66*tuck,-6*tuck]),p.pitch,p.z),angle=p.pitch+nod;
    const onHead=q=>at(base,sub(q,neck),angle,size);
    const eyeWorld=onHead(eye),tip=onHead(beak);
    const cords=[[236,240],[408,195],[416,195]].map((pin,i)=>{
      const [x0,y0,pitch]=curve(flight,p.t-.075-.021*i);
      const drag=limit((p.core[0]-x0)*.11+(y0-p.core[1])*.046,-22,22);
      const sway=6*sin(8.45*p.t-.85*i)+3*sin(12*p.t+.68*i);
      const a=.42*pitch+.24*angle+drag+sway;
      const root=onHead(pin),end=at(root,sub([[204,336],[407,314],[443,265]][i],pin),a,p.z);
      return {pin,root,end,angle:a};
    });
    const tassel=cords[2];
    const [x0,y0,pitch]=curve(flight,p.t-.26);
    const fall=.55*pitch+limit((p.core[0]-x0)*.085+(y0-p.core[1])*.04,-22,19)+10*sin(9*p.t-2);
    const tipWorld=at(tassel.end,[56,168],fall,p.z);
    return {base,angle,size,eye:eyeWorld,beak:tip,knot:onHead(rosette),cords,fall,tip:tipWorld};
  }
  function part(g,img,edge,pin,anchor,angle,z){
    g.save();g.translate(...anchor);g.rotate(angle*rad);g.scale(z,z);g.translate(-pin[0],-pin[1]);
    polygon(g,edge);g.clip();g.drawImage(img,...atlas.mask,...atlas.mask);g.restore();
  }
  const feathers=[
    [[906,322],[937,322],[944,345],[939,383],[923,434],[905,386],[900,367]],
    [[877,320],[901,320],[905,349],[895,394],[878,436],[869,400],[867,371]],
    [[929,345],[956,363],[980,403],[963,475],[942,430],[932,387]]
  ];
  function barb(g,img,a,b,width,index){
    g.save();g.translate(...a);g.rotate((dir(a,b)-90)*rad);
    g.scale(width/(index===1?38:47),dist(a,b)/(index===2?129:113));
    g.translate(...[[-923,-321],[-878,-321],[-963,-345]][index]);
    polygon(g,feathers[index]);g.clip();
    g.drawImage(img,848,314,146,169,848,314,146,169);g.restore();
  }
  function plumage(g,img,p){
    const h=p.head;
    g.save();g.translate(...p.core);g.rotate(p.pitch*rad);g.scale(p.z,p.z);g.translate(-crest[0],-crest[1]);
    g.save();polygon(g,[[238,271],[256,215],[378,165],[430,189],[467,229],[477,260],[457,284],[284,287]]);
    g.clip();g.fillStyle='#191027';g.fillRect(230,153,270,142);g.drawImage(img,867,321,144,87,236,186,269,105);g.restore();
    F.poly(g,[[248,255],[289,214],[324,248],[285,313],[218,349]],'#28172e');
    barb(g,img,[267,241],[205,361],43,1);
    barb(g,img,[287,223],[222,315],49,0);
    barb(g,img,[309,215],[258,307],42,1);
    g.save();polygon(g,breastEdge);g.clip();g.drawImage(img,...atlas.mask,...atlas.mask);g.restore();
    // The supporting layer is a cluster of intact dark remiges from the
    // shoulder. Its boundary follows feather tips, not the hanging ornaments.
    F.poly(g,[[388,198],[431,199],[453,239],[465,277],[489,348],[501,437],
      [448,404],[433,303],[422,318],[390,319]],'#191027');
    barb(g,img,[457,316],[501,441],54,2);
    barb(g,img,[432,311],[466,417],50,0);
    barb(g,img,[441,249],[500,359],58,1);
    barb(g,img,[421,248],[449,368],50,2);
    barb(g,img,[389,216],[410,328],58,0);
    barb(g,img,[408,199],[446,307],53,1);
    barb(g,img,[426,202],[476,296],48,0);
    g.restore();
    const [far,small,long]=h.cords;
    part(g,img,farKnot,far.pin,far.root,far.angle,p.z);
    part(g,img,capEdge,neck,h.base,h.angle,h.size);
    part(g,img,pendant,[443,265],long.end,h.fall,p.z);
    part(g,img,longKnot,long.pin,long.root,long.angle,p.z);
    part(g,img,smallKnot,small.pin,small.root,small.angle,p.z);
  }
  function pose(t){
    const [x,y,pitch,z]=curve(flight,t),core=[x,y];
    const p={t,core,pitch,z,alpha:1-ease(12.76,13.055,t),rump:at(core,[83,74],pitch,z)};
    p.head=maskPose(p);p.beak=p.head.beak;p.eye=p.head.eye;
    p.wings=[wingPose(p,0),wingPose(p,1)];p.wing=p.wings[0].tip;
    p.tail=tailPose(p);p.cranes=t>=12.45?paperPose(t):[];
    return p;
  }

  const tints=new WeakMap();
  const foil=new WeakMap();
  function farSurface(assets){
    if(assets.ravenFar)return assets.ravenFar;
    if(!tints.has(assets.raven)){
      const [x,y,w,h]=atlas.wing,cv=assets.make(w,h),ctx=cv.getContext('2d');
      ctx.drawImage(assets.raven,x,y,w,h,0,0,w,h);
      ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#15113e63';ctx.fillRect(0,0,w,h);
      tints.set(assets.raven,cv);
    }
    return tints.get(assets.raven);
  }
  function goldSurface(assets){
    if(assets.ravenGold)return assets.ravenGold;
    if(!foil.has(assets.raven)){
      const [x,y,w,h]=atlas.wing,cv=assets.make(w,h),ctx=cv.getContext('2d');
      ctx.drawImage(assets.raven,x,y,w,h,0,0,w,h);
      const color=ctx.createLinearGradient(0,h,w,0);
      color.addColorStop(0,'#ed3b10');color.addColorStop(.53,'#ff8e1c');
      color.addColorStop(.76,'#ffe4a6');color.addColorStop(1,'#ffc84a');
      ctx.globalCompositeOperation='source-atop';ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
      foil.set(assets.raven,cv);
    }
    return foil.get(assets.raven);
  }
  function drawWing(g,img,wing,loX=782,hiX=1512){
    const crop=img.width===atlas.wing[2],step=664/wingN,lines=wing.lines,ox=crop?782:0,oy=crop?13:0;
    for(let j=0;j<wingN;j++){
      const x=828+step*j,lo=j?x:782,hi=j===wingN-1?1512:x+step+.78;
      if(hi<loX||lo>hiX)continue;
      const splits=x<1350?[13,536]:[13,135,188,243,536];
      for(let k=0;k<splits.length-1;k++){
        const blade=splits.length===2?1:k;
        const a=lines[j][blade],d=mul(sub(lines[j+1][blade],a),1/step);
        const y=splits[k],h=splits[k+1]-y;
        g.save();g.transform(...d,...wing.Y,...a);
        g.drawImage(img,lo-ox,y-oy,hi-lo,h,lo-x,y-318,hi-lo,h);g.restore();
      }
    }
  }
  function drawTail(g,img,tail){
    const {root,X,Y,streams}=tail;
    g.save();g.transform(...X,...Y,...root);
    g.drawImage(img,26,621,249,363,26-rump[0],621-rump[1],249,363);g.restore();
    for(let k=2;k>=0;k--){
      const mesh=threadMesh[k],pts=streams[k].pts;
      for(let j=0;j<mesh.length-1;j++){
        const m=mesh[j],n=mesh[j+1],w=n.x-m.x;
        const lo=(m.lo+n.lo)*.5,hi=(m.hi+n.hi)*.5;
        const d=mul(sub(sub(pts[j+1],pts[j]),mul(Y,n.y-m.y)),1/w);
        g.save();g.transform(...d,...Y,...pts[j]);
        g.drawImage(img,m.x,lo,w+.9,hi-lo,0,lo-m.y,w+.9,hi-lo);g.restore();
      }
    }
  }
  // The three folds retain the visible hinge on the paper. The back wing
  // foreshortens behind the body. The nearer one passes its own fold line.
  const backFold=[[1157,856],[1178,775],[1397,585],[1326,842],[1274,876],[1218,835]],
    torsoFold=[[906,784],[1009,704],[1067,715],[1154,855],[1218,832],[1270,873],
      [1502,695],[1502,712],[1295,968],[1264,891],[1108,904],[1192,947],[1094,981],[1033,748]],
    frontFold=[[1108,904],[1264,891],[1319,1010],[1200,962]];
  function polygon(g,pts){
    g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath();
  }
  function fold(g,img,pts,x,y,shear,slope,stretch){
    // Displacement is proportional to signed distance from the hinge.
    g.save();g.translate(x,y);
    g.transform(1-slope*shear,slope*(1-stretch),shear,stretch,0,0);g.translate(-x,-y);
    polygon(g,pts);g.clip();g.drawImage(img,...atlas.crane,...atlas.crane);g.restore();
  }
  // Birth time, emergence on the raven, two flight waypoints, final silhouette
  // near the setting sun, maximum size on screen. Draw distant flights first.
  const flights=[
    [12.46,1009,108,894,140,776,152,674,165,60],
    [12.66,1020,294,773,312,625,243,556,205,65],
    [12.52,1414,151,1351,154,1249,133,1148,118,59],
    [12.61,1266,294,1288,346,1282,302,1195,281,72],
    [12.70,1053,367,839,251,690,187,582,156,63],
    [12.73,1393,367,1471,314,1440,226,1360,213,77],
    [12.62,1034,219,809,192,706,147,626,120,72],
    [12.74,1245,541,1366,390,1379,255,1308,236,68],
    [12.49,1358,213,1240,230,1120,143,1015,128,79],
    [12.55,1088,198,984,117,930,63,822,61,78],
    [12.66,1461,251,1453,107,1340,86,1227,81,84],
    [12.69,1350,542,1439,431,1425,305,1345,268,101],
    [12.62,1100,423,785,428,661,323,592,265,113],
    [12.685,1102,302,930,277,731,245,688,220,109],
    [12.84,1135,381,1096,257,809,118,718,83,204]
  ];
  const cranePaths=flights.map(([birth,x0,y0,x1,y1,x2,y2,x3,y3,w],i)=>({
    birth,w,i,keys:[[0,x0,y0,-24+6*(i%4)],[.195,x1,y1,y1<y0?19:-10],[.575,x2,y2,13],[1,x3,y3,7]]
  }));
  // The large crane climbs before the courier arrives at the hand.
  // Keep the lower right and the hero's eye line open for the last close-up.
  cranePaths.at(-1).keys=[[0,1135,399,-11],[.108,1137,370,9],[.242,1068,189,31],
    [.397,924,137,13],[.695,796,96,4],[1,718,83,8]];
  function paperAt(route,t){
    const {i,birth,w,keys}=route,age=t-birth;
    const q=clamp(age/(16-birth)),phase=age*(12.1+i%5*1.11)+i*2.19;
    const a=sin(phase),b=cos(phase),s=ease(0,i===14?.111:.065,q);
    const [x,y,pitch]=curve(keys,q);
    const perspective=i===14?1-.715*ease(.105,.388,q)-.11*ease(.42,1,q):1-.645*ease(.115,.95,q);
    const scale=w/583*(.24+.76*s)*perspective;
    const pos=[x+13*scale*b,y+(6+22*scale)*sin(phase-.7)*s];
    return {i,age,phase,pos,scale,a,b,angle:pitch+5*b,alpha:ease(0,.105,age)};
  }
  function paperPose(t){
    return cranePaths.filter(path=>path.birth<=t).map(path=>paperAt(path,t));
  }
  function goldThreads(g,p){
    if(p.t<12.46||p.t>14.95)return;
    g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
    const incoming=g.globalAlpha;
    for(const c of p.cranes){
      if(c.i<9&&c.i!==2&&c.i!==6)continue;
      const u=c.age,span=min(.73,u),a=pulse(.05,.32,.83,1.78,u);
      if(a<.003)continue;
      const knots=[],width=c.i===14?1.48:1;
      for(let j=0;j<=21;j++){
        const s=j/21,atTime=p.t-s*span,path=cranePaths[c.i];
        const {pos,scale,angle}=paperAt(path,atTime);
        const q=at(pos,[197,-93],angle,scale);
        const f=sin(PI*s),phi=2.25*c.i+4.6*atTime+s*1.63;
        const va=[q[0]+f*23*sin(phi),q[1]+f*31*cos(phi)];
        knots.push(va);
        if(j===0)continue;
        const pair=[knots[j-1],va];
        g.globalAlpha=incoming*a*(1-s*s);
        stroke(g,pair,'#ff671421',(7-4*s)*width);
        stroke(g,pair,'#ffbb4b87',(1.61-1.49*s)*width);
        if(j%5===1){
          const pt=add(va,[8*f*sin(5*phi),9*f*cos(5*phi)]);
          circle(g,pt,width*1.36,'#fff0a4');halo(g,pt,9,9,'#ff7d1d',.56);
        }
      }
    }
    g.restore();
  }
  function drawPaper(g,img,c,bones){
    g.save();g.globalAlpha*=c.alpha;
    g.translate(...c.pos);g.rotate(c.angle*rad);g.scale(c.scale,c.scale);g.translate(-1205,-883);
    fold(g,img,backFold,1220,852,-.12*c.b,0,.595+.47*c.a);
    F.poly(g,[[1107,904],[1268,888],[1295,966],[1190,935]],'#80131c');
    fold(g,img,torsoFold,1205,883,0,0,1);
    const q=.11+.99*c.a-.42*c.b;
    if(abs(q)>.01)fold(g,img,frontFold,1108,904,.27*c.b,-13/156,q);
    stroke(g,[[1109,904],[1263,891]],'#ffda8e',2.6);
    if(bones&&c.scale>.1)stroke(g,[[913,779],[1037,720],[1108,904],[1217,832],[1494,707]],'#7ffff1',6);
    g.restore();
  }
  const noise=n=>F.mod(sin(n*3241.287+41.11)*17291.71,1);
  // The outer wing breaks into paper folds along the vanes. Freeze each
  // section's launch pose analytically, so a reverse seek rejoins the wing.
  const pivot=[1092,179];
  const fan=[
    [776,5],[1214,5],[1520,5],[1520,111],[1520,194],[1520,269],[1520,354],[1520,467],
    [1441,541],[1274,541],[1118,541],[990,541],[875,541],[776,541],[776,5]
  ];
  // A released feather can use a single clip path. Its UV strips are
  // projected through the launch-time joints and cached as ordinary numbers.
  function wingPoint(wing,blade,x,y){
    const step=664/wingN,i=clamp(Math.floor((x-828)/step),0,wingN-1);
    const a=wing.lines[i][blade],b=wing.lines[i+1][blade];
    const origin=add(a,mul(sub(b,a),(x-828-i*step)/step));
    return add(origin,mul(wing.Y,y-318));
  }
  function projectEdges(wing,blade,edge){
    const pts=[];
    for(let j=0;j<edge.length;j++){
      const a=edge[j],d=sub(edge[(j+1)%edge.length],a);
      const count=max(1,Math.ceil(abs(d[0])/32));
      for(let i=0;i<count;i++)pts.push(wingPoint(wing,blade,...add(a,mul(d,i/count))));
    }
    return pts;
  }
  function facetGeometry(wing,region,k){
    const blade=clamp(k-2,0,3),pts=projectEdges(wing,blade,region.edge);
    const lo=max(782,region.lo),hi=min(1512,region.hi);
    const count=max(1,Math.ceil((hi-lo)/124)),strips=[];
    for(let i=0;i<count;i++){
      const x=lerp(lo,hi,i/count),w=(hi-lo)/count;
      const a=wingPoint(wing,blade,x,318),b=wingPoint(wing,blade,x+w,318);
      strips.push({x,w:w+(i<count-1?.76:0),pin:a,axis:mul(sub(b,a),1/w)});
    }
    // Keep a transparent bilinear guard on cached edges.
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    const x=Math.floor(min(...xs))-2,y=Math.floor(min(...ys))-2;
    const w=Math.ceil(max(...xs))-x+2,h=Math.ceil(max(...ys))-y+2;
    return {pts,strips,Y:wing.Y,x,y,w,h,surfaces:new WeakMap()};
  }
  function paintFacet(g,img,facet){
    const crop=img.width===atlas.wing[2],ox=crop?782:0,oy=crop?13:0;
    g.save();polygon(g,facet.pts);g.clip();
    for(const s of facet.strips){
      g.save();g.transform(...s.axis,...facet.Y,...s.pin);
      g.drawImage(img,s.x-ox,13-oy,s.w,523,0,13-318,s.w,523);g.restore();
    }
    g.restore();
  }
  function drawFacet(g,img,facet,make){
    const {x,y,w,h,surfaces}=facet;
    if(!surfaces.has(img)){
      const layer=make(w*2,h*2),ctx=layer.getContext('2d');
      ctx.scale(2,2);ctx.translate(-x,-y);paintFacet(ctx,img,facet);
      surfaces.set(img,layer);
    }
    g.drawImage(surfaces.get(img),x,y,w,h);
  }
  const released=[0,1].map(side=>fan.slice(1).map((p,k)=>{
    const seed=19*side+k;
    const time=12.454+.018*abs(k-2)+.037*noise(seed)+.015*(1-side);
    const [x,y,pitch,z]=curve(flight,time);
    const wing=wingPose({core:[x,y],pitch,z,t:time},side);
    const edge=[pivot,fan[k],p],q=edge.map(v=>v[0]);
    const region={edge,lo:min(...q),hi:max(...q)};
    const axis=wing.joints[2];
    const u=clamp((k-3)/10);
    const pin=add(axis,mul(sub(k<9?wing.tip:wing.root,axis),.64-.43*u));
    const spin=(side?1:-1)*(.42+.9*noise(seed+81))*(k%2===0?1:-1);
    const dx=(side?-1:1)*(17+43*noise(seed+132))*(k%3===1?-.84:1);
    const dy=-min(max(0,pin[1]-51),51+65*noise(seed+37));
    return {facet:facetGeometry(wing,region,k),pin,time,dx,dy,spin};
  }));
  function unfold(g,img,p,i,gold,make){
    const wing=p.wings[i];
    if(p.t<12.45){drawWing(g,img,wing);return}
    const panels=released[i];
    for(let k=0;k<panels.length;k++){
      const {time,facet,pin,dx,dy,spin}=panels[k];
      const q=clamp((p.t-time)/.328);
      if(q>=1)continue;
      if(!q){
        const first=k;
        while(k+1<panels.length&&panels[k+1].time>=p.t)k++;
        const edge=[pivot,...fan.slice(first,k+2)],x=edge.map(v=>v[0]);
        g.save();polygon(g,projectEdges(wing,1,edge));g.clip();
        drawWing(g,img,wing,min(...x),max(...x));g.restore();
        continue;
      }
      const f=ease(0,1,q),scale=1-f;
      g.save();g.translate(pin[0]+dx*q,pin[1]+dy*q);
      g.rotate(spin*f);g.scale(scale,scale*(1-.55*sin(PI*f)));
      g.translate(-pin[0],-pin[1]);g.globalAlpha*=1-ease(.51,.995,q);
      drawFacet(g,img,facet,make);
      if(gold){
        g.globalCompositeOperation='lighter';g.globalAlpha*=ease(.035,.585,q);
        drawFacet(g,gold,facet,make);
      }
      g.restore();
    }
  }
  function disintegrate(g,p){
    const d=ease(12.615,13.055,p.t);
    if(d<=0)return;
    const pts=[];
    for(let i=0;i<72;i++){
      const a=i*TAU/72;
      const r=356*Math.pow(1-d,1.21)*(.81+.29*noise(i)+.29*noise(i+7)*d);
      pts.push([p.core[0]+cos(a)*r,p.core[1]+sin(a)*r*.93]);
    }
    polygon(g,pts);g.clip();
  }
  function dust(g,p){
    const t=p.t;
    if(t<12.27||t>14.72)return;
    g.save();g.globalCompositeOperation='lighter';
    const opacity=g.globalAlpha;
    for(let i=0;i<115;i++){
      const q=(t-12.33-.59*noise(i+12))/(.68+1.01*noise(i+91));
      if(q<=0||q>=1)continue;
      const phase=TAU*noise(i),z=.65+1.81*noise(i+83);
      const r=(i%3===0?122:30)+sin(q*PI*.69)*(.46+.55*noise(i+10))*297;
      const x=1146+r*cos(phase)-228*q+24*sin(i+q*6.9),y=365+r*sin(phase)*.84-206*q;
      g.globalAlpha=opacity*sin(PI*q)*(.63+.34*noise(i+8));
      const a=i+q*(5+noise(i+14)*7);
      const pt=(u,v)=>[x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v];
      F.poly(g,[pt(-z,0),pt(0,-5*z),pt(z,0),pt(0,2*z)],i%4?'#ffa140':'#fff8d0');
      if(i%11===0)halo(g,[x,y],14,14,'#ffab27',.72);
    }
    g.restore();
  }
  function light(g,p){
    const t=p.t,heat=beat(t,2.22,.23)+beat(t,3.19,.14)+beat(t,7.05,.13)+pulse(9.45,10.25,11.7,12,t);
    const burst=pulse(12,12.24,12.82,13.04,t),pulse1=.45+.45*sin(t*9);
    g.save();g.globalCompositeOperation='lighter';
    halo(g,p.eye,25+8*heat,12,'#fa3020',.63+.35*heat);
    halo(g,p.eye,15,4.3,'#ff811a',.89);
    halo(g,p.core,43+48*heat+91*burst,40+44*heat+64*burst,'#ff3910',.51+.16*pulse1+.4*burst);
    halo(g,p.core,25+26*heat+58*burst,22+10*heat+43*burst,'#ffb22d',.68+.24*pulse1);
    if(heat>.04||burst>.01){
      g.save();g.translate(...p.eye);g.rotate((p.head.angle-14)*rad);
      halo(g,[0,0],96,2.6,'#ff952b',.71*heat+.57*burst);g.restore();
      halo(g,p.core,96+91*burst,3.5,'#ffe59c',.66*heat+.78*burst);
    }
    if(burst>.001){
      for(let i=0;i<9;i++){
        const a=i*40+13;
        let line=[p.core],length=77+35*noise(71+i);
        for(let j=1;j<=5;j++)
          line.push(move(p.core,[length*j/5,9*(noise(i*8+j)-.5)],a+p.pitch));
        for(let j=0;j<5;j++){
          const q=ease(12.005+.025*j+.011*i,12.07+.025*j+.011*i,t);
          if(!q)continue;
          const end=add(line[j],mul(sub(line[j+1],line[j]),q));
          stroke(g,[line[j],end],'#ff661a77',5-.6*j);
          stroke(g,[line[j],end],'#ffe29c',2.3-.31*j);
        }
      }
      for(const w of p.wings)for(let j=0;j<4;j++){
        const q=pulse(12.17+j*.053,12.28+j*.053,12.53-j*.03,12.62-j*.03,t);
        const a=w.joints[j],b=add(a,mul(sub(w.joints[j+1],a),q));
        if(q>0)stroke(g,[a,b],'#ffad3c',2.7);
      }
    }
    g.restore();
  }
  function bones(g,p){
    for(const w of p.wings){
      const c=w.i?'#f4a263':'#4adddb';
      stroke(g,[p.core,...w.joints],c,3);
      w.joints.forEach(q=>circle(g,q,4.5,c));
    }
    stroke(g,[p.rump,p.core,p.head.base,p.eye,p.beak],'#fcd78f',3);
    for(const c of p.head.cords)stroke(g,[p.head.base,c.root,c.end],'#ffd2a2',1.8);
    stroke(g,[p.head.cords[2].end,p.head.tip],'#ffd2a2',2);
    for(const s of p.tail.streams)stroke(g,[p.rump,...s.pts],'#ff99bc',2);
  }
  function draw(g,assets,p,opts={}){
    const img=assets.raven;
    if(p.alpha>0){
      g.save();g.globalAlpha*=p.alpha;
      const gold=!opts.clean&&p.t>12.45?goldSurface(assets):null;
      unfold(g,farSurface(assets),p,1,gold,assets.make);
      const foldTail=ease(12.56,12.93,p.t);
      if(foldTail<1){
        g.save();g.translate(...p.rump);g.rotate(-.32*foldTail);
        g.scale(1-foldTail,1-.95*foldTail);g.translate(-p.rump[0],-p.rump[1]);
        drawTail(g,img,p.tail);g.restore();
      }
      unfold(g,img,p,0,gold,assets.make);
      disintegrate(g,p);plumage(g,img,p);
      if(!opts.clean)light(g,p);
      if(opts.bones)bones(g,p);
      g.restore();
    }
    if(!opts.clean&&p.t>12.27&&p.t<14.04){
      g.save();g.globalAlpha*=1-ease(13.69,14.04,p.t);
      dust(g,p);goldThreads(g,p);g.restore();
    }
    for(const c of p.cranes)drawPaper(g,img,c,opts.bones);
  }
  // drawPaper(g, rawAtlas, {pos,angle,scale,a,b,alpha}, bones) uses sine
  // and cosine (a,b) of the flap phase. Its local origin is (1205,883).
  F.Fila.raven={pose,draw,drawPaper,farSurface,goldSurface};
})(globalThis.Flux);
