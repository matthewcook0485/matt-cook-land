// Driving follows the street arcs in local metres. The assist blends toward
// the right lane, obeys the in-world signal clock, and yields at signed stops.
import {laneOffset,signalAt,stopAt} from './roadside.js'
const {hypot,abs,min,max,atan2,sin,cos,sqrt}=Math
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
export const atStreet=path=>{
 let d=0
 for(let i=1;i<path.length;i++){
   d+=hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
   if(d>5.3)return false
 }
 return true
}
export function makeDrive(points,network,hit,ahead){
 let i=1,at=0,offset=0,clock=performance.now()/1000
 const lengths=[0],lanes=[0],limits=[0],controls=[]
 for(let n=1;n<points.length;n++){
   const [a,b]=points[n-1],[u,v]=points[n],len=hypot(u-a,v-b)
   lengths.push(lengths[n-1]+len)
   const e=network.snap([(a+u)/2,(b+v)/2]).edge
   const major=e.class==='secondary',narrow=e.class!=='local'&&!major&&e.class!=='ramp'
   lanes.push(laneOffset(e))
   limits.push(narrow?6.2:abs(a)<250&&abs(b)<290?10.35:major?16:12.8)
   const id=hypot(e.xz[0][0]-u,e.xz[0][1]-v)<.05?e.u:
     hypot(e.xz.at(-1)[0]-u,e.xz.at(-1)[1]-v)<.05?e.v:null
   if(id&&n<points.length-1&&(stopAt(id,u-a,v-b)||signalAt(id,u-a,v-b,clock))){
     const d=lengths[n]-11.8
     if(d>1&&(!controls.length||d-controls.at(-1).d>19))controls.push({id,dx:u-a,dz:v-b,d,wait:0})
   }
 }
 const total=lengths.at(-1)||0
 function sample(d){
   let j=i
   while(j>1&&lengths[j-1]>d)j--
   while(j<points.length-1&&lengths[j]<d)j++
   if(!points[j])return points[0]
   const [x,z]=points[j-1],[a,b]=points[j]
   const k=max(0,min(1,(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1)))
   return [x+(a-x)*k,z+(b-z)*k]
 }
 return function step(dt,v,yaw,now){
   clock=now??clock+dt
   const left=total-at
   if(left<4.25)return null
   const [x,z]=sample(at),[tx,tz]=sample(at+3.2)
   const want=atan2(tx-x,tz-z),delta=atan2(sin(want-yaw),cos(want-yaw))
   let cap=min(limits[i],sqrt(11*max(0,left-4)),max(3,22-abs(delta)*32)),hard=left
   const m=controls[0]
   let waiting=''
   if(m&&m.d-at<48){
     const gap=m.d-at, phase=signalAt(m.id,m.dx,m.dz,clock)
     if(gap<.16&&v<.36)m.wait+=dt
     if(gap<0||phase==='green'&&gap<.9||phase==='amber'&&gap<v*v/8||!phase&&m.wait>.87)controls.shift()
     else if(phase!=='green'){
       cap=min(cap,sqrt(10*max(0,gap)));hard=min(hard,max(0,gap))
       if(gap<.8)waiting=phase?'At traffic light':'Stop sign'
     }
   }
   for(let j=i;j<points.length-1&&lengths[j]<at+38;j++){
     const [a,b]=points[j-1],[u,w]=points[j],[c,d]=points[j+1]
     const dot=((u-a)*(c-u)+(w-b)*(d-w))/max(.0001,(lengths[j]-lengths[j-1])*(lengths[j+1]-lengths[j]))
     if(dot<.87)cap=min(cap,sqrt(10*max(0,lengths[j]-at-3)+(dot<.39?3.9:7)**2))
   }
   if(ahead){
     const [pace,gap]=ahead(x+cos(yaw)*offset,z-sin(yaw)*offset,yaw,v)
     if(pace<.25&&!waiting)waiting='Waiting for traffic'
     cap=min(cap,pace);hard=min(hard,gap)
   }
   const speed=max(0,min(hard/dt,v+min(4.5*dt,max(-10*dt,cap-v))))
   at+=speed*dt
   while(i<points.length-1&&lengths[i]<at)i++
   const [u,w]=sample(at),heading=yaw+max(-dt*1.7,min(dt*1.7,delta*min(1,dt*14)))
   const side=lanes[i]*smooth(at/13)*smooth((total-at-4)/10)
   offset+=max(-2.1*dt,min(2.1*dt,side-offset))
   const sn=sin(heading),cs=cos(heading)
   // Ease back to the proven centerline for narrow, irregular approaches.
   while(offset>.001&&hit(u+cs*offset,w-sn*offset,heading))offset=max(0,offset-.18)
   return {x:u+cs*offset,z:w-sn*offset,speed,yaw:heading,steer:min(1,max(-1,delta*2)),waiting}
 }
}
