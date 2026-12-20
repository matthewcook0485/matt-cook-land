// Hierholzer on the two directions of every *playable* link. Prefer a
// continuation to a U-turn. Directed copies make the graph Eulerian.
import {streetLink} from './atlas.js'
const {min,max,cos,sin,atan2,hypot,PI}=Math
export function streetCircuit(net){
 const outgoing=new Map(),start='snap-Jones'
 for(const e of net.edges)for(const reversed of [false,true]){
   const [from,to]=reversed?[e.v,e.u]:[e.u,e.v]
   if(!outgoing.has(from))outgoing.set(from,[])
   const p=reversed?e.xz.slice().reverse():e.xz,n=p.length-1
   const bearing=i=>atan2(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])
   outgoing.get(from).push({e,from,to,reversed,enter:bearing(0),exit:bearing(n-1)})
 }
 const todo=[{to:start,exit:0}],arcs=[]
 while(todo.length){
   const prev=todo.at(-1),a=outgoing.get(prev.to)
   if(!a?.length){if(todo.length>1)arcs.push(prev);todo.pop();continue}
   const cost=b=>1-cos(b.enter-prev.exit)+(b.e===prev.e?9:0)+(prev.e&&b.e.name!==prev.e.name?.35:0)
   let i=0
   for(let k=1;k<a.length;k++)if(cost(a[k])<cost(a[i]))i=k
   todo.push(a.splice(i,1)[0])
 }
 arcs.reverse()
 if(arcs.length!==2*net.edges.length)throw Error('Incomplete street circuit')
 let length=0
 const byEdge=new Map()
 for(const [i,q] of arcs.entries()){
   q.index=i;q.begin=length;length+=q.e.len;q.end=length
   if(!byEdge.has(q.e.id))byEdge.set(q.e.id,q)
 }
 function nearest(x,z){
   const p=net.snap([x,z]),q=byEdge.get(p.edge.id)
   return q.begin+(q.reversed?p.edge.len-p.along:p.along)
 }
 function at(d){
   d=max(0,min(d,length))
   let a=0,b=arcs.length-1
   while(a<b){const i=(a+b)>>1;if(arcs[i].end<=d)a=i+1;else b=i}
   const arc=arcs[a],{e,reversed}=arc,s=reversed?arc.end-d:d-arc.begin
   let j=1
   while(j<e.at.length-1&&e.at[j]<s)j++
   const f=(s-e.at[j-1])/(e.at[j]-e.at[j-1]||1),[x,z]=e.xz[j-1],[X,Z]=e.xz[j]
   return {arc,x:x+(X-x)*f,z:z+(Z-z)*f,yaw:atan2(X-x,Z-z)+(reversed?PI:0)}
 }
 return {arcs,length,nearest,at}
}

export function circuitUI(net,read,travel,notify){
 const $=id=>document.getElementById(id),hud=$('circuit'),go=$('tourGo'),meter=$('tourMeter'),name=$('tourName')
 const key='Canton.circuit.1'
 let route,offset=0,playing=false,look=0,rate=1,prev=-1,ticks=0,active=false
 function saved(){try{return max(0,Number(localStorage.getItem(key))||0)}catch{return 0}}
 function save(){try{localStorage.setItem(key,Math.round(offset))}catch{}}
 function url(){
   try{const u=new URL(location.href);u.hash=active?'circuit-'+Math.round(offset):'';history.replaceState(null,'',u)}catch{}
 }
 function close(){
   if(!active)return
   active=false;playing=false;hud.hidden=true;save();url()
   $('tourOpen').textContent='Resume street tour'
 }
 function update(force){
   const p=route.at(offset),i=p.arc.index
   if(force||playing){
     const a=route.at(offset-2),b=route.at(offset+5)
     const yaw=hypot(b.x-a.x,b.z-a.z)>4?atan2(b.x-a.x,b.z-a.z):p.yaw
     travel(p.x,p.z,yaw+look*1.29,force)
   }
   if(force||i!==prev||ticks>.35){
     if(i!==prev)save()
     name.textContent=(p.arc.e.name||'Connecting road')+' · '+(i+1).toLocaleString('en-US')+' / '+route.arcs.length.toLocaleString('en-US')
     panorama()
     meter.value=offset
     meter.setAttribute('aria-valuetext',name.textContent)
     prev=i;ticks=0
   }
 }
 function play(flag){
   playing=flag
   go.textContent=playing?'Pause':'Play'
   if(!flag){save();url();panorama()}
 }
 function open(d){
   if($('trips').open)$('trips').close()
   if($('prefs').open)$('prefs').close()
   route??=streetCircuit(net)
   offset=max(0,min(route.length,d??saved()))
   meter.max=route.length;hud.hidden=false;active=true
   play(false);update(true)
   notify('Both directions of every connected road · Press Play to move')
 }
 function step(dt){
   if(!active)return false
   if(playing){
     ticks+=dt;offset=min(route.length,offset+dt*9*rate)
     update(false)
     if(offset===route.length){play(false);notify('End of the street tour · Jones Park')}
   }
   return true
 }
 $('tourOpen').textContent=saved()?'Resume street tour':'All streets tour'
 $('tourOpen').onclick=()=>open()
 $('tourStop').onclick=()=>{close();notify('Free walk')}
 $('tourBack').onclick=()=>{offset=route.arcs[max(0,route.at(offset).arc.index-1)].begin;update(true);url()}
 $('tourNext').onclick=()=>{offset=route.at(offset).arc.end;update(true);url()}
 $('tourLook').onclick=()=>{look=look===0?1:look===1?-1:0;$('tourLook').textContent=look===0?'Ahead':look===1?'Right':'Left';update(true)}
 $('tourRate').onclick=()=>{rate=rate===1?2:rate===2?.5:1;$('tourRate').textContent=rate+'×'}
 go.onclick=()=>{if(offset>=route.length)offset=0;play(!playing)}
 meter.oninput=()=>{offset=Number(meter.value);play(false);update(true)}
 const panorama=()=>{const p=read();$('tourReal').href=streetLink(p.x,p.z,p.yaw)}
 $('tourReal').onfocus=panorama
 $('tourReal').onpointerdown=panorama
 $('tourReal').onclick=()=>{play(false);panorama()}
 addEventListener('pagehide',()=>{if(active)save()})
 return {open,step,close,get active(){return active}}
}
