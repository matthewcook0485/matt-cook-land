import {square} from './landmarks'
import {night} from './city'
import {vec3,uv,smoothstep} from 'three/tsl'
import * as T from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
type Pt=[number,number]
type Segment={name:string,a:Pt,b:Pt,width:number,mph:number,oneway:boolean}
type Lane={segment:number,start:Pt,end:Pt,points:Pt[]}
type Graph={segments:Segment[],lanes:Lane[],controls:[number,number,string][]}
const key=(p:Pt)=>p.map(x=>Math.round(x*10)).join('/')
const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const endpoints=(l:Lane)=>[l.points[0],l.points[l.points.length-1]]
function trafficMesh(){
 const parts:T.BufferGeometry[]=[]
 function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,round=false,taper=false){
  const g=round?new T.CylinderGeometry(h,h,w,12,1,false).toNonIndexed().rotateZ(Math.PI/2):(h>.16&&w>.7?new RoundedBoxGeometry(w,h,d,1,Math.min(.16,h*.35)):new T.BoxGeometry(w,h,d).toNonIndexed())
  if(taper){
   const pos=g.attributes.position
   for(let i=0;i<pos.count;i++){
    const amt=(pos.getY(i)+h*.5)/h
    pos.setXYZ(i,pos.getX(i)*(1-.15*amt),pos.getY(i),pos.getZ(i)*(1-.36*amt)-amt*.12)
   }
   g.computeVertexNormals()
  }
  g.translate(x,y,z)
  const attrs=new Float32Array(g.attributes.position.count*3)
  const c=new T.Color(color)
  for(let i=0;i<attrs.length;i+=3)c.toArray(attrs,i)
  g.setAttribute('color',new T.BufferAttribute(attrs,3));parts.push(g)
 }
 block(0,.56,0,1.86,.61,4.35,0xffffff)
 block(0,.31,0,1.84,.13,4.2,0x383c3e)
 block(0,.48,2.165,.92,.23,.08,0x121416)
 block(0,.55,-2.18,.4,.13,.04,0xfff6e3)
 block(0,1.045,-.18,1.74,.61,2.93,0x526c7e,false,true)
 block(0,1.35,-.3,1.51,.116,1.98,0xf8f8f8)
 for(const s of [-1,1]){
  block(.63*s,.59,-2.18,.52,.13,.05,0xff3117)
  block(.63*s,.59,2.18,.52,.13,.05,0xfff8de)
  block(s*.94,.96,.75,.21,.115,.18,0x555554)
  block(s*.85,1.003,-.24,.053,.48,.09,0x101317)
  block(s*.927,.73,-.64,.035,.049,.21,0xbebeb9)
  block(s*.935,.33,0,.025,.085,2.19,0x343739)
  block(s*.94,.796,0,.025,.026,2.65,0xc8c8c5)
  for(const z of [-1.4,1.4]){
   block(.87*s,.34,z,.251,.348,0,0x151617,true)
   block(.87*s,.34,z,.27,.226,0,0xc8c9ca,true)
 
 
  }
 }
 return new T.InstancedMesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}),36)
}
export async function life(scene:T.Scene,physics:Worker,height:(x:number,z:number)=>number|undefined){
 square(scene)
 const graph:Graph=await(await fetch('/city/road-graph.json')).json()
 const lanes=graph.lanes.filter(l=>graph.segments[l.segment].width>=7&&dist(l.start,l.end)>1)
 const starts=new Map<string,Lane[]>()
 for(const l of lanes){
  const k=key(l.start)
  if(!starts.has(k))starts.set(k,[])
  starts.get(k)!.push(l)
 }
 const controls=new Map(graph.controls.map(([x,z,c])=>[key([x,z]),c]))
 const post=new T.InstancedMesh(new T.CylinderGeometry(.07,.115,6.2,7),new T.MeshLambertMaterial({color:0x293337}),250)
 const light=new T.MeshBasicNodeMaterial()
 light.colorNode=vec3(1,.72,.39).mul(night.mul(4).add(.8))
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.28,8,6),light,250)
 const projected=new T.MeshBasicNodeMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 projected.colorNode=vec3(1,.56,.2)
 projected.opacityNode=smoothstep(.05,.5,uv().sub(.5).length()).oneMinus().mul(night).mul(.38)
 const pools=new T.InstancedMesh(new T.PlaneGeometry(11,11).rotateX(-Math.PI/2),projected,250)
 const fixtures=[post,bulbs,pools]
 for(const f of fixtures){f.count=0;scene.add(f)}
 const cars=trafficMesh(),obj=new T.Object3D()
 cars.frustumCulled=false;scene.add(cars)
 let seed=807
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const palette=[0xa23929,0x677078,0xeae4d2,0x315579,0x364345,0x94998b,0xb99859]
 const parked=trafficMesh()
 parked.count=0
 const bays=[[ -34,-34],[-34,-22],[-34,-18],[-34,-6],[-34,18],[-34,22],[-16,-30],[-16,-18],[-16,-10],[-16,2],[-16,6],[34,-30],[34,-14],[34,10],[34,22]]
 for(const [i,[x,z]] of bays.entries()){
  const ground=height(x,z)
  if(ground===undefined)continue
  obj.position.set(x,ground,z);obj.rotation.y=1.08+(i%3===0?Math.PI:0);obj.scale.set(1,.91+.08*(i%4),.96)
  obj.updateMatrix();parked.setMatrixAt(parked.count,obj.matrix)
  parked.setColorAt(parked.count++,new T.Color(palette[(i*3)%palette.length]))
 }
 parked.castShadow=true;scene.add(parked)
 obj.scale.setScalar(1)
 const pool=lanes.filter(l=>dist(l.start,l.end)>25)
 const fleet=Array.from({length:36},(_,i)=>{
  cars.setColorAt(i,new T.Color(palette[i%palette.length]))
  return {lane:pool[i%pool.length],t:0,wait:0,passed:false,x:Infinity,z:Infinity,velocity:0}
 })
 const map=document.querySelector<HTMLCanvasElement>('#map')!,ctx=map.getContext('2d')!
 const banner=document.querySelector<HTMLElement>('#road')!
 let neighborhood='',lastMap=0,nearby:Lane[]=[],lines:Segment[]=[],last:Pt=[Infinity,Infinity]
 const distanceTo=(s:Segment,[x,z]:Pt)=>{
  const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1]
  const t=T.MathUtils.clamp(((x-s.a[0])*dx+(z-s.a[1])*dz)/(dx*dx+dz*dz),0,1)
  return Math.hypot(s.a[0]+t*dx-x,s.a[1]+t*dz-z)
 }
 return (pos:T.Vector3,heading:number,dt:number,now:number,poses:Float32Array)=>{
  const origin:Pt=[pos.x,pos.z]
  if(dist(origin,last)>60){
   nearby=pool.filter(l=>dist(l.start,origin)<225)
   lines=graph.segments.filter(s=>distanceTo(s,origin)<295)
   for(const f of fixtures)f.count=0
   const placed:Pt[]=[]
   function lamp(x:number,z:number,park=false){
    const h=height(x,z)
    if(h===undefined||placed.length>=250||placed.some(p=>dist(p,[x,z])<10))return
    placed.push([x,z])
    const ys=park?[h+3.1,h+4.01,h+.13]:[h+3.1,h+6.17,h+.13]
    fixtures.forEach((f,i)=>{
     if(park&&!i)return
     f.setMatrixAt(f.count++,new T.Matrix4().makeTranslation(x,ys[i],z))
    })
   }
   for(const x of [-10,13])for(const z of [-32,-15,15,32])lamp(x,z,true)
   for(const s of lines){
    if(s.width<11)continue
    const length=dist(s.a,s.b),dx=(s.b[0]-s.a[0])/length,dz=(s.b[1]-s.a[1])/length
    for(let d=13;d<length-8;d+=42)for(const k of [-1,1]){
     const x=s.a[0]+dx*d+dz*k*7.42,z=s.a[1]+dz*d-dx*k*7.42
     if(lines.some(other=>other!==s&&other.width>=4&&distanceTo(other,[x,z])<other.width/2+.5))continue
     lamp(x,z)
    }
   }
   for(const f of fixtures){f.instanceMatrix.needsUpdate=true;f.computeBoundingSphere()}
   last=origin
  }
  if(now-lastMap>100){
   lastMap=now
   let closest=Infinity,road='Off road'
   ctx.fillStyle='#172429';ctx.fillRect(0,0,320,320);ctx.save();ctx.translate(160,160)
   ctx.strokeStyle='#98aaa9';ctx.lineCap='round'
   for(const s of lines){
    const d=distanceTo(s,origin)
    if(s.name&&d<closest&&d<30){closest=d;road=s.name}
    ctx.lineWidth=s.width*.77;ctx.beginPath();ctx.moveTo(s.a[0]-pos.x,s.a[1]-pos.z);ctx.lineTo(s.b[0]-pos.x,s.b[1]-pos.z);ctx.stroke()
   }
   ctx.fillStyle='#66845c';ctx.fillRect(-12-pos.x,-40-pos.z,27,76)
   ctx.fillStyle='#f6ce91'
   for(const v of fleet)if(Number.isFinite(v.x))ctx.fillRect(v.x-pos.x-2,v.z-pos.z-2,4,4)
   ctx.rotate(-heading);ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,18);ctx.lineTo(11,-10);ctx.lineTo(0,-6);ctx.lineTo(-11,-10);ctx.fill();ctx.restore()
   neighborhood=Math.hypot(...origin)<420?'Downtown Canton':pos.z< -600?'North Canton':pos.z>600?'South Canton':pos.x<0?'West Canton':'East Canton'
   banner.textContent=road+' · '+neighborhood
  }
  const active:number[]=[]
  for(const [i,[x,z]] of bays.entries()){const h=height(x,z);if(h!==undefined&&dist([x,z],origin)<30)active.push(i+100,x,h+.58,z,1.08)}
  let sound=[45,0]
  let shown=0
  const facingX=Math.sin(heading),facingZ=Math.cos(heading)
  for(const [i,v] of fleet.entries()){
   if(dist([v.x,v.z],origin)>260){
    for(let attempt=0;attempt<20&&nearby.length;attempt++){
     const l=nearby[Math.floor(rand()*nearby.length)],t=rand(),[a,b]=endpoints(l)
     const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
     if(dist([x,z],origin)<40||fleet.some(o=>Math.hypot(x-o.x,z-o.z)<9))continue
     Object.assign(v,{lane:l,x,z,t,passed:false,wait:0});break
    }
   }
   const [a,b]=endpoints(v.lane),len=dist(a,b),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
   const stop=controls.get(key(v.lane.end))
   let target=Math.min(16,graph.segments[v.lane.segment].mph*.447)
   const red=stop==='traffic_signals'&&(Math.floor(now/8500)%2===(Math.abs(dx)>.6?1:0))
   if((1-v.t)*len<7&&!v.passed&&(red||stop==='stop')){
    target=0
    if(!red&&(v.wait+=dt)>1.5)v.passed=true
   }
   if(fleet.some(u=>u!==v&&(u.x-v.x)*dx+(u.z-v.z)*dz>0&&Math.abs((u.z-v.z)*dx-(u.x-v.x)*dz)<1.9&&Math.hypot(u.x-v.x,u.z-v.z)<8))target=0
   const forward=(pos.x-v.x)*dx+(pos.z-v.z)*dz
   const lateral=Math.abs((pos.z-v.z)*dx-(pos.x-v.x)*dz)
   if(forward>0&&lateral<2.55)target=Math.min(target,Math.max(0,(forward-7)*.65))
   if(forward>0&&forward<8&&lateral<2.55)v.velocity=0
   v.velocity+=T.MathUtils.clamp(target-v.velocity,-8*dt,3*dt)
   v.t=Math.min(1,v.t+v.velocity*dt/len)
   v.x=a[0]+(b[0]-a[0])*v.t;v.z=a[1]+(b[1]-a[1])*v.t
   const h=height(v.x,v.z),yaw=Math.atan2(dx,dz)
   obj.position.set(v.x,h??-1000,v.z);obj.rotation.y=yaw
   for(let k=0;k<poses.length;k+=4)if(poses[k]===i)obj.position.set(poses[k+1],poses[k+2]-.6,poses[k+3])
   obj.updateMatrix()
   const inView=(v.x-pos.x)*facingX+(v.z-pos.z)*facingZ
   if(h!==undefined&&inView> -15&&dist(origin,[v.x,v.z])<155){
    cars.setMatrixAt(shown,obj.matrix);cars.setColorAt(shown++,new T.Color(palette[i%palette.length]))
   }
   const distance=dist([v.x,v.z],origin)
   if(distance<sound[0])sound=[distance,Math.max(-1,Math.min(1,((v.z-pos.z)*Math.sin(heading)-(v.x-pos.x)*Math.cos(heading))/Math.max(1,distance)))]
   if(h!==undefined&&distance<30)active.push(i,v.x,h+.6,v.z,yaw)
   if(v.t>=1){
    const opts=(starts.get(key(v.lane.end))??[]).filter(l=>l.segment!==v.lane.segment)
    if(!opts.length)v.x=Infinity
    else{v.lane=opts[Math.floor(rand()*opts.length)];v.t=0;v.passed=false;v.wait=0}
   }
  }
  cars.count=shown;cars.instanceColor!.needsUpdate=true;cars.instanceMatrix.needsUpdate=true
  physics.postMessage({traffic:active})
  return sound
 }
}
