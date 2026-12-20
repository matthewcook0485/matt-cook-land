import {sections} from './street-sections.js'
// Keep topological endpoints fixed. Ease into a measured lateral correction
// at either end, retaining all intermediate Census stations and true curves.
const {hypot,min,max}=Math
const exclude=new Set([])
export function sectionFit(e){
 const fit=sections[e.id]
 if(!fit||e.halfWidth!=null||!e.playable)return
 const [w,shift,right,left,tone]=fit
 e.halfWidth=w/100
 e.walk=[right,left]
 e.tone=tone
 if(!shift||exclude.has(e.id))return
 const p=e.xz, at=[0]
 for(let i=1;i<p.length;i++)at.push(at.at(-1)+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 const L=at.at(-1),r=min(L*.38,20)
 if(L<32)return
 function pt(s){
   let k=1
   while(k<at.length-1&&s>at[k])k++
   const f=(s-at[k-1])/(at[k]-at[k-1]||1)
   return [0,1].map(a=>p[k-1][a]+f*(p[k][a]-p[k-1][a]))
 }
 const steps=at.slice()
 for(const s of [r,L-r])if(!at.some(t=>Math.abs(s-t)<2))steps.push(s)
 const q=steps.sort((a,b)=>a-b).map(s=>{
   if(s===0)return p[0]
   if(s===L)return p.at(-1)
   const [x,z]=pt(s),[a,b]=pt(max(0,s-6)),[c,d]=pt(min(L,s+6))
   const amount=min(1,s/r,(L-s)/r)*shift/100/(hypot(c-a,d-b)||1)
   return [x+(b-d)*amount,z+(c-a)*amount]
 })
 e.xz=q
 e.length_m=q.slice(1).reduce((l,[x,z],i)=>l+hypot(x-q[i][0],z-q[i][1]),0)
 e.shift=shift/100
}
