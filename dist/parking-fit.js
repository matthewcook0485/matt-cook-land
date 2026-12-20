// A single layout supplies the terrain worker, the synchronous painter and
// parked cars. The key is the original OSM polygon's first two vertices.
// Rows encode a starting divider, row step vector, gap count, and stall vector.
import {lots} from './parking-rows.js'
export function parkingLayout(rings){
 return lots[rings[0][0]+','+rings[0][1]]||null
}
export function paintParking(ctx,lot,size){
 ctx.fillStyle=lot.base
 ctx.fillRect(lot.x,lot.z,lot.w,lot.d)
 if(size<256)return
 ctx.lineCap='butt'
 ctx.strokeStyle=lot.paint
 ctx.lineWidth=size>=1024?.125:.18
 ctx.beginPath()
 for(const [x,z,dx,dz,n,u,v,stripe] of lot.rows){
   if(!stripe)continue
   ctx.moveTo(x,z);ctx.lineTo(x+n*dx,z+n*dz)
   for(let i=0;i<=n;i++){
     const a=x+i*dx,b=z+i*dz
     ctx.moveTo(a,b);ctx.lineTo(a+u,b+v)
   }
 }
 ctx.stroke()
}
function inside(x,z,rings){
 let odd=false
 for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [u,v]=ring[i],[a,b]=ring[j]
   if((z>v)!==(z>b)&&x<(a-u)*(z-v)/(b-v)+u)odd=!odd
 }
 return odd
}
// Permit a parked car in either direction along the fitted stripe. Keep
// clearance at the point where the two sides of a chevron meet.
function nearCar(x,z,s,c,a){
 const X=x-a.x,Z=z-a.z
 if(X*X+Z*Z>29)return false
 const S=Math.sin(a.yaw),C=Math.cos(a.yaw)
 const dot=Math.abs(s*S+c*C),side=Math.abs(c*S-s*C)
 const l=2.43*(1+dot)+1.03*side,w=1.03*(1+dot)+2.43*side
 return Math.abs(X*s+Z*c)<l&&Math.abs(X*c-Z*s)<w&&
        Math.abs(X*S+Z*C)<l&&Math.abs(X*C-Z*S)<w
}
export function fittedSpaces(lot,rings,rank){
 const spots=[]
 for(const [x,z,dx,dz,n,u,v] of lot.rows){
   const length=Math.hypot(u,v),s=u/length,c=v/length
   const clear=Math.abs(dx*c-dz*s)
   if(clear<2.38||length<4.65)continue
   for(let i=0;i<n;i++){
     const X=x+(i+.5)*dx+u/2,Z=z+(i+.5)*dz+v/2
     let fits=true
     for(const p of [-2.5,2.5])for(const q of [-1.12,1.12]){
       if(!inside(X+p*s+q*c,Z+p*c-q*s,rings))fits=false
     }
     if(fits&&!spots.some(p=>nearCar(X,Z,s,c,p)))spots.push({x:X,z:Z,yaw:Math.atan2(s,c),rank:rank()})
   }
 }
 return spots
}
