// Park District sports grounds. Local east/north metres. See parks-city.md.
// Geometry is independent of terrain rasterization and survives worker tile swaps.
const {cos,sin,PI,hypot,ceil,floor,abs,max,min}=Math
export const parkPlaces=[
 {id:'PC1',name:'Wallace Ballfield',x:-949,z:-345,angle:-2.74,action:'Ring bell',response:'Wallace Park · West Walnut'},
 {id:'PC3',name:'Athletic Park East',x:500,z:1110,angle:-1.6,action:'Ring bell',response:'Athletic Park · Softball diamonds'}
]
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
function makeMaterials(B,scene,low){
 function texture(name,size,draw){
  const tex=new B.DynamicTexture(name,size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  const c=tex.getContext()
  draw(c)
  tex.update(true);tex.hasAlpha=true;tex.anisotropicFilteringLevel=low?1:4
  const m=new B.StandardMaterial(name,scene)
  m.diffuseTexture=tex;m.backFaceCulling=false;m.twoSidedLighting=true
  m.transparencyMode=B.Material.MATERIAL_ALPHATEST;m.alphaCutOff=.42
  m.maxSimultaneousLights=2;m.specularColor=new B.Color3(.028,.029,.028)
  return m
 }
 const mat=texture('Athletics · stone, clay, turf and signs',1024,c=>{
  // Each ballfield tile runs from -0.35 through +1.95 times its baseline.
  for(let k=0;k<2;k++){
   c.save();c.translate(512*k,512);c.scale(512/2.30,-512/2.30);c.translate(.35,.35)
   c.fillStyle=k?'#c79e71':'#d5b689'
   const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
   if(k){
    // Full diamond has cutouts along the base paths and a grass interior.
    c.beginPath();c.moveTo(-.098,1.0);c.lineTo(-.098,1.31)
    c.bezierCurveTo(.4,1.81,1.85,.92,1.40,-.104)
    c.lineTo(1,-.104);c.lineTo(1,1);c.fill()
    c.strokeStyle=c.fillStyle;c.lineWidth=.101;c.strokeRect(0,0,1,1)
    for(const [x,y,r] of [[1,0,.15],[0,1,.15],[1,1,.145],[0,0,.181],[.473,.473,.119]])circle(x,y,r)
   }else{
    c.beginPath();c.moveTo(-.22,.02);c.lineTo(-.22,.94)
    c.bezierCurveTo(-.22,1.58,1.16,1.66,1.48,.97)
    c.bezierCurveTo(1.68,.42,1.41,-.22,1,-.22)
    c.lineTo(.02,-.22);c.arcTo(-.22,-.22,-.22,.02,.24);c.fill()
   }
   c.strokeStyle='#f8f5e5';c.lineWidth=k?.005:.007
   for(const s of [-1,1]){
    c.save();c.rotate(-PI/4)
    c.strokeRect(s*.056-.029,-.042,.058,.091)
    c.restore()
   }
   if(!k){c.beginPath();c.arc(.478,.478,.135,0,2*PI);c.stroke()}
   c.restore()
  }
  c.fillStyle='#527c66';c.fillRect(0,512,512,512)
  c.save();c.translate(256,768);c.scale(512/15,512/35)
  c.fillStyle='#3677a5';c.fillRect(-5.485,-11.89,10.97,23.78)
  c.strokeStyle='#f2f4e9';c.lineWidth=.081
  c.strokeRect(-5.485,-11.89,10.97,23.78);c.strokeRect(-4.115,-11.89,8.23,23.78)
  c.strokeRect(-4.115,-6.40,8.23,12.8)
  c.beginPath();c.moveTo(0,-6.40);c.lineTo(0,6.40);c.stroke();c.restore()
  // Deterministic aggregate and rake marks. No third-party raster is shipped.
  const im=c.getImageData(0,0,1024,1024),a=im.data
  let state=71
  for(let j=0;j<1024;j++)for(let i=0;i<(j<512?1024:512);i++){
   const p=(j*1024+i)*4
   if(!a[p+3])continue
   state=(Math.imul(state,1664525)+1013904223)>>>0
   const noise=((state>>>24)-128)*(j<512?.142:.077)+(j%5===0?2:0)
   for(let k=0;k<3;k++)a[p+k]+=noise
  }
  c.putImageData(im,0,0)
  c.fillStyle='#54478e';c.fillRect(512,512,512,256)
  c.textAlign='center';c.fillStyle='#d4d1df'
  c.font='900 91px Arial,sans-serif';c.fillText('CANTON',768,646,425)
  c.font='900 47px Arial,sans-serif';c.fillText('PARK DISTRICT',768,700,428)
  c.font='900 84px Arial,sans-serif';c.fillText('257',767,894)
  // A separate atlas pocket for mown diamond grass.
  const lawn=c.createImageData(130,166)
  for(let j=0;j<166;j++)for(let i=0;i<130;i++){
   state=(Math.imul(state,1664525)+1013904223)>>>0
   const n=((state>>>24)-128)*.113+(floor((i+j*.37)/9)%2)*6+sin(.13*i)*3+sin(.12*j)*3
   const offset=(i+j*130)*4
   lawn.data[offset]=103+n;lawn.data[offset+1]=141+n;lawn.data[offset+2]=74+n;lawn.data[offset+3]=255
  }
  c.putImageData(lawn,515,771)
  c.fillStyle='#fff';c.fillRect(512,940,512,84)
 })
 const wire=texture('Park District · galvanized mesh',128,c=>{
  c.lineWidth=1.58;c.strokeStyle='#fafafa';c.beginPath()
  for(let i=-128;i<=256;i+=16){
   c.moveTo(i,0);c.lineTo(i-128,128);c.moveTo(i,0);c.lineTo(i+128,128)
  }
  c.stroke()
 })
 // A hard alpha test on subpixel wire creates a moiré and erases nets at
 // moderate distances. Blend the mip-filtered coverage in the nearby pass.
 wire.transparencyMode=B.Material.MATERIAL_ALPHABLEND
 wire.useAlphaFromDiffuseTexture=true
 return [mat,wire]
}

export function makeCityParks(scene,terrain,low){
 const B=BABYLON,g=terrain.ground,fast=!!scene.metadata?.fast
 const materials=makeMaterials(B,scene,low),stages=[],colliders=new Map()
 const blank=()=>({positions:[],indices:[],colors:[],uvs:[],normals:[]})
 const batches=[blank(),blank()]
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
 function strip(a,b,width,col,off){
  const [u,v]=axis(a,b),h=width*.5,s=(p,w)=>add(p,-v,u,w)
  decal(s(a,-h),s(b,-h),s(b,h),s(a,h),col,off)
 }
 // A single low-poly rectangular tube, optionally terrain-following.
 function bar(a,b,w,y,h,col,flat=false){
  const [u,v]=axis(a,b),level=g(...mix(a,b,.5))
  const corner=(p,r)=>[p[0]-v*r,flat?level+y:g(...p)+y,p[1]+u*r]
  const q=[corner(a,-w*.5),corner(b,-w*.5),corner(b,w*.5),corner(a,w*.5)]
  const t=q.map(([x,y,z])=>[x,y+h,z])
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face(q[i],q[j],t[j],t[i],col)
  }
  face(...t,col);if(y>.15)face(...q,col)
 }
 function pole(p,w,h,col,y=-.16){
  bar(add(p,1,0,-w*.5),add(p,1,0,w*.5),w,y,h-y,col,true)
 }
 function fence(pts,h,cap=steel,spacing=4,screen=false){
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],l=axis(a,b)[2],n=ceil(l/spacing)
   block(a,b)
   for(let k=0;k<n;k++){
    const p=mix(a,b,k/n),q=mix(a,b,(k+1)/n)
    pole(p,.075,h+.035,steel)
    if(screen){
     face(P(p,.08),P(q,.08),P(q,h-.07),P(p,h-.07),0x5b5395)
    }else face(P(p,.065),P(q,.065),P(q,h-.045),P(p,h-.045),coal,[0,0,l/n*1.45,h*1.25],1)
   }
   bar(a,b,.081,h-.07,.089,cap)
   if(h>=3.5||!low&&h>2.7)bar(a,b,.046,1.1,.055,alloy)
   if(i===pts.length-1)pole(b,.08,h+.035,steel)
  }
 }
 function finish(name,range=341){
  for(let i=0;i<2;i++){
   const b=batches[i]
   if(!b.indices.length)continue
   const mesh=new B.Mesh(name+(i?' · chain link':''),scene)
   const data=Object.assign(new B.VertexData(),b)
   B.VertexData.ComputeNormals(b.positions,b.indices,b.normals)
   data.applyToMesh(mesh)
   mesh.material=materials[i];mesh.isPickable=false;mesh.receiveShadows=true
   mesh.metadata={caster:false};mesh.freezeWorldMatrix()
   const s=mesh.getBoundingInfo().boundingSphere,r=s.radiusWorld
   stages.push({mesh,x:s.centerWorld.x,z:s.centerWorld.z,d:(r+(i?90:range)*(fast?.61:low?.82:1))**2,on:false})
   mesh.setEnabled(false)
   batches[i]=blank()
  }
 }
 // Local X crosses each stand. Depth runs away from the playing surface.
 function stand(a,b,rows,shade=false){
  const [u,v,l]=axis(a,b),base=g(...mix(a,b,.5))
  const Q=(x,z)=>add(add(a,u,v,x),-v,u,z)
  function rail(x,z,end,w,y,h,col){
   const A=Q(x,z),B=Q(end,z)
   bar(A,B,w,base-g(...mix(A,B,.5))+y,h,col,true)
  }
  const shadeColor=0x536041
  strip(Q(-.2,.42*rows),Q(l+.2,.42*rows),shade?3.12:.83*rows+.44,shadeColor,.055)
  for(let j=0;j<rows;j++){
   const z=.25+.68*j,y=.46+.337*j
   rail(0,z,l,.335,y,.086,0xd1d1c7)
   if(!low||j)rail(0,z-.31,l,.243,y-.322,.076,steel)
   for(let i=0;i<=3;i++){
    const s=.22+(l-.44)*i/3,d=Q(s,z)
    pole(d,.094,base-g(...d)+y,steel,-.4)
   }
  }
  block(Q(0,.32*rows),Q(l,.32*rows),rows*.327+.15)
  if(rows>=3){
   const z=.68*rows-.12
   for(let i=0;i<=3;i++)pole(Q(l*i/3,z),.06,rows*.337+.86,steel)
   for(const y of [.34,.84])rail(0,z,l,.046,rows*.337+y,.047,alloy)
  }
  if(shade){
   // Open-sided roof with steel uprights, exposed fascia, wire end panels.
   const Y=2.36
   for(const x of [0,l]){
    for(const z of [-.92,1.22]){
     const p=Q(x,z)
     pole(p,.114,base-g(...p)+Y,teal,-.3)
     block(p,p,.1)
    }
    const a=Q(x,-.92),b=Q(x,1.22)
    face(P(a,.05),P(b,.05),P(b,2.14),P(a,2.14),steel,[0,0,3,2.88],1)
    block(a,b)
   }
   rail(-.46,.15,l+.46,3.10,Y-.12,.17,teal)
   rail(-.46,.15,l+.46,3.15,Y+.045,.063,0x49807b)
   rail(0,1.22,l,.05,1.01,.11,alloy)
   fence([Q(0,1.22),Q(l,1.22)],2.16,teal,4.5)
  }
 }
 function light(p,target,h,count){
  const [dx,dz]=axis(p,target),offset=(v,d=0)=>add(add(p,dz,-dx,v),dx,dz,d)
  pole(p,.25,h,steel);pole(p,.43,.66,0x908e87)
  block(p,p,.24)
  for(let j=0;j<(count>5?2:1);j++){
   const n=count>5?count/2:count,y=h-.62*j
   bar(offset(-n*.294),offset(n*.294),.105,y-.05,.14,steel,true)
   for(let i=0;i<n;i++){
    const v=(i-(n-1)*.5)*.575
    bar(offset(v-.214,.16),offset(v+.214,.16),.44,y-.215,.418,coal,true)
    bar(offset(v-.19,.393),offset(v+.19,.393),.041,y-.212,.347,0xe4dfc6,true)
   }
  }
 }
 function diamond(x,z,a,d,length,kind){
  const full=kind==='baseball',practice=kind==='practice',u=cos(a),v=sin(a)
  const f=(i,j)=>[x+u*i-v*j,z+v*i+u*j],A=-.35*d,D=1.95*d,t=full?.5:0
  decal(f(A,A),f(D,A),f(D,D),f(A,D),white,.042,[t,.5,t+.5,1])
  for(let s=0;s<2;s++){
   const from=f(0,0),r=Array.isArray(length)?length[s]:length,to=s?f(r,0):f(0,r)
   strip(from,to,full?.113:.094,0xf3eedb,.060)
   if(!practice){
    pole(to,.123,full?8.4:5.85,butter);block(to,to,.1)
   }
  }
  for(const [i,j] of [[0,0],[d,0],[d,d],[0,d]]){
   bar(f(i-.205,j),f(i+.205,j),.41,.065,i||j?.09:.018,0xf3eee1,true)
  }
  const k=d*.474
  bar(f(k-.224,k+.224),f(k+.224,k-.224),.141,.062,.03,white,true)
  const R=full?16.9:practice?4.5:6.46,K=R-(full?13.7:practice?3.28:4.52),h=full?6.65:practice?3.1:4.76
  const pts=[f(-R,full?28:10),f(-R,-K),f(-K,-R),f(full?28:10,-R)]
  fence(pts,h,alloy,3.91)
  if(!low){
   for(let i=1;i<4;i++){
    const from=pts[i-1],to=pts[i],n=ceil(axis(from,to)[2]/3.91)
    for(let j=1;j<=n;j++){
     const b=mix(from,to,j/n),a=mix(from,to,(j-1)/n)
     const w=axis(a,b),B=add(b,-w[1],w[0],.97),A=add(a,-w[1],w[0],.97)
     face(P(a,h),P(b,h),P(B,h+.74),P(A,h+.74),coal,[0,0,5.28,1.67],1)
     bar(A,B,.05,h+.71,.06,steel)
     for(const [p,q] of j===1?[[a,A],[b,B]]:[[b,B]]){
      face(P(p,h-.053),P(q,h+.683),P(q,h+.78),P(p,h+.043),steel)
     }
    }
   }
  }
 }
 function boundary(pts,wind=false){
  fence(pts,2.02,butter,4.55,wind)
  if(wind){
   const [a,b]=[pts[3],pts[4]], [u,v,l]=axis(a,b),p=mix(a,b,.5)
   // Windscreen faces home plate on the north side of the southern fence.
   const vtx=(w,h)=>P(add(add(p,-v,u,.16),u,v,w),h)
   face(vtx(3.5,.22),vtx(-3.5,.22),vtx(-3.5,1.88),vtx(3.5,1.88),white,[.502,.252,.998,.498])
   face(vtx(-5.9,1.32),vtx(-6.8,1.32),vtx(-6.8,1.89),vtx(-5.9,1.89),white,[.653,.103,.843,.240])
  }
 }
 const pitch=i=>terrain.covers[i][1][0]
 // OSM boundary rings provide independent checks on the traced clay and fence.
 // Triangulate all six lawns, including the concave west softball perimeter.
 function lawn(i){
  const ring=pitch(i).slice(0,-1),m=batches[0]
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
  const x=min(...xs),z=min(...zs),w=max(...xs)-x,d=max(...zs)-z
  const avg=v=>v.reduce((a,b)=>a+b,0)/v.length
  const ix=ring.flatMap((_,i)=>[ring.length,i,(i+1)%ring.length])
  ring.push([avg(xs),avg(zs)])
  const points=ring.map(([X,Z])=>[X,Z,.507+.118*(X-x)/w,.09+.153*(Z-z)/d])
  for(let j=0;j<ix.length;j+=3){
   let p=[[points[ix[j]],points[ix[j+1]],points[ix[j+2]]]]
   for(const f of [v=>v[0],v=>v[1],v=>v[0]-v[1]])p=split(p,f)
   for(const r of p){
    const n=m.positions.length/3
    for(const v of r)vertex(m,P(v,.021),white,v[2],v[3])
    for(let k=2;k<r.length;k++)m.indices.push(n,n+k-1,n+k)
   }
  }
 }
 // N First Avenue. Main ballfield has an open grass diamond and clay cutouts.
 lawn(101)
 diamond(168,1060,.008,27.43,[105,103],'baseball')
 boundary([[150,1160],...pitch(101).slice(4,11).reverse(),[271,1050]])
 stand([144.2,1079],[144.2,1087.4],5)
 stand([185.6,1041.2],[174.1,1041.2],4)
 stand([149.7,1089.2],[149.7,1101.4],1,true)
 stand([213,1040.9],[201,1040.9],1,true)
 for(const p of [[143,1110],[180,1169],[234,1164],[274,1086],[223,1043],[173,1040]])light(p,[205,1104],19.7,10)
 finish('Athletic Park · First Avenue')
 // Distinct field orientations and asymmetric foul-line lengths follow NAIP.
 lawn(127)
 diamond(330,1160,.036+PI,19.8,[68,78],'softball')
 boundary([[252,1160],...pitch(127).slice(2,8)])
 stand([312,1168],[321,1168],1,true)
 stand([339.5,1150],[339.5,1141],3)
 for(const p of [[265,1158],[335,1125],[286,1097]])light(p,[307,1134],15,4)
 finish('Athletic Park · west softball')
 lawn(128)
 diamond(388.5,1137.5,-2.414,19.81,[72,76],'softball')
 boundary([[328,1090],[337,1082],[349,1072],[363,1066],[380,1061],[396,1060],[411,1063],[426,1070],[441,1082]],true)
 stand([394.6,1140.7],[401.3,1133.5],1,true)
 stand([383.5,1141.7],[376.4,1135.2],1,true)
 stand([404.2,1130.6],[409,1125.1],4)
 stand([373.8,1132.8],[368,1127.6],4)
 for(const p of [[360,1123],[420,1110],[340,1075],[435,1071]])light(p,[387,1104],15.1,4)
 finish('Athletic Park · south softball')
 lawn(129)
 diamond(486,1156,PI+.017,20.0,[80,76],'softball')
 boundary(pitch(129).slice(1,9))
 stand([473,1161.4],[483,1161.43],1,true)
 stand([495,1152.65],[495.1,1143],1,true)
 stand([463,1163],[471,1163],3)
 stand([496,1137],[496,1128],4)
 for(const p of [[497,1119],[453,1164],[426,1096]])light(p,[457,1123],15.4,4)
 finish('Athletic Park · Fourth Avenue')
 lawn(130)
 diamond(345.7,1061.3,-1.789,18.3,39,'practice')
 stand([341.8,1063.3],[338.9,1056],1)
 stand([351.6,1066],[358.1,1064.2],1)
 boundary([[331,1022],[337,1015],[349,1011],[362,1009],[376,1010],[390,1014],[401,1023],[406,1033],[408,1045]])
 finish('Athletic Park · youth diamond',261)
 // Big Creek · public diamond south of North Park Drive.
 lawn(111)
 diamond(-661,1709,.038,18.29,46,'practice')
 stand([-668,1715],[-668,1723],1)
 stand([-646,1704.5],[-653,1704.5],1)
 stand([-663.7,1700.8],[-669.2,1705.1],3)
 finish('Big Creek · practice field',267)
 // Big Creek · four blue courts. The green apron and fence share the measured
 // axis of the block. There are two unblocked entries off the south parking end.
 const court=(x,z)=>[-607.17+.99990*x-.0140*z,1821+.0140*x+.99990*z]
 decal(court(-33,-17.88),court(33,-17.88),court(33,17.88),court(-33,17.88),0x527c66,.031)
 for(const x of [-22.5,-7.5,7.5,22.5]){
  decal(court(x-7.5,-17.5),court(x+7.5,-17.5),court(x+7.5,17.5),court(x-7.5,17.5),white,.055,[.002,.002,.498,.498])
  const left=court(x-6.37,0),right=court(x+6.37,0),center=mix(left,right,.5)
  for(const p of [left,right]){
   pole(p,.09,1.12,coal)
   face(P(p,.08),P(center,.08),P(center,.877),P(p,1.03),coal,[0,0,12,2.33],1)
   const a=P(p,1.076),b=P(center,.914)
   face(a,b,P(center,.86),P(p,1.02),0xfff7dc)
  }
  block(left,right,.061)
 }
 // The photographed third tennis court has two sets of pale green pickleball
 // lines. Pole-mounted rectangular luminaires sit along the two divider aisles.
 for(const z of [-8.5,8.5]){
  const mark=(x1,z1,x2,z2)=>strip(court(7.5+x1,z+z1),court(7.5+x2,z+z2),.071,0xb5dabe,.073)
  for(const x of [-3.048,3.048])mark(x,-6.706,x,6.706)
  for(const w of [-6.706,-2.134,2.134,6.706])mark(-3.048,w,3.048,w)
  mark(0,-6.706,0,-2.134);mark(0,2.134,0,6.706)
 }
 for(const x of [-15,15])for(const z of [-9.1,9.1]){
  const p=court(x,z)
  pole(p,.134,8.29,coal);pole(p,.262,.61,steel);block(p,p,.15)
  bar(court(x-1.04,z),court(x+1.04,z),.08,8.16,.088,coal,true)
  for(const s of [-1,1]){
   const a=court(x+s*.71,z),b=court(x+s*1.33,z)
   bar(a,b,.45,8.07,.193,coal,true)
   bar(a,b,.39,8.04,.036,0xecebd6,true)
  }
 }
 fence([court(-24,-17.9),court(33,-17.9),court(33,17.9),court(-33,17.9),court(-33,3.05)],3.12,coal,3.8)
 fence([court(-33,.86),court(-33,-17.9),court(-26,-17.9)],3.12,coal,3.8)
 strip([-650,1793],[-650.4,1836],20.1,0xaea99c,.03)
 strip([-646,1823],[-640.6,1823],2,0xb8b19f,.045)
 for(let i=0;i<13;i++){
  const z=1799+i*2.93
  strip([-659.7,z],[-654.9,z],.101,0xe1d9c6,.054)
 }
 finish('Big Creek · racquet courts')
 // Wallace Park. The lighted half-mile trail turns south around the playground,
 // follows Avenue D, then returns along the wooded western edge.
 diamond(-960.5,-376.25,-1.58,16.05,33,'practice')
 stand([-960,-370.2],[-954.8,-370.2],1)
 stand([-966.5,-389],[-966.5,-381],1)
 stand([-968.1,-374.3],[-962.7,-369.9],3)
 const loop=[[-968,-366],[-962,-364],[-933,-364],[-906,-364],[-884,-368],[-874,-378],[-873,-395],
  [-879,-422],[-880,-452],[-879,-479],[-874,-498],[-862,-515],[-860,-529],[-861,-550],[-861,-586],
  [-852,-601],[-844,-612],[-843,-628],[-848,-650],[-863,-673],[-875,-685],[-889,-689],[-899,-685],
  [-911,-663],[-918,-639],[-920,-603],[-931,-558],[-937,-531],[-933,-510],[-931,-503],[-948,-486],
  [-960,-460],[-970,-437],[-972,-414],[-973,-385],[-971,-371],[-968,-366]]
 let remaining=11
 function link(points,width,lit=false){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],[u,v,l]=axis(a,b)
   const m=add(a,u,v,-.16),n=add(b,u,v,.13)
   strip(m,n,width+.27,0x716e5a,.029)
   strip(m,n,width,0x72747a,.041+(i%2)*.0025)
   if(!lit)continue
   while(remaining<l){
    const p=add(add(a,u,v,remaining),-v,u,1.96)
    pole(p,.146,4.3,coal);pole(p,.29,.5,steel)
    pole(p,.38,4.68,0xe9e2cc,4.25);pole(p,.452,4.79,coal,4.68)
    block(p,p,.12)
    remaining+=36.4
   }
   remaining-=l
  }
 }
 link(loop,2.56,true)
 link([loop[29],[-915,-511],[-899,-519],[-879,-518],[-866,-509],loop[10]],2.28)
 link([loop[9],[-863,-481],[-860,-449]],1.96)
 link([loop[13],[-850,-540]],2.19)
 link([[-879,-464],[-870,-464],[-862,-459],[-861,-447]],1.83)
 finish('Wallace Park · loop and youth field')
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
