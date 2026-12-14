// Side-scrolling locomotion. Heading is an acting choice, independent of world travel.
// Frames at 60 Hz, positions in design units. +X right, +Y down. No perspective camera.
(function(F){
  'use strict';
  const {mod,lerp,clamp,move,rot,add,sub,curve,ease,pulse,beat,rad}=F;
  const {PI,sin,cos,abs,max,min,sqrt,hypot}=Math, tau=2*PI;
  const frames=600, distance=5098;
  const cues=[[0,'待机'],[84,'行走'],[270,'起跑'],[324,'冲刺'],[462,'急停'],[518,'回稳']];
  const clips={
    full:[0,frames,'连续动作'],idle:[0,72,'待机'],walk:[156,216,'行走'],
    start:[270,342,'起跑'],run:[342,378,'冲刺'],stop:[450,528,'急停']
  };
  // The shoulder sockets and the painted jacket share this surface. Its
  // coordinates live in the unrotated frame of the belt, in design units.
  const chests={
    chestQ:['q',[331,10,283,310],[486,307],.63,530],
    chestM:['m',[477,9,295,404],[631,399],.505,718],
    chestS:['s',[469,11,305,402],[638,404],.50,720]
  };
  function jacketGrid(p){
    const {side,twist,chestId:id}=p;
    const [,[x,y,w,h],[,ay],scale,zip]=chests[id];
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
    // Sample the actual cloth below the collar. Only the near shoulder
    // rotates over the outside of the garment. The rear one seats behind it.
    function socket(i,a){
      const reach=sin(a*rad);
      const dy=(-130*p.length+7)+(i?-5:5)*(1-side)-side*(i?12:3);
      const v=(ay-y+dy/(scale*p.length))/h;
      if(!i)return [-51*(1-side)*(1+.23*twist)+10*reach,
        (-130*p.length+7)+(5-3*twist)*(1-side)];
      const u=.786+.035*twist;
      const x=point(u,v)[0];
      return [lerp(x,5,side)+reach*9,dy];
    }
    return {split,point,socket,x,y,w,h};
  }
  // Lower convex chains measured on the actual shoe paintings. Index by the drawing,
  // so the anchor for a landing is immutable from heel strike through toe release.
  const profiles={
    oblique:[1073,1058,.402,[[975,1183],[983,1187],[1080,1213],[1090,1215],[1103,1217],[1111,1218],[1125,1219],[1131,1219],[1148,1218],[1173,1215],[1185,1213],[1190,1212],[1201,1209],[1204,1208],[1210,1205],[1213,1203],[1216,1200],[1220,1194]]],
    stride:[985,222,.356,[[894,343],[902,346],[925,352],[1016,372],[1031,375],[1046,377],[1073,379],[1094,379],[1105,378],[1120,376],[1130,374],[1168,364],[1184,358],[1189,355],[1193,352],[1198,347],[1201,342],[1202,339]]],
    heel:[148,604,.366,[[67,752],[71,754],[77,755],[240,754],[262,752],[279,750],[300,747],[315,744],[334,739],[349,733],[357,729],[370,721],[379,713],[383,708],[387,697]]],
    inner:[572,605,.349,[[479,750],[485,753],[651,754],[728,754],[755,753],[762,752],[767,751],[775,749],[784,746],[800,738],[806,734],[812,728],[814,725],[817,719],[818,713]]],
    trailing:[1001,600,.377,[[905,749],[911,752],[916,753],[956,754],[1040,754],[1160,749],[1177,747],[1188,744],[1197,739],[1200,737],[1203,734],[1209,725],[1212,719],[1214,713],[1215,707]]],
    profile:[955,1007,.339,[[841,1152],[846,1155],[854,1159],[858,1160],[1046,1161],[1128,1161],[1146,1160],[1158,1158],[1168,1156],[1172,1155],[1181,1152],[1186,1150],[1196,1145],[1202,1141],[1206,1138],[1210,1134],[1214,1128],[1215,1125]]]
  };
  function sole(id,angle){
    const [x,y,s,pts]=profiles[id],u=sin(angle*rad),v=cos(angle*rad);
    let top=-Infinity;
    for(const pt of pts)top=max(top,((pt[0]-x)*u+(pt[1]-y)*v)*s);
    return top;
  }
  // For a rolling sole, dx / d(theta) equals ankle height. Integrate this once,
  // then look up the translation for any in-between pose, including reverse seek.
  const rollTable={};
  for(const id in profiles){
    const a={0:0};
    for(const sign of [-1,1])for(let n=sign;abs(n)<=360;n+=sign)
      a[n]=a[n-sign]+sign*rad/8*(sole(id,n/4)+sole(id,(n-sign)/4));
    rollTable[id]=a;
  }
  function roll(id,angle){
    const a=rollTable[id],k=clamp(angle*4,-359,359),i=Math.floor(k);
    return lerp(a[i],a[i+1],k-i);
  }
  const bodyX=[
    [0,0],[72,0],[80,-7],[90,9],[120,144],[150,324],[180,504],[210,684],[240,864],
    [270,1044],[282,1070],[295,1046],[301,1060],[312,1162],[318,1260],
    [324,1390],[342,1822],[360,2254],[432,3982],[450,4414],[468,4846],
    [475,4968],[484,5060],[493,5108],[501,5114],[517,5094],[528,5098],[600,5098]
  ];
  function advance(f){return curve(bodyX,f)[0]}
  // [first contact, toe release, world anchor, shoe, heel angle, final toe angle,
  //  swing to *next* contact]. Roles stay on their own ground tracks.
  const tracks=[
    [[0,90,-93,'oblique',0,18,'first'],[120,156,234,'stride',-10,22,'walk'],
     [180,216,594,'stride',-10,22,'walk'],[240,302,954,'oblique',-9,16,'launch']],
    [[0,126,93,'inner',0,22,'walk'],[150,186,414,'inner',-10,22,'walk'],
     [210,246,774,'inner',-10,22,'walk'],[270,316,1134,'inner',-7,36,'push']]
  ];
  for(let n=0;n<8;n++){
    const i=n%2,f=324+18*n;
    tracks[i].push([f,f+12,advance(f)+85,i?'inner':'profile',-4,35,n===6?'brace':n===7?'catch':'run']);
  }
  tracks[0].push([468,600,distance-93,'oblique',-16,0,null]);
  tracks[1].push([484,600,distance+93,'inner',-10,0,null]);
  function plant(i,key,f){
    const [start,off,x,id,heel,toe,kind]=key;
    const duration=off-start,fast=duration<=13;
    let angle=heel*(1-ease(start,start+(fast?2.5:6),f))+toe*ease(off-(fast?6:9),off,f);
    if(kind==='launch')angle=toe*ease(297,off,f);
    const anchor=x+roll(id,angle);
    return {x:anchor-advance(f),height:sole(id,angle),angle,id,contact:true,anchor:x};
  }
  // Swing descriptions are relative to the hip, in the same coordinate system
  // as the two contact endpoints. Tangents come from the adjacent stance samples.
  function swingKeys(i,kind,L,R){
    const a=L[1],b=R[0],span=b-a;
    const edge=(key,t,s)=>{const v=plant(i,key,t);return [s,v.x,0,v.angle]};
    const head=[edge(L,a-1,-1/span),edge(L,a,0)], tail=[edge(R,b,1),edge(R,b+1,1+1/span)];
    const poses={
      first:[[.19,-114,21,28],[.45,-52,43,26],[.72,64,32,5],[.9,105,11,-9]],
      walk:[[.17,-136,18,34],[.40,-81,40,36],[.61,9,42,21],[.81,95,22,-1],[.92,106,8,-10]],
      launch:[[.19,-135,32,32],[.44,-52,89,33],[.62,50,89,13],[.81,132,46,-1],[.94,111,11,-6]],
      push:[[.22,-177,58,50],[.47,-142,128,65],[.66,18,120,43],[.83,126,44,7],[.94,114,10,-4]],
      run:[[.115,-216,55,58],[.276,-172,125,72],[.411,-80,117,61],[.57,55,98,42],
        [.705,152,85,12],[.824,174,40,-4],[.933,121,8,-7]],
      brace:[[.14,-207,73,56],[.32,-156,138,68],[.52,36,129,29],[.75,173,62,-5],[.93,190,15,-16]],
      catch:[[.13,-207,42,44],[.32,-189,77,61],[.54,-69,84,46],[.71,49,57,12],[.9,120,16,-9]]
    };
    return [...head,...poses[kind],...tail];
  }
  const flight=tracks.map((list,i)=>list.slice(0,-1).map((l,j)=>swingKeys(i,l[6],l,list[j+1])));
  function foot(i,f) {
    const list=tracks[i],index=list.findLastIndex(k=>f>=k[0]),key=list[index];
    if(f<=key[1])return plant(i,key,f);
    const next=list[index+1],s=(f-key[1])/(next[0]-key[1]);
    const [x,gap,angle]=curve(flight[i][index],s);
    let id=s<.54?key[3]:next[3];
    if(angle>47&&s>.1&&s<.55)id='trailing';
    if(angle<1&&s>.72&&s<.93&&(key[6]==='brace'||key[6]==='launch'))id='heel';
    // Drawing changes are confined to swing. Blend only the ankle HEIGHT at the
    // endpoints so that replacing a toe or heel cannot jerk the knee.
    const y0=sole(key[3],angle),y1=sole(next[3],angle);
    const height=max(sole(id,angle),lerp(y0,y1,ease(.18,.82,s))+gap);
    return {x,height,angle,id,contact:false,anchor:null};
  }
  // h, torso pitch, gaze pitch, facing (0 = open, 1 = profile), twist,
  // upper / lower pitch on each arm, scarf lift, chest compression.
  const entry=[
    [72,...rest(72)],
    [80,333, 9, 0,0,-.2,-32, 0,  14, 41, 4,.98],
    [93,339, 9,-4,0,.45,-10,16,  14, 39, 0,1],
    [106,352, 7,-6,0,.55,  5,34,   0, 30,-2,1],
    [120,...walk(120)],[124,...walk(124)]
  ];
  const launch=[
    [266,...walk(266)],[270,...walk(270)],
    [281,329, 3,-1,0,-.5,10,55, -24, 43, 3,1],
    [295,264,24, 7,0,.1,-29,21,  18, 72,20,.952],
    [302,244,34, 4,.17,.7,-72,-19,26,94,26,.93],
    [311,256,42, 0,.63,1,-103,-52,33,116,16,.94],
    [318,303,34,-1,1,.8,-101,-39,41,132,-6,.982],
    [324,...run(324)],[328,...run(328)]
  ];
  const brake=[
    [447,...run(447)],[450,...run(450)],
    [456,284,20,5,.95,0,-6,72,-43,66,8,.99],
    [462,296, 7,1,.69,1,-68,2,29,119,16,.975],
    [468,287,-13,-3,.2,.8,-75,-27,45,105,20,.972],
    [475,230,-21, 4,0,.4,-68,-31,55,93,35,.928],
    [484,240,-6, 9,0,-.7,-14,47,46,83,28,.958],
    [492,251,22,12,0,-.8, 11,56,11,75,17,.918],
    [502,291,17, 6,0,.2,-28,15, 9,52,-9,.968],
    [518,345, 1,-7,0,.36,-35,-8,19,42,-7,1.016],
    [528,...rest(0)],[533,...rest(5)]
  ];
  function walk(f){
    const a=(f-120)*tau/60, c=cos(a), k=cos(2*a-.77);
    const h=342-10*k-3*sin(2*a);
    const u=-9-26*cos(a-.16), v=-9+31*cos(a-.16);
    return [h,6+1.7*sin(2*a),-3+1.5*sin(2*a-.7),0,cos(a-.22),
      u,22-29*cos(a-.4),v,17+30*cos(a-.4),-3*sin(2*a),1-.008*k];
  }
  function run(f){
    const phase=(f-324)*tau/36, c=cos(2*phase-1.76);
    function arm(a,far){
      const v=a+.47, u=-28-69*cos(v);
      // The forearm folds before the opposite knee rises across it.
      const fold=far?23*max(0,sin(v))**1.2+12*max(0,-sin(v))**3:0;
      return [u,u+88+11*sin(v)-4*cos(v)+10*max(0,sin(v))**2+fold];
    }
    return [307-21*c,26+3*c,1.5+2.2*cos(phase*2-2.35),1,cos(phase+.37),
      ...arm(phase,false),...arm(phase+PI,true),-2+3*sin(phase*2),1-.014*c];
  }
  function rest(f){
    const a=tau*f/72,k=cos(a),s=sin(a);
    return [338+3*k,5-k,-4+2.2*s,0,.22*s,-26+2*k,-6+3*s,10-k,28-3*s,0,1+.012*s];
  }
  // The far hand and its cuff cross the silhouette as a pair. Shape their
  // path in two angles, preserving depth order, wrist attachment and the
  // opposing arm. The first push-off has a different leg pose than a repeat.
  function farArm(f,upper,lower){
    const load=pulse(270,277,282,295,f);
    const gather=pulse(270,273,275,280,f);
    const phase=mod(f-324,36);
    const returnStroke=pulse(0,5,10,16,phase)*pulse(318,324,438,449,f);
    const firstPush=pulse(324,329,334,340,f);
    const drive=pulse(13,19,25,34,phase)*pulse(324,341,435,446,f);
    const brake=pulse(449,453,457,462,f);
    return [
      upper+18*load-12*gather-12*(returnStroke-firstPush)+36*drive-12*brake,
      lower+12*load+6*returnStroke-16*firstPush-12*drive-6*brake
    ];
  }
  function pose(f){
    if(f<72||f>=528)return rest(f>=528?f-528:f);
    if(f<120)return curve(entry,f);
    if(f<=270)return walk(f);
    if(f<324)return curve(launch,f);
    if(f<=450)return run(f);
    return curve(brake,f);
  }
  function sample(frame){
    const f=mod(frame,frames), [h,lean,gaze,side,twist,u,v,r,s,flow,length]=pose(f);
    const slow=pulse(78,120,270,291,f),fast=pulse(297,324,450,486,f);
    const tension=pulse(282,303,459,482,f);
    const headTurn=pulse(294,313,459,478,f);
    const coast=beat(f,484,13);
    const headId=headTurn>.82?'headS':headTurn>.21?'headM':'headQ';
    const chestId=side>.76?'chestS':side>.34?'chestM':'chestQ';
    const hands=f>=468&&f<500?'open':fast>.02||tension>.08?'fist':'loose';
    const wind=slow*.43+fast;
    const phase=f<120?f/72*2:f<270?120/36+(f-120)/30:
      f<324?120/36+5+(f-270)/27:f<450?120/36+7+(f-324)/18:
      f<528?120/36+14+(f-450)*(20-120/36-14)/78:20+(f-528)/36;
    return {f,travel:advance(f),h,lean,gaze,side,twist,flow,length,fast,slow,coast,wind,
      phase:phase*tau,arms:[[u,v],farArm(f,r,s)],feet:[foot(0,f),foot(1,f)],headId,chestId,hands};
  }
  function solve(p){
    const {h,lean,side,twist}=p;
    const hip=[0,-h],neck=move(hip,[2*twist,-176*p.length],lean);
    const belt=move(hip,[0,-7],lean);
    const jacket=jacketGrid(p);
    const arms=p.arms.map(([a,b],i)=>{
      const sign=i?1:-1;
      const origin=move(belt,jacket.socket(i,a),lean);
      const back=i*(1-side)*ease(6,-22,a);
      const elbow=move(origin,[0,lerp(94,99,side)*(1-.14*back)],-a);
      const wrist=move(elbow,[0,lerp(78,86,side)*(1-(1-side)*.11*max(0,sin(b*rad))-.18*back)],-b);
      const angle=-b+5+sign*(1-side)*5;
      return {origin,elbow,wrist,angle,tip:move(wrist,[0,45],angle)};
    });
    const legs=p.feet.map((a,i)=>{
      const sign=i?1:-1,base=i?-10:0;
      const pin=add(hip,[sign*(1-side)*(27-13*twist),sign*(1-side)*(2*twist-1.5)]);
      const ankle=[a.x,base-a.height],v=sub(ankle,pin),raw=hypot(...v);
      // Rotate the knee pole out of the picture plane in open poses. The
      // depth component preserves both segment lengths and leaves the feet fixed.
      const A=161,B=153,d=clamp(raw,8.01,A+B-.01),u=v.map(q=>q/(raw||1));
      const K=(A*A-B*B+d*d)/(2*d),alt=sqrt(max(0,A*A-K*K));
      const bend=lerp(i?.76:.40,1,side+(1-side)*p.slow*(i?.26:.60));
      const knee=add(pin,[u[0]*K+u[1]*alt*bend,u[1]*K-u[0]*alt*bend]);
      const depth=alt*sqrt(max(0,1-bend*bend));
      return {...a,pin,knee,ankle,depth,base,reach:raw-d,clear:a.height-sole(a.id,a.angle),
        toe:move(ankle,[i?70:63,39],a.angle)};
    });
    const knot=move(neck,[lerp(-53,-64,side),10],lean);
    const tails=[9,8].map((n,k)=>{
      const chain=[knot];
      for(let i=0;i<n;i++){
        const q=(i+.5)/n,wave=p.phase-q*6.85-1.22*k;
        const drop=(1-p.wind)*(24+14*k)+(6*k-1)*p.wind;
        const angle=180-drop+p.flow*(.55+.72*q)+(10+9*q-8*p.wind)*sin(wave)+4*sin(wave*2);
        chain.push(move(chain[i],[(k?230:265)/n,0],angle));
      }
      return chain;
    });
    return {hip,neck,belt,arms,legs,knot,tails,jacket};
  }
  F.Stride={frames,distance,cues,clips,chests,jacketGrid,profiles,tracks,sole,roll,advance,sample,solve};
})(globalThis.Flux);
