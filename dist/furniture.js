import {parkBay} from './park-road.js'
// Central Canton streetscape. One material for solid metal/ceramic/plant
// geometry, one atlas for two-sided signs and banners, one for ground contact.
// All transverse offsets are measured from the supplied Census centrelines.
export function furniture(scene,terrain,graph,houses,low) {
  const B=BABYLON, {sin,cos,hypot,PI}=Math, turn=2*PI;
  const cast=0x243c3e, edge=0x3d5753, brass=0xd4a35d, copper=0xb67941;
  const obstacles=[],fixtures=[], roads=[],junctions=new Map();
  const w={local:5.2,secondary:6.3,ramp:3.8};
  for(const e of Object.values(graph.edges)){
    if(!e.xz.some(([x,z])=>Math.abs(x)<320&&Math.abs(z)<315))continue;
    for(let i=1;i<e.xz.length;i++){
      const [a,b]=e.xz[i-1],[c,d]=e.xz[i],dx=c-a,dz=d-b;
      roads.push({a,b,dx,dz,den:dx*dx+dz*dz||1,half:e.halfWidth||w[e.class]||2});
    }
    if(!e.playable||!e.name)continue;
    for (const id of [e.u,e.v]){
      const [x,z]=graph.nodes[id];
      if(Math.abs(x)>178||Math.abs(z)>185)continue;
      const [a,b]=e.u===id?e.xz[1]:e.xz.at(-2);
      const j=junctions.get(id)||{x,z,arms:[]};
      j.arms.push({dx:a-x,dz:b-z,name:e.name,half:e.halfWidth||w[e.class]||2});
      junctions.set(id,j);
    }
  }
  // Clear walking space at the square, west gate, theatre and hotel.
  const reserved=[[36,10.5,4.9],[-12,-20,7],[-26,-20,5],[-34,28,7],[-25,-44,5],[-36,152,6]];
  function free(x,z,r){
    if(parkBay(x,z))return false
    // Dedicated park fixtures already cover this curb. An extra procedural
    // pole crossed the clock sightline from the southwest Main St approach.
    if(x> -16.5&&x< -12&&z> -37&&z<38)return false;
    if(x>-13-r&&x<16+r&&z>-37-r&&z<41+r)return false;
    // Keep the two angled parking rows and the theater flat clear.
    if((x>-37.55-r&&x< -30.45+r&&z>-.8-r&&z<64.2+r)||
       (x>16.61-r&&x<23.1+r&&z>-35.3-r&&z<38.1+r))return false;
    if(reserved.some(([u,v,q])=>hypot(x-u,z-v)<q+r))return false;
    if(obstacles.some(([u,v,q])=>hypot(x-u,z-v)<q+r+1.8))return false;
    if(houses.blocked(x,z,r+.4)||terrain.blocked(x,z,r+.1))return false;
    for(const {a,b,dx,dz,den,half} of roads){
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/den));
      if((x-a-dx*t)**2+(z-b-dz*t)**2<Math.max(3.65+r,half+.22+r*.47)**2)return false;
    }
    return true;
  }
  function add(type,x,z,r,params){
    if(!free(x,z,r))return false;
    fixtures.push({type,x,z,y:terrain.ground(x,z),...params});
    obstacles.push([x,z,r]);return true;
  }

  // Pair the named perpendicular branches at each actual intersection.
  const labels=new Set();
  for(const {x,z,arms} of junctions.values()){
    if(arms.length<2)continue;
    const hor=arms.filter(a=>Math.abs(a.dx)>Math.abs(a.dz));
    const ver=arms.filter(a=>Math.abs(a.dx)<=Math.abs(a.dz));
    if(!hor.length||!ver.length)continue;
    const central=hypot(x,z)<100;
    let count=0;
    for(const [i,j] of [[1,1],[-1,-1],[-1,1],[1,-1]]){
      const a=hor.find(a=>a.dx*i>0)||hor[0], b=ver.find(b=>b.dz*j>0)||ver[0];
      if(a.name===b.name)continue;
      const px=x+i*(b.half+1.25), pz=z+j*(a.half+1.25);
      if(fixtures.some(f=>f.type==='post'&&hypot(px-f.x,pz-f.z)<15))continue;
      if(add('post',px,pz,.18,{a:a.name,b:b.name})){
        labels.add(a.name); labels.add(b.name);count++;
        if(count>=(central&&!low?2:1)||labels.size>=18)break;
      }
    }
    if(labels.size>=18)break;
  }

  // Walk equal distances along each named frontage, following street bends.
  const names=/^(N Main St|E Side Sq|E Elm St|W Elm St|E Chestnut St|W Chestnut St|N 1st Ave|S Main St)$/;
  for(const e of Object.values(graph.edges)){
    if(!names.test(e.name)||!e.xz.some(([x,z])=>Math.abs(x)<170&&Math.abs(z)<172))continue;
    const half=e.halfWidth||w[e.class]||2;
    let station=0;
    for(let k=1;k<e.xz.length;k++){
      const [u,v]=e.xz[k-1],dx=e.xz[k][0]-u,dz=e.xz[k][1]-v,d=hypot(dx,dz);
      if(!d)continue;
      const ax=dx/d,az=dz/d;
      for(const side of [-1,1]){
        const interval=low?34:27;
        const first=12+(side>0?5:0);
        for(let m=first;m<e.length_m-8;m+=interval){
          function location(at){
            if(at<station||at>=station+d||at>e.length_m-7)return null;
            let x=u+ax*(at-station)-az*side*(half+.97);
            const z=v+az*(at-station)+ax*side*(half+.97);
            if(e.name==='N Main St'&&x< -27&&z>-.3&&z<64)x=-38.65;
            if(e.name==='E Side Sq'&&x<25&&z>-35&&z<38)x=16.31;
            if(Math.abs(x)>(low?85:127)||Math.abs(z)>(low?109:136))return null;
            return [x,z];
          }
          const p=location(m), q=location(m+8);
          if(p)add('lamp',...p,.19,{ax:-az*side,az:ax*side,banner:hypot(...p)<92});
          if(q&&hypot(...q)<(low?67:86))add('pot',...q,.56,{ax,az});
        }
      }
      station+=d;
    }
  }
  // A name blade facing the plaza identifies the mid-block T intersection.
  if(add('post',-18.1,-.1,.16,{a:'N Main St',b:null,single:true}))labels.add('N Main St');

  const tex=new B.DynamicTexture('Canton street enamel',1024,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
  const ctx=tex.getContext(), atlas=new Map();
  ctx.fillStyle='#0b4c47';ctx.fillRect(0,0,1024,1024);
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,label] of [...labels].entries()){
    const x=i%2*512,y=Math.floor(i/2)*80;
    ctx.strokeStyle='#fdffec';ctx.lineWidth=3;ctx.strokeRect(x+8,y+7,496,66);
    ctx.fillStyle='#fffff4';ctx.font='bold 58px Arial, sans-serif';
    ctx.fillText(label,x+256,y+42,467);
    atlas.set(label,[x+2,y+2,508,76]);
  }
  // Pennant built as artwork in the same atlas, with no photographic textures.
  for(let i=0;i<2;i++){
    const x=i*190;
    ctx.save();ctx.translate(x,728);
    ctx.fillStyle=i?'#944434':'#175365';ctx.fillRect(0,0,180,294);
    ctx.strokeStyle='#ecc981';ctx.lineWidth=4;ctx.strokeRect(8,8,164,278);
    ctx.fillStyle='#ffe197';ctx.beginPath();ctx.arc(90,80,42,0,turn);ctx.fill();
    ctx.fillStyle='#173841';
    for(let n=0;n<9;n++){
      const h=[39,56,50,35,62,43,55,60,40][n];
      ctx.fillRect(15+n*16.7,141-h,17,h);
    }
    ctx.fillStyle='#fff3ce';ctx.font='bold 36px Georgia, serif';
    ctx.fillText('CANTON',90,172,151);
    ctx.font='bold 21px Arial, sans-serif';ctx.fillText('I L L I N O I S',90,208,142);
    ctx.fillStyle='#ffd57e';ctx.fillRect(42,240,96,4);
    ctx.restore();atlas.set('flag'+i,[x+1,729,178,292]);
  }
  tex.update(true);tex.anisotropicFilteringLevel=low?1:4;
  function buffer(){return {positions:[],indices:[],colors:[],uvs:[]}}
  const metal=buffer(),plates=buffer(),shade=buffer();
  function quad(target,a,b,c,d,col,uv=null,alphas=null){
    const n=target.positions.length/3;
    target.positions.push(...a,...b,...c,...d);
    target.indices.push(n,n+1,n+2,n,n+2,n+3);
    const r=(col>>16)/255,g=(col>>8&255)/255,blue=(col&255)/255;
    for(let i=0;i<4;i++)target.colors.push(r,g,blue,alphas?alphas[i]:1);
    if(uv){
      const [u,v,w,h]=uv, l=u/1024,r=(u+w)/1024,t=1-v/1024,b=1-(v+h)/1024;
      target.uvs.push(l,b,r,b,r,t,l,t);
    }
  }
  // Lathed hard-edged collars and caps.
  function spin(x,y,z,profile,n=low?6:7){
    for(let i=1;i<profile.length;i++){
      const [bottom,r]=profile[i-1],[top,s,tint]=profile[i];
      const p=(k,h,d)=>[x+d*cos(turn*k/n),y+h,z+d*sin(turn*k/n)];
      let a=p(0,bottom,r),d=p(0,top,s);
      for(let j=1;j<=n;j++){
        const b=p(j,bottom,r),c=p(j,top,s);
        quad(metal,a,b,c,d,tint);a=b;d=c;
      }
    }
  }
  function blade(x,y,z,dx,dz,width,height,name){
    const uv=atlas.get(name), offset=.018;
    const p=(w,h,f)=>[x+w*dx-f*dz,y+h,z+w*dz+f*dx];
    const a=width/2,b=height/2;
    const L=p(-a,-b,-offset),R=p(a,-b,-offset),T=p(a,b,-offset),U=p(-a,b,-offset);
    const l=p(-a,-b,offset),r=p(a,-b,offset),t=p(a,b,offset),u=p(-a,b,offset);
    quad(plates,L,R,T,U,0xffffff,uv);
    quad(plates,r,l,u,t,0xffffff,uv);
    quad(metal,L,U,u,l,cast);quad(metal,T,R,r,t,cast);
    quad(metal,U,T,t,u,edge);quad(metal,R,L,l,r,cast);
  }
  function lamp({x,y,z,ax,az,banner},idx){
    spin(x,y,z,[[-.11,.19],[.08,.19,cast],[.13,.151,edge],[.17,.15,copper],
      [.56,.11,cast],[.61,.135,edge],[.67,.08,brass],[3.28,.05,cast],
      [3.35,.117,brass],[3.42,.165,cast],[3.49,.144,edge],
      [3.68,.227,0xffe6a8],[3.86,.221,0xffefc6],[4,.14,0xffefc6],
      [4.04,.25,copper],[4.15,.12,cast],[4.18,.06,edge],
      [4.26,.05,brass],[4.32,.004,copper]]);
    if(banner){
      const side=.455;
      blade(x+ax*side,y+2.65,z+az*side,ax,az,.70,1.13,'flag'+(idx%2));
      for(const h of [2.08,3.225]){
        const p=(k,t)=>[x+ax*k,y+h+t,z+az*k];
        quad(metal,p(0,-.022),p(.86,-.022),p(.86,.022),p(0,.022),copper);
      }
    }
  }
  function post({x,y,z,a,b,single}){
    const h=2.29;
    spin(x,y,z,[[-.09,.111],[.115,.111,cast],[.164,.06,copper],[h,.045,cast],[h+.047,.09,brass]]);
    if(!single){
      blade(x,y+h+.211,z,1,0,a.length<10?1.66:2.03,.343,a);
      blade(x,y+h+.573,z,0,1,b.length<10?1.66:2.03,.343,b);
    }else blade(x,y+h+.211,z,0,1,1.75,.343,a);
    const crown=h+(single ? .382 : .744);
    spin(x,y+crown,z,[[0,.085],[.063,.047,cast],[.123,.065,brass],[.188,.001,brass]]);
  }
  let seed=250;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function pot({x,y,z}){
    spin(x,y,z,[[-.09,.326],[.08,.36,cast],[.11,.391,edge],[.185,.36,cast],
      [.42,.46,0x3c5850],[.45,.475,brass],[.51,.48,cast],[.557,.445,edge],[.557,0,0x442e20]],8);
    const n=low?6:9;
    for(let i=0;i<n;i++){
      const a=i*2.4, r=.4*Math.sqrt((i+1)/n),h=.82-r*.4+random()*.22;
      const u=x+cos(a)*r,v=z+sin(a)*r;
      const tone=[0x477337,0x629541,0x789944,0x306038][i%4];
      spin(u,y,v,[[.52,.06],[h-.07,.128,tone],[h,.006,tone]],4);
      const blossom=[0xffc84c,0xe64b48,0xfff5d2,0xe4546d][i%4];
      spin(u,y,v,[[h-.055,.029],[h,.084,blossom],[h+.053,.017,blossom]],4);
    }
  }
  function contact({x,z,type}){
    const r=type==='pot' ? .92 : type==='post' ? .36 : .54;
    const p=(d,i)=>{
      const u=x+r*d*cos(i*turn/12),v=z+r*d*sin(i*turn/12);
      return [u,terrain.ground(u,v)+.031,v];
    };
    for(let i=0;i<12;i++)quad(shade,p(0,i),p(1,i),p(1,i+1),p(0,i+1),0x241713,null,[.67,0,0,.67]);
  }
  fixtures.forEach((f,i)=>{
    ({post,pot,lamp})[f.type](f,i); contact(f);
  });

  function mesh(buf,name){
    if(!buf.positions.length)return;
    const m=new B.Mesh(name,scene), vd=new B.VertexData(), mat=new B.StandardMaterial(name,scene);
    if(!buf.uvs.length)delete buf.uvs;
    Object.assign(vd,buf);vd.normals=[];
    B.VertexData.ComputeNormals(buf.positions,buf.indices,vd.normals);vd.applyToMesh(m);
    mat.specularColor=new B.Color3(.11,.095,.08);
    mat.backFaceCulling=buf===plates;
    mat.maxSimultaneousLights=2;
    if(buf===plates){
      mat.diffuseTexture=tex;mat.emissiveColor=new B.Color3(.19,.19,.19);
      mat.specularColor=B.Color3.Black();
    }
    if(buf===shade){
      mat.disableLighting=true;mat.emissiveColor=B.Color3.White();
      mat.transparencyMode=B.Material.MATERIAL_ALPHABLEND;m.hasVertexAlpha=true;
    }
    m.material=mat; m.receiveShadows=buf!==shade;
    m.metadata={caster:buf!==shade};m.isPickable=false;
    m.addLODLevel(low?290:390,null);
    m.freezeWorldMatrix();
  }
  mesh(metal,'Main Street • iron and copper');
  mesh(plates,'Main Street • street enamel');
  mesh(shade,'Main Street • contact');
  return {blocked(x,z,r=.34){
    if(Math.abs(x)>195||Math.abs(z)>228)return false;
    for(const [u,v,q] of obstacles)if((x-u)**2+(z-v)**2<(r+q)**2)return true;
    return false;
  }};
}
