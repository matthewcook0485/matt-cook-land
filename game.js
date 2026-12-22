import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {extent,gridIndex,sample,nearest} from './geo.js'
import {readProperties} from './properties.js'
import {district} from './district.js'
const $=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.12,155),renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:false})
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(275000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)}
resize();onresize=resize
scene.background=new T.Color(0xb9def0);scene.fog=new T.Fog(0xd2e5df,69,146)
scene.add(new T.HemisphereLight(0xfffaff,0xd8bf96,1.7))
let sun=new T.DirectionalLight(0xffe6bd,2.1);sun.position.set(-80,125,56);scene.add(sun)
let loader=new GLTFLoader(),kit={},mixer,actions={},actor,car=new T.Group(),world,terrain,y,P,travel=0,active='',tiles=new Map(),pending=new Set(),generation=0,keys={},joy=[0,0],look=0,tilt=.22,last=performance.now(),moving=false,ready=false
let shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x1c1b25,transparent:true,opacity:.35,depthWrite:false}))
shadow.rotation.x=-Math.PI/2;scene.add(shadow)
function vehicle(){
 function part(x,h,z,w,d,l,color){let o=new T.Mesh(new T.BoxGeometry(w,d,l),new T.MeshStandardMaterial({color}));o.position.set(x,h,z);car.add(o)}
 part(0,.69,0,1.88,.73,4.1,0xb74525);part(0,1.32,-.19,1.58,.64,2.17,0x29404b);part(0,1.67,-.19,1.68,.12,2.22,0xae4020)
 for(let s of [-1,1]){
 part(s*.8,1.3,-.3,.08,.7,.14,0xb74525);part(s*.65,.8,-2.07,.49,.22,.08,0x9f1814);part(s*.64,.82,2.07,.42,.18,.08,0xffecbc)
 for(let z of [-1.32,1.32])for(let r of [.39,.21]){
 let o=new T.Mesh(new T.CylinderGeometry(r,r,r>.3?.23:.25,18),new T.MeshStandardMaterial({color:r>.3?0x232328:0xaca692}));o.rotation.z=Math.PI/2;o.position.set(s*.9,.4,z);car.add(o)}}
 scene.add(car)
}
function makeTerrain(){
 let [x,z,w,h]=world.grid,g=new T.PlaneGeometry(352,352,44,44)
 g.rotateX(-Math.PI/2)
 let can=document.createElement('canvas');can.width=can.height=2048;let ctx=can.getContext('2d');ctx.fillStyle='#95aa67';ctx.fillRect(0,0,2048,2048)
 ctx.scale(2048/(w-1)/8,2048/(h-1)/8);ctx.translate(-x,-z)
 for(let [,,k,path] of world.map)if(k<0){ctx.fillStyle=k===-1?'#488b99':k===-2?'#85847c':'#6d994c';ctx.beginPath();path.forEach(([a,b])=>ctx.lineTo(a,b));ctx.fill()}
 let tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;terrain=new T.Mesh(g,new T.MeshLambertMaterial({map:tex}));scene.add(terrain)
}
function fitTerrain(){
 let [x,z,w,h]=world.grid,ox=Math.round(P.x/32)*32,oz=Math.round(P.z/32)*32
 if(terrain.position.x===ox&&terrain.position.z===oz&&terrain.userData.fit)return
 terrain.position.set(ox,0,oz);terrain.userData.fit=true
 let g=terrain.geometry,p=g.attributes.position,t=g.attributes.uv
 for(let i=0;i<p.count;i++){
 let a=p.getX(i)+ox,b=p.getZ(i)+oz
 p.setY(i,y(a,b));t.setXY(i,(a-x)/((w-1)*8),1-(b-z)/((h-1)*8))}
 t.needsUpdate=p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
}
let allowed,water,available,queue=[],wanted=new Map()
function clearTiles(){queue=[];generation++;pending.clear();for(let v of tiles.values())v.dispose();tiles.clear()}
function stream(){
 fitTerrain()
 const i=Math.floor(P.x/192),j=Math.floor(P.z/192),epoch=generation
 wanted=new Map()
 for(let n=0;n<3;n++)for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++){
 let k=a+'_'+b
 let range=Math.hypot(Math.max(0,Math.abs(P.x-a*192-96)-96),Math.max(0,Math.abs(P.z-b*192-96)-96))
 if(available.has(k)&&range<185)wanted.set(k,range<86)}
 for(let [k,v] of tiles)if(!wanted.has(k)){v.dispose();tiles.delete(k)}
 for(let [k,near] of wanted)if((!tiles.has(k)||near&&!tiles.get(k).detail)&&!pending.has(k)&&pending.size<4){
 pending.add(k)
 fetch('/'+world.id+'/'+k+'.json').then(r=>r.json()).then(rows=>{
 if(epoch===generation)queue.push([k,rows])
 }).catch(e=>{if(epoch===generation){pending.delete(k);fail(e)}})}
 // Limit scene construction and first upload to one 192 m package per frame.
 if(queue.length){
 let [k,rows]=queue.shift()
 pending.delete(k)
 if(wanted.has(k)){
 let v=district(rows,y,kit,wanted.get(k),world.name==='Canton'&&k==='0_0',world.id)
 tiles.get(k)?.dispose()
 tiles.set(k,v);scene.add(v.group)
 }}
 let here=i+'_'+j
 ready=!available.has(here)||tiles.has(here)
 if(ready)$('note').textContent=''
}
function save(){if(world&&P)localStorage.setItem('survey.1.'+world.id,JSON.stringify(P))}
async function load(id){
 save();clearTiles();world=null;ready=false;keys={};joy=[0,0];look=travel=0;tilt=.22;$('note').textContent='Loading '+id+'…'
 if(terrain){terrain.removeFromParent();terrain.geometry.dispose();terrain.material.map.dispose();terrain.material.dispose()}
 let [m,buf,boundary]=await Promise.all([fetch('/'+id+'/index.json').then(r=>r.json()),fetch('/'+id+'/ground.bin').then(r=>r.arrayBuffer()),fetch('/'+id+'/extent.json').then(r=>r.json())])
 if(m.id!==id)throw Error('Level mismatch')
 if(m.id==='canton'){
 const routes=await (await fetch('/canton/routes.json')).json()
 m.marks.push(...routes)
 if(!kit.properties)kit.properties=await readProperties(loader)
 }
 world=m;available=new Set(m.tiles);allowed=extent(boundary);water=gridIndex(m.map.filter(r=>r[2]===-1).map(r=>r[3]),96);y=sample(m.grid,new Int16Array(buf));makeTerrain()
 P=JSON.parse(localStorage.getItem('survey.1.'+id))||{...nearest(m.name==='Canton'?-26:0,35,m.map),yaw:Math.PI,driving:false}
 $('level').value=id;$('place').textContent=m.name+' · Illinois';$('data').href='/'+id+'/index.json'
 $('landmark').replaceChildren(...m.marks.map(([name],i)=>new Option(name,i)))
 $('go').disabled=!m.marks.length
 stream();mode();status()
}
function mode(){actor.visible=!P.driving;car.visible=P.driving;$('drive').textContent=P.driving?'Walk':'Drive'}
function toggle(){if(!ready)return
 if(!P.driving&&nearest(P.x,P.z,world.map).dist<8){let r=nearest(P.x,P.z,world.map);if(Math.cos(P.yaw-r.yaw)<0)r.yaw+=Math.PI;Object.assign(P,r)}
 P.driving=!P.driving;travel=look=0;mode();save()}
$('drive').onclick=toggle;$('center').onclick=()=>{look=0;tilt=.22}
function status(){
 let poi=world.marks.find(([,x,z,heading])=>heading==null&&Math.hypot(x-P.x,z-P.z)<70)
 $('info').hidden=!poi
 $('info').onclick=()=>{if(!poi)return
 let seen=new Set(JSON.parse(localStorage.getItem('visited.'+world.id)||'[]'))
 seen.add(poi.join('|'));localStorage.setItem('visited.'+world.id,JSON.stringify([...seen]))
 $('openMap').click();$('landmark').value=world.marks.indexOf(poi)
 $('fact').textContent=poi[0]+' · '+seen.size+' of '+world.marks.length+' places visited. '+(poi[0]==='Jones Park'?'The city square has a gazebo among mature maple and locust trees.':'')}
 let r=nearest(P.x,P.z,world.map);$('street').textContent=(r.name||'Side road')+(P.driving?' · '+Math.round(Math.abs(travel)*2.237)+' mph':'')}
function map(){
 let c=$('map').getContext('2d'),[x,z,w,h]=world.grid,s=Math.min(850/w,590/h)/8
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#183838';c.fillRect(0,0,860,600);c.translate(430,300);c.scale(s,s);c.translate(-x-w*4,-z-h*4)
 for(let [,,k,p] of world.map){
 c.beginPath();p.forEach(([a,b])=>c.lineTo(a,b));if(k<0){c.fillStyle=k===-1?'#4294b4':'#68845a';c.fill()}else{c.strokeStyle=k>=6?'#e4dabd':'#758680';c.lineWidth=Math.max(k,1/s);c.stroke()}}
 c.fillStyle='#ff7853';c.beginPath();c.arc(P.x,P.z,8/s,0,7);c.fill()
}
$('openMap').onclick=()=>{if(world){keys={};joy=[0,0];$('fact').textContent='';map();$('panel').showModal()}}
$('closeMap').onclick=()=>$('panel').close()
$('level').onchange=e=>{$('panel').close();load(e.target.value).catch(fail)}
$('go').onclick=()=>{let [,a,b,heading]=world.marks[$('landmark').value];if(heading==null){Object.assign(P,nearest(a,b,world.map));P.yaw=Math.atan2(a-P.x,b-P.z)}else Object.assign(P,{x:a,z:b,yaw:heading});look=travel=0;clearTiles();stream();$('panel').close();save()}
onkeydown=e=>{if(e.repeat)return;if(e.code==='KeyM')return $('panel').open?$('panel').close():$('openMap').click();if($('panel').open)return;keys[e.code]=1;if(e.code==='KeyE')toggle();if(e.code==='KeyF'&&!$('info').hidden)$('info').click();if(e.code==='KeyC')$('center').click()}
onkeyup=e=>delete keys[e.code];onblur=()=>{keys={};joy=[0,0];save()};onpagehide=save
for(let el of [$('pad'),$('scene')]){
 let start
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,look,tilt]}
 el.onpointermove=e=>{if(!start)return
 let x=e.clientX-start[0],z=e.clientY-start[1]
 if(el===$('pad'))joy=[x/Math.max(35,Math.abs(x)),-z/Math.max(35,Math.abs(z))]
 else{look=start[2]+x*.007;tilt=T.MathUtils.clamp(start[3]+z*.006,-.07,.9)}}
 el.onlostpointercapture=()=>{start=null;if(el===$('pad'))joy=[0,0]}
}
let audio
$('sound').onclick=async()=>{
 if(!audio){
 audio=new AudioContext();let buffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate),a=buffer.getChannelData(0),v=0
 for(let i=0;i<a.length;i++){v=.985*v+.015*(Math.random()-.5);a[i]=v*.6}
 let src=audio.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(audio.destination);src.start()
 }else await(audio.state==='running'?audio.suspend():audio.resume())
 $('sound').textContent=audio.state==='running'?'Mute':'Sound'}
function blocked(x,z,r){
 for(let t of tiles.values())if(t.hit(x,z,r))return true
 return water(x,z,r)
}
let tick=0
function frame(now){
 requestAnimationFrame(frame)
 let dt=Math.min(.06,(now-last)/1000);last=now
 if(!world||$('panel').open)return
 stream();if(!ready)return
 let forward=(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)+joy[1],turn=(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)+joy[0]
 let speed=P.driving?19:keys.ShiftLeft||joy[1]>.95?5.8:2.3
 travel=T.MathUtils.damp(travel,forward*speed,P.driving?2:14,dt)
 P.yaw-=turn*dt*(P.driving?1.4:2.35)
 let u=Math.sin(P.yaw),v=Math.cos(P.yaw),x=P.x+u*travel*dt,z=P.z+v*travel*dt
 if(Math.abs(travel)>.01){
 let tile=Math.floor(x/192)+'_'+Math.floor(z/192)
 if((tiles.has(tile)||!available.has(tile))&&!blocked(x,z,P.driving?1.25:.32)&&allowed(x,z)){P.x=x;P.z=z}else travel=0}
 let h=y(P.x,P.z)+.16,body=P.driving?car:actor
 shadow.position.set(P.x,h+.018,P.z);shadow.scale.setScalar(P.driving?1.32:.52)
 body.position.set(P.x,h,P.z);body.rotation.y=P.yaw
 let action=Math.abs(travel)<.2?'Idle':speed>4?'Run':'Walk'
 if(active!==action){if(active)actions[active].fadeOut(.15);actions[action].reset().fadeIn(.15).play();active=action}mixer.update(dt)
 const boom=P.driving?8:4.4,minClear=P.driving?3.4:1.65
 const clearance=angle=>{
  let dx=Math.sin(angle),dz=Math.cos(angle)
  for(let r=.18;r<boom;r+=.26)if(blocked(P.x-r*dx,P.z-r*dz,.14))return Math.max(.08,r-.28)
  return boom
 }
 let a=P.yaw+look,dist=clearance(a)
 // Slide around the obstruction instead of putting the eye inside the avatar.
 if(dist<minClear){
  for(let offset of [.55,-.55,1.1,-1.1,1.65,-1.65,2.2,-2.2,Math.PI]){
   let angle=P.yaw+look+offset,free=clearance(angle)
   if(free>dist){a=angle;dist=free}
   if(dist>=minClear+.65)break
  }
 }
 let s=Math.sin(a),c=Math.cos(a)
 actor.visible=!P.driving&&dist>.9;car.visible=P.driving&&dist>2.45
 cam.position.set(P.x-s*dist,Math.max(y(P.x-s*dist,P.z-c*dist)+.55,h+1.55+Math.sin(tilt)*dist),P.z-c*dist);cam.lookAt(P.x,h+1.63,P.z)
 for(let t of tiles.values())t.cull(P.x,P.z);renderer.render(scene,cam);if(!performance.getEntriesByName('first-world').length)performance.mark('first-world')
 if(++tick%12===0){status();save()}
}
function fail(e){console.error(e);$('note').textContent=e.message}
async function start(){
 await Promise.all(['pavilion','streetlight','sash','matt'].map(async k=>{
 let g=await loader.loadAsync('/'+k+'.glb')
 if(k!=='matt'){
 let map=new Map();g.scene.traverse(o=>{if(!o.isMesh)return
 let pos=o.geometry.attributes.position, idx=o.geometry.index
 let signature=pos.count+'-'+idx?.count+'-'+Array.from(pos.array).join(',')+'-'+Array.from(idx?.array||[]).join(',')+'-'+Array.from(o.geometry.attributes.normal.array).join(',')
 if(map.has(signature))o.geometry=map.get(signature);else map.set(signature,o.geometry)})
 }
 kit[k]=g.scene
 if(k==='matt'){
 actor=new T.Group();scene.add(actor);let box=new T.Box3().setFromObject(g.scene),scale=1.8/(box.max.y-box.min.y)
 g.scene.scale.multiplyScalar(scale);g.scene.position.y=-box.min.y*scale;actor.add(g.scene)
 mixer=new T.AnimationMixer(g.scene);for(let clip of g.animations)actions[clip.name]=mixer.clipAction(clip)}
 }))
 vehicle();await load(location.search==='?pilot'?'pilot':'canton');requestAnimationFrame(frame)
}
start().catch(fail)
