export function sample([x,z,w,h,lo],bytes){
 if(bytes.length!==w*h)throw Error('Elevation grid mismatch')
 return (a,b)=>{
 let i=Math.min(w-1.001,Math.max(0,(a-x)/8)),j=Math.min(h-1.001,Math.max(0,(b-z)/8)),k=Math.floor(j)*w+Math.floor(i),u=i%1,v=j%1
 return lo+((bytes[k]*(1-u)+bytes[k+1]*u)*(1-v)+(bytes[k+w]*(1-u)+bytes[k+w+1]*u)*v)/100
 }}
export function inside(x,z,p){let yes=false;for(let i=1;i<p.length;i++){let [a,b]=p[i-1],[c,d]=p[i];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes}return yes}
export function nearest(x,z,roads,min=5){
 let best=Infinity,r
 for(let [,name,w,p] of roads)if(w>=min)for(let i=1;i<p.length;i++){
 let [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
 let dist=Math.hypot(a+t*u-x,b+t*v-z)
 if(dist<best){best=dist;r={x:a+t*u,z:b+t*v,name,dist,yaw:Math.atan2(u,v)}}}
 return r
}

// Split holes from outer rings. A city can include detached annexations.
export function extent(boundary){
 const parts=boundary.type==='MultiPolygon'?boundary.coordinates:[boundary.coordinates]
 return (x,z)=>parts.some(([outer,...holes])=>inside(x,z,outer)&&!holes.some(h=>inside(x,z,h)))
}
export function gridIndex(rings,step=24){
 const cells=new Map()
 const key=(a,b)=>a*10000+b
 for(let p of rings){
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
  for(let [a,b] of p){minX=Math.min(a,minX);maxX=Math.max(a,maxX);minZ=Math.min(b,minZ);maxZ=Math.max(b,maxZ)}
  for(let i=Math.floor((minX-3)/step);i<=Math.floor((maxX+3)/step);i++)
   for(let j=Math.floor((minZ-3)/step);j<=Math.floor((maxZ+3)/step);j++){
    let k=key(i,j)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(p)
   }
 }
 return (x,z,r=0)=>{
  const list=cells.get(key(Math.floor(x/step),Math.floor(z/step)))
  if(!list)return false
  for(let p of list){
   if(inside(x,z,p))return true
   for(let i=1;i<p.length&&r;i++){
    let [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b
    let t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
    if((a+t*u-x)**2+(b+t*v-z)**2<r*r)return true
   }
  }
  return false
 }
}
