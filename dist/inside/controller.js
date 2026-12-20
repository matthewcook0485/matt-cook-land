import {viewFor} from './views.js'
import {buildings,doors} from './places.js'
import {floorplan} from './geometry.js'
import {roomScene} from './render.js'
const $=id=>document.getElementById(id)
const {max,min,cos,sin,hypot,PI,abs,atan2}=Math, clamp=(x,a,b)=>max(a,min(b,x))
const key='canton.visitor.1'
function hash(value){try{const u=new URL(location.href);u.hash=value;history.replaceState(null,'',u)}catch{}}
function text(el,s){if(el.textContent!==s)el.textContent=s}
export function interiors(engine,audio,efficient){
 const ui=$('indoor'),guide=$('destinationList'),stick=$('roomStick'),sheet=$('roomStory')
 const held=new Set(),visited=new Set()
 try{for(const s of JSON.parse(localStorage.getItem(key)||'[]'))visited.add(s)}catch{}
 const player={x:0,z:0,yaw:0,pitch:0,pace:0,stride:0}
 let current,site,plan,model,loading=false,walkX=0,walkY=0,last=0,action=null,firstExit=null,callbacks={},startPoint
 let mapDirty=true,down=null,joy=null,quiet=0,card=null
 function stamp(k){visited.add(k);try{localStorage.setItem(key,JSON.stringify([...visited]))}catch{}}
 function stop(){
   held.clear();walkX=walkY=0;down=joy=null;player.pace=0
   stick.firstElementChild.style.transform=''
 }
 function menu(){
   if(loading)return
   guide.replaceChildren()
   for(const d of buildings){
     const node=document.createElement('div')
     node.className='roomListing'
     const head=document.createElement('button'),street=document.createElement('button')
     const badge=document.createElementNS('http://www.w3.org/2000/svg','svg')
     badge.setAttribute('viewBox','0 0 48 48')
     const use=document.createElementNS('http://www.w3.org/2000/svg','use')
     use.setAttribute('href','#art-'+d.id);badge.append(use)
     head.append(badge)
     const label=document.createElement('span')
     for(const s of [d.name,d.address+' · '+d.space]){
       const line=document.createElement(s===d.name?'strong':'small')
       line.textContent=s;label.append(line)
     }
     head.append(label)
     head.setAttribute('aria-label','Enter '+d.name)
     if(visited.has(d.id))head.dataset.visited='yes'
     const action=document.createElement('b');action.textContent=site?.id===d.id?'Here':visited.has(d.id)?'Revisit':'Enter'
     head.append(action)
     head.onclick=()=>{
       $('rooms').close()
       if(site?.id===d.id)return
       enter(d)
     }
     street.innerHTML='<svg viewBox="0 0 24 24"><use href="#pin"/></svg>'
     street.title='Visit the entrance on foot';street.setAttribute('aria-label','Go to the entrance of '+d.name)
     street.onclick=()=>{$('rooms').close();if(current)leave(d);else callbacks.go?.(d)}
     node.append(head,street);guide.append(node)
   }
   $('venueCount').textContent=buildings.filter(d=>visited.has(d.id)).length+' of '+buildings.length+' visited'
   stop();callbacks.clear?.()
   if($('trips').open)$('trips').close()
   $('rooms').showModal()
 }
 function reset(){
   const [x,z,a]=startPoint
   Object.assign(player,{x,z,yaw:a,pitch:.016,stride:0,pace:0,seated:false})
   stop();last=0
 }
 const manual=$('manual'),keyboard='awsedftgyhujk'
 const playNote=i=>{
   const b=manual.children[i]
   b.classList.add('struck')
   clearTimeout(b.timeout);b.timeout=setTimeout(()=>b.classList.remove('struck'),230)
   audio.start();audio.organKey(i);quiet=40
 }
 let white=0
 for(const [i,n] of ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B','C'].entries()){
   const b=document.createElement('button'),black=n.includes('♯')
   b.textContent=keyboard[i].toUpperCase()
   b.className=black?'sharp':'natural';b.style.left=(white-(black?.325:0))*12.5+'%'
   b.title=n+(i<12?'4':'5')+' ('+b.textContent+')';b.setAttribute('aria-label',b.title)
   b.onpointerdown=e=>{e.preventDefault();playNote(i)}
   b.onclick=e=>{if(e.detail===0)playNote(i)}
   manual.append(b)
   if(!black)white++
 }
 function dismiss(){card=null;sheet.hidden=true;manual.hidden=true;quiet=0}
 function sit(on){
   stop();dismiss()
   if(on){
     Object.assign(player,{x:.982,z:6.56+6*.962,yaw:0,pitch:0,seated:true})
     tooltip('Row 7  ·  Move to stand up')
   }else{
     player.x=0;player.seated=false
   }
   mapDirty=true
 }
 $('takeSeat').onclick=()=>sit(!player.seated)
 function inspect(){
   if(action?.exit)return leave(action.exit)
   if(!action)return
   if(card===action)return dismiss()
   const k=site.id+'/'+action.id
   stamp(k);mapDirty=true
   audio.indoorAction(action.sound)
   text($('exhibitCount'),progress())
   if(action.sound==='projector'&&model.show){
     const on=model.show.toggle()
     player.yaw=0;player.pitch=0
     tooltip(on?'Now showing  •  First Light':'Projection paused  •  First Light')
     return
   }
   card=action
   manual.hidden=card.sound!=='organ'
   if(!manual.hidden)stop()
   $('storyName').textContent=card.title
   $('storyNote').textContent=card.body+(manual.hidden?'':' Tap the keys or play the letters shown.')
   sheet.hidden=false;quiet=manual.hidden?14:40
 }
 function tooltip(s){$('roomHint').textContent=s;$('roomHint').hidden=false;last=3.5}
 function progress(){return plan.spots.filter(p=>visited.has(site.id+'/'+p.id)).length+' / '+plan.spots.length+' found'}
 function updateLabel(dt){
   if(!$('roomHint').hidden&&(last-=dt)<=0)$('roomHint').hidden=true
   if(card&&((quiet-=dt)<=0||hypot(player.x-card.x,player.z-card.z)>card.range+1.35))dismiss()
   const {x,z}=player
   let pick=plan.closest(x,z)
   const seat=$('takeSeat'),canSit=!!(model.show&&(player.seated||pick?.sound==='projector'||(z>5.96&&z<18.75&&abs(x)<.67)))
   if(seat.hidden!==!canSit)seat.hidden=!canSit
   if(canSit)text(seat,player.seated?'Stand up':'Take a seat')
   if(player.seated)pick=plan.spots.find(s=>s.sound==='projector')
   if(abs(x-(plan.room.doorX||0))<1.34&&z<1.2&&cos(player.yaw)<-.25)pick={exit:buildings.find(o=>o.id===site.id)}
   if(site.id==='wesley'&&x>10.78&&abs(z-3.4)<.95&&sin(player.yaw)>.25)pick={exit:doors.find(o=>o.id==='wesley'&&o.spawn)}
   if(site.id==='depot'&&z>plan.room.depth-1.2&&cos(player.yaw)>.2){
     const gate=doors.find(q=>q.id==='depot'&&q.spawn&&abs(x-q.spawn[0])<.86)
     if(gate)pick={exit:gate}
   }
   action=pick
   if($('roomAct').hidden!==!pick)$('roomAct').hidden=!pick
   if(pick)text($('roomAct').querySelector('kbd'),manual.hidden?'E':'Esc')
   if(pick)text($('roomActText'),pick.exit?'Step outside':pick===card?'Close':pick.sound==='projector'&&model.show?.playing?'Pause projector':pick.label)
 }
 function mini(){
   const m=$('plan'),c=m.getContext('2d'),{width:w,depth:d,doorX=0}=plan.room
   const s=224/max(w,d),x0=128,z0=128+d*s/2
   c.clearRect(0,0,256,256)
   c.save();c.translate(x0,z0);c.scale(s,-s)
   c.fillStyle='#f8ecd926';c.strokeStyle='#efe4ca';c.lineWidth=2/s
   c.fillRect(-w/2,0,w,d);c.strokeRect(-w/2,0,w,d)
   c.fillStyle='#95b0b2a8'
   for(const q of plan.blocks){
     c.save();c.translate(q.x,q.z);c.rotate(-q.yaw)
     c.fillRect(-q.w/2,-q.d/2,q.w,q.d);c.restore()
   }
   c.fillStyle='#ffd173';c.fillRect(doorX-.93,-2/s,1.86,5/s)
   for(const gate of doors)if(gate.id===site.id&&gate.spawn){
     if(site.id==='wesley')c.fillRect(w/2-3/s,gate.spawn[1]-.88,5/s,1.76)
     else c.fillRect(gate.spawn[0]-.75,d-3/s,1.5,5/s)
   }
   for(const spot of plan.spots){
     c.fillStyle=visited.has(site.id+'/'+spot.id)?'#79e2ba':'#ffca64'
     c.beginPath();c.arc(spot.x,spot.z,(action===spot?9:6)/s,0,PI*2);c.fill()
   }
   c.translate(player.x,player.z);c.rotate(-player.yaw)
   c.beginPath();c.moveTo(0,0);c.lineTo(-22/s,34/s);c.lineTo(22/s,34/s);c.closePath();c.fillStyle='#ffffff58';c.fill()
   c.beginPath();c.moveTo(0,13/s);c.lineTo(9/s,-10/s);c.lineTo(0,-6/s);c.lineTo(-9/s,-10/s);c.closePath()
   c.fillStyle='white';c.strokeStyle='#183541';c.lineWidth=2.5/s;c.fill();c.stroke();c.restore()
 }
 function render(){
   if(document.hidden||!current||loading||$('rooms').open)return
   const dt=min(.115,max(.001,engine.getDeltaTime()*.001)),p=player
   const key=(...keys)=>+keys.some(k=>held.has(k))
   const f=key('arrowup','w')-key('arrowdown','s')+walkY,h=key('d')-key('a')+walkX
   if(p.seated&&hypot(f,h)>.1)sit(false)
   const r=key('arrowright','l')-key('arrowleft','j')
   p.yaw+=r*dt*1.87
   p.pitch=clamp(p.pitch+dt*(key('k')-key('i')),-1.5,1.25)
   const mag=hypot(f,h),length=max(1,mag)
   const speed=(key('shift')?3.35:1.77)/length
   const dx=(f*sin(p.yaw)+h*cos(p.yaw))*speed*dt,dz=(f*cos(p.yaw)-h*sin(p.yaw))*speed*dt
   const n=Math.ceil(hypot(dx,dz)/.088),x=p.x,z=p.z
   for(let i=0;i<n;i++){
     const X=p.x+dx/n,Z=p.z+dz/n
     if(!plan.blocked(X,p.z))p.x=X
     if(!plan.blocked(p.x,Z))p.z=Z
   }
   const moved=hypot(p.x-x,p.z-z)
   p.pace+=(moved/dt-p.pace)*min(1,13*dt)
   p.stride+=moved
   if(mag>.1&&cos(p.yaw)<-.60&&p.z<.54&&dz<0&&abs(p.x-(plan.room.doorX||0))<.91)return leave(buildings.find(o=>o.id===site.id))
   if(site.id==='wesley'&&p.x>11.52&&abs(p.z-3.4)<.8&&dx>0&&sin(p.yaw)>.6)return leave(doors.find(o=>o.id==='wesley'&&o.spawn))
   if(site.id==='depot'&&p.z>plan.room.depth-.42&&dz>0&&cos(p.yaw)>.6){
     const exit=doors.find(d=>d.id==='depot'&&d.spawn&&abs(p.x-d.spawn[0])<.7)
     if(exit)return leave(exit)
   }
   audio.room(dt,site.id,p.pace,model.show?.playing)
   const drawn=model.render(p,dt);updateLabel(dt)
   if((drawn||mapDirty)&&!ui.classList.contains('minimal')){mini();mapDirty=false}
 }
 async function enter(d,first=false,inspectId=0){
   if(!d||loading)return
   loading=true;stop();dismiss()
   if(!current)callbacks.start?.(d)
   const curtain=$('transition')
   curtain.hidden=false;curtain.textContent=d.name
   try{
     const {room}=await d.load(),p=floorplan(room)
     const start=d.spawn||room.spawn
     if(p.blocked(start[0],start[1]))throw Error('Entry obstructed')
     const next=roomScene(engine,p,d.id,efficient)
     model?.dispose();model=next;plan=p;site=d;startPoint=start
     const previous=current
     current=true;stamp(d.id);reset();action=null;$('roomAct').hidden=true;$('takeSeat').hidden=true
     $('indoorName').textContent=d.name
     $('indoorSpace').textContent=room.space
     $('exhibitCount').textContent=progress()
     $('roomNotes').href='interiors.html#'+d.id
     $('roomInfo').title=room.intro
     $('load').hidden=true;$('hud').hidden=true;ui.hidden=false
     ui.classList.remove('minimal','widePlan');$('roomFocus').setAttribute('aria-label','Hide interior controls')
     $('roomGuide').setAttribute('aria-label','Enlarge floor plan')
     $('roomMute').setAttribute('aria-label',audio.muted?'Enable interior sounds':'Mute interior sounds')
     $('roomMute').querySelector('use').setAttribute('href',audio.muted?'#mute':'#volume')
     hash('inside-'+d.id);audio.indoorAction('enter')
     const where=viewFor(d.id,p,inspectId)
     if(where&&!p.blocked(where[0],where[1])){
       const [x,z,yaw,pitch]=where
       Object.assign(player,{x,z,yaw,pitch});hash('inside-'+d.id+'-'+inspectId)
       tooltip(p.spots[inspectId-1].title)
     }else{tooltip(room.intro);last=5.6}
     if(!previous)engine.runRenderLoop(render)
   }catch(e){
     console.error('Interior unavailable',e)
     if(!current){
       if(first){firstExit?.(d);firstExit=null}
       else callbacks.outside?.(d)
     }
     $('notice').textContent='Room unavailable. Returning to the entrance.';$('notice').hidden=false
   }finally{curtain.hidden=true;loading=false}
 }
 function leave(exit=site){
   if(loading||!current)return
   current=false;stop();dismiss()
   engine.stopRenderLoop(render)
   model.dispose();model=plan=null;site=null;ui.hidden=true
   hash('door-'+exit.id);audio.indoorAction('enter')
   if(firstExit){
     $('load').hidden=false;$('progress').textContent='Stepping outside in Canton'
     const resume=firstExit;firstExit=null;resume(exit)
   }else callbacks.outside?.(exit)
 }
 function motion(el,isStick){
   el.addEventListener('pointerdown',e=>{
     if((isStick?joy:down)||!current)return
     try{el.setPointerCapture(e.pointerId)}catch{return}
     if(isStick){joy=e.pointerId;setStick(e)}
     else down={id:e.pointerId,x:e.clientX,y:e.clientY}
   })
   function setStick(e){
     const a=stick.getBoundingClientRect(),x=(e.clientX-a.left-a.width/2)/(a.width*.36),y=(e.clientY-a.top-a.height/2)/(a.width*.36)
     const l=max(1,hypot(x,y));walkX=x/l;walkY=-y/l
     stick.firstElementChild.style.transform='translate('+walkX*a.width*.28+'px,'+-walkY*a.height*.28+'px)'
   }
   el.addEventListener('pointermove',e=>{
     if(isStick&&joy===e.pointerId)setStick(e)
     else if(!isStick&&down?.id===e.pointerId){
       const k=e.pointerType==='touch'?.0074:.0047
       player.yaw+=(e.clientX-down.x)*k
       player.pitch=clamp(player.pitch+(e.clientY-down.y)*k,-1.5,1.25)
       down.x=e.clientX;down.y=e.clientY
     }
   })
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
     if((isStick?joy:down?.id)!==e.pointerId)return
     if(isStick){walkX=walkY=0;stick.firstElementChild.style.transform='';joy=null}
     else down=null
   }
 }
 motion($('roomLook'),false);motion(stick,true)
 $('roomAct').onclick=()=>action?.exit?leave(action.exit):inspect()
 $('closeRoomCard').onclick=dismiss
 $('roomExit').onclick=()=>leave()
 $('roomInfo').onclick=()=>{
   if(card)return dismiss()
   card={x:player.x,z:player.z,range:1}
   $('storyName').textContent=plan.room.space
   $('storyNote').textContent=plan.room.intro+' Walk up to a gold point on the plan to explore. Use the stick or WASD to move and drag to look. This room is a reconstruction.'
   sheet.hidden=false;quiet=30
 }
 $('roomMute').onclick=()=>{
   const muted=audio.toggle()
   for(const id of ['roomMute','sound'])$(id).querySelector('use').setAttribute('href',muted?'#mute':'#volume')
   $('roomMute').setAttribute('aria-pressed',String(muted))
   $('roomMute').setAttribute('aria-label',muted?'Enable interior sounds':'Mute interior sounds')
   $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
 }
 $('roomOpen').onclick=$('roomList').onclick=menu
 $('closePlaces').onclick=()=>$('rooms').close()
 $('roomFocus').onclick=()=>{mapDirty=true;$('roomFocus').setAttribute('aria-label',ui.classList.toggle('minimal')?'Show interior controls':'Hide interior controls')}
 $('roomReset').onclick=()=>{reset();dismiss();tooltip('Back at the entrance')}
 $('roomGuide').onclick=()=>{$('roomGuide').setAttribute('aria-label',ui.classList.toggle('widePlan')?'Shrink floor plan':'Enlarge floor plan')}
 addEventListener('blur',stop)
 addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',stop)
 addEventListener('pointerdown',audio.start,{capture:true,passive:true})
 addEventListener('keydown',e=>{
   if(!current&&!loading)return
   e.stopImmediatePropagation()
   if(loading||$('rooms').open||e.altKey||e.metaKey||e.ctrlKey)return
   audio.start()
   const k=e.key.toLowerCase()
   if(!manual.hidden&&k.length===1&&keyboard.includes(k)){
     e.preventDefault()
     if(!e.repeat)playNote(keyboard.indexOf(k))
     return
   }
   if(k.startsWith('arrow')||k===' '||k==='escape')e.preventDefault()
   held.add(k)
   if(e.repeat)return
   if(k==='escape'){if(card)dismiss();else if(ui.classList.contains('minimal'))$('roomFocus').click();else if(player.seated)sit(false);else leave()}
   if((k==='e'||k===' ')&&action)$('roomAct').click()
   if(k==='h')$('roomFocus').click()
   if(k==='r')$('roomReset').click()
   if(k==='m')$('roomGuide').click()
   if(k==='v')$('roomMute').click()
   if(k==='b')menu()
 },true)
 addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
 return {get active(){return current||loading},attach(fn){callbacks=fn},enter,menu,
   async initial(){
     const request=/^#inside-([a-z]+)(?:-([1-5]))?$/.exec(location.hash)
     const d=buildings.find(q=>q.id===request?.[1])
     if(!d)return null
     return new Promise(resolve=>{firstExit=resolve;enter(d,true,Number(request[2])||0)})
   }}
}
