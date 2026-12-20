import {asset} from './assets.js'
import {squareWalk} from './square-walk.js'
import {frameWork as createQueue} from './frame-work.js'
import {interiors} from './inside/controller.js'
import {buildings,doors,doorAt} from './inside/places.js'
import {circuitUI} from './circuit.js'
import {makePools} from "./pools.js"
import {makeLocust} from "./locust.js"
import {localScenery} from './local-scenery.js'
import {makeSouthCorridor} from "./south-corridor.js"
import {makeLakefront} from './lakefront.js'
import {makeEastCorridor} from './east-corridor.js'
import {makeNorthCorridor} from './north-corridor.js'
import {foliage} from './season.js'
import {makeCityParks} from './parks-city.js'
import {splitScenery,orderScenery} from './visibility.js'
import {makeRain} from './rain.js'
import {journal} from './journal.js'
import {streamBlocks} from './block-stream.js'
import {flyUI} from './fly-ui.js'
import {makeMainStreet} from './mainstreet.js'
import {cityStreets} from './reconcile.js'
import {makeRails} from './rails.js'
import {makeYards} from './yards.js'
import {daylight} from './daylight.js'
import {cityMap,streetLink,lengthText,roadIndex} from './atlas.js'
import {makeTraffic} from './traffic.js'
import {makeRoadside} from './roadside.js'
import {makeDistricts} from './districts.js'

import {makeCockpit} from './cockpit.js'
import {makeDrive,atStreet} from './drive.js'
import {lakeshore} from './lake.js'
import {makeTerrain} from './terrain.js'
import {makeBuildings} from './buildings.js'
import {createAvatar} from './avatar.js'
import {makePark} from './park.js'
import {makeSky} from './sky.js'
import {makeNav} from './nav.js'
import {makeAudio} from './sound.js'
import {places,makeStreets} from './streets.js'
const $=id=>document.getElementById(id),B=BABYLON,V=B.Vector3,C=B.Color3
const {sin,cos,atan2,hypot,min,max,abs,exp}=Math, clamp=(a,b,c)=>max(b,min(a,c))
const turn=(a,b,w)=>a+atan2(sin(b-a),cos(b-a))*w
const pref=new URLSearchParams(location.search).get('quality')||'auto'
const mobile=matchMedia('(pointer:coarse),(max-width:760px)').matches
let fast=pref==='fast'||pref==='auto'&&(mobile||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4)
let low=fast||pref==='low'||(pref==='auto'&&(mobile||navigator.deviceMemory<=4))
const audio=makeAudio()
let toast,livePlay=false
let touring=false,unmarked=new URLSearchParams(location.search).get('local')==='1'
function markStreets(off){
 unmarked=off||touring
 $('local').checked=off
 $('hud').classList.toggle('unmarked',unmarked)
 if(unmarked)$('notice').hidden=true
}
markStreets(unmarked)
$('local').onchange=e=>{
 markStreets(e.target.checked)
 const url=new URL(location.href)
 if(unmarked)url.searchParams.set('local','1')
 else url.searchParams.delete('local')
 try{history.replaceState(null,'',url)}catch{}
}
function stage(label){
 $('progress').textContent=label
 // Give Safari a chance to paint progress and dispatch pending input.
 return new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))
}
function note(t){clearTimeout(toast);$('notice').textContent=t;$('notice').hidden=false;toast=setTimeout(()=>$('notice').hidden=true,2950)}
function quality(q){const url=new URL(location.href);url.searchParams.set('quality',q);url.searchParams.set('light',$('lighting').value);location.assign(url)}
$('retry').onclick=()=>quality('fast')
function fail(e){
 console.error(e);$('load').hidden=false;$('line').hidden=true;$('retry').hidden=false
 $('progress').textContent='Canton could not open. '+(e?.message||e)
}
window.addEventListener('unhandledrejection',e=>{
 if(!livePlay)return fail(e.reason)
 console.error(e.reason)
 note('An item could not load. Try it again.')
})
async function start(){
 const engine=new B.Engine($('world'),pref==='high',{audioEngine:false,preserveDrawingBuffer:false,stencil:false,powerPreference:low?'default':'high-performance'})
 // Desktop software WebGL needs a smaller fill budget than a phone GPU.
 const software=/SwiftShader|llvmpipe|software raster/i.test(engine.getGlInfo()?.renderer||'')
 if(pref==='auto'&&software){low=true;fast=true}
 engine.renderEvenInBackground=false
 let lost=false,lostTimer,resizeFrame=0,scale=fast&&software?1.17:1
 let wake=()=>{},resetInput=()=>{}
 engine.onContextLostObservable.add(()=>{
   lost=true;resetInput()
   $('load').hidden=false;$('progress').textContent='Restoring graphics…'
   lostTimer=setTimeout(()=>{if(lost){$('line').hidden=true;$('retry').hidden=false}},4200)
 })
 engine.onContextRestoredObservable.add(()=>{
   clearTimeout(lostTimer);lost=false
   if(livePlay||!$('roomExit').closest('[hidden]'))$('load').hidden=true
   $('retry').hidden=true;$('line').hidden=false;size();wake()
 })
 const budget=fast?(software?320000:950000):low?1150000:pref==='high'?3072000:1750000
 function size(){
   if(!innerWidth||!innerHeight||lost)return
   const res=min(low?1.65:2.1,devicePixelRatio||1,Math.sqrt(budget/(innerWidth*innerHeight)))
   if(Math.abs(engine.getHardwareScalingLevel()-scale/res)>.001)engine.setHardwareScalingLevel(scale/res)
   else engine.resize()
 }
 size()
 addEventListener('resize',()=>{
   if(resizeFrame)return
   resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;size();wake()})
 })
 const rooms=interiors(engine,audio,low||software)
 // Direct room links load the indoor scene first. Load the town on exit.
 const firstExit=await rooms.initial()
 const loadingHint=setTimeout(()=>{
   if(!livePlay&&!lost&&!rooms.active){
     $('retry').hidden=false
     $('progress').textContent='Loading is taking longer than expected'
   }
 },35000)
 size()
 const scene=new B.Scene(engine),camera=new B.FreeCamera('Chase',new V(0,3,-25),scene)
 scene.skipPointerMovePicking=true;scene.autoClear=true;scene.clearColor=new B.Color4(.68,.82,.94,1)
 scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=low?.0052:.0035;scene.fogColor=new C(.743,.815,.86)
 const hemi=new B.HemisphericLight('Sky light',new V(.1,1,.18),scene)
 hemi.intensity=.71;hemi.diffuse=new C(.85,.93,1);hemi.groundColor=new C(.55,.48,.45)
 const sun=new B.DirectionalLight('Sun',new V(.48,-.84,.33).normalize(),scene)
 sun.diffuse=new C(1,.918,.78);sun.intensity=1.14;sun.shadowMinZ=5;sun.shadowMaxZ=158;sun.shadowFrustumSize=62
 let shadow=null
 if((!low||pref==='high')&&engine.webGLVersion>=2){
   shadow=new B.ShadowGenerator(pref==='high'?2048:1024,sun);shadow.usePercentageCloserFiltering=true;shadow.getShadowMap().refreshRate=2
   shadow.filteringQuality=B.ShadowGenerator.QUALITY_LOW;shadow.bias=.00024;shadow.normalBias=.032;shadow.setDarkness(.3)
 }
 scene.metadata??={}
 scene.metadata.showGlass=false;scene.metadata.software=software
 scene.metadata.lite=fast||pref==='auto'&&software
 scene.metadata.fast=fast
 scene.metadata.automatic=pref==='auto'
 const jobs=scene.metadata.jobs=createQueue(()=>queueSlice())
 // During a slow GPU frame, use short idle slots to finish the same queue.
 // Do not make the driver wait for a full redraw for every individual facade.
 let pendingSlice=false,castRefresh=true,retired=false
 scene.onDisposeObservable.addOnce(()=>{retired=true})
 function queueSlice(){
   if(pendingSlice||retired)return
   pendingSlice=true
   const run=deadline=>{
      pendingSlice=false
      if(retired||document.hidden||lost||rooms.active||!jobs.length)return
      if(jobs.run(deadline?clamp(deadline.timeRemaining()-.6,1,5):3.5))castRefresh=true
      if(jobs.length)queueSlice()
   }
   if(window.requestIdleCallback)requestIdleCallback(run,{timeout:70})
   else setTimeout(run,14)
 }
 // Explicit analytic collision, interactions and cameras do not use mesh picking.
 scene.skipPointerDownPicking=scene.skipPointerUpPicking=true
 orderScenery(scene,camera)
 const light=daylight(scene,camera,sun,hemi,low,software)
 const lightIndex=Number(new URLSearchParams(location.search).get('light'))
 if([0,1,2,3,4].includes(lightIndex)){light(lightIndex);$('lighting').value=lightIndex}
 $('lighting').onchange=e=>{
   light(+e.target.value)
   const u=new URL(location.href);u.searchParams.set('light',e.target.value)
   try{history.replaceState(null,'',u)}catch{}
 }
 $('shell').onchange=e=>{scene.metadata.showGlass=e.target.checked}
 const graph=cityStreets(await asset('street_graph.json'))
 $('progress').textContent='Building the square'
 const terrainPromise=makeTerrain(scene,graph,low)
 const [terrain,sky,avatar,nav,houses,park,downtown]=await Promise.all([
   terrainPromise,makeSky(scene,low),createAvatar(scene,note),makeNav(graph,places),
   terrainPromise.then(t=>makeBuildings(scene,t.ground,low,t.houses)),terrainPromise.then(t=>makePark(scene,t.ground,low)),terrainPromise.then(t=>streamBlocks(scene,t,low))])
 await stage('Laying out the streets')
 const ground=terrain.ground,street=makeStreets(scene,terrain,graph,houses,low)
 downtown.update(-1.89,-13.34,.174)
 const mainStreet=makeMainStreet(scene,terrain,low)
 const districts=makeDistricts(scene,terrain,low)
 const cityParks=makeCityParks(scene,terrain,low)
 const vicinity=localScenery(scene,terrain,low,fast,[
  [makeLocust,-1450,64,310,400,385],
  [makeLakefront,3900,1110,4775,2160,510],
  [makeNorthCorridor,-275,3450,288,4680,490],
  [makeEastCorridor,245,-465,556,80,410],
  [makeSouthCorridor,-166,-1230,730,-175,370]
 ])
 await stage('Placing street trees and crossings')
 const roadside=makeRoadside(scene,terrain,graph,houses,low)
 const rails=makeRails(scene,terrain,low)
 const yards=makeYards(scene,terrain,houses,low)
 const pools=makePools(scene,terrain,low,houses)
 await stage('Preparing traffic')
 const traffic=makeTraffic(scene,terrain,graph,houses,low,street)
 nav.footprints=terrain.houses
 const cockpit=makeCockpit(scene,camera,low)
 const {car,human}=avatar,waterfront=lakeshore(scene,terrain,low)
 let lastPulse=-101,cruise=null,waiting=''
 for(const mesh of [...human.getChildMeshes(),...car.getChildMeshes()])mesh.metadata={...mesh.metadata,caster:true}

 const drizzle=makeRain(scene,camera,low)
 const leaves=foliage(scene,terrain,low)
 scene.metadata.autumn=new URLSearchParams(location.search).get('season')==='fall'
 $('season').value=scene.metadata.autumn?'fall':'summer'
 $('season').onchange=e=>{
   scene.metadata.autumn=e.target.value==='fall'
   const url=new URL(location.href)
   if(scene.metadata.autumn)url.searchParams.set('season','fall')
   else url.searchParams.delete('season')
   try{history.replaceState(null,'',url)}catch{}
 }
 if(low)splitScenery(scene)
 const keys=new Set(),pointers=new Set(),taps=new Set()
 let stickTapX=0,stickTapY=0,stickSampled=true
 const movementKeys=new Set(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','q','l',' '])
 let x=-1.89,z=-13.34,yaw=.174,face=.174,pitch=-.123,speed=0,steer=0,drive=false,carYaw=-.196,cx=-17.7,cz=-20
 let aiming=false,stickX=0,stickY=0,running=false,boarding=false,orbit=false,ox=.5,oy=.36,lookDelay=0
 let time=0,count=0,last=0,dt=.016,aim=null,near=null,active=true,camY=null,follow=4.4
 const paused=()=>$('rooms').open||$('review').open||$('trips').open||$('flight').open||$('atlas').open||$('prefs').open
 const dist=(a,b)=>hypot(x-a,z-b)
 const obstacle=(x,z,r)=>hypot(x-575,z-675)>5246-r||pools.blocked(x,z,r)||houses.blocked(x,z,r)||park.blocked(x,z,r)||terrain.blocked(x,z,r)||street.blocked(x,z,r)||downtown.blocked(x,z,r)||districts.blocked(x,z,r)||cityParks.blocked(x,z,r)||vicinity.blocked(x,z,r)||roadside.blocked(x,z,r)||traffic.blocked(x,z,r)
 let referenceCam=null
 let mode=1; $('perspective').value=1;$('view').classList.add('on')
 function changeView(n=(mode+1)%3){
   referenceCam=null;mode=n;camY=null;pitch=[.135,.015,.53][n]
   $('perspective').value=String(mode)
   $('view').classList.toggle('on',mode!==0)
   note(['Follow Matt','First person','Elevated view'][mode])
 }
 $('view').onclick=()=>changeView()
 $('perspective').onchange=e=>changeView(+e.target.value)
 function hide(){if($('prefs').open)$('prefs').close();$('hud').classList.add('clean')}
 $('quiet').onclick=()=>{hide();note('Tap or press a key to show controls')}
 addEventListener('pointerdown',()=>$('hud').classList.remove('clean'),true)
 function carHit(x,z,a){
   for(const d of [0,1.06,-1.06])if(obstacle(x+sin(a)*d,z+cos(a)*d,1.02))return true
   return false
 }
 function parkedHit(u,v){
   const dx=u-cx,dz=v-cz
   return abs(dx*cos(carYaw)-dz*sin(carYaw))<1.24&&abs(dx*sin(carYaw)+dz*cos(carYaw))<2.34
 }
 function walkHit(u,v){return obstacle(u,v,.3)||parkedHit(u,v)||traffic.movingHit(u,v,.3)}
 function parking(){
   let best,score=Infinity
   for(let r=3;r<=40;r+=2.1)for(let j=0;j<30;j++){
     const a=j*.20944,xx=x+r*sin(a),zz=z+r*cos(a)
     const bearing=atan2(sin(a-yaw),cos(a-yaw))
     const cost=r+23*max(0,cos(bearing)) + 4*max(0,-cos(bearing)) + 2*max(0,6-r)+(terrain.surface(xx,zz)==='asphalt'?0:18)
     if(cost<score&&!carHit(xx,zz,yaw)){best=[xx,zz];score=cost}
   }
   return best
 }
 function changeCar(){
   circuit.close()
   fly.closeRows()
   cruise=null
   if(orbit)return
   if(drive){
     if(abs(speed)>2){speed=0;note('Stopped · Press again to step out');return}
     for(let d=1.72;d<=5;d+=.52)for(let i of [1,-1,0,2,.7,-.7,1.3,-1.3]){
       let a=carYaw+i*Math.PI/2,u=cx+d*sin(a),v=cz+d*cos(a)
       if(!walkHit(u,v)){
         x=u;z=v;drive=false;running=false;speed=0;face=carYaw;audio.action('exit');last=-5;return
       }
     }
     note('Move to an open space to exit')
   }else if(dist(cx,cz)<3.2){
     x=cx;z=cz;speed=0;drive=true;boarding=false;running=false;steer=0;lookDelay=0;audio.action('drive');last=-5
   }else if(dist(cx,cz)>25){
     const spot=parking()
     if(!spot)return note('Move to an open space')
     ;[cx,cz]=spot;carYaw=yaw;last=-5;note('Car parked nearby');yaw=atan2(cx-x,cz-z)
   }else {boarding=!boarding;if(boarding)note('Heading to your car')}
 }
 function reset(home){
   circuit.close()
   fly.closeRows()
   cruise=null
   if(orbit)toggleOrbit()
   boarding=false;speed=0;running=false;steer=0
   if(home){
     changeView(1)
     x=-1.89;z=-13.34;yaw=.174;face=.174;pitch=-.123;drive=false;cx=-17.7;cz=-20;carYaw=-.196;target(null)
   }else{
     const pts=[]
     for(const e of Object.values(graph.edges))if(e.playable)for(let i=1;i<e.xz.length;i++){
       let [u,v]=e.xz[i-1],a=e.xz[i][0]-u,b=e.xz[i][1]-v,t=clamp(((x-u)*a+(z-v)*b)/(a*a+b*b||1),0,1)
       u+=a*t;v+=b*t;pts.push([dist(u,v),u,v,atan2(a,b)])
     }
     for(const [,u,v,a] of pts.sort((a,b)=>a[0]-b[0])){
       if(drive?carHit(u,v,a):walkHit(u,v))continue
       x=u;z=v;yaw=face=a;if(drive){cx=x;cz=z;carYaw=yaw}break
     }
   }
   camY=null;last=-5;note(home?'Jones Park':'Back on the street')
 }

 function move(delta){
   const key=(...k)=>Number(k.some(i=>keys.has(i)||taps.has(i)))
   let f=clamp(key('w','arrowup')-key('s','arrowdown')+(stickY||stickTapY),-1,1)
   let h=clamp(key('d','arrowright')-key('a','arrowleft')+(stickX||stickTapX),-1,1)
   const mag=hypot(h,f),turnKey=key('l')-key('q')
   if(orbit){ox+=h*delta;oy=clamp(oy+f*delta,.03,1.28);return}
   if(turnKey){yaw+=turnKey*delta*1.8;lookDelay=1.25}
   if(mag>.1)boarding=false
   if(!drive){
     if(boarding&&dist(cx,cz)<2.42){changeCar();return}
     if(!boarding&&mag<.01&&speed<.015){speed=0;return}
     const heading=boarding?atan2(cx-x,cz-z):yaw+atan2(h,f)
     const desired=boarding?min(4.3,dist(cx,cz)):min(mag,1)*(running||key('shift')?5.6:2)
     speed+=(desired-speed)*(1-exp(-delta*15))
     if(desired>.05)face=turn(face,heading,1-exp(-delta*18))
     if(boarding)yaw=turn(yaw,heading,1-exp(-delta*4))
     const mx=sin(desired>.05?heading:face)*speed*delta,mz=cos(desired>.05?heading:face)*speed*delta
     const a=x,b=z
     if(!walkHit(x+mx,z))x+=mx
     if(!walkHit(x,z+mz))z+=mz
     if(speed>.5&&hypot(x-a,z-b)<speed*delta*.14){
       speed=0
       if(boarding){boarding=false;note('Walk around to your car')}
     }
   }else{
     const brake=key(' ')||running
     if(mag>.12||brake)cruise=null
     if(cruise){
       const next=cruise(delta,speed,carYaw,performance.now()/1000)
       waiting=next?.waiting||''
       if(!next||carHit(next.x,next.z,next.yaw)){
         cruise=null;speed=0
         note(next?'Route blocked · Take the wheel':'At the nearest street · Exit to explore')
       }else{
         cx=x=next.x;cz=z=next.z;speed=next.speed;steer=next.steer;carYaw=next.yaw
         if(!aiming&&(lookDelay-=delta)<0){
           yaw=turn(yaw,carYaw,1-exp(-delta*5))
           pitch+=((mode===2?.62:mode===1?.03:.235)-pitch)*(1-exp(-delta*3))
         }
       }
       return
     }
     steer+=(h-steer)*(1-exp(-delta*8))
     const accel=brake?-Math.sign(speed)*min(abs(speed)/delta,18):
       f?(f*speed<0?15:f<0?5.5:8.3)*f:-Math.sign(speed)*min(abs(speed)/delta,2.35+.068*abs(speed))
     speed=clamp(speed+accel*delta,-9,33)
     if(terrain.surface(x,z)==='grass'&&speed>12)speed=max(12,speed-delta*12)
     const a=carYaw+steer*speed*delta/(3.75+.53*abs(speed))
     const u=x+speed*delta*sin(a),v=z+speed*delta*cos(a)
     if(!carHit(u,v,a)&&!traffic.movingHit(u+sin(a)*Math.sign(speed)*1.14,v+cos(a)*Math.sign(speed)*1.14,1.02)){cx=x=u;cz=z=v;carYaw=a}
     else {speed=0;if(!carHit(x,z,a))carYaw=a}
     if(!aiming&&(lookDelay-=delta)<0){
       yaw=turn(yaw,carYaw,1-exp(-delta*5))
       pitch+=((mode===2?.62:mode===1?.03:.235)-pitch)*(1-exp(-delta*3))
     }
   }
 }
 function view(delta){
   if(orbit){
     const limit=min(camera.fov,2*Math.atan(Math.tan(camera.fov/2)*engine.getAspectRatio(camera)))
     const length=min(37000,8900/sin(limit/2))
     camera.position.set(575+sin(ox)*length*cos(oy),-1000+sin(oy)*length,675-cos(ox)*length*cos(oy))
     camera.setTarget(new V(575,-1000,675));return
   }
   if(referenceCam&&(drive||mode!==1||hypot(referenceCam.x-x,referenceCam.z-z)>.45))referenceCam=null
   const Y=drive?ground(x,z):park.surface(x,z)??ground(x,z),height=Y+(mode===1?(drive?1.33:referenceCam?2.43:1.709):mode===2?2.52:drive?1.21:1.08)
   sun.position.set(x-sun.direction.x*79,Y-sun.direction.y*79,z-sun.direction.z*79)
   camera.fov=(mobile?1.155:.935)*Number($('lens').value)+(drive?min(.075,abs(speed)*.0028):0)
   if(referenceCam){
     const vertical=2*Math.atan(Math.tan(79*Math.PI/360)/engine.getAspectRatio(camera))
     camera.fov=min(1.49,vertical)*Number($('lens').value)
   }
   if(mode===1){
     if(camY===null)camY=height
     camY+=(height-camY)*(1-exp(-delta*16))
     const step=drive?0:sin(time*(speed>3?15:11))*.011*min(1,speed/1.8)
     camera.position.set(x,camY+step,z)
     camera.setTarget(new V(x+sin(yaw)*cos(pitch),camY+step-sin(pitch),z+cos(yaw)*cos(pitch)))
     avatar.show(false);car.setEnabled(!drive)
     return
   }
   car.setEnabled(true)
   if(camY===null)camY=height
   camY+=(height-camY)*(1-exp(-delta*18))
   follow+=((mode===2?25:drive?7.6+abs(speed)*.05:mobile?4.9:4.35)-follow)*(1-exp(-delta*6))
   const side=drive||mode===2?0:mobile?.35:.58,tx=x+side*cos(yaw),tz=z-side*sin(yaw)
   const dx=sin(yaw)*cos(pitch),dz=cos(yaw)*cos(pitch)
   let length=follow
   for(let d=.55;d<=follow;d+=.33){
     const u=tx-dx*d,v=tz-dz*d
     if(d<9&&(houses.blocked(u,v,.2)||downtown.blocked(u,v,.18)||districts.blocked(u,v,.18))){length=max(.48,d-.32);break}
   }
   const u=tx-dx*length,v=tz-dz*length
   camera.position.set(u,max(ground(u,v)+.42,camY+sin(pitch)*length),v)
   camera.setTarget(new V(tx,camY,tz))
   avatar.show(!drive&&length>.86)
 }

 function target(p){if(p)circuit.close();cruise=null;aim=p;nav.target(p);$('guide').hidden=!p;last=-5;if(p)note('Route set · '+p.name)}
 function jump(p){
   circuit.close()
   if(orbit)toggleOrbit()
   clear();cruise=null;boarding=false;running=false
   const q=nav.network.snap([p.x,p.z])
   const shots={P01:[-1.89,-13.34,.174],P02:[-16.7,32,-1.575],P20:[23.1,10.5,1.57],P05:[466,26,2.17],D01:[-75,1381,1.44],
     P03:[-24.7,-47,-1.57],P04:[-55,192,Math.PI],P12:[4099,2008,.27]}
   const [u,v,a]=shots[p.id]||(p.exact?[p.x,p.z,p.angle]:null)||[p.x-4*sin(p.angle||0),p.z-4*cos(p.angle||0),p.angle??atan2(q.edge.xz.at(-1)[0]-q.edge.xz[0][0],q.edge.xz.at(-1)[1]-q.edge.xz[0][1])]
   vicinity.prepare(u,v)
   let pick=null
   if(!drive&&(!p.kind||p.exact))for(let d=0;d<=10&&!pick;d+=1.5)for(let i=0;i<10;i++){
     const X=u+sin(i*.6283)*d,Z=v+cos(i*.6283)*d
     if(!obstacle(X,Z,.43)){pick=[X,Z,a];break}
   }
   if(!pick){
     const road=p.kind?q:nav.network.snap([u,v]), [A,D]=road.point
     let nearest=Infinity
     for(const e of nav.network.edges){
       if(e.maxX<A-110||e.minX>A+110||e.minZ>D+110||e.maxZ<D-110)continue
       for(let i=1;i<e.xz.length;i++){
         let [l,t]=e.xz[i-1],[r,b]=e.xz[i],dx=r-l,dz=b-t,L=hypot(dx,dz)
         if(!L)continue
         const at=clamp(((A-l)*dx+(D-t)*dz)/L,0,L),heading=atan2(dx,dz)
         for(const d of [0,-3.5,3.5,-9,9,-20,20]){
           const k=clamp(at+d,0,L)/L,X=l+dx*k,Z=t+dz*k,cost=hypot(X-A,Z-D)
           if(cost>=nearest||(drive?carHit(X,Z,heading):obstacle(X,Z,.4)))continue
           pick=[X,Z,drive?heading:p.kind?(p.angle??heading):a];nearest=cost
         }
       }
     }
   }
   if(!pick){note('No clear landing here. Choose a nearby street.');return}
   ;[x,z,yaw]=pick
   if(!drive&&p.look)yaw=atan2(p.look[0]-x,p.look[1]-z)
   referenceCam=p.comparison&&!drive?{x,z}:null;camY=null;face=carYaw=yaw;steer=speed=lookDelay=0;pitch=mode===2?.53:mode===1?.005:drive?.215:.109
   if(drive){
     cx=x;cz=z
     if(p.look){yaw=p.angle;lookDelay=5}
   }
   else if(p.id==='P01'){changeView(1);pitch=-.123;cx=-17.7;cz=-20;carYaw=-.196}
   else {
     const spot=parking();if(spot)[cx,cz]=spot
     else {cx=-17.7;cz=-20}
   }
   target(null);stream();wake();last=time;if(!unmarked)note(p.name);return true
 }
 function takeRide(p){
   circuit.close()
   clear();boarding=false;running=false;cruise=null
   const q=nav.network.snap([x,z]),[u,v]=q.point
   let angle=atan2(q.edge.xz.at(-1)[0]-q.edge.xz[0][0],q.edge.xz.at(-1)[1]-q.edge.xz[0][1])
   if(carHit(u,v,angle))return note('Move closer to an open stretch of road')
   cx=x=u;cz=z=v;carYaw=yaw=angle
   drive=true;camY=null;speed=steer=lookDelay=0
   target(p);nav.update(x,z)
   const points=nav.toStreet()
   if(!atStreet(points)){
     const next=points[1];carYaw=yaw=atan2(next[0]-x,next[1]-z)
     cruise=makeDrive(points,nav.network,carHit,traffic.ahead);audio.action('drive');note('Driving to '+p.name+' · Steer to take over')
   }else note('At the nearest street · Exit to explore')
   pitch=mode===2?.56:mode===1?.03:.20;last=-5
 }
 const fly=flyUI({nav,ground,places,software,read:()=>({x,z,yaw}),clear,note,
   land:p=>{
    const previous=drive;drive=false
    if(!jump(p)){drive=previous;return false}
    if(p.look){mode=1;$('perspective').value='1';$('view').classList.add('on');pitch=-.075;camY=null}
    return true
   }
 })
 const circuit=circuitUI(nav.network,()=>({x,z,yaw}),(u,v,a,force)=>{
   if(force){
     clear();fly.closeRows();target(null);drive=boarding=false;speed=steer=0
     changeView(1);yaw=a;pitch=-.024;camY=null;last=-5
     if(hypot(cx-u,cz-v)<8){cx=-17.7;cz=-20}
   }else yaw=turn(yaw,a,1-exp(-dt*6))
   x=u;z=v;face=a;referenceCam={x,z}
   if(force)stream()
 },note)
 const openAtlas=cityMap(graph,places,nav,()=>({x,z,yaw,drive}),p=>{fly.closeRows();if(p.kind==='Entrance'&&doors[p.door])return returnToStreet(doors[p.door]);if(p.code&&!drive)fly.walk(p.code).then(ok=>{if(!ok)jump(p)});else jump(p)},target,clear,takeRide,fly.open)
 function atlas(){
   circuit.close()
   if(orbit||$('prefs').open)return
   if($('atlas').open)return $('atlas').close()
   nav.update(x,z);openAtlas(aim)
 }
 function toggleOrbit(){
   circuit.close()
   orbit=!orbit;$('view').hidden=orbit;$('pano').hidden=orbit;cruise=null;clear();boarding=false;speed=0
   scene.fogEnabled=!orbit;scene.shadowsEnabled=!orbit
   camera.layerMask=orbit?2:3;camera.minZ=orbit?15:.16;camera.maxZ=orbit?90000:scene.metadata.lite?235:1350
   camera.fov=orbit?1.07:mobile?1.14:1.015
   $('controls').hidden=orbit;$('back').hidden=!orbit
   $('orb').classList.toggle('on',orbit)
   if(orbit){$('location').textContent='Canton habitat';note('11 km diameter · Drag to orbit')}
   last=-5
 }

 let doorway=null
 function returnToStreet(d){
   if(orbit)toggleOrbit()
   walk.close()
   clear();fly.closeRows();circuit.close()
   boarding=false;drive=false;cruise=null;running=false
   changeView(1)
   const ok=jump({id:'front-'+d.id,name:d.name,exact:true,x:d.x,z:d.z,angle:d.angle})
   if(ok){pitch=-.055;camY=null;updateHUD()}
   $('hud').hidden=false
   $('load').hidden=true
   $('sound').querySelector('use').setAttribute('href',audio.muted?'#mute':'#volume')
   frameClock=0;pacing=[];frameWork=0
   try{const url=new URL(location.href);url.hash='door-'+d.id;history.replaceState(null,'',url)}catch{}
 }
 rooms.attach({clear,go:returnToStreet,start:()=>{clear();fly.closeRows();circuit.close();cruise=null;boarding=false;speed=0},outside:returnToStreet})
 function doorAction(){
   const d=doorAt(x,z)
   if(!d||drive||orbit||circuit.active)return
   walk.close();rooms.enter(d)
 }
 $('enterDoor').onclick=doorAction
 function interact(){
   if(doorAt(x,z)&&!drive&&!orbit&&!circuit.active)return doorAction()
   if(!near||drive||orbit)return
   audio.action(near.id,clamp(((near.x-x)*cos(yaw)-(near.z-z)*sin(yaw))/7,-1,1))
   if(near.id==='P12')lastPulse=time
   street.activate(near,time)
   note(near.response)
 }
 function clear(){
   for(const release of pointers)release()
   keys.clear();taps.clear();stickTapX=stickTapY=0;stickSampled=true;stickX=stickY=0;aiming=false;running=false;$('stick').firstElementChild.style.transform='';$('run').classList.remove('on')
 }
 // Render a single independent frame at the requested resolution.
 // Canvas.toBlob takes the snapshot before the WebGL back buffer is swapped.
 let printing=false,urlForPhoto=null
 function photo(){
    if(printing||bench)return
    if($('prefs').open)$('prefs').close()
    clear();printing=true
    const place=orbit?'Canton habitat':book.angles.find(a=>dist(a.x,a.z)<3.6&&cos(a.angle-yaw)>.9)?.name||$('location').textContent
    const cap=engine.getCaps(),canvas=$('world'),ratio=canvas.clientWidth/canvas.clientHeight
    const requested=Number($('photoSize').value),budget=mobile?6200000:10900000
    const edge=Math.floor(min(requested,cap.maxTextureSize||4096,cap.maxRenderTextureSize||4096,Math.sqrt(budget*max(ratio,1/ratio))))
    const width=ratio>=1?edge:Math.round(edge*ratio),height=ratio>=1?Math.round(edge/ratio):edge
    const previousLOD=scene.customLODSelector
    if(edge){
      engine.setSize(width,height,true)
      // Recover the fine geometry for this still even while playing in
      // Performance mode. Ordinary frame selection resumes after readback.
      scene.customLODSelector=(mesh,cam)=>{
        if(mesh.name.startsWith('Jones Park')||mesh.name.startsWith('Park flower beds')){
          const b=mesh.getBoundingInfo().boundingSphere
          if(V.DistanceSquared(cam.position,b.centerWorld)<(45+b.radiusWorld)**2)return mesh
        }
        return previousLOD?previousLOD(mesh,cam):mesh.getLOD(cam)
      }
    }
    scene.onAfterRenderObservable.addOnce(()=>{
      const w=canvas.width,h=canvas.height
      function restore(){scene.customLODSelector=previousLOD;if(edge)size();frameClock=0;pacing=[];frameWork=0}
      try{
       canvas.toBlob(file=>{
         if(!file){printing=false;return note('Photo unavailable')}
         const path=urlForPhoto=URL.createObjectURL(file)
         $('capturePlace').textContent=place
         $('captureLabel').textContent='CANTON, IL  ·  '+w+' × '+h
         $('captureImage').src=path
         const a=$('getJpeg')
         a.download='Canton-'+place.replace(/[^a-z0-9]+/gi,'-')+'-'+w+'x'+h+'.jpg'
         a.href=path
         clear()
         if(!$('review').open)$('review').showModal()
         printing=false
       },'image/jpeg',.966)
       queueMicrotask(restore)
      }catch{printing=false;restore();note('Photo unavailable')}
    })
 }
 $('photo').onclick=photo
 $('review').onclose=()=>{
   $('captureImage').removeAttribute('src')
   $('getJpeg').removeAttribute('href')
   const old=urlForPhoto;urlForPhoto=null
   if(old)setTimeout(()=>URL.revokeObjectURL(old),15000)
 }
 $('retake').onclick=()=>{$('review').close();prefs();$('lens').focus()}
 let lastWalk=0
 const allRoads=new Map(roadIndex(nav.network.edges).roads.map(r=>[r.name,r]))
 const book=journal({places,note,clear,driveTo:takeRide,roofs:fly.open,travel(q,road){
   if(!q)return allRoads.get(road)
   if(q.ring!=null){fly.walk(q.ring+(q.key?'-'+q.key:''));return}
   fly.closeRows();drive=false;changeView(1)
   if(jump(q)){
     pitch=q.pitch??-.077

   }
 },go:target,aim:()=>aim,readState:()=>({x,z,yaw,pitch,road:nav.road(x,z)}),ring:()=>audio.action('collect'),look(p,i){
   fly.closeRows();drive=false;changeView(1)
   if(jump(p)){
      pitch=p.pitch;camY=null
      const u=new URL(location.href);u.hash='view-'+i;u.searchParams.set('light',$('lighting').value)
      try{history.replaceState(null,'',u)}catch{}
   }
 }})
 const walk=squareWalk(book.angles,p=>{
   fly.closeRows()
   const driving=drive;drive=false
   if(!jump(p)){drive=driving;return false}
   mode=1;$('perspective').value='1';$('view').classList.add('on')
   pitch=p.pitch;camY=null;$('notice').hidden=true
   return true
 },on=>{
   touring=on;markStreets($('local').checked)
   $('local').disabled=on
 })
 for(const id of ['orb','car','home','recover'])$(id)?.addEventListener('click',walk.close,true)
 addEventListener('hashchange',()=>{
   if(!livePlay||rooms.active||paused())return
   if(/^#square(?:-\d+)?$/.test(location.hash))walk.openLink()
   else walk.close()
 })
 addEventListener('pagehide',book.save)
 function prefs(){if(!$('prefs').open){$('pano').href=streetLink(x,z,yaw);clear();$('prefs').showModal()}}
 function sound(){
   const muted=audio.toggle();$('sound').querySelector('use').setAttribute('href',muted?'#mute':'#volume')
   $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');note(muted?'Sound off':'Sound on')
 }
 resetInput=()=>{
   clear();boarding=false;lookDelay=0
   if(!cruise)speed=steer=0
 }
 addEventListener('blur',resetInput)
 addEventListener('pagehide',resetInput)
 addEventListener('pageshow',()=>{resetInput();wake()})
 addEventListener('keydown',e=>{
   audio.start()
   if(e.ctrlKey||e.metaKey||e.altKey)return
   const k=e.key.toLowerCase()
   if($('hud').classList.contains('clean')){$('hud').classList.remove('clean');return}
   if(paused()){if(k==='m'&&$('atlas').open&&!$('bookmark').open&&e.target.tagName!=='INPUT')$('atlas').close();return}
   if(!e.repeat&&walk.key(k)){e.preventDefault();return}
   if(circuit.active){
     if(k==='escape'){circuit.close();return}
     if(k===' '){e.preventDefault();if(!e.repeat)$('tourGo').click();return}
     if(e.target.id==='tourMeter'&&k.startsWith('arrow'))return
     if(['w','a','s','d','b','f','c','m','r','t','j','arrowup','arrowdown','arrowleft','arrowright'].includes(k))circuit.close()
   }
   if(k==='escape'||k===' '||k.startsWith('arrow'))e.preventDefault()
   keys.add(k)
   if(!e.repeat&&movementKeys.has(k))taps.add(k)
   if(!e.repeat)({j:()=>!orbit&&book.sheet(),t:()=>!orbit&&fly.open(),h:hide,c:()=>!orbit&&changeView(),g:assist,p:photo,b:toggleOrbit,m:atlas,r:()=>reset(false),f:changeCar,e:interact,v:sound,escape:()=>orbit?toggleOrbit():prefs()})[k]?.()
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 function drag(el,fn,done){
   let id=null,u,v
   el.onpointerdown=e=>{
     if(id!==null||paused()||rooms.active)return
     try{el.setPointerCapture(e.pointerId)}catch{return}
     id=e.pointerId;u=e.clientX;v=e.clientY
     fn(e,0,0)
   }
   el.onpointermove=e=>{
     if(e.pointerId!==id)return
     fn(e,e.clientX-u,e.clientY-v);u=e.clientX;v=e.clientY
   }
   const release=e=>{
     if(id===null||e&&e.pointerId!==id)return
     const old=id;id=null;done(e)
     if(el.hasPointerCapture(old))el.releasePointerCapture(old)
   }
   pointers.add(release)
   el.onpointercancel=el.onpointerup=el.onlostpointercapture=release
 }
 drag($('world'),(_,dx,dy)=>{
   aiming=true;lookDelay=1.3
   if(orbit){ox-=dx*.008;oy=clamp(oy+dy*.005,.025,1.34)}
   else {yaw+=dx*(mobile?.009:.006);pitch=clamp(pitch+dy*.005,-.88,1.04)}
 },()=>aiming=false)
 drag($('stick'),e=>{
   const a=$('stick').getBoundingClientRect(),ux=e.clientX-a.left-a.width/2,uy=e.clientY-a.top-a.height/2
   if(!a.width)return
   const n=max(1,hypot(ux,uy)/(a.width*.34)),px=ux/n,py=uy/n
   $('stick').firstElementChild.style.transform='translate('+px+'px,'+py+'px)'
   const factor=1/(a.width*.34),length=hypot(px,py)*factor
   const response=length<.075?0:(length-.075)/(.925*length)
   stickX=px*factor*response;stickY=-py*factor*response
   stickSampled=false;stickTapX=stickTapY=0
 },e=>{
   if(!stickSampled&&e?.type==='pointerup'){stickTapX=stickX;stickTapY=stickY}
   stickX=stickY=0;$('stick').firstElementChild.style.transform=''
 })

 if(mobile)$('instructions').textContent='Slide the stick to move. Drag the view to look around. Tap Run to switch pace. Tap Drive to approach the car. Push up to accelerate and down to reverse. Tap the map for routes. In the car, tap Follow route or steer yourself. Tap the eye for first person or an elevated view. Tap the screen to bring back hidden controls. Changing graphics restarts the game.'
 function assist(){
   if(!drive||!aim||orbit)return
   nav.update(x,z);const path=nav.toStreet()
   if(!cruise&&atStreet(path)){note('At the nearest street · Exit to explore');return}
   cruise=cruise?null:makeDrive(path,nav.network,carHit,traffic.ahead)
   if(!cruise)speed=0
   note(cruise?'Following route · Steer to take over':'Manual driving')
 }
 $('ride').onclick=assist
 $('run').onclick=()=>{if(drive){cruise=null;speed=0;running=false}else running=!running;$('run').classList.toggle('on',running)}
 $('car').onclick=changeCar;$('orb').onclick=$('back').onclick=toggleOrbit
 $('radar').onclick=atlas;$('act').onclick=interact;$('sound').onclick=sound;$('options').onclick=prefs
 document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
 $('home').onclick=()=>{reset(true);$('prefs').close()}
 $('recover').onclick=()=>{reset(false);$('prefs').close()}
 $('quality').value=pref;$('quality').onchange=e=>quality(e.target.value)
 $('gain').oninput=e=>audio.volume(+e.target.value/100)
 $('meter').onchange=e=>$('stats').hidden=!e.target.checked
 function updateHUD(){
   fly.update(x,z)
   if(!orbit){
     nav.update(x,z)
     if(!circuit.active)book.scan(x,z,Math.min(.7,time-lastWalk),drive,nav.road());lastWalk=time
     if(!unmarked)nav.draw($('mini'),x,z,yaw,false)
     let p=places.reduce((p,q)=>dist(p.x,p.z)<dist(q.x,q.z)?p:q)
     let d=dist(p.x,p.z)
     near=d<(p.id==='P01'?10:p.id.startsWith('D')?13:8)?p:null
     $('heading').hidden=!!aim
     $('heading').textContent=['N','NE','E','SE','S','SW','W','NW'][(Math.round(yaw*4/Math.PI)%8+8)%8]+'  ·  '+Math.round((yaw*180/Math.PI%360+360)%360)%360+'°'
     const shot=book.angles.find(a=>dist(a.x,a.z)<3.6&&cos(yaw-a.angle)>.9)
     $('location').textContent=shot&&shot!==book.angles[0]?shot.name:d<68?p.name:(nav.road()||'Canton, IL')
     $('road').textContent=d<68?nav.road():'Canton, IL'
     doorway=drive||circuit.active||orbit?null:doorAt(x,z)
     $('enterDoor').hidden=!doorway
     if(doorway){
       $('enterDoor').querySelector('span').textContent=unmarked?'Enter':'Enter '+doorway.name
       $('location').textContent=doorway.name;$('road').textContent=doorway.address
     }
     $('act').hidden=drive||!near||!!doorway
     if(near)$('act').querySelector('span').textContent=unmarked?'Interact':near.action
     const parked=drive&&aim&&!cruise&&atStreet(nav.toStreet())
     $('ride').hidden=!aim||!drive||parked
     $('ride').querySelector('span').textContent=cruise?'Stop ride':'Follow route'
     $('car').querySelector('span').textContent=drive?'Exit':boarding?'Cancel':dist(cx,cz)>25?'Call car':'Drive'
     $('run').querySelector('span').textContent=drive?'Brake':running?'Walk':'Run'
     $('speed').hidden=!drive;$('speed').textContent=Math.round(abs(speed)*2.23694)+' mph'
     $('tips').hidden=time>12||drive||boarding
     if(aim){
       const r=aim.mission&&dist(aim.x,aim.z)<75?dist(aim.x,aim.z):nav.distance()
       $('guide').textContent=aim.name+'  ·  '+lengthText(r)
       const path=aim.mission&&r<75?[]:nav.streetPath();let along=0
       if(parked||cruise&&waiting){
         const line=document.createElement('span')
         line.textContent=parked?'Exit to walk the last stretch':waiting
         $('guide').append(line)
       }else for(let j=1;j<path.length-1;j++){
         const [a,b]=path[j-1],[u,v]=path[j],[c,d]=path[j+1],L=hypot(u-a,v-b)
         along+=L
         if(L<.5||hypot(c-u,d-v)<.5||along<3)continue
         const bend=atan2((v-b)*(c-u)-(u-a)*(d-v),(u-a)*(c-u)+(v-b)*(d-v))
         if(abs(bend)<.8)continue
         const msg=document.createElement('span'),f=min(.8,8/hypot(c-u,d-v))
         const next=nav.network.snap([u+(c-u)*f,v+(d-v)*f]).edge.name
         msg.textContent=(bend>0?'Right':'Left')+' in '+lengthText(along)+(next?' · '+next:'')
         $('guide').append(msg);break
       }
       if(!aim.mission&&dist(aim.x,aim.z)<4.95&&!cruise){note('Arrived · '+aim.name);target(null)}
     }
     street.route(nav.route(),x,z)
   }
   if(!$('stats').hidden)$('stats').textContent=(fast?'Performance':low?'Economy':'High')+' · '+performanceLabel+' · '+engine.getRenderWidth()+'×'+engine.getRenderHeight()+
     '\nE '+x.toFixed(1)+'  N '+z.toFixed(1)+'  '+speed.toFixed(1)+' m/s\n'+downtown.info()+'\nScene jobs '+jobs.length+' · Ground '+terrain.stats.queued+' · '+(terrain.stats.worker?'worker':'local')+'\nAudio '+audio.read()
 }

 let lastWorldX=Infinity,lastWorldZ=Infinity,lastWorldTime=-1
 function refreshCasters(){
   if(!castRefresh)return
   castRefresh=false
   for(const m of scene.meshes)if(m.layerMask!==2&&m.layerMask!==1)m.layerMask=1
   if(shadow)shadow.getShadowMap().renderList=scene.meshes.filter(m=>m.metadata?.caster&&m.getTotalVertices()>0)
 }
 function stream(){
   if(scene.metadata.lite){
      camera.maxZ=fast?165:235
      scene.fogDensity=(fast?.0086:.005)*(scene.metadata.wet?1.48:1)
   }
   jobs.focus(x,z,drive?carYaw:yaw)
   downtown.update(x,z,yaw,drive?speed:0,carYaw)
   if((x-lastWorldX)**2+(z-lastWorldZ)**2<.5&&time-lastWorldTime<1){updateHUD();return}
   lastWorldX=x;lastWorldZ=z;lastWorldTime=time
   terrain.update(x,z);houses.update(x,z);roadside(x,z);districts.update(x,z);cityParks(x,z);vicinity.update(x,z);mainStreet(x,z);rails(x,z);yards(x,z);pools.update(x,z)
   castRefresh=true
   updateHUD()
 }
 function actors(){
   human.position.set(x,park.surface(x,z)??ground(x,z)+.045,z);human.rotation.y=face
   const h=ground(cx,cz),s=sin(carYaw),c=cos(carYaw)
   const dh=(a,b)=>ground(cx+a,cz+b)-ground(cx-a,cz-b)
   car.position.set(cx,h+.04,cz)
   car.rotation.set(-Math.atan(dh(1.3*s,1.3*c)/2.6),carYaw,Math.atan(dh(.8*c,-.8*s)/1.6))
   street.shade(x,z,cx,cz,carYaw,drive)
   avatar.update(dt,speed,drive,steer,time)
 }
 camera.layerMask=3;camera.minZ=.16;camera.maxZ=scene.metadata.lite?235:1350;camera.fov=mobile?1.14:1.015
 // Count rendered frame intervals. A paused map or a tab switch is not a
 // rendered frame. Adjust the buffer only after sustained load.
 let pacingSevere=0
 let frameClock=0,pacing=[],performanceLabel='Measuring',cooldown=0,frameWork=0,frameStart=0
 const pace=()=>{
   let stamp=performance.now()
   if(frameClock){pacing.push(stamp-frameClock);frameWork+=stamp-frameStart}
   frameClock=stamp
   if(pacing.length<4||pacing.length<24&&pacing.reduce((a,b)=>a+b,0)<1500)return
   let rate=1000*pacing.length/pacing.reduce((a,b)=>a+b,0)
   const tail=pacing.sort((a,b)=>a-b)[Math.ceil(pacing.length*.95)-1]
   performanceLabel=rate.toFixed(1)+' FPS · p95 '+Math.round(tail)+' ms'
   const work=frameWork/pacing.length
   performanceLabel+='\nFrame work '+work.toFixed(1)+' ms · interval '+(1000/rate).toFixed(1)+' ms'
   pacing=[];frameWork=0
   if((!fast&&pref!=='auto')||stamp<cooldown)return
   let next=scale
   if(rate<28){
    // Some browsers report a generic renderer even with no GPU. Detect
    // sustained coarse frame times independent of any vendor string.
    if(rate<10&&pacingSevere<2)pacingSevere++
    else if(rate>25)pacingSevere=0
    if(pacingSevere>=2){scene.metadata.strained=true;scene.metadata.lite=true}
    if(rate<12&&scene.metadata.automatic&&scene.metadata.effects?.samples>1)scene.metadata.effects.samples=1
    if(rate<24&&low)scene.metadata.lite=true
    if(rate<20&&shadow){shadow.dispose();shadow=null}
    const floor=scene.metadata.strained?189000:software?197000:fast?410000:660000
    next=min(max(1,Math.sqrt(min(budget,innerWidth*innerHeight*devicePixelRatio**2)/floor)),scale*(rate<9?1.67:rate<16?1.26:fast?1.145:1.085))
   }else if(rate>47&&tail<30&&scale>1)next=max(1,scale/1.075)
   if(rate>34&&tail<47&&scene.metadata.strained){scene.metadata.strained=false;pacingSevere=0}
   if(abs(next-scale)>.001){scale=next;size();cooldown=stamp+(rate<10?280:fast?950:2100)}
 }
 // A local 10 s 360-degree sweep measures the actual selected camera at
 // this location. Keep the same view, simulation and rendering path as play.
 let bench=null
 function finishTest(abort=false){
   if(!bench)return
   yaw=bench.heading
   const {samples,cpu}=bench;bench=null
   $('benchmarkProgress').hidden=true
   if(abort||samples.length===0)return
   const span=samples.reduce((a,b)=>a+b,0),fps=1000*samples.length/span
   const late=samples.filter(d=>d>33.5).length*100/samples.length
   const p95=samples.sort((a,b)=>a-b)[Math.ceil(.95*samples.length)-1]
   const result=fps.toFixed(1)+' FPS average · '+Math.round(p95)+' ms p95 · '+Math.round(late)+'% over 33.5 ms · '+engine.getRenderWidth()+'×'+engine.getRenderHeight()+' at finish · '+(cpu/samples.length).toFixed(1)+' ms in frame callback'
   $('testResult').textContent=result
   $('testResult').hidden=false
   prefs()
 }
 $('benchmark').onclick=()=>{
   if(orbit||circuit.active||cruise||Math.abs(speed)>.15){$('testResult').hidden=false;$('testResult').textContent='Stop on a street or in a park first.';return}
   clear();boarding=false
   $('prefs').close()
   bench={start:performance.now(),heading:yaw,prev:0,samples:[],cpu:0}
   $('benchmarkProgress').textContent='Warming up'
   $('benchmarkProgress').hidden=false
 }
 let lastDraw=0,restUntil=0,pausedAt=0,resting=false,lastPose=0,stillFrame=false
 // Redraw a sharper view once the player stops, even when the device
 // struggles to redraw the entire town in motion.
 scene.customLODSelector=(mesh,cam)=>{
   if(!scene.metadata.strained||printing||orbit||stillFrame)return mesh.getLOD(cam)
   const b=mesh.getBoundingInfo().boundingSphere
   const q=V.DistanceSquared(cam.position,b.centerWorld)
   if(mesh._walkCut===undefined){
     const name=mesh.name
     const r=/contact|yard|flower beds|gallery edges|joinery|curbs|iron and copper|landscaping|street fixtures/.test(name)?26:
             /Canton · windows|Canton · trim|perimeter silhouette|roots and branches/.test(name)?45:Infinity
     mesh._walkCut=(r+b.radiusWorld)**2
   }
   if(q>mesh._walkCut)return null
   return mesh.getLOD(cam)
 }
 wake=()=>{lastDraw=0;restUntil=performance.now()+1300;frameClock=0}
 document.addEventListener('visibilitychange',()=>{resetInput();wake();pacing=[];frameWork=0;finishTest(true)})
 for(const type of ['pointerdown','keydown','wheel'])addEventListener(type,()=>{restUntil=performance.now()+1000},{capture:true,passive:true})
 addEventListener('pointerdown',()=>finishTest(true),true)
 addEventListener('keydown',()=>finishTest(true),true)
 await stage('Lighting Jones Park')
 stream();jobs.run(6);refreshCasters();view(.05);actors();park.update(0,true);sky.update(0,false)
 scene.render()
 function renderWorld(){
   if(document.hidden||rooms.active||lost){lastDraw=0;frameClock=0;return}
   const now=performance.now()
   if(paused()){
     if(lastDraw){lastDraw=frameClock=0;pacing=[];frameWork=0;resetInput()}
     if(now-pausedAt>125){pausedAt=now;audio.update(.125,x,z,yaw,drive,0,'asphalt',scene.metadata.wet,orbit)}
     return
   }
   const idle=!taps.size&&!stickTapX&&!stickTapY&&count>12&&now>restUntil&&!aiming&&!keys.size&&!stickX&&!stickY&&!cruise&&!boarding&&abs(speed)<.015&&!circuit.active&&!printing&&!bench&&$('stats').hidden
   // Keep the simulation live while resting, without redrawing a stationary
   // phone view at its peak refresh rate or feeding that limit into quality.
   if(!idle)lastPose=now
   if(idle!==resting){frameClock=0;pacing=[];frameWork=0;resting=idle}
   const settle=idle&&scene.metadata.strained&&now-lastPose>900&&!jobs.length&&!terrain.stats.queued
   if(stillFrame!==settle&&!printing){
     stillFrame=settle
     if(stillFrame)engine.setHardwareScalingLevel(max(1/(devicePixelRatio||1),Math.sqrt(innerWidth*innerHeight/810000)))
     else size()
   }
   if(idle&&lastDraw&&now-lastDraw<(stillFrame?450:software?160:jobs.length||terrain.stats.queued?29:mobile?54:39))return
   frameStart=now
   dt=lastDraw?clamp((now-lastDraw)*.001,.001,idle?.17:.09):.016;time+=dt;lastDraw=now
   const sub=idle?1:min(8,Math.ceil(dt*(drive?90:55)))
   if(bench){
     const t=(performance.now()-bench.start)*.001
     yaw=bench.heading+Math.PI*2*clamp((t-1)/10,0,1)
     $('benchmarkProgress').textContent=t<1?'Warming up':'Camera test · '+max(0,Math.ceil(11-t))+' s'
   }else if(!circuit.step(dt))for(let i=0;i<sub;i++)move(dt/sub)
   taps.clear();stickTapX=stickTapY=0;stickSampled=true
   if(time-last>.22){
     if(!orbit)stream();else updateHUD()
     last=time
   }
   if(!orbit){
     if(jobs.length&&jobs.run(count<4?5:idle?4:low?2.5:3.5))castRefresh=true
     refreshCasters()
   }
   if(!orbit){actors();park.update(time,active);street.update(time,x,z)}
   view(dt);avatar.distanceLOD(camera,printing);cockpit(mode===1&&drive&&!orbit,speed,steer,carYaw,car.rotation.x,car.rotation.z);sky.update(time,orbit);if(!orbit)waterfront(time,time-lastPulse)
   const square=x>-12&&x<16&&z>-37&&z<40
   const surface=square&&(abs(x-1.5)<4.6||abs(z+2)<1.4||abs(z-22)<1.5)?'concrete':terrain.surface(x,z)
   drizzle(time,scene.metadata.wet&&!orbit)
   leaves(time,x,z,scene.metadata.autumn&&!orbit)
   const nearest=orbit?null:traffic(time,x,z,drive,cx,cz)
   audio.update(dt,x,z,yaw,drive,speed,surface,scene.metadata.wet,orbit,nearest)
   scene.render()
   if(++count===2){
     livePlay=true;clearTimeout(loadingHint);$('retry').hidden=true;wake();$('hud').hidden=false;$('load').hidden=true
     const entry=firstExit||buildings.find(d=>location.hash==='#door-'+d.id)
     if(entry)returnToStreet(entry)
     walk.openLink()
     if(location.hash==='#interiors')rooms.menu()
     const tour=/^#circuit(?:-([0-9]+))?$/.exec(location.hash)
     if(tour)circuit.open(Number(tour[1]||0))
     const match=/^#building-(\d+)(?:-(east|row[0-9]+))?$/.exec(location.hash)
     if(location.hash.startsWith('#view-')){
       const i=Number(location.hash.slice(6))
       if(book.angles[i]&&jump(book.angles[i]))pitch=book.angles[i].pitch
     }
     const street=/^#(walk|angle)-([0-9]+(?:-(?:east|row[0-9]+))?)$/.exec(location.hash)
     if(street)fly.walk(street[2],street[1]==='angle').then(ok=>{if(!ok)note('Street view unavailable. Try Explore.')})
     if(match)fly.open('ring-'+match[1]+(match[2]||''))
   }
   if(count>2&&!printing&&!idle)pace()
   if(bench){
     let stamp=performance.now()
     if(stamp-bench.start>=1000){
      if(bench.prev){bench.samples.push(stamp-bench.prev);bench.cpu+=stamp-frameStart}
      bench.prev=stamp
     }
     if(stamp-bench.start>=11000)finishTest()
   }
 }
 // Babylon schedules the next frame after callbacks return. A failed frame
 // must not strand a player with frozen controls and no recovery action.
 let exceptions=0
 engine.runRenderLoop(function draw(){
   try{renderWorld();exceptions=0}
   catch(error){
     if(lost)return
     console.error(error)
     if(++exceptions===1){resetInput();wake()}
     else if(exceptions>=3){
       engine.stopRenderLoop(draw)
       $('load').hidden=false;$('line').hidden=true;$('retry').hidden=false
       $('progress').textContent='Rendering paused. Restart in Performance to continue.'
     }
   }
 })
}
start().catch(fail)
