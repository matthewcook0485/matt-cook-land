// P12, Canton Lake. Sonar buoy and moorings are scenery on the water side
// of the traced bank. They do not alter the shoreline or physics.
const B=BABYLON, {sin,cos,PI}=Math
export function lakeshore(scene,terrain,low){
  const x=4104.5,z=2039,y=terrain.ground(x,z),tau=2*PI
  const batch=new B.TransformNode('Canton Lake • landing',scene)
  batch.position.set(x,y,z)
  let seed=76592
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const surface=new B.StandardMaterial('Shore • cedar, brass, painted steel',scene)
  surface.specularColor=new B.Color3(.1,.1,.1)
  surface.backFaceCulling=false
  const light=new B.StandardMaterial('Sonar beacon',scene)
  light.disableLighting=true
  light.emissiveColor=new B.Color3(1,.45,.15)
  const shine=new B.StandardMaterial('Crest light',scene)
  shine.disableLighting=true; shine.emissiveColor=new B.Color3(.86,.98,1)
  shine.alpha=.64;shine.backFaceCulling=false
  const attach=(mesh,mat,parent=batch)=>{
    mesh.parent=parent;mesh.material=mat;mesh.isPickable=false;mesh.layerMask=1
    return mesh
  }
  let p=[],f=[],c=[]
  function point(a,b,d,col,v){
    p.push(a,b,d)
    c.push((col>>16)*v/255,((col>>8)&255)*v/255,(col&255)*v/255,1)
  }
  // A pair of radii forms a tapered ring. Use independent bands for hard edges.
  function band(u,v,h,H,r,R,col,n=12){
    const first=p.length/3
    for(let i=0;i<n;i++){
      const a=tau*i/n, j=first+i*2,k=first+((i+1)%n)*2
      point(u+r*cos(a),h,v+r*sin(a),col,.75)
      point(u+R*cos(a),H,v+R*sin(a),col,1)
      f.push(j,k,k+1,j,k+1,j+1)
    }
  }
  function commit(name){
    const data=new B.VertexData(),m=attach(new B.Mesh(name,scene),surface)
    data.positions=p;data.colors=c;data.indices=f;data.normals=[]
    B.VertexData.ComputeNormals(p,f,data.normals)
    data.applyToMesh(m);p=[];f=[];c=[]
    return m
  }
  const red=0xf6481e,white=0xffefd2,steel=0x253b42,brass=0xf6ad36
  for(const [a,b,r,R,col] of [
    [-.3,.09,.72,.99,steel],[.08,.17,1.01,1.01,brass],
    [.16,.41,.99,.77,red],[.41,.45,.77,.42,white],
    [.45,.82,.42,.36,red],[.82,1.17,.36,.29,white],
    [1.17,1.55,.29,.23,red],[1.55,1.64,.32,.32,steel],
    [1.64,1.68,.32,.12,brass],[1.68,2.06,.11,.11,steel],
    [2.06,2.19,.28,.28,steel],[2.19,2.2,.28,.19,brass],
    [2.61,2.72,.29,.16,steel],[2.72,2.76,.16,0,brass]
  ])band(0,0,a,b,r,R,col,16)
  const buoy=commit('Canton • sonar buoy')
  const beacon=attach(B.MeshBuilder.CreateCylinder('Amber flasher',
    {diameter:.46,height:.44,tessellation:12},scene),light,buoy)
  beacon.position.y=2.4
  // Trace the local water edge. Keep the center open for the player’s view.
  const bank=[[4055.75,2042.99],[4061.85,2043.59],[4080.13,2041.19],[4092.32,2036.32],
    [4095.98,2030.84],[4108.18,2020.49],[4122.81,2016.85],[4129.52,2017.47],[4140.49,2010.77]]
  for(let i=1;i<bank.length;i++){
    const [a,b]=bank[i-1],[A,D]=bank[i]
    for(let s=0;s<1;s+=(low?1.4:.72)/Math.hypot(A-a,D-b)){
      const X=a+(A-a)*s,Z=b+(D-b)*s+.42+rand()*1.25
      if((X>4096&&X<4109)||terrain.surface(X,Z)!=='water'||rand()<.18)continue
      const h=terrain.ground(X,Z)-y
      for(let j=0;j<12;j++){
        const u=X-x+rand()*.61,v=Z-z+rand()*.61,t=rand()*tau
        const k=p.length/3,col=j%2?0x799743:0xb7b64f
        point(u-.06,h-.08,v,col,.5);point(u+.06,h-.08,v+.05,col,.5)
        point(u+cos(t)*.44,h+rand()*.79+.34,v+sin(t)*.44,col,1.24)
        f.push(k,k+1,k+2)
      }
      if(rand()>.33){
        band(X-x,Z-z,h-.08,h+1.05,.024,.018,0x879343,4)
        band(X-x,Z-z,h+1.02,h+1.29,.047,.035,0x875033,5)
      }
    }
  }
  for(const [X,Z] of [[4096,2032],[4094,2036.7],[4112,2021.4],[4116,2020.8]]){
    const u=X-x,v=Z-z,h=terrain.ground(X,Z)-y
    band(u,v,h-.22,h+1.1,.17,.15,0x91583c)
    band(u,v,h+.06,h+.21,.19,.18,steel)
    band(u,v,h+.85,h+.96,.17,.17,white)
    band(u,v,h+1.08,h+1.14,.181,.18,steel)
    band(u,v,h+1.14,h+1.2,.18,0,brass)
  }
  commit('Cattails • mooring piles')
  const rings=Array.from({length:3},(_,i)=>{
    const mat=new B.StandardMaterial('Echo '+i,scene)
    mat.disableLighting=true;mat.emissiveColor=new B.Color3(.35,1,1)
    const m=attach(B.MeshBuilder.CreateTorus('Sonar echo',
      {diameter:2,thickness:.058,tessellation:low?26:44},scene),mat)
    m.position.y=.085;m.setEnabled(false);return m
  })
  const waves=[]
  for(let i=0;i<(low?205:420);i++){
    const u=(rand()-.5)*110,v=rand()*77-11
    if(terrain.surface(x+u,z+v)!=='water'||Math.abs(terrain.ground(x+u,z+v)-y)>.02)continue
    waves.push([u,v,.32+rand()*1.4,rand()*tau,1.2+rand()*.5])
  }
  const data=new B.VertexData(),glints=attach(new B.Mesh('Wind • water glints',scene),shine)
  const positions=new Float32Array(waves.length*12)
  data.positions=positions;data.indices=[]
  waves.forEach((_,i)=>{const n=i*4;data.indices.push(n,n+1,n+2,n,n+2,n+3)})
  function shimmer(time){
    for(let i=0;i<waves.length;i++){
      const [u,v,l,a,b]=waves[i],j=i*12,phase=time*b+a,
        r=l*(1+sin(phase))*.55,w=v+.3*cos(phase),h=.056+.015*cos(phase*1.8)
      positions[j]=u-r;positions[j+1]=h;positions[j+2]=w
      positions[j+3]=u-.2*r;positions[j+4]=h;positions[j+5]=w+.086
      positions[j+6]=u+r;positions[j+7]=h;positions[j+8]=w+.12
      positions[j+9]=u+.19*r;positions[j+10]=h;positions[j+11]=w-.068
    }
  }
  shimmer(0);data.applyToMesh(glints,true)
  batch.setEnabled(false)
  return function update(time,pulseSeconds=101){
    const eye=scene.activeCamera?.position
    const near=eye && (eye.x-x)**2+(eye.z-z)**2<300*300
    if(!near){if(batch.isEnabled())batch.setEnabled(false);return}
    if(!batch.isEnabled())batch.setEnabled(true)
    buoy.position.y=.076*sin(time*2.2)
    buoy.rotation.z=.069*cos(time*1.6);buoy.rotation.x=.05*sin(time*1.93)
    const pulsing=pulseSeconds>=0&&pulseSeconds<5
    const flash=pulsing?Math.max(0,cos(pulseSeconds*9))**3:.12+.12*sin(time*2)
    light.emissiveColor.set(1-.8*flash,.43+.57*flash,.08+.92*flash)
    beacon.scaling.setAll(1+flash*1.35)
    rings.forEach((r,i)=>{
      const age=pulseSeconds-.66*i
      const visible=age>=0&&age<3.3
      if(r.isEnabled()!==visible)r.setEnabled(visible)
      if(!visible)return
      r.scaling.x=r.scaling.z=1+age*2.26
      r.material.alpha=.92*(1-(age/3.3)**2)
    })
    shimmer(time);glints.updateVerticesData(B.VertexBuffer.PositionKind,positions)
  }
}

