// Eight active railway features and signed level crossing locations from
// © OpenStreetMap contributors, https://www.openstreetmap.org/copyright
// ODbL v1.0 https://opendatacommons.org/licenses/odbl/1-0/
// The first array duplicates the active-only landscape.json geometry so no
// fetch, terrain changes or independent loading are required. The local grid
// uses metres east and north from Jones Park. Props represent the crossing,
// not an inventory of the railroad's installed signals.
// Excludes abandoned ways w21755165 and w1025017329, including the depot line.
const tracks=[
  [[475.079,-1561.614],[468.808,-1529.666],[469.877,-1418.677],[473.369,-1318.314],[474.366,-1272.597],[474.313,-1249.91]],
  [[474.313,-1249.91],[481.206,-1211.655]],
  [[273.635,-607.346],[292.973,-603.892],[312.395,-601.926],[424.356,-601.32],[454.011,-605.405]],
  [[435.745,-4573.152],[443.06,-3612.715],[444.353,-3565.376],[463.115,-2354.342],[469.334,-2093.12],[473.227,-1895.26],[475.079,-1561.614],[475.746,-1529.466],[480.087,-1321.001],[480.811,-1249.932],[481.206,-1211.655]],
  [[4092.905,-3222.029],[4094.107,-3218.485],[4105.895,-3160.968],[4115.268,-3100.977],[4116.738,-3047.319],[4117.486,-3004.989],[4107.59,-2944.541],[4037.693,-2531.903],[3980.693,-2188.76],[3980.22,-2143.943],[3986.101,-2099.122],[4000.307,-2064.024],[4011.519,-2038.9],[4036.951,-2005.839],[4062.844,-1979.563],[4112.358,-1940.148],[4439.601,-1755.937],[4488.986,-1733.054],[4539.875,-1719.443],[4645.759,-1713.947],[4696.205,-1709.841],[4732.553,-1703.932],[4758.453,-1695.31],[4794.345,-1678.985],[4827.503,-1652.713],[4860.653,-1615.114],[4878.356,-1584.776],[4893.329,-1553.085],[4901.947,-1516.856],[4905.998,-1468.871],[4903.603,-1278.752],[4905.363,-1185.962],[4912.473,-1125.115],[4914.971,-1111.588],[4924.964,-1068.03],[4947.192,-1018.223],[4991.079,-928.336],[5014.673,-883.058],[5026.468,-850.913],[5035.53,-811.075],[5038.238,-781.202],[5041.279,-581.141],[5042.151,-530.448],[5045.771,-509.17],[5053.476,-481.103],[5062.549,-457.555],[5079.475,-424.73],[5104.765,-395.974],[5139.275,-363.814],[5183.473,-340.02],[5221.038,-328.456],[5248.747,-321.641],[5289.642,-324.788],[5368.884,-331.083]],
  [[-911.836,-831.851],[-795.159,-803.326],[-621.653,-765.076],[-297.507,-677.737],[-154.966,-642.373],[-99.73,-627.772],[-48.84,-618.211],[-28.562,-615.046],[6.302,-611.082],[35.991,-608.761],[107.159,-607.273],[243.311,-607.003],[273.635,-607.346],[317.554,-606.189],[384.724,-604.743],[454.011,-605.405],[494.855,-606.002],[504.02,-605.824],[583.608,-605.829],[623.562,-605.371],[860.283,-598.14],[1023.04,-594.211],[1056.853,-588.276],[1101.633,-573.123],[1135.978,-555.817],[1183.448,-519.043],[1246.31,-442.5],[1276.407,-411.458],[1309.055,-384.435],[1365.715,-356.997],[1415.33,-343.262],[1459.721,-337.191],[2084.759,-333.989],[2215.757,-333.984],[2485.74,-334.343],[2925.773,-328.098],[2995.794,-324.651],[3044.335,-322.21],[3459.288,-317.61],[3718.149,-316.075],[4174.511,-310.726],[4466.717,-309.035],[4582.248,-307.621],[4668.37,-306.002],[5005.365,-303.13],[5162.704,-303.423],[5273.245,-314.028],[5368.884,-331.083],[5395.518,-335.828],[5472.091,-353.65],[5534.209,-373.604],[5589.432,-393.439],[5644.064,-415.63],[5704.209,-444.693]],
  [[-932.226,-837.656],[-911.836,-831.851]],
  [[481.206,-1211.655],[481.185,-1144.517],[483.125,-1011.784],[485.446,-886.336],[490.063,-758.001],[493.904,-701.401]]
]
// 18 level-crossing nodes matched within four metres of a road and
// two metres of active track. The two E Holly tracks share signs.
// X, Z, road heading (east, north), half width and track count.
const crossings=[
  [477.56,-1249.8803,-0.9996,0.0297,5.2,2], // n234443554 + n4474373130  E Holly St
  [490.0181,-759.2494,0.9988,-0.0483,5.2,1], // n234468944  E Oak St
  [241.889,-606.9869,0.0498,0.9988,5.2,1], // n234518536  S 2nd Ave
  [-299.182,-678.1883,0.0205,0.9998,5.2,1], // n234521240  S Ave B
  [-156.87,-642.8454,0.0698,0.9976,5.2,1], // n234521242  S Ave A
  [107.2269,-607.2716,0.0181,0.9998,5.2,1], // n234521257  S 1st Ave
  [503.817,-605.824,-0.0001,1,5.2,1], // n234521271  S 4th Ave
  [626.0296,-605.2956,-0.0189,0.9998,6.3,1], // n234521273  N State 78 Hwy
  [859.6857,-598.1582,0.0312,-0.9995,5.2,1], // n234521275  S 7th Ave
  [1415.4806,-343.2414,0.0304,-0.9995,2,1], // n234521307  (unnamed)
  [2925.5237,-328.1103,-0.0193,0.9998,5.2,1], // n234521344  Co Rd 6
  [485.4149,-888.015,0.9987,0.0509,5.2,1], // n234555295  County Highway 5 Ct
  [-28.1873,-614.9875,0.0077,1,5.2,1], // n234566108  S Main St
  [444.2815,-3567.9953,1,-0.0027,5.2,1], // n234588022  E New Bridge Rd
  [481.178,-1144.9974,-1,0.0047,5.2,1], // n234588043  E Linn St
  [4912.4158,-1125.6042,-1,0.0062,6.3,1], // n4274002857  E State Rte 9
  [4582.3738,-307.6195,-0.2985,0.9544,5.2,1], // n4274002861  N Rawalt Rd
]

const {hypot,min,max,sin,cos,PI,floor,abs,round}=Math
const silver=0xd2d3d2,rust=0x714431,iron=0x3d3c3c,white=0xffffff
function atlas(scene,low){
  const B=BABYLON, size=min(low?512:1024,scene.getEngine().getCaps().maxTextureSize||1024)
  const t=new B.DynamicTexture('Rail • ballast, timber and enamel',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  const c=t.getContext()
  c.save();c.scale(size/1024,size/1024)
  let n=3251
  const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  c.fillStyle='#fff';c.fillRect(0,0,1024,1024)
  c.fillStyle='#656261';c.fillRect(0,0,512,512)
  c.save();c.beginPath();c.rect(0,0,512,512);c.clip()
  for(let i=0;i<(low?4200:7900);i++){
    const x=512*rand(),z=512*rand(),w=2+rand()*8,d=2+rand()*7
    c.fillStyle=['#83817b','#6d6560','#898987','#525355','#897f71','#afa99c','#aaa8a5','#767571'][i%8]
    c.beginPath();c.moveTo(x,z);c.lineTo(x+w,z-d*.31);c.lineTo(x+w*1.14,z+d*.66);c.lineTo(x+w*.32,z+d);c.fill()
    if(i%3===1){c.fillStyle='#3d404273';c.fillRect(x,z+d,w*.78,1.6)}
  }
  c.restore()
  for(let k=0;k<4;k++){
    const y=k*124
    c.fillStyle=['#64483a','#715448','#524238','#665247'][k];c.fillRect(518,y,506,124)
    for(let i=0;i<269;i++){
      c.fillStyle=i%3?'#20191743':'#ad896951'
      c.fillRect(520+465*rand(),y+118*rand(),10+138*rand(),1+rand()*3)
    }
    for(let x of [622,895]){
      c.fillStyle='#342921';c.fillRect(x,y,28,124)
      c.fillStyle='#37373a';c.fillRect(x-9,y+12,46,100)
      c.fillStyle='#ababaa';c.fillRect(x-5,y+26,9,20);c.fillRect(x+24,y+78,9,18)
    }
  }
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#121719';c.font='bold 111px Arial, DejaVu Sans, sans-serif'
  c.fillText('RAIL',203,615,336);c.fillText('ROAD',818,615,352)
  c.fillText('C R O S S I N G',512,789,965)
  c.font='bold 105px Arial, DejaVu Sans, sans-serif';c.fillText('2 TRACKS',348,944,640)
  c.restore()
  t.update(true);t.anisotropicFilteringLevel=low?3:8
  const mat=new B.StandardMaterial('Illinois branch lines',scene)
  mat.diffuseTexture=t;mat.specularColor=new B.Color3(.068,.066,.061);mat.maxSimultaneousLights=2
  mat.backFaceCulling=false
  return mat
}
function build(scene,terrain,mat,items,low){
  const B=BABYLON,g=terrain.ground
  const positions=[],indices=[],colors=[],uvs=[]
  const plain=[906,931,936,969]
  function quad(a,b,c,d,tint=white,uv=plain,fade=1){
    const n=positions.length/3
    positions.push(...a,...b,...c,...d);indices.push(n,n+1,n+2,n,n+2,n+3)
    const r=(tint>>16)/255,s=(tint>>8&255)/255,t=(tint&255)/255
    colors.push(r*fade,s*fade,t*fade,1,r*fade,s*fade,t*fade,1,r,s,t,1,r,s,t,1)
    const [l,v,h,j]=uv
    uvs.push(l/1024,1-j/1024,h/1024,1-j/1024,h/1024,1-v/1024,l/1024,1-v/1024)
  }
  function tie(a,b,idx){
    const wood=idx%4*124
    const l=a(-1.376,.102),r=a(1.376,.102),L=b(-1.376,.102),R=b(1.376,.102)
    quad(l,r,R,L,white,[524,wood+6,1016,wood+118])
    quad(a(-1.376,.026),a(1.376,.026),r,l,0x644c3c,plain,.55)
    quad(b(1.376,.026),b(-1.376,.026),L,R,0x695043,plain,.55)
    if(!low){
      quad(b(-1.376,.026),a(-1.376,.026),l,L,0x504037)
      quad(a(1.376,.026),b(1.376,.026),R,r,0x574435)
    }
  }
  function rail(piece){
    const {p,q,idx,line}=piece
    const x=(p.x+q.x)*.5,z=(p.z+q.z)*.5,dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz)
    const apron=piece.apron
    const lift=(h,f)=>apron?h:h*(.136585+.863415*f)
    const of=(n,u,h)=>{
      const X=n.x+n.s*u,Z=n.z-n.c*u
      return [X,g(X,Z)+lift(h,n.grade)+.003*(line%3),Z]
    }
    const A=(u,h)=>of(p,u,h),D=(u,h)=>of(q,u,h)
    const ribbon=(l,r,y0,y1,color,uv,fade)=>quad(A(l,y0),A(r,y1),D(r,y1),D(l,y0),color,uv,fade)
    const h=apron?.028:.205
    if(apron){
      // Keep the crossing flush with the road. Wheel flanges sit in the
      // two grooves immediately inside the polished steel.
      ribbon(-1.573,1.573,.011,.011,0x4e5050)
      ribbon(-.567,.567,.017,.017,0x85837e)
      for(const s of [-1,1]){
        const f=s*1.09
        ribbon(f-.189,f+.189,.017,.017,0x787775)
        ribbon(.66*s-.053,.66*s+.053,.021,.021,0x2b2c2d)
      }
    }else{
      const v=idx%6*78+8
      ribbon(-1.47,1.47,.059,.059,0xc9c3bb,[8,v,503,v+79])
      for(const s of [-1,1]){
        const edge=2.12+.065*sin(idx*36.7)
        const l=s<0?-edge:1.47,r=s<0?-1.47:edge
        ribbon(l,r,s<0?.009:.059,s<0?.059:.009,0xf7f3ec,[8,v,111,v+79])
      }
      const stick=(sign)=>(u,rise)=>{
        const X=x+sign*dx*.122/d+dz*u/d,Z=z+sign*dz*.122/d-dx*u/d
        return [X,g(X,Z)+lift(rise,(p.grade+q.grade)*.5)+.003*(line%3),Z]
      }
      tie(stick(-1),stick(1),idx)
    }
    for(const offset of [-.754,.754]){
      if(!apron){
        ribbon(offset-.083,offset+.083,.115,.115,iron)
        const l=offset-.036,r=offset+.036
        quad(A(l,.099),D(l,.099),D(l,h),A(l,h),rust,plain,.46)
        quad(D(r,.099),A(r,.099),A(r,h),D(r,h),0x8a5336,plain,.5)
        if(!low)ribbon(offset-.05,offset+.05,h-.023,h-.023,rust)
      }
      ribbon(offset-.039,offset+.039,h,h,silver)
    }
  }
  function crossbuck({x,z,dx,dz,n}){
    const y=g(x,z)
    const base=(u,h,f)=>[x+dz*u-dx*f,y+h,z-dx*u-dz*f]
    const beam=(a,b,Y,W,T,off,uv,col,back=0x89918e)=>{
      const p=(u,h,d)=>base(u*cos(a)-h*sin(a),Y+u*sin(a)+h*cos(a),off+d)
      const l=-b/2,r=b/2,k=W/2
      const A=p(l,-k,T),E=p(l,-k,0),R=p(r,-k,T),F=p(r,-k,0)
      const H=p(l,k,T),I=p(l,k,0),J=p(r,k,T),K=p(r,k,0)
      quad(A,R,J,H,col,uv);quad(F,E,I,K,back);quad(H,J,K,I,back)
      quad(E,F,R,A,back);quad(E,A,H,I,back);quad(R,F,K,J,back)
    }
    beam(0,.135,1.735,3.65,.123,-.061,plain,0xa2a6a3)
    beam(0,.085,1.339,1.85,.014,.063,plain,0xf7f4dc)
    beam(-PI/6,1.78,3.16,.259,.035,.074,[8,542,1016,682],white)
    beam( PI/6,1.78,3.16,.259,.033,.112,[8,716,1016,854],white)
    if(n>1)beam(0,1.015,2.46,.239,.031,.075,[5,876,699,1007],white)
  }
  for(const item of items)if(item.p)rail(item);else crossbuck(item)
  if(!positions.length)return
  const mesh=new B.Mesh('Railway • ties, ballast, gauge and crossbucks',scene),vd=new B.VertexData()
  Object.assign(vd,{positions,indices,colors,uvs});vd.normals=[]
  B.VertexData.ComputeNormals(positions,indices,vd.normals);vd.applyToMesh(mesh)
  mesh.material=mat;mesh.receiveShadows=true;mesh.isPickable=false;mesh.layerMask=1
  mesh.freezeWorldMatrix()
  return mesh
}

export function makeRails(scene,terrain,low){
  const S=80,R=low?108:178, cells=new Map(),live=new Map()
  function put(x,z,item){
    const i=floor(x/S),j=floor(z/S),k=i*2048+j
    if(!cells.has(k))cells.set(k,{i,j,items:[]})
    cells.get(k).items.push(item)
  }
  function dir(x,z){
    const d=hypot(x,z)||1
    return {c:x/d,s:z/d}
  }
  for(const [line,path] of tracks.entries()){
    const dirs=path.slice(1).map(([x,z],i)=>dir(x-path[i][0],z-path[i][1]))
    let idx=0,p={x:path[0][0],z:path[0][1],...dirs[0],grade:1}
    const chain=[p]
    for(let j=0;j<dirs.length;j++){
      const [x,z]=path[j],[u,v]=path[j+1],hd=dirs[j],next=dirs[j+1]||hd
      const d=hypot(u-x,v-z)
      if(d<.01)continue
      const count=max(1,round(d/.68))
      for(let i=1;i<=count;i++){
        const q={x:x+(u-x)*i/count,z:z+(v-z)*i/count,...(i===count?dir(hd.c+next.c,hd.s+next.s):hd)}
        const X=(p.x+q.x)*.5,Z=(p.z+q.z)*.5
        const apron=terrain.surface(X,Z)==='asphalt'
        if(apron)p.grade=0
        q.grade=apron?0:1
        chain.push(q)
        put(X,Z,{p,q,idx:idx++,line,apron})
        p=q
      }
    }
    // Ease ballast down on each approach, matching the road at the
    // crossing and keeping the two steel railheads continuous.
    for(let i=1;i<chain.length;i++)chain[i].grade=min(chain[i].grade,chain[i-1].grade+.149)
    for(let i=chain.length-2;i>=0;i--)chain[i].grade=min(chain[i].grade,chain[i+1].grade+.149)
  }
  const bounds=(terrain.houses||[]).map(h=>{
    let w=Infinity,e=-Infinity,s=Infinity,n=-Infinity
    for(let i=2;i<h.length;i+=2){
      w=min(w,h[i]/100);e=max(e,h[i]/100)
      s=min(s,h[i+1]/100);n=max(n,h[i+1]/100)
    }
    return {w:w-1.1,e:e+1.1,s:s-1.1,n:n+1.1}
  })
  function sign(x,z,dx,dz,w,n){
    for(const b of [6.35,7.8,9.3,11.6,14,17,20])for(const r of [w+1.18,w+1.9,w+2.65]){
      const back=b+3.4*(n-1),X=x-dx*back+dz*r,Z=z-dz*back-dx*r
      const surface=terrain.surface(X,Z)
      if(surface==='asphalt'||surface==='water'||terrain.blocked?.(X,Z,.45)||bounds.some(h=>X>h.w&&X<h.e&&Z>h.s&&Z<h.n))continue
      put(X,Z,{x:X,z:Z,dx,dz,n})
      return
    }
  }
  for(const [x,z,dx,dz,w,n] of crossings){
    sign(x,z,dx,dz,w,n);sign(x,z,-dx,-dz,w,n)
  }
  const mat=atlas(scene,low)
  let lastX=Infinity,lastZ=Infinity
  return function update(x,z){
    if(hypot(x-lastX,z-lastZ)<6)return
    lastX=x;lastZ=z
    for(const [k,{i,j,items}] of cells){
      const d=hypot(max(0,abs(x-(i+.5)*S)-S*.5),max(0,abs(z-(j+.5)*S)-S*.5))
      if(live.has(k)){
        if(d>R+30){live.get(k).dispose();live.delete(k)}
      }else if(d<R){
        const m=build(scene,terrain,mat,items,low)
        if(m)live.set(k,m)
      }
    }
  }
}
