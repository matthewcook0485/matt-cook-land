import {laneStops} from './local-lanes.js'
import {flightRenderer} from './flight.js'
import {evidence} from './evidence.js'
import {streetLink,roadIndex} from './atlas.js'
const $=id=>document.getElementById(id),{hypot,min,max,cos,sin,atan2,exp,PI}=Math
const clamp=(v,l,r)=>max(l,min(v,r)),norm=s=>s.toLowerCase().replace(/[^\w ]/g,'').replace(/\b(north|south|west|east|avenue|street|road|drive|court)\b/g,v=>({avenue:'ave',street:'st',road:'rd',drive:'dr',court:'ct'})[v]||v[0]).trim().replace(/ +/g,' ')
const angle=a=>atan2(sin(a),cos(a))
export function flyUI({nav,ground,places,read,land,clear,note,software}){
 const dialog=$('flight'),canvas=$('airView'),input=$('airSearch'),matches=$('airMatches'),keys=new Set(),touch=new Map()
 const {snap,edges}=nav.network,streets=roadIndex(edges).roads
 const data=fetch('blocks.json').then(r=>r.ok?r.json():null).catch(()=>null)
 const C={x:0,z:0,d:320,yaw:0,tilt:.92,relief:false,scan:false},dest={...C}
 const lines=fetch('sightlines.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
 let paired={},ready=false,other=false
 const byCode=new Map()
 let gpu,selection=null,all=[],photos=[],queue=[],byStreet={},byId=new Map(),search=[],spin=false,loop=0,mode=false,current=null
 let redraw=true,frameTime=0,intervals=[],fps='',lastMeter=0
 function prepare(blocks){
  if(ready)return
  ready=true
  for(const [name,rows] of Object.entries(blocks)){
   const seq=byStreet[name]=[]
   for(const [id,X,Z,U,V,part] of rows){
    const ref=evidence(id,part)
    const point={id:'ring-'+id+(part||''),kind:'Building',ring:id,name:ref?.label||name,x:X*.01,z:Z*.01,angle:atan2(U-X,V-Z),look:[U*.01,V*.01,id],street:name,ref}
    point.exact=!!laneStops[id]
    point.code=id+(part?'-'+part:'')
    byCode.set(point.code,point)
    seq.push(point);all.push(point);if(ref?.photo)photos.push(point)
    if(!byId.has(id))byId.set(id,point)
   }
  }
  search=[...all.filter(p=>p.ref),...places,...streets].map(p=>({p,k:norm(p.name)}))
 }
 async function loadStops(){
  const [b,rays]=await Promise.all([data,lines])
  if(!b)throw Error('Street list unavailable')
  prepare(b);paired=rays
  return b
 }
 async function walk(code,alternate=false){
   try{
     await loadStops()
     const p=byCode.get(String(code))
     if(!p)return false
     mode=false;describe(p);return visit(p,alternate)
   }catch{note('Street camera unavailable');return false}
 }
 const get=(x,z,yaw)=>{
  const s=snap([x,z]);return {x:s.point[0],z:s.point[1],angle:yaw,kind:'Pin',street:s.edge.name,name:s.edge.name||'Canton'}
 }
 function closeRows(){
  $('rowTour').hidden=true;$('takeoff').hidden=false;current=null
 }
 function visit(p,alternate=false){
  if(!p)return false
  if(dialog.open)dialog.close()
  const alt=paired[p.code]
  other=!!(alternate&&alt)
  const x=other?alt[0]*.01:p.x,z=other?alt[1]*.01:p.z
  const spot=other?{...p,x,z,angle:atan2(p.look[0]-x,p.look[1]-z)}:p
  if(!land(spot)){closeRows();return false}
  current=p
  $('rowPano').href=streetLink(spot.x,spot.z,spot.angle||0)
  $('otherSide').hidden=!alt
  $('otherSide').setAttribute('aria-pressed',String(other))
  if(p.code){
    try{const url=new URL(location.href);url.hash=(other?'angle-':'walk-')+p.code;history.replaceState(null,'',url)}catch{}
    if(alt===null)note('Another building may hide this roof. Tap the street name to fly over.')
    else if(other)note('Second angle · '+p.name)
  }
  $('rowTour').hidden=false;$('takeoff').hidden=true
  $('rowShow').textContent=(p.ref?.photo?'● ':'')+p.name
  $('rowShow').title=p.ref?.note||'View this area from above'
  $('backOne').disabled=$('forthOne').disabled=!queue.length
  return true
 }
 function describe(p){
  selection=p
  let seq=byStreet[p.street]||[]
  queue=mode?photos:seq
  let n=queue.indexOf(p)
  $('photoRun').classList.toggle('on',mode)
  $('photoRun').textContent=mode?'All roofs':'Photo tour'
  $('airStreet').textContent=p.street||p.name
  $('airKind').textContent=(p.ref?.photo?'Photo reference':p.ref?'Location reference':p.ring!==undefined?'Aerial only':'Canton · Illinois')+(n<0?'':'   /   '+(n+1)+' of '+queue.length)
  $('airTitle').textContent=p.ring!==undefined&&!p.ref?'Footprint '+p.ring:p.name
  $('airCaption').textContent=p.ref?.note||(p.ring!==undefined?'The roof is mapped. The street-facing wall and building height are estimates.':'Drag to fly, pinch or scroll to zoom, and tap a roof. The arrows follow the nearest street.')
  if(p.code&&paired[p.code]===null)$('airCaption').textContent='Another building crosses the street sightline. '+$('airCaption').textContent
  $('airSource').hidden=!p.ref
  if(p.ref)$('airSource').href=p.ref.source
  $('airPano').href=streetLink(p.x,p.z,p.angle||0)
  $('previousRoof').disabled=$('nextRoof').disabled=!queue.length
 }
 function focus(p,dist=156,instant=false){
  if(p.kind==='Street'){
   const rows=byStreet[p.name]||[]
   p=rows.find(v=>v.ref?.photo)||rows.find(v=>v.ref)||rows[0]||{...p,street:p.name}
  }
  if(p.look&&p.ring===undefined)p=byId.get(p.look[2])||p
  if(!p.street)p={...p,street:snap([p.x,p.z]).edge.name}
  describe(p)
  const [x,z]=p.look||[p.x,p.z]
  dest.x=x;dest.z=z;dest.d=dist
  dest.yaw=p.look?p.angle:p.angle??0
  if(instant||matchMedia('(prefers-reduced-motion:reduce)').matches||hypot(C.x-x,C.z-z)>1500)Object.assign(C,dest)
  redraw=true
 }
 function next(dir,walk=false){
  if(!queue.length)return
  let i=queue.indexOf(selection)
  if(i<0){
   let best=Infinity
   for(let j=0;j<queue.length;j++){
    let d=hypot(queue[j].x-selection.x,queue[j].z-selection.z)
    if(d<best){best=d;i=j-dir}
   }
  }
  const p=queue[(i+dir+queue.length)%queue.length]
  if(walk){describe(p);visit(p)}
  else focus(p,clamp(C.d,100,240))
 }
 function dismiss(){matches.hidden=true;input.blur();input.value=''}
 function fill(){
  const q=norm(input.value),list=search.filter(v=>v.k.includes(q)).sort((a,b)=>a.k.indexOf(q)-b.k.indexOf(q)||a.k.length-b.k.length)
  matches.replaceChildren();matches.hidden=false
  const choices=q?list.slice(0,50):['W Vine St','N Main St','E Side Sq','Johnson Ct','Jones Park','Canton High School','Canton Lake'].map(s=>search.find(v=>v.p.name===s)).filter(Boolean)
  for(const {p} of choices){
   const b=document.createElement('button'),tag=document.createElement('span')
   tag.textContent=p.kind==='Street'?(byStreet[p.name]?.length||0)+' stops':p.ref?.photo?'Photo':p.ref?'Site':'Place'
   b.type='button';b.append(p.name,tag)
   b.onclick=()=>{dismiss();mode=false;focus(p,p.kind==='Street'?202:p.ref?150:330)}
   matches.append(b)
  }
  if(!choices.length)matches.textContent='No matches'
 }
 input.oninput=input.onfocus=fill
 $('skyFind').onsubmit=e=>{e.preventDefault();matches.querySelector('button')?.click()}
 function bind(id,fn){$(id).onclick=()=>{dismiss();fn()}}
 bind('photoRun',()=>{
  mode=!mode
  if(mode)focus(selection.ref?.photo?selection:(photos.find(p=>p.street===selection.street)||photos.find(p=>p.street==='W Vine St')||photos[0]))
  else describe(selection)
 })
 bind('previousRoof',()=>next(-1));bind('nextRoof',()=>next(1))
 bind('land',()=>visit(selection))
 bind('forthOne',()=>next(1,true));bind('backOne',()=>next(-1,true))
 bind('otherSide',()=>visit(current,!other))
 bind('rowShow',()=>open(current));bind('exitRow',closeRows)
 bind('takeoff',()=>open())
 function zoom(k){dest.d=clamp(dest.d*k,79,5200);redraw=true}
 bind('lower',()=>zoom(.64));bind('higher',()=>zoom(1.56))
 function rotate(b){spin=b;$('airSpin').setAttribute('aria-pressed',String(b));intervals=[];frameTime=0;fps=''}
 bind('north',()=>{rotate(false);dest.yaw=0})
 bind('tilt',()=>{dest.tilt=dest.tilt>1.2?.74:dest.tilt<.8?1.05:PI/2})
 for(const [btn,k,alt] of [['relief','relief','scan'],['aerialScan','scan','relief']])bind(btn,()=>{
  C[k]=dest[k]=!C[k];C[alt]=dest[alt]=false
  $('relief').setAttribute('aria-pressed',String(C.relief));$('aerialScan').setAttribute('aria-pressed',String(C.scan))
  if(C.scan){dest.d=min(dest.d,690);dest.tilt=min(dest.tilt,.79)}
  redraw=true
 })
 bind('airSpin',()=>rotate(!spin))
 canvas.onwheel=e=>{e.preventDefault();zoom(exp(clamp(e.deltaY,-140,140)*.0035))}
 let dragged=false
 function pan(dx,dy){
  const s=C.d*2/(1.91*canvas.clientHeight),a=-dx*s,b=dy*s/sin(C.tilt)
  dest.x+=a*cos(C.yaw)+b*sin(C.yaw);dest.z+=-a*sin(C.yaw)+b*cos(C.yaw)
  const d=hypot(dest.x-575,dest.z-675)
  if(d>5240){dest.x=575+(dest.x-575)*5240/d;dest.z=675+(dest.z-675)*5240/d}
  mode=false;redraw=true
 }
 function tap(e){
  const a=(e.clientX-canvas.clientWidth*.5)*2/1.91/canvas.clientHeight
  const b=(canvas.clientHeight*.5-e.clientY)*2/1.91/canvas.clientHeight
  let x=C.x,z=C.z
  for(let i=0;i<4;i++){
   const dh=ground(x,z)-ground(C.x,C.z),D=sin(C.tilt),L=cos(C.tilt)
   const v=(b*C.d-dh*(L+b*D))/(D-b*L),u=a*(C.d+v*L-dh*D)
   x=C.x+u*cos(C.yaw)+v*sin(C.yaw);z=C.z-u*sin(C.yaw)+v*cos(C.yaw)
  }
  if(hypot(x-575,z-675)>5246)return
  let best,score=min(36,C.d*.048)
  for(const [id,[u,v]] of gpu.area){
   const d=hypot(x-u,z-v)
   if(d>240)continue
   let hit=false,r=nav.footprints[id]
   for(let i=2,j=r.length-2;i<r.length;j=i,i+=2){
    let A=r[i]*.01,B=r[i+1]*.01,X=r[j]*.01,Z=r[j+1]*.01
    if((B>z)!=(Z>z)&&x<(X-A)*(z-B)/(Z-B)+A)hit=!hit
   }
   if(hit||d<score){score=d;best=byId.get(id);if(hit)break}
  }
  mode=false
  if(best){
   if(best.ring===5205||best.ring===5123){
    best=all.filter(p=>p.ring===best.ring).sort((a,b)=>Math.abs(x-a.look[0])-Math.abs(x-b.look[0]))[0]
   }
   focus(best,min(230,C.d))
  }
  else{dest.x=x;dest.z=z;describe(get(x,z,C.yaw));redraw=true}
 }
 canvas.onpointerdown=e=>{dismiss();canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);dragged=touch.size>1}
 canvas.onpointermove=e=>{
  const old=touch.get(e.pointerId);if(!old)return
  const dx=e.clientX-old[0],dy=e.clientY-old[1]
  if(!dragged&&hypot(dx,dy)<5)return
  dragged=true
  if(touch.size===2){
   let other=[...touch.values()].find(p=>p!==old),a=old[0]-other[0],b=old[1]-other[1]
   zoom(hypot(a,b)/max(1,hypot(a+dx,b+dy)))
   dest.yaw+=angle(atan2(b+dy,a+dx)-atan2(b,a))
  }else if(e.shiftKey||e.buttons===2){dest.yaw+=dx*.007;dest.tilt=clamp(dest.tilt+dy*.004,.72,PI/2)}
  else{pan(dx,dy);describe(get(dest.x,dest.z,C.yaw))}
  touch.set(e.pointerId,[e.clientX,e.clientY])
 }
 canvas.onpointerup=e=>{if(!dragged&&touch.has(e.pointerId))tap(e);touch.delete(e.pointerId)}
 canvas.onpointercancel=canvas.onlostpointercapture=e=>touch.delete(e.pointerId)
 canvas.oncontextmenu=e=>e.preventDefault()
 dialog.addEventListener('keydown',e=>{
  if(e.target===input)return
  const key=e.key.toLowerCase()
  if(key.startsWith('arrow'))e.preventDefault()
  keys.add(key)
  if(key==='['||key===']')next(key===']'?1:-1)
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',()=>keys.clear())
 addEventListener('resize',()=>redraw=true)
 let last=0
 function draw(now){
  if(!dialog.open)return
  const dt=min(.1,(now-last)/1000);last=now
  const k=(a,b)=>Number(keys.has(a)||keys.has(b))
  const f=k('w','arrowup')-k('s','arrowdown'),r=k('d','arrowright')-k('a','arrowleft')
  if(f||r){pan(-r*dt*350,f*dt*350);describe(get(dest.x,dest.z,C.yaw))}
  if(spin)dest.yaw+=dt*.28
  const weight=1-exp(-dt*10)
  let changed=redraw||spin;redraw=false
  for(const axis of ['x','z','yaw','d','tilt']){
   const gap=axis==='yaw'?angle(dest[axis]-C[axis]):dest[axis]-C[axis]
   if(Math.abs(gap)>.0001){C[axis]+=gap*weight;changed=true}
   else C[axis]=dest[axis]
  }
  gpu.render(C,changed)
  if(changed&&frameTime)intervals.push(now-frameTime)
  frameTime=changed?now:0
  if(changed)$('north').firstElementChild.style.transform='rotate('+(-C.yaw)+'rad)'
  if(now-lastMeter>350){
   lastMeter=now
   if(intervals.length>=16||intervals.length>=6&&intervals.reduce((a,b)=>a+b,0)>1150){
    const duration=intervals.reduce((s,v)=>s+v,0),rate=1000*intervals.length/duration
    fps=Math.round(rate)+' FPS';if(rate<28&&spin)gpu.reduce()
    intervals=[]
   }
   $('airStatus').textContent=(gpu.status()?gpu.status()+' · ':'')+Math.round(C.d*sin(C.tilt))+' m'+(fps?' · '+fps:'')
  }
  loop=requestAnimationFrame(draw)
 }
 dialog.addEventListener('close',()=>{cancelAnimationFrame(loop);keys.clear();touch.clear();rotate(false);dismiss();gpu?.trim()})
 async function open(p){
  clear()
  try{
   if(!gpu){const b=await loadStops();gpu=flightRenderer(canvas,ground,nav.footprints,b,software)}
   if(dialog.open)return
   const {x,z,yaw}=read()
   if(p!==current)mode=false
   if(typeof p==='string')p=all.find(v=>v.id===p)
   dialog.showModal();$('flyClose').focus();focus(p||get(x,z,yaw),p?.look?165:347,true)
   if(!p){C.x=dest.x=x;C.z=dest.z=z}
   last=performance.now()-16;loop=requestAnimationFrame(draw)
  }catch(e){note(e.message);console.error(e)}
 }
 return {open,closeRows,walk,update:(x,z)=>{
   if(!current)return
   const q=other&&paired[current.code]
   if(hypot(x-(q?q[0]*.01:current.x),z-(q?q[1]*.01:current.z))>32)closeRows()
 }}
}
