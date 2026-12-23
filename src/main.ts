import * as T from 'three/webgpu'
import {metrics} from './metrics'
import {fog,pmremTexture,uv,pass,positionWorld,cameraPosition,normalize,mix,uniform,vec3,smoothstep} from 'three/tsl'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'
import {streamer,night} from './city'
import {soundtrack} from './audio'
import {life} from './life'
import {vehicle} from './car'
const ui=(s:string)=>document.querySelector<HTMLElement>(s)!
const status=ui('#status')
function fail(e:unknown){status.textContent=String(e);console.error(e)}
window.onunhandledrejection=e=>fail(e.reason)
window.onerror=(msg,src,line)=>fail(msg+' '+src+':'+line)
async function game(){
 const renderer=new T.WebGPURenderer({antialias:false})
 await renderer.init()
 document.body.appendChild(renderer.domElement)
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=(renderer.backend as any).isWebGPUBackend?T.PCFShadowMap:T.BasicShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.13,950)
 let ratio=Math.min(1.5,devicePixelRatio)
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight)
 }
 onresize=resize;resize()
 const sky=new T.Color(0xf5b77b)
 const horizon=uniform(sky),zenith=uniform(new T.Color(0x588bb4))
 const ray=normalize(positionWorld)
 scene.backgroundNode=mix(horizon,zenith,smoothstep(-.03,.27,ray.y))
 const density=positionWorld.y.sub(cameraPosition.y).mul(-.037).exp().clamp(.38,1.7)
 const distance=cameraPosition.sub(positionWorld).length().mul(.004)
 scene.fogNode=fog(horizon,distance.mul(distance).mul(density).negate().exp().oneMinus())
 // Convolve a neutral sky once. Radiance tint is linear in the blended horizon color.
 if((renderer.backend as any).isWebGPUBackend){
 const pixels=new Uint8Array(256*128*4)
 for(let j=0;j<128;j++)for(let i=0;i<256;i++){
  const h=j/128-.5
  const v=h<0?39:Math.round(245-h*204)
  pixels.set([v,v,Math.min(255,v+Math.max(0,h*94)),255],4*(j*256+i))
 }
 const env=new T.DataTexture(pixels,256,128)
 env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
 const pm=new T.PMREMGenerator(renderer)
 const skyMap=pm.fromEquirectangular(env)
 scene.environmentNode=pmremTexture(skyMap.texture).rgb.mul(horizon).mul(.64)
 env.dispose();pm.dispose()
 }
 const sun=new T.DirectionalLight(0xffca84,3),ambient=new T.HemisphereLight(0xfff4e4,0x837267,1.5)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:220})
 sun.shadow.mapSize.setScalar(1024);sun.shadow.normalBias=.055
 scene.add(sun,sun.target,ambient)
 const glFallback=!(renderer.backend as any).isWebGPUBackend
 scene.userData.fast=glFallback
 const pipeline=new T.RenderPipeline(renderer)
 const scenePass=pass(scene,camera),output=scenePass.getTextureNode()
 pipeline.outputNode=glFallback?output:output.add(bloom(output,.16,.3,.95))
 const times:[string,number,number,number,number,number][]=[['Golden hour',0xf4bf8e,0xffc07e,3.7,1.4,.12],['Sunset',0xcd8583,0xff956e,2.1,1,.55],['Night',0x14223b,0x8abfff,.55,.53,1],['Day',0xb5d4e4,0xfff6e6,3.35,1.75,0]]
 let mode=0
 let capture=false
 ui("#photo").onclick=()=>{capture=true}
 ui('#time').onclick=()=>{mode=(mode+1)%4;ui('#time').textContent=times[mode][0]+' · T'}
 const statsLine=metrics(renderer)
 let detail=''
 const debug=ui('pre')
 ui('#qa').onclick=()=>debug.hidden=!debug.hidden
 const physics=new Worker(new URL('./physics.ts',import.meta.url),{type:'module'})
 physics.onerror=e=>fail(e.message)
 const {car,wheels,rear,front}=vehicle()
 const raycaster=new T.Raycaster()
 const cameraRay=new T.Vector3()
 let frameIndex=0
 const beam=new T.MeshBasicNodeMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 beam.colorNode=vec3(1,.89,.67)
 beam.opacityNode=uv().sub(.5).length().mul(2).oneMinus().max(0).mul(night).mul(.75)
 const contactMat=new T.MeshBasicNodeMaterial({depthWrite:false,transparent:true})
 contactMat.colorNode=vec3(.008,.007,.009)
 contactMat.opacityNode=uv().sub(.5).length().mul(2).oneMinus().max(0).mul(1.65).min(.82)
 const contact=new T.Mesh(new T.PlaneGeometry(3.5,6.5).rotateX(-Math.PI/2),contactMat)
 contact.position.set(0,-.65,0);car.add(contact)
 const beams=new T.Mesh(new T.PlaneGeometry(7,13).rotateX(-Math.PI/2),beam)
 beams.position.set(0,-.59,7.7);car.add(beams)
 scene.add(car)
 const city=await streamer(scene,renderer,physics)
 await city.update(-25,-28)
 let before:Float32Array|undefined,current:Float32Array|undefined,since=0
 physics.onmessage=e=>{before=current;current=e.data;since=performance.now()}
 ui('#reset').onclick=()=>physics.postMessage({reset:true})
 const simulate=new URLSearchParams(location.search).has('seamtest')?undefined:await life(scene,physics,city.height)
 const sound=soundtrack()
 const keys=new Set<string>()
 let close=false,orbit=0,drag=false,lastLook=0
 const axis=(a:string,b:string)=>+(keys.has(a)||keys.has(b))
 function input(){
  physics.postMessage({input:[axis('KeyW','ArrowUp')-axis('KeyS','ArrowDown'),axis('KeyA','ArrowLeft')-axis('KeyD','ArrowRight'),keys.has('Space')]})
 }
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key!);input()}
  b.onlostpointercapture=()=>{keys.delete(b.dataset.key!);input()}
 }
 onkeydown=e=>{
  if(e.repeat)return
  if(e.code==='KeyT')ui('#time').click()
  if(e.code==='KeyC')close=!close
  if(e.code==='KeyR')ui('#reset').click()
  keys.add(e.code);input()
 }
 onkeyup=e=>{keys.delete(e.code);input()}
 onblur=()=>{keys.clear();input()}
 renderer.domElement.onpointerdown=e=>{drag=true;renderer.domElement.setPointerCapture(e.pointerId)}
 onpointerup=()=>drag=false
 onpointermove=e=>{if(drag){orbit-=e.movementX*.005;lastLook=performance.now()}}
 const p=new T.Vector3(),q=new T.Quaternion(),dir=new T.Vector3(),target=new T.Vector3(),eye=new T.Vector3(),tint=new T.Color()
 const probe=new URLSearchParams(location.search).has('seamtest')
 let cycle=0,nextRun=0
 if(probe||location.search.includes('stats'))debug.hidden=false
 let last=performance.now(),stats=last,frames=0,started=false
 physics.postMessage({ready:true})
 function frame(){
  const now=performance.now(),dt=Math.min(.15,(now-last)*.001)
  last=now
  if(!current||!before)return
  const a=Math.min(1,(now-since)*.06)
  car.position.fromArray(before).lerp(p.fromArray(current),a)
  car.quaternion.fromArray(before,3).slerp(q.fromArray(current,3),a)
  wheels.forEach((w,i)=>{w.rotation.order='YXZ';w.rotation.x=current![9];w.rotation.y=i<2?current![8]:0})
  const speed=Math.abs(current[7])
  ui('#speed').textContent=String(speed<.5?0:Math.round(speed*2.237))
  const [,bg,light,power,hemi,dark]=times[mode],k=1-Math.exp(-dt*3)
  night.value+=(dark-night.value)*k
  sky.lerp(tint.setHex(bg),k);zenith.value.lerp(tint.setHex([0x558cb4,0x493e78,0x040a19,0x4785b4][mode]),k)
  sun.color.lerp(tint.setHex(light),k);sun.intensity+=(power-sun.intensity)*k;ambient.intensity+=(hemi-ambient.intensity)*k
  sun.target.position.copy(car.position)
  sun.position.set(60,mode===3?96:36,-40).add(car.position)
  if(glFallback){
   sun.shadow.autoUpdate=false
   if(!started||frameIndex++%20===0)sun.shadow.needsUpdate=true
  }
  rear.emissiveIntensity=current[10]?5:.28+night.value*1.5
  front.emissiveIntensity=night.value*4
  dir.set(0,0,1).applyQuaternion(car.quaternion);dir.y=0;dir.normalize()
  if(!drag&&now-lastLook>1600)orbit*=Math.exp(-dt*2.5)
  const closest=simulate?.(car.position,Math.atan2(dir.x,dir.z),dt,now,current.subarray(16))
  sound(speed,Boolean(axis('KeyW','ArrowUp')),keys.has('Space'),closest)
  target.copy(car.position).addScaledVector(dir,4);target.y+=.8
  dir.applyAxisAngle(T.Object3D.DEFAULT_UP,orbit)
  eye.copy(car.position).addScaledVector(dir,close?-4.7:-8);eye.y+=close?1.85:3.2
  cameraRay.subVectors(eye,car.position)
  raycaster.set(car.position,cameraRay.clone().normalize());raycaster.far=cameraRay.length()
  const cell=city.active.get('D'+Math.floor(car.position.x/160)+'_'+Math.floor(car.position.z/160))
  const hit=cell&&raycaster.intersectObjects(cell.children.filter(o=>(o as T.Mesh).castShadow),false)[0]
  if(hit)eye.copy(car.position).addScaledVector(raycaster.ray.direction,Math.max(1.7,hit.distance-.3))
  camera.position.lerp(eye,started?1-Math.exp(-dt*9):1)
  camera.lookAt(target);camera.fov=58+Math.min(14,speed*.52);camera.updateProjectionMatrix()
  for(const group of city.active.values()){
   const bounds:T.Box3=group.userData.bounds??=new T.Box3().setFromObject(group)
   const d=bounds.distanceToPoint(car.position)
   group.visible=d<470
   for(const mesh of group.children){
    const material=(mesh as T.Mesh).material
    if(!Array.isArray(material)&&material.name==='windows')mesh.visible=d<130
   }
  }
  void city.update(car.position.x,car.position.z)
  if(glFallback)renderer.render(scene,camera);else pipeline.render()
  detail=statsLine(now,performance.now())
  if(capture){capture=false; renderer.domElement.toBlob(blob=>{
    if(!blob)return
    const link=ui('#save') as HTMLAnchorElement
    if(link.href)URL.revokeObjectURL(link.href)
    link.download='Canton-'+times[mode][0]+'.jpg'
    link.href=URL.createObjectURL(blob);link.hidden=false
   },'image/jpeg',.94)}
  if(!started){status.textContent='';started=true}
  if(probe&&cycle<6&&now>=nextRun&&city.evictions>=cycle*6){
   if(cycle===0&&now<4000){/* settle on suspension */}
   else if(cycle%2===0){
    physics.postMessage({input:[1,0,false]})
    if(current[2]>3){physics.postMessage({input:[-1,0,false]});cycle++;nextRun=now+200}
   }else{
    physics.postMessage({input:[-1,0,false]})
    if(current[2]<-6){physics.postMessage({input:[0,0,false],reset:true});cycle++;nextRun=now+3800}
   }
  }
  frames++
  if(now-stats>800){
   const ms=(now-stats)/frames
   debug.textContent=[(1000/ms).toFixed(1)+' fps  '+ms.toFixed(1)+' ms',renderer.info.render.drawCalls+' draws  '+city.active.size+' chunks  '+current[11]+' colliders',renderer.info.memory.geometries+' geometries  '+renderer.info.memory.textures+' textures',(40.556415-car.position.z/111050).toFixed(6)+', '+(-90.034846+car.position.x/84690).toFixed(6),city.audit+' live / bytes / freed',city.evictions+' evictions  '+current.slice(12,16).join('')+' contacts',Array.from(current.slice(0,3)).map(x=>x.toFixed(2)).join(' '),detail].join('\n')
   if(probe&&city.evictions===cycle*6&&cycle%2===0&&now>nextRun-1800&&now<nextRun+1000)console.log('Seam QA',cycle,debug.textContent)
   const next=T.MathUtils.clamp(ratio+(ms>37?-.1:ms<17?.05:0),1,Math.max(1,Math.min(1.5,devicePixelRatio)))
   if(next!==ratio){ratio=next;resize()}
   stats=now;frames=0
  }
 }
 await renderer.setAnimationLoop(frame)
}
game().catch(fail)
