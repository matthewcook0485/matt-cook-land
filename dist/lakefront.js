// Lake Canton in local east/north metres. See lakefront.md for photo sources,
// shoreline offsets and the distinction between the plan and modeled fixtures.
const {cos,sin,PI,hypot,ceil,floor,abs,max,min}=Math
export const lakePlaces=[
 ['trail','The Docks Trailhead',3994.6,1952.8,-1.96,'Nature trail · Toward Triton Point'],
 ['launch','North Boat Launch',4111.8,1997.4,1.03,'North launch · Sebree Road'],
 ['kayak','Canton Kayak Launch',4166,1973,.86,'Kayak dock · North landing'],
 ['camp','Lake Canton Campground',4339.4,1306.9,.97,'Lake Canton · Campsite loop'],
 ['pavilion','Lake Canton Pavilion',4556,1292.7,2.51,'Blue pavilion · Lake Canton'],
 ['marina','Lake Canton Boat Slips',4566.8,1247.4,-2.99,'Boat slips · Campground shore']
].map(([id,name,x,z,angle,response])=>({id:'D-lake-'+id,name,x,z,angle,response,exact:true,action:'Call birds',pitch:-.079}))
const white=0xffffff,alloy=0xb7c0c1,steel=0x7e898a,coal=0x283337,butter=0xffc221,teal=0x275751
const add=(p,u,v,k=1)=>[p[0]+u*k,p[1]+v*k],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function axis(a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1
 return [dx/l,dz/l,l]
}
// Terrain triangles share three regular families of edges. Split convex decals at
// all of them, retaining their UV coordinates without resampling the terrain.
function split(polys,dist){
 const result=[]
 for(const p of polys){
  const range=p.map(dist)
  let rows=[p]
  for(let n=ceil((min(...range)+.00001)/10)*10;n<max(...range)-.00001;n+=10){
   const row=rows.pop(),lo=[],hi=[]
   for(let j=0;j<row.length;j++){
    const a=row[j],b=row[(j+1)%row.length],da=dist(a)-n,db=dist(b)-n
    if(da<1e-7)lo.push(a)
    if(da> -1e-7)hi.push(a)
    if(da*db<0&&abs(da)>1e-7&&abs(db)>1e-7){
     const t=da/(da-db),v=a.map((x,k)=>x+(b[k]-x)*t)
     lo.push(v);hi.push(v)
    }
   }
   rows.push(lo,hi)
  }
  for(const r of rows)if(r.length>=3)result.push(r)
 }
 return result
}
const lakeBlue=0x266b92,umber=0x68432c,pine=0x245143,cedar=0x965d40,cream=0xf0e8d3,chrome=0xbec6c3
const rect=(x,y,w,h)=>[(x+2)/1024,1-(y+h-2)/1024,(x+w-2)/1024,1-(y+2)/1024]
function atlas(B,scene,low){
 const tex=new B.DynamicTexture('Lake Canton · weathered materials and site markers',1024,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 const c=tex.getContext(),uv={}
 c.fillStyle='#ffffff';c.fillRect(0,0,1024,1024)
 function panel(name,x,y,w,h,bg,sz){
  c.fillStyle=bg;c.fillRect(x,y,w,h)
  c.strokeStyle='#e5ddb9';c.lineWidth=2;c.strokeRect(x+5,y+5,w-10,h-10)
  c.fillStyle='#fff5db';c.font='bold '+sz+'px Arial,sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillText(name,x+w*.5,y+h*.52,w-21)
  uv[name]=rect(x,y,w,h)
 }
 const labels=['LAKE CANTON','NORTH BOAT RAMP','CAMPGROUND','BOAT SLIPS','KAYAK LAUNCH','PICNIC SHELTER','NATURE TRAIL','THE DOCKS','SOUTH BOAT RAMP','TENT SITES','BATH HOUSE','LAKEVIEW DRIVE']
 labels.forEach((s,i)=>panel(s,i%2*512,80*(i>>1),512,80,i<2?'#255b68':'#4a3928',i?43:53))
 for(let i=1;i<=70;i++)panel(i===1?'A':i<=55?'C'+i:'T'+(i-55),((i-1)%14)*72,480+floor((i-1)/14)*51,72,51,'#27524b',26)
 let seed=682
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216
 for(let i=0;i<3;i++){
  const x=i*256
  c.fillStyle=['#c8c2b4','#a67f5e','#dadad1'][i];c.fillRect(x,740,254,205)
  if(i===0){
   const im=c.getImageData(x,740,254,205)
   for(let k=0;k<im.data.length;k+=4){
    const n=rand()*70-35
    for(let j=0;j<3;j++)im.data[k+j]+=n
   }
   c.putImageData(im,x,740)
  }else{
   for(let j=0;j<205;j+=i===1?18:9){
    c.fillStyle=i===1?'#67452b':'#9ea7a8';c.fillRect(x,740+j,254,1.5)
    c.fillStyle='#ffffff67';c.fillRect(x,742+j,254,1.3)
   }
   if(i===1)for(let j=0;j<760;j++){
    c.fillStyle=j%2?'#ffe3b022':'#53321e32';c.fillRect(x+rand()*206,740+rand()*201,rand()*46,1.1)
   }
  }
  uv[['stone','plank','metal'][i]]=rect(x,740,254,205)
 }
 const grad=c.createLinearGradient(0,744,0,912)
 grad.addColorStop(0,'#7291a3');grad.addColorStop(.41,'#405665');grad.addColorStop(.47,'#253433');grad.addColorStop(1,'#162331')
 c.fillStyle=grad;c.fillRect(780,744,236,168)
 c.fillStyle='#adbbc7';c.fillRect(894,744,4,168);c.fillRect(780,841,236,4)
 uv.glass=rect(780,744,236,168)
 tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE
 tex.anisotropicFilteringLevel=low?1:4;tex.update(true)
 const mat=new B.StandardMaterial('Lake Canton · shoreline',scene)
 mat.diffuseTexture=tex;mat.backFaceCulling=false;mat.twoSidedLighting=true
 mat.maxSimultaneousLights=2;mat.specularColor=new B.Color3(.045,.045,.046)
 return {mat,uv}
}
export function makeLakefront(scene,terrain,low){
 const B=BABYLON,g=terrain.ground,fast=!!scene.metadata?.fast
 const {mat,uv}=atlas(B,scene,low),stages=[],colliders=new Map()
 const blank=()=>({positions:[],indices:[],colors:[],uvs:[],normals:[]})
 const batches=[blank()]
 const P=([x,z],y=0)=>[x,g(x,z)+y,z]
 const key=(x,z)=>x*2048+z
 function block(a,b,r=.065){
  const [u,v,w]=axis(a,b),R=r+3
  const obj={x:a[0],z:a[1],u,v,w,r}
  for(let i=floor((min(a[0],b[0])-R)/20);i<=floor((max(a[0],b[0])+R)/20);i++)
   for(let j=floor((min(a[1],b[1])-R)/20);j<=floor((max(a[1],b[1])+R)/20);j++){
    const k=key(i,j)
    if(!colliders.has(k))colliders.set(k,[])
    colliders.get(k).push(obj)
   }
 }
 function vertex(m,p,col,u=.75,v=.04,k=1){
  m.positions.push(...p);m.uvs.push(u,v)
  m.colors.push((col>>16)*k/255,((col>>8)&255)*k/255,(col&255)*k/255,1)
 }
 function face(a,b,c,d,col,rect=[.71,.034,.78,.046],type=0){
  const m=batches[type],n=m.positions.length/3,[L,D,R,T]=rect
  vertex(m,a,col,L,D,.83);vertex(m,b,col,R,D,.83)
  vertex(m,c,col,R,T);vertex(m,d,col,L,T)
  m.indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 function decal(a,b,c,d,col,off=.044,rect=[.71,.034,.78,.046]){
  const [L,D,R,T]=rect,m=batches[0]
  let p=[[[...a,L,D],[...b,R,D],[...c,R,T],[...d,L,T]]]
  for(const f of [v=>v[0],v=>v[1],v=>v[0]-v[1]])p=split(p,f)
  for(const r of p){
   const i=m.positions.length/3
   for(const pt of r)vertex(m,P(pt,off),col,pt[2],pt[3])
   for(let k=2;k<r.length;k++)m.indices.push(i,i+k-1,i+k)
  }
 }
 function strip(a,b,width,col,off,tile){
  const [u,v]=axis(a,b),h=width*.5,s=(p,w)=>add(p,-v,u,w)
  decal(s(a,-h),s(b,-h),s(b,h),s(a,h),col,off,tile)
 }
 function finish(name,range=341){
   const b=batches[0]
   if(!b.indices.length)return
   const mesh=new B.Mesh(name,scene)
   const data=Object.assign(new B.VertexData(),b)
   B.VertexData.ComputeNormals(b.positions,b.indices,b.normals)
   data.applyToMesh(mesh)
   mesh.material=mat;mesh.isPickable=false;mesh.receiveShadows=true
   mesh.metadata={caster:false};mesh.freezeWorldMatrix()
   const s=mesh.getBoundingInfo().boundingSphere,r=s.radiusWorld
   stages.push({mesh,x:s.centerWorld.x,z:s.centerWorld.z,d:(r+range*(fast?.61:low?.82:1))**2,on:false})
   mesh.setEnabled(false)
   batches[0]=blank()
 }
 // Box baselines are relative to a level frame even on steep terrain.
 function frame(X,Z,a=0,Y=g(X,Z)){
  const x=cos(a),z=sin(a),Q=(u,v)=>[X+x*u-z*v,Z+z*u+x*v]
  const F=(u,v,y)=>[X+x*u-z*v,Y+y,Z+z*u+x*v]
  function box(u,v,y,w,d,h,col,tile){
   const L=u-w/2,R=u+w/2,A=v-d/2,C=v+d/2
   const q=[F(L,A,y),F(R,A,y),F(R,C,y),F(L,C,y)],p=q.map(([x,y,z])=>[x,y+h,z])
   for(let j=0;j<4;j++)face(q[j],q[(j+1)%4],p[(j+1)%4],p[j],col,tile)
   face(...p,col,tile)
   if(y>.12)face(...q,col)
  }
  function post(u,v,w,top,col,solid=false){
   const off=g(...Q(u,v))-Y-.14
   box(u,v,off,w,w,max(.1,top-off),col)
   if(solid)block(Q(u,v),Q(u,v),w*.62)
  }
  const pad=(u,v,w,d,color,y=.05,tile)=>strip(Q(u-w/2,v),Q(u+w/2,v),d,color,y,tile)
  function beam(a,b,w,col){
   const A=F(...a),D=F(...b),v=[D[0]-A[0],D[1]-A[1],D[2]-A[2]]
   const r=hypot(v[0],v[2])||1,l=hypot(...v)||1
   const e=[v[2]/r,0,-v[0]/r],t=[-e[2]*v[1]/l,(e[2]*v[0]-e[0]*v[2])/l,e[0]*v[1]/l]
   const tube=(p,s,d)=>p.map((n,i)=>n+(e[i]*s+t[i]*d)*w*.5)
   for(let s of [-1,1]){
    face(tube(A,s,-1),tube(D,s,-1),tube(D,s,1),tube(A,s,1),col)
    face(tube(A,1,s),tube(D,1,s),tube(D,-1,s),tube(A,-1,s),col)
   }
  }
  return {box,Q,F,post,pad,beam,Y}
 }
 function marker(p,a,label,sub,size=2.75){
  const {box,post,F,Q}=frame(...p,a),w=size/2
  const pair=sub?[sub,label]:[label],y=1.01
  for(const s of [-1,1])post(s*w*.85,0,.113,y+pair.length*.464+.1,umber,true)
  for(let j=0;j<pair.length;j++){
   const b=y+.464*j
   box(0,0,b-.026,size+.052,.096,.445,umber)
   for(const s of [-1,1])face(F(-s*w,-s*.071,b),F(s*w,-s*.071,b),F(s*w,-s*.071,b+.39),F(-s*w,-s*.071,b+.39),white,uv[pair[j]])
  }
 }
 function path(pts,width,col=0xc3c0b9,h=.047,tile=uv.stone){
  for(let k=1;k<pts.length;k++){
   const a=pts[k-1],b=pts[k],[x,z,d]=axis(a,b),n=ceil(d/12)
   for(let j=0;j<n;j++){
    strip(add(mix(a,b,j/n),x,z,j===0?-.095*width:0),add(mix(a,b,(j+1)/n),x,z,j===n-1?.095*width:0),width,col,h+((k&1)*.004),tile)
   }
  }
 }
 function picnic(p,a,square=false,Y=g(...p)){
  const {box,Q,post}=frame(...p,a,Y)
  if(square){
   box(0,0,.761,1.23,1.23,.093,white,uv.plank)
   post(0,0,.175,.77,pine)
   for(const s of [-1,1]){
    box(s*.967,0,.416,.31,1.23,.074,white,uv.plank)
    box(0,s*.967,.416,1.23,.31,.074,white,uv.plank)
   }
   box(0,0,.34,2.03,.089,.1,pine);box(0,0,.341,.089,2.03,.1,pine)
   block(Q(-.45,0),Q(.45,0),.95)
  }else{
   box(0,0,.762,1.91,.83,.091,white,uv.plank)
   for(const s of [-1,1]){
    post(s*.67,0,.151,.77,pine)
    box(0,s*.687,.435,1.91,.27,.072,white,uv.plank)
    box(s*.67,0,.345,.119,1.585,.11,pine)
   }
   block(Q(-.7,0),Q(.7,0),.719)
  }
 }
 function bench(p,a){
  const {box,Q,post}=frame(...p,a)
  for(let j=0;j<3;j++)box(0,-.152+j*.15,.461,2.28,.134,.051,0xb28054)
  for(let j=0;j<3;j++)box(0,.238+.019*j,.586+.14*j,2.28,.058,.123,0xc4945d)
  for(let s of [-1,1]){
   post(.84*s,.225,.081,.944,coal)
   post(.84*s,-.16,.076,.46,coal)
   box(.84*s,0,.404,.095,.55,.064,coal)
  }
  block(Q(-1,0),Q(1,0),.26)
 }
 const water=g(4600,1200)
 function gangway(start,end,width=1.66){
  const [dx,dz,l]=axis(start,end)
  const {beam,F,Q}=frame(...start,Math.atan2(dz,dx),water)
  const y0=max(.57,g(...start)-water+.091),y1=.48
  const ramp=(x,s,y)=>F(x,s*width*.5,y+(x?y1:y0))
  face(ramp(0,-1,0),ramp(l,-1,0),ramp(l,1,0),ramp(0,1,0),0xe2dfce,uv.metal)
  for(const s of [-1,1]){
   const v=s*width*.5
   for(const y of [-.094,.45,.965])beam([0,v,y0+y],[l,v,y1+y],y<0?.135:.047,chrome)
   const n=ceil(l/2.28)
   for(let j=0;j<=n;j++){
    const x=j*l/n,y=y0+(y1-y0)*j/n
    face(F(x-.025,v,y-.03),F(x+.025,v,y-.03),F(x+.025,v,y+.966),F(x-.025,v,y+.966),alloy)
    face(F(x,v-.025,y-.03),F(x,v+.025,y-.03),F(x,v+.025,y+.966),F(x,v-.025,y+.966),steel)
    if(j<n&&!low){
     const q=(j+1)/n
     beam([x,v,y+.075],[l*q,v,y0+(y1-y0)*q+.905],.038,chrome)
    }
   }
   block(Q(0,v),Q(l,v),.076)
  }
 }
 function finger(a,b,d=1.44){
  const [u,v,l]=axis(a,b),center=mix(a,b,.5)
  const {box}=frame(...center,Math.atan2(v,u),water)
  box(0,0,-.14,l-.09,d-.12,.441,coal)
  box(0,0,.30,l,d,.168,0xecf0ed,uv.metal)
  for(const s of [-1,1]){
   box(0,s*d*.5,.346,l,.072,.101,chrome)
   for(let i=1;i<l;i+=4.26){
    box(i-l/2,s*(d*.5-.083),.468,.143,.084,.081,steel)
    if(!low)box(i-l/2,s*(d*.5-.083),.55,.268,.054,.037,coal)
   }
  }
 }
 function kayak(p,a){
  const {box,Q}=frame(...p,a,water)
  gangway(Q(-13,0),Q(-6,0))
  finger(Q(-6.12,0),Q(0,0),2.08)
  box(.45,0,-.08,1.09,6.93,.548,0xc6b994)
  for(const s of [-1,1]){
   box(-1.65,s*3.18,-.12,4.47,.59,.614,0xe1d8b6)
   box(-1.65,s*2.09,-.093,4.44,1.18,.241,0xb8ad87)
   for(let i=0;i<3;i++)box(-3.55+i*1.46,s*3.18,.47,1.185,.54,.174,0xf5e9ce)
   for(let j of [-5.7,-1.8])box(j,s*.982,.46,.056,.056,1.36,chrome)
   for(let j=0;j<4;j++)box(-3.45+.955*j,s*2.08,.138,.1,.81,.084,coal)
  }
 }
 // The Docks trailhead at the eastern end of the city's nature trail.
 path([[3996,1919],[4001,1958],[4039,1997]],19.45,0xd2d1c9)
 path([[4030,1912],[4076,1933],[4089,1939]],15.27,0xd6d2c5)
 path([[4041,2007],[4045,2017],[4052,2022],[4066,2023],[4075,2021],[4083,2015],[4095,2003]],5.52)
 path([[4117,1946],[4129,1952],[4136,1959],[4133,1967],[4104,1988]],6.21)
 path([[4090,1987],[4105,1997]],25.63,0xd4cfc1,.057)
 path([[4098,1996],[4115,2003]],14.74,0xc8c7ba,.065)
 marker([4011.1,1878.8],-1.17,'LAKE CANTON','NORTH BOAT RAMP',3.38)
 marker([3987.6,1948.8],1.49,'NATURE TRAIL','THE DOCKS',2.37)
 bench([3986.95,1955.3],1.61)
 picnic([3984.7,1943.6],.62)
 for(let s of [-1,1]){
  const {post,beam,Q}=frame(3981,1951+s*2.32,.032)
  for(const i of [-1,1])post(i*2.94,0,.151,1.26,umber,true)
  beam([-2.94,0,1],[2.94,0,1],.09,0x927050)
  beam([-2.94,0,.48],[2.94,0,.48],.1,0x927050)
 }
 for(let i=0;i<14;i++){
  const x=4036+i*3.54,z=1915+(x-4036)*.448
  strip([x-2,z+4.7],[x+2,z-4.7],.107,cream,.079)
 }
 finish('Lake Canton · The Docks trailhead',360)
 // Southern edge of the north cove. Keep P12 and its pulsing sonar buoy clear.
 {
  const ramp=frame(4112.4,2004.8,.966)
  const {Q,pad}=ramp
  pad(0,0,25.5,8.45,0xe4dad0,.097,uv.stone)
  for(let i=0;i<48;i++)pad(-5.86+i*.375,0,.061,8.35,0x827963,.113)
  for(const s of [-1,1])strip(Q(-12.4,4.3*s),Q(11.9,4.3*s),.27,0xbcae96,.148)
  marker([4105.1,2012.35],.174,'NORTH BOAT RAMP',null,2.25)
  gangway([4121,2006],[4126,2015])
  finger([4126,2014.6],[4122,2031.4],1.95)
  for(let i=0;i<3;i++){
   const p=[4127.1-1.84*i,2016.5+7.1*i]
   frame(...p,0,water).box(0,0,-.12,.116,.116,1.78,alloy)
  }
  path([[4108,1988],[4132,1988],[4152,1984],[4171,1977],[4175.5,1981.2]],2.07,0xe2d8c2)
  picnic([4145,1988],-.21,true)
  picnic([4165,1983],.19)
  marker([4169.2,1975.6],1.12,'KAYAK LAUNCH',null,2.16)
  kayak([4185,1990],.742)
  // Secondary spur visible on the south edge of the north launch apron.
  gangway([4126,1990],[4135,1995],1.39)
  finger([4135,1995],[4141,1999],2.31)
 }
 finish('Lake Canton · ramp and north kayak launch',369)
 // Blue metal-roof picnic shelter. The aerial shows an oblique axis on the hill.
 function shelter(x,z,a,w,d,roof){
  const {box,post,Q,F,beam,Y}=frame(x,z,a,g(x,z)+(roof===0x307eab?.238:.085))
  const h=2.48,n=ceil(d/1.74)
  box(0,0,-.697,w+.52,d+.37,.769,0xbdb8ac)
  for(let s of [-1,1]){
   const x=s*(w*.5+.2),z=d*.5+.24
   face(F(x,-z,h),F(0,-z,h+.93),F(0,z,h+.93),F(x,z,h),roof,uv.metal)
   box(x,0,h-.11,.091,z*2,.143,roof)
   for(const k of [-z,z])beam([x,k,h-.03],[0,k,h+.92],.117,roof)
   for(let i=0;i<=n;i++){
    const v=-d*.5+i*d/n
    post(x*.91,v,.088,h+.059,steel,true)
    beam([x*.91,v,h-.64],[x*.71,v,h+.19],.057,alloy)
    if(s===1)beam([x*.91,v,h-.1],[-x*.91,v,h-.1],.063,alloy)
   }
  }
  for(const j of [-1,0,1])picnic(Q(0,j*2.64),a,false,Y+.076)
  box(w*.38,d*.41,.072,.624,.59,.905,coal)
  box(w*.38,d*.41,.963,.712,.659,.105,steel)
  block(Q(w*.38,d*.41),Q(w*.38,d*.41),.35)
 }
 path([[4534,1312],[4538,1300],[4553,1292],[4566,1286],[4566,1282.5]],6.1,0xc7c1af)
 path([[4509,1301],[4544,1301]],13.38,0xcbc9c0,.056)
 path([[4570.1,1272.6],[4572,1263],[4585,1242],[4591,1235]],1.57,0xebd9bb)
 path([[4572,1263],[4553,1258],[4544,1248]],1.37,0xebd9bb)
 shelter(4567.8,1277.74,.367,6.54,9.82,0x307eab)
 marker([4559,1285],1.04,'PICNIC SHELTER',null,2.15)
 marker([4539,1319],.47,'LAKE CANTON','BOAT SLIPS',2.75)
 marker([4575.6,1260],-.18,'BOAT SLIPS',null,1.93)
 picnic([4544,1258.1],.34,true)
 picnic([4592,1250.3],.734,true)
 bench([4558.1,1250.9],0)
 bench([4581.5,1243.9],-.36)
 finish('Lake Canton · blue picnic pavilion',294)
 // Floating slips and two land-side gangways. The finger ends are shifted
 // lakeward by several metres to avoid the coarser game's dry shoreline.
 function pontoon(p,heading,accent,shade){
  const {F,box,beam}=frame(...p,heading,water)
  const L=6.1
  for(const side of [-1,1]){
   const v=side*.837
   function ring(x,j,r,y=.098){
    const a=j*PI*.25
    return F(x,v+cos(a)*r,y+sin(a)*r)
   }
   for(let j=0;j<8;j++){
    face(ring(-2.93,j,.29),ring(2.37,j,.29),ring(2.37,j+1,.29),ring(-2.93,j+1,.29),0xaeb7b8)
    face(ring(2.37,j,.29),ring(3.18,j,.047,.324),ring(3.18,j+1,.047,.324),ring(2.37,j+1,.29),0xd5d5cd)
   }
   box(-.19,v*1.263,.479,5.19,.068,.619,accent)
   box(-.19,v*1.263,1.094,5.25,.076,.052,chrome)
   for(const k of [-2.79,-1.11,.61,2.42])box(k,v*1.263,.45,.054,.079,.68,chrome)
   box(.58,v*.824,.51,2.14,.56,.41,cream)
   box(.58,v*.985,.907,2.18,.19,.28,cream)
   if(shade){
    beam([-1.91,v*1.24,1.1],[-1.49,v*1.24,2.27],.046,chrome)
    beam([.48,v*1.24,1.09],[.04,v*1.24,2.27],.046,chrome)
    face(F(-2.39,v*1.37,2.25),F(.92,v*1.37,2.25),F(.92,0,2.445),F(-2.39,0,2.445),accent)
   }
  }
  box(0,0,.342,L,2.36,.146,cream)
  box(-2.76,0,.485,.09,2.08,.594,accent)
  box(-3.14,0,.35,.594,.54,.641,coal)
  box(-3.21,0,-.1,.258,.36,.51,steel)
  box(-1.67,0,.488,.74,1.94,.395,cream)
  box(-1.96,0,.88,.23,2.0,.36,cream)
  box(2.34,0,.487,.067,2.03,.565,accent)
 }
 {
  const a=-.201,{Q}=frame(4569.2,1227.8,a,water)
  finger(Q(-28.8,0),Q(28.8,0),1.82)
  for(const u of [-28.2,-16.91,-5.64,5.64,16.91,28.2]){
   finger(Q(u,-.79),Q(u,-9.34),1.13)
   const {box}=frame(...Q(u,-9.08),a,water)
   box(0,0,-.113,.117,.116,1.851,steel)
  }
  gangway([4546,1248],Q(-24,.83),1.64)
  gangway([4589.8,1233.2],Q(19.35,.83),1.64)
  const placements=[[-26.09,0x355f9d,1],[-18.94,0x983d32,1],[-14.83,0xe7e1cf,0],[-7.75,0x39527a,1],[-3.58,0xa5a198,0],[3.63,0xe3ded1,1],[7.7,0x554944,0],[14.82,0x254975,1],[19,0xa96d40,0],[26.17,0x465152,0]]
  for(const [u,color,bimini] of placements)pontoon(Q(u,-5.04),a-PI*.5+(u>0?.024:-.017),color,bimini)
 }
 finish('Lake Canton · floating slips and pontoons',476)
 // Local point coordinates were fitted from the 2021 municipal site plan
 // against the aerial bathhouse and both Lakeview Drive junctions.
 const M=(x,y)=>[4221.7+x*.2476+y*.0042,1334.85-y*.242+x*.0014]
 const route=(pts,w)=>path(pts.map(p=>M(...p)),w,0xbbb5aa,.063)
 route([[333,99],[317,142],[308,195],[292,255],[277,332],[254,316],[193,274],[179,245]],3.83)
 route([[182,269],[205,325],[227,455],[247,548],[271,603],[282,610],[296,579],[302,490],[297,415],[285,377],[271,345],[256,318]],3.19)
 route([[168,694],[206,666],[254,641],[278,612]],3.34)
 route([[573,157],[597,191],[607,238],[622,313],[644,398],[641,495],[654,536],[679,556],[709,564],[746,560],[774,544],[793,518],[796,485],[783,440],[761,402]],4.28)
 route([[596,203],[642,243],[688,284],[718,296],[777,290],[852,267],[912,249],[959,249],[1006,269],[1054,289],[1081,319],[1098,353]],3.94)
 route([[645,410],[724,405],[786,388],[864,381],[969,394],[1018,388],[1048,368],[1065,345],[1065,313]],3.98)
 route([[696,286],[721,336],[755,388],[763,400]],3.68)
 route([[658,395],[691,397],[715,383],[721,360]],3.27)
 route([[802,476],[840,484],[894,478],[928,456],[953,414]],2.26)
 route([[797,497],[838,515],[890,531],[931,523],[958,499],[953,449]],2.16)
 marker(M(552,207),.31,'LAKE CANTON','CAMPGROUND',3.37)
 marker(M(307,137),.36,'TENT SITES',null,2.11)
 marker(M(226,670),.47,'SOUTH BOAT RAMP',null,2.21)
 marker(M(685,197),.042,'LAKEVIEW DRIVE',null,2.19)
 finish('Lake Canton · campground loops',432)
 const sites=[
  [1,602,92],[2,653,222],[3,705,251],[4,739,246],[5,799,240],[6,890,222],[7,931,216],[8,1033,338],
  [9,997,312],[10,994,348],[11,951,342],[12,959,296],[13,925,343],[14,921,297],[15,891,344],[16,875,311],[17,859,302],[18,849,314],[19,807,318],
  [20,827,347],[21,761,330],[22,844,425],[23,1025,407],[24,916,475],[25,866,492],[26,936,508],[27,892,535],[28,758,589],
  [29,745,486],[30,707,529],[31,602,550],[32,699,483],[33,724,454],[34,670,457],[35,592,468],[36,580,430],[37,544,217],
  [38,490,190],[39,465,181],[40,442,167],[41,398,159],[42,350,158],[43,362,209],[44,372,250],[45,370,290],[46,238,260],[47,225,211],
  [48,250,183],[49,264,144],[50,501,58],[51,552,65],[52,674,121],[53,540,267],[54,559,286],[55,547,345]
 ]
 const tents=[[191,703],[209,628],[205,589],[197,554],[196,514],[193,479],[185,435],[186,374],[249,679],[269,562],[262,512],[255,465],[257,420],[238,378]]
 function tag(label,p,a){
  const {post,box,F}=frame(...p,a),w=.185
  post(0,0,.074,1.068,umber);box(0,0,.786,.424,.066,.311,coal)
  for(const s of [-1,1])face(F(-s*w,-s*.036,.807),F(s*w,-s*.036,.807),F(s*w,-s*.036,1.066),F(-s*w,-s*.036,1.066),white,uv[label])
 }
 for(const [n,x,y] of sites)tag(n===1?'A':'C'+n,M(x,y),n<20?.01:n<38?1.21:-.34)
 tents.forEach(([x,y],i)=>tag('T'+(i+1),M(x,y),i<9?-1.52:1.41))
 finish('Lake Canton · numbered campsites',128)
 // White trailer roofs and their long axes are individually read from NAIP.
 // The trims, occupancy, wheels, awnings and grill placements are design choices.
 const rigs=[
  [4294,1300,-.58,8],[4290,1287,-.46,8.5],[4285,1272,-.53,9.25],
  [4312,1298,1.45,9.4],[4313,1285,.31,7.88],[4319,1274,.45,8.92],[4314,1263,.42,8.21],
  [4323,1294,-.59,6.94],[4331,1290,1.19,7.13],[4339,1290,1.19,7.88],[4346,1289,1.34,8.84],
  [4361,1322,1.42,8.33],[4371,1318,1.23,9.31],[4386,1312,1.34,7.66],[4393,1311,1.31,7.3],
  [4270,1236,.68,5.98],[4289,1222,1.63,7.48],[4274,1210,.88,7.81],[4278,1198,-.17,7.94],
  [4292,1200,1.84,7.4],[4384,1278,-.91,6.5],[4410,1276,-.32,8.8],[4436,1257,1.95,6.28],
  [4444,1249,1.78,7.14],[4375,1199,.28,8.21]
 ]
 function trailer([x,z,a,l],i){
  const k=l/2,c=cos(a),s=sin(a)
  const trees=terrain.localCanopy?.(x,z)||[]
  for(const shift of [0,1.7,-1.7,3.2,-3.2]){
   const X=x-s*shift,Z=z+c*shift
   if(trees.some(t=>abs((t.x-X)*c+(t.z-Z)*s)<k+.56&&abs((t.z-Z)*c-(t.x-X)*s)<1.94))continue
   x=X;z=Z;break
  }
  const {F,Q,box,pad,beam,post,Y}=frame(x,z,a)
  const color=[0x69423c,0x47576a,0x486863,0x8c7a68,0x565559][i%5]
  pad(0,0,l+1.48,3.58,0xb6aa92,.091,uv.stone)
  pad(-.11,.06,l+.34,2.81,0x66675e,.109)
  box(0,0,.31,l-.11,2.28,.324,coal)
  box(0,0,.56,l,2.44,2.26,i%2?0xe7e4d8:0xf2ebdf,uv.metal)
  box(-.03,0,2.82,l+.11,2.52,.121,cream)
  box(-k*.28,0,2.938,1.04,.803,.217,alloy)
  if(!low)box(k*.63,0,2.938,.46,.408,.074,white)
  for(const side of [-1,1]){
   const v=side*1.227
   box(0,v,.68,l,.026,.197,color)
   box(k*.12,v,1.259,l*.85,.026,.069,color)
   for(let j=0;j<2;j++){
    const u=(j?.06:-.62)*k
    box(u,v,1.601,1.25,.052,.835,coal)
    face(F(u-.563,v+side*.03,1.66),F(u+.563,v+side*.03,1.66),F(u+.563,v+side*.03,2.373),F(u-.563,v+side*.03,2.373),white,uv.glass)
   }
   if(!low)for(const u of [-k*.73,k*.73])post(u,v*.84,.096,.399,steel)
   for(const u of [-.85,.015]){
    const y=g(...Q(u,v))-Y+.354
    function wheel(j,r,w){
     return F(u+cos(j*PI*.2)*r,v+w*side,y+sin(j*PI*.2)*r)
    }
    for(let j=0;j<10;j++){
     face(wheel(j,.343,.11),wheel(j+1,.343,.11),wheel(j+1,.148,.114),wheel(j,.148,.114),0x191d1c)
     if(!low)face(wheel(j,.343,.11),wheel(j+1,.343,.11),wheel(j+1,.343,-.155),wheel(j,.343,-.155),coal)
    }
    box(u,v,.004+y-.145,.272,.248,.275,chrome)
   }
  }
  box(k*.672,1.248,.579,.877,.056,1.973,0xf6f5e9)
  box(k*.672,1.287,1.77,.602,.041,.611,coal,uv.glass)
  box(k*.672,1.422,.31,.97,.45,.093,steel)
  if(i%3===1){
   face(F(-k+.17,1.26,2.68),F(k-.17,1.26,2.68),F(k-.17,3.05,2.26),F(-k+.17,3.05,2.26),0xdacfbd,uv.metal)
   for(const u of [-k+.25,k-.25])beam([u,1.26,.92],[u,3.05,2.27],.044,alloy)
  }
  for(const v of [-.91,.91])beam([k,v,.48],[k+1.35,0,.41],.128,coal)
  block(Q(-k+.62,0),Q(k-.62,0),1.23)
 }
 rigs.forEach((r,i)=>{
  trailer(r,i)
  if(i===14)finish('Lakeview Drive · upper RV loop',261)
  if(i===19)finish('Lakeview Drive · tent loop trailers',260)
 })
 finish('Lakeview Drive · campground east',265)
 function tent(x,z,a,color){
  const {pad,F,beam,Q}=frame(x,z,a)
  pad(0,0,3.2,2.41,0x615744,.09)
  for(const s of [-1,1]){
   face(F(-1.39,s*1.14,.07),F(1.39,s*1.14,.07),F(1.32,s*.692,1.28),F(-1.32,s*.692,1.28),color)
   face(F(s*1.39,-1.14,.07),F(s*1.39,1.14,.07),F(s*1.32,.692,1.28),F(s*1.32,-.692,1.28),s===1?coal:color)
   beam([-1.39,s*1.14,.06],[-1.32,s*.692,1.28],.045,coal)
   beam([1.39,s*1.14,.06],[1.32,s*.692,1.28],.045,coal)
  }
  face(F(-1.32,-.692,1.28),F(1.32,-.692,1.28),F(1.32,.692,1.28),F(-1.32,.692,1.28),color)
  block(Q(-.63,0),Q(.63,0),1.1)
 }
 tent(4271,1242,.38,0xbd7135)
 tent(4270,1252,-.21,0x335d6f)
 tent(4285,1244,1.14,0x577c56)
 picnic([4272,1220],1.12);picnic([4287,1257],-.4)
 // Campground pavilion and play area north and west of the bathhouse.
 shelter(4386.5,1257.72,.22,4.33,7.51,0xae6650)
 marker([4395.2,1241.26],-.05,'BATH HOUSE',null,1.85)
 {
  const {pad,box,post,beam,Q,F}=frame(4370.9,1250.1,.194)
  pad(0,0,7.46,10.2,0xd7b28e,.074,uv.stone)
  for(const v of [-1.27,1.27])for(const s of [-1,1])beam([s*1.11,v,.04],[0,v,2.43],.094,pine)
  box(0,0,2.386,.127,3.15,.125,pine)
  for(const v of [-.622,.622]){
   box(0,v,.557,.34,.55,.073,coal)
   for(const s of [-1,1])box(0,v+s*.239,.58,.026,.027,1.86,alloy)
  }
  for(const v of [-4.1,-2.61])for(const s of [-1,1])post(s*.69,v,.084,2.6,pine,true)
  box(0,-3.36,1.19,1.56,1.59,.157,butter)
  face(F(.645,-2.98,1.31),F(.645,-3.79,1.31),F(3.11,-3.79,.269),F(3.11,-2.98,.269),0xc45435)
  block(Q(0,-4),Q(0,-2.74),.76)
 }
 finish('Lakeview Drive · picnic tables and playground',242)
 // The observation platform is modeled from the city photograph. Its exact
 // location is uncertain. This placement follows the square on the east cove.
 {
  const {box,F,Q,post,beam,pad}=frame(4518.2,1200.7,.189)
  pad(0,1,6.69,6.8,0xcfae8b,.043,uv.stone)
  box(0,0,.165,5.15,3.82,.33,white,uv.plank)
  for(let i=0;i<3;i++)box(0,2.04+i*.275,-.38,1.29,.30,.86-i*.15,0xa7724d)
  for(let side of [-1,1]){
   for(const z of [-1.79,0,1.79])post(2.48*side,z,.087,1.53,coal)
   post(.724*side,1.78,.087,1.53,coal)
   box(2.48*side,0,1.48,.075,3.62,.073,coal)
   box(1.6*side,1.78,1.48,1.78,.075,.073,coal)
   post(.724*side,2.82,.078,1.151,coal)
   beam([.724*side,1.78,1.49],[.724*side,2.82,1.15],.066,coal)
   for(let i=1;i<20;i++)box(2.48*side,-1.79+i*.179,.492,.029,.03,1.0,coal)
   for(let i=1;i<10;i++)box(side*(.73+i*.173),1.78,.492,.03,.029,1.0,coal)
  }
  box(0,-1.79,1.48,5.02,.075,.073,coal)
  for(let i=1;i<28;i++)box(-2.48+i*.177,-1.79,.492,.029,.029,1,coal)
  block(Q(-1.01,0),Q(1.01,0),1.88)
  path([[4489.8,1248.1],[4496.4,1235.3],[4515.6,1222.7],[4517.4,1203.7]],1.48,0xd7bb92)
 }
 finish('Lake Canton · observation platform',220)
 const update=(x,z)=>{
  for(const s of stages){
   const on=(x-s.x)**2+(z-s.z)**2<s.d*(s.on?1.09:1)
   if(on!==s.on){s.on=on;s.mesh.setEnabled(on)}
  }
 }
 update.blocked=(x,z,r=.28)=>{
  const entries=colliders.get(key(floor(x/20),floor(z/20)))
  if(entries)for(const obj of entries){
   const a=x-obj.x,b=z-obj.z,t=max(0,min(obj.w,a*obj.u+b*obj.v))
   if((a-t*obj.u)**2+(b-t*obj.v)**2<(r+obj.r)**2)return true
  }
  return false
 }
 return update
}
