(function(F){
  'use strict';
  const {PI,cos,sin,min,max,abs}=Math, TAU=2*PI;
  const {lerp,clamp,mod,sole,rad}=F;
  const ease=(a,b,t)=>{const q=clamp((t-a)/(b-a));return q*q*(3-2*q)};
  const pulse=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t));
  const beat=(t,at,width)=>Math.exp(-(((t-at)/width)**2));
  const STEP=.6, STRIDE=940;
  // Shape preserving cubic Hermite interpolation. Tangents go flat at a local extremum.
  function curve(keys,t) {
    const n=keys.length;
    let i=0;
    while (i<n-2 && keys[i+1][0]<t) i++;
    const a=keys[i], b=keys[i+1], prev=keys[i-1], next=keys[i+2];
    const dt=b[0]-a[0], x=clamp((t-a[0])/dt);
    function slope(u,v,k){return (v[k]-u[k])/(v[0]-u[0])}
    const tangent=(u,v)=>u*v>0?2*u*v/(u+v):0;
    return a.slice(1).map((v,j)=>{
      const k=j+1, s=slope(a,b,k);
      const m0=prev?tangent(slope(prev,a,k),s):0;
      const m1=next?tangent(s,slope(b,next,k)):0;
      return lerp(v,b[k],x*x*(3-2*x))+dt*x*(1-x)*((1-x)*m0-x*m1);
    });
  }
  function stand(t) {
    const a=TAU*t/2.4, breath=cos(a), drift=sin(a);
    return [334+3*breath, 4-1.8*breath, -1+3*drift, -96,null,0, 85,null,0,
      -31+3*breath,-10+3*drift, 13-2*breath,33-3*drift,0,0];
  }
  // Feet are authored in hip space, with null denoting floor contact. During stance the
  // shoe translates opposite to travel, then rolls off the toe before entering swing.
  function step(p,h) {
    p=mod(p,1);
    if (p<=.33) {
      const a=35*ease(.175,.33,p);
      return [85-STRIDE*p+73*(1-cos(a*rad))+50*sin(a*rad),h-sole(a),a];
    }
    const [x,up,angle]=curve([
      [.27,-146,56,21],[.33,85-STRIDE*.33+73*(1-cos(35*rad))+50*sin(35*rad),sole(35),35],[.405,-218,139,53],
      [.53,-166,229,76],[.62,-66,238,70],[.715,44,207,47],
      [.805,139,150,19],[.894,165,93,-4],[.962,121,64,-6],
      [1,85,sole(0),0],[1.12,-28,sole(0),0]],p);
    return [x,min(h-up,h-sole(angle)),angle];
  }
  function swing(p) {
    const a=TAU*(p+.072), k=cos(a);
    const u=-29-68*k, f=u+86-7*k-16*sin(a);
    return [u,f];
  }
  function running(t) {
    const p=mod((t-1.5)/STEP,1);
    const c=cos(2*TAU*(p-.146));
    const h=309-22*c;
    return [h, 25+3*c, 2+2*cos(2*TAU*(p-.2)),
      ...step(p,h), ...step(p+.5,h), ...swing(p),...swing(p+.5),0, 1+2*sin(p*TAU*2)];
  }
  // Each row uses the same format as custom.js. Resolve a planted ankle before mixing.
  function bake(rows) {
    return rows.map(row=>{
      const k=row.slice();
      for (const i of [5,8]) if (k[i]===null) k[i]=k[1]-sole(k[i+1]);
      return k;
    });
  }
  const launch=bake([
    [.60,...stand(.60)],
    [.94, 308, 16,  7, -96,null, 0, 85,null,0, -47,-10, 19, 74,0, 7],
    [1.18,219, 51, 10,-112,null, 6, 82,null,0, -99,-66,-12, 88,0,18],
    [1.28,211, 57,  3,-115,null,11, 73,null,0,-110,-86, -9, 98,0, 8],
    [1.40,262, 44,  1, -22, 137,31,-92,null,14, -98,-42, 23,125,0,-8],
    [1.50,...running(1.5)]
  ]);
  const vault=bake([
    [3.60,...running(3.6)],
    [3.698,246, 42, 8, -20,107,56,-68,null, 0,-69, 13, -58,  8,  0, 20],
    [3.80, 321, 19,-8, 116, 87,38,-184,239,32, -94,-10, 48,140,  0, -9],
    [4.04, 0,  17,-9, 186, 46,15,-254,133,61, -98,-59, 72,144,  0,-20],
    [4.23, 0,  18, 7, 112, 95,42,-190,136,66, -78,-31, 19,100, 18,-14],
    [4.42, 0,  33,33,  55, 66,65, -92, 85,74,  25, 77,  4,102, 83,-18],
    [4.62, 0,  39,42,   8, 73,73, -51, 68,85,  19,107,  2,106,183,-26],
    [4.81, 0,  31,29, -60, 89,62,   9, 89,64,  -8, 82, 44,114,277,-19],
    [5.02, 0,   7,-4,-180,153,50, 161,124, 8,  54,125,-87,-25,348, 12],
    [5.19, 0,  13, 0,-199,180,48, 198,185,-9,  48,117,-92,-32,360, 25],
    [5.40,...running(5.4).slice(0,13),360, 24],
    [5.50,223, 47,17, -29,134,43, -72,null,2, -45, 34,-79,-28,360, 29],
    [5.70,...running(5.7).slice(0,13),360,running(5.7)[14]]
  ]);
  // Time remap the parabolic arc independently of the rotation keys.
  function flip(t) {
    const v=curve(vault,t);
    if(t>=3.8 && t<=5.4) {
      const s=(t-3.8)/1.6;
      v[0]=lerp(321,running(5.4)[0],s)+4*s*(1-s)*310;
    } else if(t<3.8) {
      v[0]=curve(vault.slice(0,3),t)[0];
    } else {
      v[0]=curve(vault.slice(-3),t)[0];
    }
    return v;
  }
  const burst=bake([
    [7.20,...running(7.2)],
    [7.31,217, 52,15,  35,127,32, -90,null,3,-90,-53,-46, 47,0, 16],
    [7.43,189, 64, 3,  91,null,0,-149,null,35,-118,-80, 1, 95,0,  2],
    [7.55,242, 63, 5,-119,119,76,-252, 150,48,-128,-95,-93,-65,0,-3],
    [7.81,216, 61, 3,-253,null,41,  42, 100,23,-119,-96,-49, 60,0,-3],
    [8.15,203, 58, 0,-262,null,44,  23,  79,36,-124,-91,-36, 75,0, 1],
    [8.43,232, 52,-1,-244,null,36,  74, 108,27,-114,-80,-22, 81,0, 4],
    [8.57,270, 38, 2,-218,173,55, 158, 173, 1,-103,-50, 14,102,0,-5],
    [8.70,...running(8.7)]
  ]);
  const stop=bake([
    [10.20,...running(10.2)],
    [10.33,268, 10, 1,  64,120,14, -79,null, 0, -11, 75,-58,-15,0,16],
    [10.46,215,-19, 1, 237,null,-8, -36,null,20, -62,-32, 51,105,0,21],
    [10.75,193,-13,12, 251,null,-6, -65,null,20, -66,-14, 53,104,0,24],
    [10.97,241, 23,14, 161,null, 0,-115,null,12, -49, -3, 32, 89,0,15],
    [11.22,310, 10, 5,  45,209,21, -60,null, 0,   7, 38,-13, 23,0,-9],
    [11.51,336,  2,-3, -96,null, 0,  85,null, 0, -26, -3, 12, 31,0, 0],
    [12,...stand(0)]
  ]);
  let custom=bake(F.custom.keys);
  // Continuous integral of a piecewise-linear velocity profile. Tread motion is in rig units.
  const speeds=[[0,0],[1.25,0],[1.50,1],[3.86,1],[4.32,.37],[4.88,.37],[5.40,1],
    [7.20,1],[7.42,.28],[7.56,2.20],[8.4,2.20],[8.7,1],[10.23,1],[10.51,.64],[11.02,.09],[11.48,0],[12,0]];
  function travel(t) {
    let d=0;
    for(let i=1;i<speeds.length;i++){
      const [a,u]=speeds[i-1], [b,v]=speeds[i], dt=clamp(t-a,0,b-a);
      const speed=lerp(u,v,dt/(b-a));
      d+=dt*(u+speed)*.5;
      if(t<=b) return [d*STRIDE/STEP,speed];
    }
    return [d*STRIDE/STEP,0];
  }
  const clips={
    show:{name:'完整演出',seconds:12,start:0,beats:[[0,'蓄势'],[1.5,'疾跑'],[3.6,'空翻'],[5.4,'落地'],[7.2,'闪驰'],[8.7,'疾跑'],[10.2,'滑停']]},
    idle:{name:'待机',seconds:2.4,start:0}, run:{name:'疾跑',seconds:1.8,start:1.5},
    flip:{name:'空翻',seconds:2.4,start:3.3}, dash:{name:'闪驰',seconds:2.4,start:6.6},
    custom:{name:F.custom.name,seconds:F.custom.seconds,start:0}
  };
  for(const [key,c] of Object.entries(clips)){
    c.distance=['idle','custom'].includes(key)?0:travel(c.start+c.seconds)[0]-travel(c.start)[0];
  }
  function sample(id,time) {
    const c=clips[id], local=mod(time,c.seconds), t=local+c.start, solo=id!=='show';
    let v;
    if(id==='custom') v=curve(custom,local);
    else if(id==='idle'||t<.6) v=stand(t);
    else if(t<1.5) v=curve(launch,t);
    else if(t>=3.6 && t<5.70) v=flip(t);
    else if(t>=7.2 && t<8.7) v=curve(burst,t);
    else if(t>=10.2) v=curve(stop,t);
    else v=running(t);
    const [h,lean,tilt,x0,y0,a0,x1,y1,a1,u0,f0,u1,f1,roll,flow]=v;
    const [odometer,speed]=c.distance?travel(t):[0,0];
    const d=odometer-travel(c.start)[0];
    const air=id==='custom'?ease(330,500,h):pulse(3.62,4.27,4.91,5.68,t);
    const boost=(id==='show'||id==='dash')?pulse(7.32,7.58,8.35,8.75,t):0;
    const slide=id==='show'?pulse(10.33,10.5,10.82,11.13,t):0;
    const wind=clamp(speed+.35*air+.25*slide);
    const phase=TAU*local/c.seconds*(id==='run'?6:Math.round(c.seconds*(id==='idle'?1.25:2.5)));
    const ground=(x,y,a)=>[x,y===null?sole(a):(abs(roll%360)<.01?max(sole(a),h-y):h-y),a];
    const x=solo?0:curve([[0,0],[.72,0],[1.2,-60],[1.65,18],[2.6,-24],[3.65,-65],[4.97,60],[5.55,25],[6.7,0],[7.39,-120],[7.85,94],[8.48,13],[9.11,-50],[10.28,0],[10.87,110],[11.61,0],[12,0]],t)[0];
    const arm=(u,f)=>[u,f,f-6-6*sin((f-u)*rad)];
    return {id,t,local,c,x,h,lean,tilt,roll,flow,phase,d:d-x,travel:d,speed,wind,air,boost,slide,
      arms:[arm(u0,f0),arm(u1,f1)],feet:[ground(x0,y0,a0),ground(x1,y1,a1)]};
  }
  // Restrict user input to data. Never execute imported JavaScript.
  function useMotion(data) {
    const {name,seconds,keys}=data||{};
    if(typeof name!=='string'||!name.trim()||name.length>12)throw Error('请提供 1 至 12 个字符的动作名');
    if(!Number.isFinite(seconds)||seconds<.2||seconds>30||Math.abs(seconds*60-Math.round(seconds*60))>1e-6)
      throw Error('时长须在 0.2 至 30 秒之间并对齐 60 帧时间轴');
    if(!Array.isArray(keys)||keys.length<2||keys.length>241)throw Error('需要 2 至 241 行关键帧');
    keys.forEach((row,i)=>{
      if(!Array.isArray(row)||row.length!==16||row.some((v,k)=>!([5,8].includes(k)&&v===null)&&(!Number.isFinite(v)||Math.abs(v)>3600)))
        throw Error('第 '+(i+1)+' 行需要 16 个值，仅两列踝距可写 null');
      if((i===0&&row[0]!==0)||(i>0&&row[0]<=keys[i-1][0])||(i===keys.length-1&&row[0]!==seconds))
        throw Error('关键帧时间需要从 0 递增到总时长');
    });
    const old=custom, oldClip=clips.custom;
    custom=bake(keys);clips.custom={...oldClip,name,seconds};
    try{
      const first=F.bones(F.solve(sample('custom',0)));
      const last=F.bones(F.solve(sample('custom',seconds-1e-7)));
      if(first.some((b,i)=>F.dist(b.z,last[i].z)>.1))throw Error('首尾姿势未闭合，请复制第一行姿势到末行');
      for(let i=0;i<Math.round(seconds*60);i++){
        const r=F.solve(sample('custom',i/60));
        if(r.legs.some(l=>l.error>.01))throw Error('第 '+i+' 帧的踝目标超出腿长，请调整髋高或踝坐标');
        if(r.legs.some(l=>l.clearance<-.5))throw Error('第 '+i+' 帧鞋底低于地面');
      }
    }catch(err){custom=old;clips.custom=oldClip;throw err}
    F.custom=data;
  }
  Object.assign(F,{ease,pulse,beat,curve,clips,sample,travel,STEP,STRIDE,useMotion});
})(globalThis.Flux);
