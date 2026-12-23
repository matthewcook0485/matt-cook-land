import R from '@dimforge/rapier3d-simd'
const dt=1/60,world=new R.World({x:0,y:-9.81,z:0})
world.timestep=dt
const ground=new Map<string,R.RigidBody>()
const chassis=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-25,1.5,-28).setLinearDamping(.19).setAngularDamping(2).setCcdEnabled(true))
world.createCollider(R.ColliderDesc.cuboid(.91,.33,2.07).setTranslation(0,.03,0).setMass(1320).setFriction(.3),chassis)
const car=world.createVehicleController(chassis)
car.indexUpAxis=1
car.setIndexForwardAxis=2
for(let i=0;i<4;i++){
 car.addWheel({x:i%2?.8:-.8,y:0,z:i<2?1.35:-1.35},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.48,.35)
 car.setWheelSuspensionStiffness(i,34)
 car.setWheelSuspensionCompression(i,4.4)
 car.setWheelSuspensionRelaxation(i,5.4)
 car.setWheelMaxSuspensionTravel(i,.28)
 car.setWheelFrictionSlip(i,2.4)
}
function add(id:string,buf:ArrayBuffer){
 if(ground.has(id))return
 const data=new DataView(buf)
 const x=data.getInt32(4,true)*160,z=data.getInt32(8,true)*160,n=data.getUint32(12,true),count=data.getUint32(16,true)
 const body=world.createRigidBody(R.RigidBodyDesc.fixed())
 ground.set(id,body)
 const grid=new Float32Array(buf,20,n*n),heights=new Float32Array(grid.length)
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)heights[i*n+j]=grid[j*n+i]
 world.createCollider(R.ColliderDesc.heightfield(n-1,n-1,heights,{x:160,y:1,z:160}).setTranslation(x+80,0,z+80),body)
 let off=20+4*n*n
 for(let i=0;i<count;i++){
  const lo=data.getFloat32(off,true),hi=data.getFloat32(off+4,true),size=data.getUint32(off+8,true)
  off+=12
  const pts:number[]=[]
  for(let j=0;j<size;j++){
   const a=data.getFloat32(off,true),b=data.getFloat32(off+4,true)
   off+=8;pts.push(a,lo,b,a,hi,b)
  }
  const hull=R.ColliderDesc.convexHull(new Float32Array(pts))
  if(hull)world.createCollider(hull,body)
 }
}
let gas=0,steer=0,drift=false,angle=0,ready=false
function reset(){
 chassis.setTranslation({x:-25,y:1.5,z:-28},true)
 chassis.setLinvel({x:0,y:0,z:0},true)
 chassis.setAngvel({x:0,y:0,z:0},true)
 chassis.setRotation({x:0,y:0,z:0,w:1},true)
}
const others=new Map<number,R.RigidBody>()
function traffic(values:number[]){
 const keep=new Set<number>()
 const player=chassis.translation()
 for(let k=0;k<values.length;k+=5){
  const [id,x,y,z,yaw]=values.slice(k,k+5)
  if(id<100&&!others.has(id)&&Math.hypot(player.x-x,player.z-z)<5)continue
  keep.add(id)
  let body=others.get(id)
  const q={x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}
  if(!body){
   body=world.createRigidBody((id<100?R.RigidBodyDesc.dynamic().setGravityScale(0).lockRotations():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(x,y,z).setRotation(q))
   world.createCollider(R.ColliderDesc.cuboid(.93,.48,2.13).setMass(1290),body)
   others.set(id,body)
  }
  const pos=body.translation(),dx=x-pos.x,dz=z-pos.z
  const f=Math.min(1,.27/(Math.hypot(dx,dz)||1))
  const closing=dx*(player.x-pos.x)+dz*(player.z-pos.z)>0
  if(id<100){
   const block=closing&&Math.hypot(player.x-pos.x,player.z-pos.z)<5.5
   const velocity=body.linvel()
   const blend=block?0:f/dt
   body.setLinvel({x:.85*velocity.x+.15*dx*blend,z:.85*velocity.z+.15*dz*blend,y:Math.min(2,Math.max(-2,(y-pos.y)*6))},true)
   body.setRotation(q,true)
   continue
  }
  body.setNextKinematicTranslation({x:pos.x+f*dx,y,z:pos.z+f*dz})
  body.setNextKinematicRotation(q)
 }
 for(const [id,body] of others)if(!keep.has(id)){world.removeRigidBody(body);others.delete(id)}
}
let targets:number[]=[]
onmessage=({data:d})=>{
 if(d.traffic)targets=d.traffic
 if(d.add)add(d.add,d.buf)
 if(d.remove&&ground.has(d.remove)){world.removeRigidBody(ground.get(d.remove)!);ground.delete(d.remove)}
 if(d.input)[gas,steer,drift]=d.input
 if(d.reset)reset()
 if(d.ready){world.step();ready=true}
}
let prev=performance.now(),acc=0
function step(){
 const p=chassis.translation()
 if(!ground.has(Math.floor(p.x/160)+'_'+Math.floor(p.z/160))||p.y< -25){reset();return}
 traffic(targets)
 const speed=car.currentVehicleSpeed()
 angle+=(steer*.52/(1+Math.abs(speed)*.075)-angle)*.13
 const braking=gas*speed<-.6
 for(let i=0;i<4;i++){
  car.setWheelSteering(i,i<2?angle:0)
  car.setWheelEngineForce(i,braking?0:gas*(gas<0?1050:2250))
  car.setWheelBrake(i,drift&&i>=2?42:braking?32:gas===0?(Math.abs(speed)<1?12:1.8):0)
  car.setWheelSideFrictionStiffness(i,drift&&i>=2?.17:1)
 }
 car.updateVehicle(dt)
 world.step()
 const t=chassis.translation(),q=chassis.rotation()
 const a=new Float32Array([t.x,t.y,t.z,q.x,q.y,q.z,q.w,speed,angle,car.wheelRotation(0)??0,+braking,ground.size,...[0,1,2,3].map(i=>+(car.wheelIsInContact(i)??false)),...Array.from(others).flatMap(([id,b])=>{const p=b.translation();return id<100?[id,p.x,p.y,p.z]:[]})])
 self.postMessage(a,{transfer:[a.buffer]})
}
setInterval(()=>{
 const now=performance.now()
 if(ready)acc+=Math.min(.1,(now-prev)/1000)
 prev=now
 while(acc>=dt){step();acc-=dt}
},8)
