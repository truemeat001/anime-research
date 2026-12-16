// The skull is a small articulated relief inside a 2D puppet. Coordinates are
// x right, y down, z toward the audience. One UV for each landmark survives
// the entire turn; the far surface disappears by depth, not by switching cels.
(function(F){
  'use strict';
  const {clamp,lerp,move,rad,ease,beat}=F;
  const {sin,cos,max,min,abs,ceil,floor}=Math;
  const vertices=[],faces=[];
  // Each row gives texture landmarks on one half of the 3/4 painting,
  // then their *front* widths and *profile* depths in local design units.
  // Local Y is relative to the line of the eyes. The mirrored half shares
  // its midline vertices. A separate bone owns the base of the throat.
  const X=[0,11,21,31,42,54,65,75,83,89,93,95];
  const rows=[
    // Crown. Raised points between the brows, and the base of each swept ear.
    [[181,226,251,254,272,285,300,315,340,366,382,393],
     [780,756,736,751,729,741,744,747,750,756,770,784],
     [0,10,16,20,28,35,43,49,56,64,71,76],
     [86,61,45,46,35,35,33,25,15,8,1,-5]],
    [[169,212,242,262,284,303,318,339,358,380,391,400],
     [797,778,769,753,749,757,770,775,781,780,788,802],
     [0,12,21,29,37,44,49,55,62,70,75,78],
     [105,83,71,55,46,37,28,19,9,-2,-6,-10]],
    [[158,195,229,257,284,310,329,351,365,381,395,404],
     [821,813,797,793,788,783,782,791,793,800,807,821],
     [0,11,21,30,40,49,57,64,70,75,78,80],
     [123,107,91,78,65,50,38,23,17,8,4,-1]],
    // Gold brow, cornea, lower eyelid.
    [[155,193,226,257,288,313,332,351,365,376,391,400],
     [838,834,819,817,808,807,802,807,817,821,822,828],
     [0,11,21,30,41,51,59,66,72,76,79,81],
     [132,117,104,92,80,66,52,38,27,19,10,6]],
    [[155,192,226,262,294,316,332,348,362,368,376,391],
     [852,848,845,854,846,841,839,837,832,835,846,850],
     [0,11,21,31,42,53,61,68,74,77,79,83],
     [138,123,108,98,88,75,64,47,36,28,24,17]],
    [[155,192,228,266,294,315,328,350,365,382,397,408],
     [868,861,851,859,855,846,844,843,846,858,853,861],
     [0,12,22,31,42,53,60,69,75,81,86,90],
     [143,126,112,96,83,71,62,47,37,24,13,7]],
    [[155,192,226,262,295,313,325,347,370,395,411,423],
     [880,872,872,867,874,869,858,851,861,871,864,873],
     [0,12,22,31,42,54,62,70,78,86,92,96],
     [147,131,119,104,88,77,66,53,38,21,11,1]],
    [[155,192,226,261,294,317,330,349,371,394,410,422],
     [886,878,879,875,883,881,870,864,876,889,891,884],
     [0,12,22,32,43,54,63,71,79,86,92,96],
     [149,134,120,107,93,80,71,60,43,25,13,5]],
    // Rolled cheek under the eye. Fold the lip inward at the throat.
    [[155,195,226,259,292,315,337,354,372,392,404,409],
     [888,882,884,887,901,901,888,892,902,908,911,915],
     [0,12,23,32,43,55,64,73,81,87,90,91],
     [148,134,120,108,94,82,67,53,40,24,16,11]],
    [[155,195,226,259,292,316,339,359,378,396,411,423],
     [890,884,887,894,919,934,932,918,918,929,935,947],
     X,[147,132,120,106,92,78,65,50,33,20,9,2]],
    [[155,195,226,259,292,316,339,359,378,396,411,423],
     [891,885,888,900,929,944,947,937,936,947,952,955],
     X,[146,131,119,105,92,79,67,53,38,24,11,3]],
    [[155,195,226,259,292,316,339,359,378,396,411,416],
     [892,886,889,905,933,949,957,956,959,971,971,965],
     [0,11,21,31,41,52,64,74,82,88,91,93],
     [145,129,116,104,91,77,62,48,34,18,7,4]]
  ];
  const ear=[
    [[359,361,362,363,364],[703,703,703,703,704],[53,54,55,56,57],[-19,-20,-21,-22,-23]],
    [[322,330,339,345,350],[711,709,708,707,709],[39,43,47,51,54],[2,-3,-7,-11,-14]],
    [[307,315,323,335,348],[723,720,716,716,720],[37,40,44,49,55],[13,7,2,-4,-10]],
    [[300,307,319,334,348],[744,738,732,732,735],[42,44,46,51,56],[31,23,17,7,-5]],
    [[305,316,330,345,365],[760,760,762,760,753],[44,49,53,58,64],[34,30,27,18,9]],
    [[327,336,345,356,376],[785,786,782,781,776],[52,55,58,62,68],[31,26,22,16,9]]
  ];
  // Larynx and ribbed throat. The top follows the chin. Lower rings blend
  // out of yaw, translating and flexing around the fixed sternum socket.
  const throat=[
    [rows.at(-1)[0],rows.at(-1)[1],rows.at(-1)[2],rows.at(-1)[3],0,-2],
    [[161,192,223,255,288,313,339,360,374,385,391,400],
     [912,910,914,928,951,967,974,976,978,981,981,984],
     [0,12,22,32,42,53,62,70,77,82,86,87],
     [135,126,114,101,87,73,58,42,31,20,10,0],.04],
    [[182,207,237,259,287,311,335,355,373,388,395,401],
     [954,955,958,966,977,986,991,998,1001,1005,1007,1010],
     [0,12,22,32,42,52,61,70,77,82,86,87],
     [115,111,103,93,80,66,52,39,27,16,5,-3],.17],
    [[212,227,251,271,293,314,338,360,379,390,397,400],
     [1002,1002,1005,1009,1014,1019,1025,1030,1034,1036,1038,1040],
     [0,12,22,32,42,52,60,69,76,81,84,86],
     [96,93,87,80,70,57,44,30,20,9,0,-8],.36],
    [[228,244,265,281,303,322,340,358,372,381,385,386],
     [1053,1054,1056,1058,1061,1065,1069,1071,1073,1075,1076,1078],
     [0,11,21,30,40,49,57,64,70,75,78,79],
     [80,78,72,65,56,45,32,20,9,-3,-8,-13],.68],
    [[246,261,280,293,307,326,338,347,357,363,366,367],
     [1100,1101,1102,1103,1104,1105,1105,1105,1104,1103,1103,1103],
     [0,10,19,28,37,45,50,55,60,62,64,65],
     [66,63,57,51,42,33,22,11,-1,-10,-13,-16],.91],
    [[247,267,282,295,308,321,332,341,349,354,359,361],
     [1128,1128,1126,1126,1124,1123,1122,1120,1119,1117,1116,1115],
     [0,9,16,24,31,38,44,49,53,55,57,58],
     [52,49,44,37,29,20,10,0,-8,-12,-15,-17],1]
  ];
  // The dark water-lit nape comes around the back as the chin turns away.
  const nape=[
    [[339,346,356,369,384,394,401],Array(7).fill(304),
     [53,58,55,49,35,19,0],[27,12,-9,-20,-32,-40,-42],0,0,-37],
    [[323,331,352,374,396,409,418],Array(7).fill(327),
     [72,78,77,70,53,31,0],[31,17,-8,-24,-43,-55,-57],0,0,-23],
    [[311,326,347,378,402,419,428],Array(7).fill(345),
     [80,85,83,75,59,35,0],[35,18,-6,-30,-54,-68,-72],0,0,3],
    [[328,343,363,384,405,422,435],Array(7).fill(375),
     [83,88,86,80,65,40,0],[32,16,-7,-33,-59,-75,-83],.01,0,30],
    [[334,351,370,395,418,435,449],Array(7).fill(405),
     [81,91,90,82,65,38,0],[24,14,-8,-33,-60,-82,-92],.12,0,56],
    [[345,356,377,401,428,449,464],Array(7).fill(438),
     [78,94,95,86,70,42,0],[18,6,-19,-43,-68,-85,-100],.39,0,83],
    [[338,351,370,390,415,433,449],Array(7).fill(461),
     [63,82,87,80,61,43,0],[14,-1,-23,-48,-68,-82,-94],.72,0,105],
    [[325,339,359,377,392,407,419],Array(7).fill(480),
     [53,67,71,65,50,31,0],[9,-10,-23,-36,-46,-52,-61],.91,0,118],
    [[306,316,327,343,357,367,377],Array(7).fill(492),
     [38,45,51,47,37,22,0],[5,-9,-17,-21,-33,-37,-40],1,0,133]
  ];
  // The top plate bridges the open rims of the ivory mask and recedes toward
  // the occiput. It sits below both brow ridges on the z axis.
  const crown=[
    [[946,960,972,984,999,1011,1027,1041],Array(8).fill(781),
     [0,14,23,32,40,47,51,55],[31,29,25,20,14,10,7,4],0,0,-46],
    [[946,960,972,984,999,1011,1027,1041],Array(8).fill(786),
     [0,14,23,32,40,47,51,55],[68,60,52,39,30,23,14,6],0,0,-41],
    [[946,960,977,993,1009,1026,1044,1056],Array(8).fill(791),
     [0,15,26,36,44,51,57,61],[76,70,58,49,37,26,18,11],0,0,-30],
    [[946,960,977,993,1009,1026,1044,1056],Array(8).fill(797),
     [0,15,26,36,44,51,57,61],[102,93,73,56,37,31,23,15],0,0,-13]
  ];
  // Occupy the underside of the projecting cheek rolls and the temple.
  // These faces become visible between the brow and the cheek in 3/4.
  const sockets=[
    [[324,331,337,344,348],[731,730,729,730,733],
     [45,48,51,53,55],[16,11,6,2,0],0,0,-56],
    [[321,333,345,351,358],[752,750,749,751,754],
     [38,45,56,61,65],[31,25,13,7,3],0,0,-44],
    [[313,332,358,372,384],[765,771,777,780,782],
     [41,52,63,74,76],[60,37,24,14,5],0,0,-32],
    [[336,346,359,374,388],[787,796,801,808,821],
     [52,67,74,78,79],[55,39,28,16,5],0,0,-12],
    [[340,352,359,368,380],[816,820,824,829,855],
     [60,70,76,81,83],[55,44,25,13,6],0,0,2],
    [[331,353,366,382,396],[855,855,861,875,879],
     [60,72,83,89,93],[61,46,35,20,9],0,0,15],
    [[331,349,364,383,406],[865,867,885,894,895],
     [57,72,84,86,89],[64,49,34,26,18],0,0,22],
    [[332,348,366,383,400],[890,893,900,901,906],
     [60,70,84,88,90],[58,44,32,18,8],0,0,32]
  ];
  const pins={};
  for(const side of [-1,1])for(const group of [nape,crown,sockets,throat,rows,ear]){
    let last;
    for(const row of group){
      const [u,v,x,z,base=0,dy=0,fixedY]=row;
      const ids=u.map((tx,j)=>{
        const id=vertices.length;
        const point={x:side*x[j],y:fixedY??((v[j]-855)*.48+dy),z:z[j],base,u:tx,v:v[j],side};
        point.bias=group===nape?-46:group===crown?-28:group===sockets?-19:group===throat?-8:0;
        if(group===rows){
          const idx=rows.indexOf(row);
          if(idx===0&&j===0)point.y=-45;
          if(idx<4&&j<5)point.z+=[0,9,12,10,7][j]*(1-idx*.24);
          if(idx>3&&j<3)point.z+=[-4,5,4][j];
          if(idx===6||idx===7)point.z-=max(0,3-j)*.65;
          if(idx===4&&j===0)point.z+=3;
          if(idx===0&&j<4)point.y+=[-5,-1,4,0][j];
          if(j===0)point.z=[80,104,121,132,137,140,141,141,141,140,139,139][idx];
          if(j===1&&idx>4)point.z=min(138,point.z);
          if(j===11&&idx>1&&idx<6)point.z+=3;
          if(idx>=5&&idx<=8&&j>8)point.z+=3;
        }
        if(group===throat){
          point.z+=max(0,1-j/6)*[0,7,12,11,4,2,0][throat.indexOf(row)];
          if(j<3)point.z+=[-4,5,4][j]*(1-base);
          if(j===0)point.z=[139,138,126,112,86,69,55][throat.indexOf(row)];
          if(j>7)point.z+=9*base;
        }
        // Return the back of the neck underneath the raised breastplate.
        if(group===nape)point.y-=ease(.55,1,base)*(9+j*2.4);
        if(group===ear&&side<0)point.z=point.z*.64+8;
        if(group===rows&&tx===294&&v[j]===855)pins[side]=point;
        if(group===rows&&tx===155&&v[j]===886)pins.nose=point;
        if(group===rows&&tx===155&&v[j]===838)pins.ridge=point;
        vertices.push(point);
        return id;
      });
      if(last)for(let i=1;i<ids.length;i++){
        faces.push([last[i-1],last[i],ids[i]],[last[i-1],ids[i],ids[i-1]]);
      }
      last=ids;
    }
  }
  function project(h,v){
    const {x,y,z,base}=v;
    const Y=y*h.cp-z*h.sp,Z=y*h.sp+z*h.cp;
    const u=1-base,sy=base?sin(h.yaw*(1-.54*base)):h.sy,cy=base?cos(h.yaw*(1-.54*base)):h.cy;
    const zz=Z*u+z*base;
    // The rings rotate about a spine, preserving their diameter even when
    // the skull is edge-on. The last ring is almost hidden by the medallion.
    const sway=(4*base*u)*(h.turn*6+h.swallow);
    return [x*cy-zz*sy+h.anchorX*base-sway,
      (Y+h.height)*u+(y-108+h.anchorY)*base+base*u*h.swallow,x*sy+zz*cy];
  }
  function pose(p,core){
    const turn=.5*(1-clamp(p.face,-1,1)),yaw=turn*78*rad;
    const pitch=rad*(p.nod*.54+(p.dip||0));
    const neck=[core[0]-20*sin(yaw),core[1]-70-.16*p.nod+1.6*p.wave];
    const headAngle=p.lean*.32-.025*p.nod+(p.roll||0);
    const h={turn,yaw,sy:sin(yaw),cy:cos(yaw),sp:sin(pitch),cp:cos(pitch),height:-106-.19*p.nod,
      anchorX:(core[0]-neck[0])*.78,anchorY:-.35*(neck[1]-core[1]+70),
      aperture:p.aperture,gaze:p.gaze,swallow:(p.breath*2.3+p.wave*4.5)};
    function point(v){return move(neck,project(h,v),headAngle)}
    const eyes=[point(pins[1]),point(pins[-1])],nose=point(pins.nose),ridge=point(pins.ridge);
    const corals=[1,-1].map(s=>{
      const near=s>0;
      const q=project(h,{x:s*60,y:-19,z:0,base:0});
      const lift=near?2:-6;
      const root=[q[0]+(near?0:-12)*h.sy,q[1]+lift*h.sy];
      // The two antler fans have swept-back tips. Their frontal spread
      // narrows as their swept depth is revealed. Both remain rigid at rest.
      const sx=(near?1:.98)*s*.484*(1-(near?.11:.35)*h.sy*h.sy);
      const sy=.478*(1-(near?.11:.02)*h.sy*h.sy);
      const shift=(near?.63:.76)*h.sy;
      return {root,sx,sy,shift,tip:[root[0]+sx*121+shift*sy*183,root[1]-sy*183]};
    });
    const eyeLight=[h.aperture,h.aperture*(1-ease(22,37,turn*78))];
    return {neck,headAngle,head:h,eyes,eyeLight,nose,ridge,corals};
  }
  // Extract once from the unchanged atlas. No precomputed intermediate cels.
  function prepare(a){
    const c=a.make(a.faces.width,a.faces.height),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(a.faces,0,0);
    const pixels=g.getImageData(0,0,c.width,c.height).data;
    return {pixels,width:c.width,work:new Map()};
  }
  function scratch(a,s){
    if(!a.headArt)a.headArt=prepare(a);
    const {work}=a.headArt;
    if(work.has(s))return work.get(s);
    const w=ceil(310*s),h=ceil(252*s),c=a.make(w,h),g=c.getContext('2d');
    const frame={w,h,c,g,depth:new Float32Array(w*h),image:g.createImageData(w,h)};
    work.set(s,frame);
    return frame;
  }
  // Orthographic, depth-tested texturing. UVs stay on the same sculpted
  // vertices as they rotate through the silhouette. Use bilinear filtering
  // in the atlas and supersample the projected contour at presentation size.
  function facet(frame,art,a,b,c,hx){
    const [ax,ay,az,au,av,al]=a,bx=b[0]-ax,by=b[1]-ay,cx=c[0]-ax,cy=c[1]-ay;
    const det=bx*cy-by*cx;
    if(abs(det)<1e-5)return;
    const {w,h,depth,image}=frame,pix=art.pixels,stride=art.width*4,out=image.data;
    const xmin=max(0,ceil(min(ax,b[0],c[0]))),xmax=min(w-1,floor(max(ax,b[0],c[0])));
    const ymin=max(0,ceil(min(ay,b[1],c[1]))),ymax=min(h-1,floor(max(ay,b[1],c[1])));
    const db=cy/det,dc=-by/det;
    const bz=b[2]-az,cz=c[2]-az,bu=b[3]-au,cu=c[3]-au,bv=b[4]-av,cv=c[4]-av;
    const bl=b[5]-al,cl=c[5]-al;
    for(let y=ymin;y<=ymax;y++){
      let wb=((xmin-ax)*cy-(y-ay)*cx)/det,wc=((y-ay)*bx-(xmin-ax)*by)/det;
      let index=y*w+xmin;
      for(let x=xmin;x<=xmax;x++,index++,wb+=db,wc+=dc){
        if(wb<-.00001||wc<-.00001||wb+wc>1.00001)continue;
        const z=az+wb*bz+wc*cz;
        if(z<=depth[index])continue;
        const u=au+wb*bu+wc*cu,v=av+wb*bv+wc*cv;
        const i=u|0,j=v|0,k=j*stride+i*4,q=k+stride,t=u-i,d=v-j;
        const aa=(1-t)*(1-d),ab=t*(1-d),ac=(1-t)*d,ad=t*d;
        const alpha=pix[k+3]*aa+pix[k+7]*ab+pix[q+3]*ac+pix[q+7]*ad;
        if(alpha<100)continue;
        depth[index]=z;
        const channel=index*4,light=al+wb*bl+wc*cl;
        for(let ch=0;ch<3;ch++){
          out[channel+ch]=(pix[k+ch]*aa+pix[k+ch+4]*ab+pix[q+ch]*ac+pix[q+ch+4]*ad)*light;
        }
        // Close the light between the rigid ridges. The catchlight travels
        // inside the slit and is occluded along with its supporting surface.
        if(u>270&&u<322&&v>837&&v<873){
          const dx=u-294,dy=v-855+.275*dx;
          const rim=dx*dx/601+dy*dy/111;
          if(rim<1.34){
            const shade=(1-ease(.68,1.34,rim))*ease(hx.aperture-.25,hx.aperture+.17,abs(dy)*.087);
            const shine=max(0,1-((dx-hx.gaze*9)**2*.14+(dy+1)**2*.18))*hx.aperture;
            out[channel]=lerp(out[channel],31,shade)+shine*136;
            out[channel+1]=lerp(out[channel+1],18,shade)+shine*168;
            out[channel+2]=lerp(out[channel+2],12,shade)+shine*193;
          }
        }
        out[channel+3]=255;
      }
    }
  }
  const antlerClip=[[1011,560],[1259,560],[1259,798],[1154,798],[1129,778],
    [1127,757],[1113,749],[1093,768],[1080,774],[1056,761],[1047,741],[1054,715],
    [1059,700],[1022,695],[976,695],[970,619],[1011,610]];
  function antler(g,a,cap){
    g.save();
    g.translate(...cap.root);g.transform(cap.sx,0,-cap.shift*cap.sy,cap.sy,0,0);
    g.translate(-1081,-802);
    g.beginPath();g.moveTo(...antlerClip[0]);for(const v of antlerClip.slice(1))g.lineTo(...v);
    g.closePath();g.clip();
    g.drawImage(a.faces,963,557,298,341,963,557,298,341);g.restore();
  }
  function paint(g,a,r){
    const h=r.head;
    antler(g,a,r.corals[1]);antler(g,a,r.corals[0]);
    const mat=g.getTransform(),scale=Math.hypot(mat.a,mat.b);
    const s=scale<.86?1.25:scale<1.5?1.75:scale<2.2?2.25:3;
    const frame=scratch(a,s);
    frame.depth.fill(-1000);frame.image.data.fill(0);
    const q=vertices.map(v=>{
      const [x,y,z]=project(h,v);
      const light=clamp(.973+.00034*z-.115*h.sy*(v.side<0?min(1,abs(v.x)/48):0)
        -.27*ease(.51,1,v.base),.64,1.04);
      return [(x+176)*s-.5,(y+197)*s-.5,z+v.bias,v.u-.5,v.v-.5,light];
    });
    for(const [i,j,k] of faces)facet(frame,a.headArt,q[i],q[j],q[k],h);
    frame.g.putImageData(frame.image,0,0);
    g.drawImage(frame.c,-176,-197,frame.w/s,frame.h/s);
  }
  F.TideHead={pose,paint,project,vertices,faces,pins};
})(globalThis.Flux);
