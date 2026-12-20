import {chestnutPlaces} from './landmark-pass.js'
import {locustPlaces} from "./locust.js"
import {southPlaces} from "./south-corridor.js"
import {lakePlaces} from './lakefront.js'
import {northPlaces} from './north-corridor.js'
import {eastPlaces} from './east-corridor.js'
import {mainPlaces} from './mainstreet.js'
import {additionalPlaces} from './districts.js'
import {furniture} from './furniture.js'
const B=BABYLON,C=B.Color3,MB=B.MeshBuilder
// Play points offset from the source label points to keep the approaches on land.
export const places=[
 ['P01','Jones Park',1.66,-18.3,'Ring clock','Millennium clock · Jones Park'],
 ['P02','Majestic Theatre',-36.5,34.7,'Ring show bell','The Majestic · Show bell'],
 ['P20','Opera House Plaza',37.5,10.5,'Ring stage bell','Opera House Plaza · East Side Square'],
 ['P03','Canton City Hall',-25.85,-45.2,'Chime','City Hall · 2 N Main'],
 ['P04','Canton Harvester Inn',-55.15,183.4,'Chime','Canton Harvester Inn · N Main'],
 ['P19','McCall Park',933,331,'Call birds','McCall Park · Birdsong'],
 ['P05','Historic Depot',507,7,'Sound whistle','Historic Depot · Whistle'],
 ['P09','Big Creek Park',-830,1822,'Call birds','Big Creek · Birdsong'],
 ['P08','Wallace Park',-835,-610,'Call birds','Wallace Park · Birdsong'],
 ['P12','Canton Lake',4100,2016,'Pulse buoy','Canton Lake · Sonar pulse'],
 ['P14','Anderson Park',845,-385,'Ring bell','Anderson Park · Bells'],
 ['P11','Ingersoll Airport',-3678,1254,'Light beacon','Ingersoll · Beacon on'],
 ['P17','Prairie Park',2900,823,'Ring bell','Prairie Park · Bells'],
 ['P18','Dean Park',-249,725,'Ring bell','Dean Park · Bells'],
 ['P13','Canton Youth Acres',4945,1830,'Ring bell','Youth Acres · Bells']
].map(([id,name,x,z,action,response])=>({id,name,x,z,action,response}))
places.push(...additionalPlaces,...mainPlaces,...northPlaces,...eastPlaces,...lakePlaces,...southPlaces,...locustPlaces,...chestnutPlaces)
for(const [i,p] of places.entries()){
  const angles={P01:.065,P02:-Math.PI/2,P03:-Math.PI/2,P04:Math.PI,P20:Math.PI/2,P05:-Math.PI/2,P12:.24,P11:1.3}
  p.angle??=angles[p.id]??0
}
export function makeStreets(scene,terrain,graph,houses,low){
 const y=terrain.ground,fixtures=furniture(scene,terrain,graph,houses,low)
 const mat=(name,color,glow=0)=>{
   const m=new B.StandardMaterial(name,scene);m.diffuseColor=C.FromHexString(color);m.emissiveColor=m.diffuseColor.scale(glow)
   m.specularColor=new C(.07,.07,.07);return m
 }
 const gold=mat('Guidance','#ffbd32',.8),post=mat('Enamel','#153744'),bronze=mat('Brass','#bf7731')
 const shadow=mat('Contact','#111622');shadow.alpha=.67;shadow.disableLighting=true
 const tex=new B.DynamicTexture('Soft edge',128,scene,false),ctx=tex.getContext()
 const g=ctx.createRadialGradient(64,64,3,64,64,63)
 g.addColorStop(0,'#12141eff');g.addColorStop(.55,'#12141e99');g.addColorStop(1,'#12141e00')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);tex.update();tex.hasAlpha=true
 shadow.opacityTexture=tex
 const blobs=[MB.CreateGround('Boot shadow',{width:1.08,height:.84},scene),MB.CreateGround('Chassis shadow',{width:3.6,height:6.5},scene)]
 blobs.forEach(m=>m.material=shadow)
 function shade(x,z,cx,cz,yaw,drive){
   blobs[0].setEnabled(!drive);blobs[0].position.set(x+.04,y(x,z)+.073,z+.04)
   blobs[1].position.set(cx,y(cx,cz)+.066,cz);blobs[1].rotation.y=yaw
 }
 const dots=Array.from({length:24},()=>{
   const d=MB.CreateCylinder('Navigation light',{height:.026,diameter:.48,tessellation:8},scene)
   d.material=gold;d.isPickable=false;return d
 })
 function route(path){
   let n=0,next=3
   for(let i=1;i<path.length&&n<dots.length;i++){
     const [u,v]=path[i-1],a=path[i][0]-u,b=path[i][1]-v,len=Math.hypot(a,b)
     while(next<len&&n<dots.length){
       const x=u+a*next/len,z=v+b*next/len,d=dots[n++];d.setEnabled(true)
       d.position.set(x,y(x,z)+.105,z);next+=5
     }
     next-=len
   }
   for(;n<dots.length;n++)dots[n].setEnabled(false)
 }

 const lamps=[]
 for(const place of places.slice(1)){
   if(place.id.startsWith('D')||place.id.startsWith('E')||['P02','P03','P04','P05','P20'].includes(place.id))continue
   const {x,z,name}=place,root=new B.TransformNode(name,scene);root.position.set(x,y(x,z),z)
   function add(o,h,m){o.parent=root;o.position.y=h;o.material=m;o.metadata={caster:true};return o}
   const stem=(w,h,a,m)=>add(MB.CreateCylinder(name,{diameter:w,height:h,tessellation:12},scene),a,m)
   stem(.64,.12,.06,bronze);stem(.26,1.96,1,post);stem(.45,.12,1.93,bronze)
   const lamp=stem(.32,.39,2.17,gold);stem(.43,.07,2.4,bronze)
   const plate=add(MB.CreatePlane('Trail marker',{width:2.45,height:.53,sideOrientation:B.Mesh.DOUBLESIDE},scene),1.49,mat('Trail label','#ffffff'))
   plate.position.z=-.16;plate.material.diffuseTexture=new B.DynamicTexture(name,{width:512,height:112},scene,false)
   const c=plate.material.diffuseTexture.getContext()
   c.fillStyle='#0b2d36';c.fillRect(0,0,512,112);c.strokeStyle='#e8bd73';c.lineWidth=5;c.strokeRect(5,5,502,102)
   c.textAlign='center';c.fillStyle='#ffffeb';c.font='bold 40px sans-serif';c.fillText(name,256,70,480);plate.material.diffuseTexture.update()
   const ring=add(MB.CreateTorus('Resonance',{diameter:1,thickness:.035,tessellation:30},scene),.22,gold);ring.setEnabled(false)
   lamps.push({place,root,lamp,ring,start:-100})
 }
 function activate(p,time){const q=lamps.find(e=>e.place===p);if(q)q.start=time}
 function update(time,x,z){
   for(const q of lamps){
     const {root,lamp,ring,place}=q
     const d=Math.hypot(x-place.x,z-place.z);root.setEnabled(d<210)
     if(d>210)continue
     root.rotation.y=Math.atan2(place.x-x,place.z-z)
     const age=time-q.start
     ring.setEnabled(age<5);lamp.scaling.y=age<5?1.3+.3*Math.sin(age*9):1
     if(age<5){ring.scaling.x=ring.scaling.z=.6+4*(age%1);ring.position.y=.14+age%1}
   }
 }
 function blocked(x,z,r){return fixtures.blocked(x,z,r)||lamps.some(({place:p})=>Math.hypot(x-p.x,z-p.z)<.34+r)}
 return {route,update,activate,blocked,shade}
}
