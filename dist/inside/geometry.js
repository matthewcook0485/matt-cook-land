// Dimensions and collision surfaces are separate: a chair has one footprint,
// even when its back, frame, seat and rails use dozens of primitives.
const {cos,sin,hypot,PI,min,max,abs}=Math
export const palette=['plain','wood','walnut','plaster','brick','tile','carpet','marble','fabric','metal','glass','stone','glow','hex','glazed']
const tint=new Map()
export function rgb(col){
 if(!tint.has(col)){
   let s=String(col).replace('#','')
   if(s.length===3)s=[...s].map(v=>v+v).join('')
   if(!/^[0-9a-fA-F]{6}$/.test(s))throw Error('Invalid room color '+col)
   tint.set(col,[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255))
 }
 return tint.get(col)
}
export function floorplan(room){
 const {width:W,depth:D,height:H,doorX=0}=room
 const blocks=[],spots=[],lights=[],labels=[],groups=new Map()
 let auto=0
 function face(points,col,mat='plain',tex=null,smooth=null){
   const [a,b,c,d]=points
   const ab=b.map((x,i)=>x-a[i]),ac=c.map((x,i)=>x-a[i])
   const [x,y,z]=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
   const len=hypot(x,y,z)
   if(len<1e-9)return
   const normal=[x/len,y/len,z/len]
   if(!groups.has(mat))groups.set(mat,{positions:[],normals:[],uvs:[],colors:[],indices:[]})
   const g=groups.get(mat),base=g.positions.length/3,ink=rgb(col)
   const hor=abs(y)>max(abs(x),abs(z)),axis=abs(x)>abs(z)?2:0
   for(let i=0;i<points.length;i++){
     const v=points[i]
     g.positions.push(...v)
     g.uvs.push(...(tex?tex[i]:hor?[v[0],v[2]]:[v[axis],v[1]]))
     g.colors.push(...ink,1)
     g.normals.push(...(smooth?smooth[i]:normal))
   }
   g.indices.push(base,base+1,base+2)
   if(d)g.indices.push(base,base+2,base+3)
 }
 const quad=(a,b,c,d,col,mat)=>face([a,b,c,d],col,mat)
 function box(x,y,z,w,h,d,col,mat='plain',yaw=0){
   const s=sin(yaw),c=cos(yaw)
   const point=(u,v,t)=>[x+u*c+t*s,y+v,z-u*s+t*c]
   const [a,b,e]=[w/2,h/2,d/2]
   const p=[point(-a,-b,-e),point(a,-b,-e),point(a,b,-e),point(-a,b,-e),point(-a,-b,e),point(a,-b,e),point(a,b,e),point(-a,b,e)]
   for(const ix of [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]])face(ix.map(j=>p[j]),col,mat)
 }
 function rod(x,y,z,u,v,w,r,col,mat='plain',sides=8,top=r){
   const dx=u-x,dy=v-y,dz=w-z,h=hypot(dx,dy,dz)
   if(h<1e-6)return
   const l=hypot(dx,dz),a=l>.0001?[dz/l,0,-dx/l]:[1,0,0]
   const b=[dy*a[2]/h,(dz*a[0]-dx*a[2])/h,-dy*a[0]/h]
   const A=[x,y,z],B=[u,v,w],K=max(3,Math.floor(sides))
   function section(i){
     const p=i*PI*2/K,c=cos(p),s=sin(p),N=a.map((n,j)=>n*c+b[j]*s)
     return [A.map((n,j)=>n+N[j]*r),B.map((n,j)=>n+N[j]*top),N]
   }
   let [p,q,n]=section(0)
   for(let i=1;i<=K;i++){
     const [P,Q,N]=section(i)
     if(r>.00001)face([A,P,p],col,mat)
     if(top>.00001)face([B,q,Q],col,mat)
     if(top<.00001)face([p,P,B],col,mat)
     else if(r<.00001)face([q,A,Q],col,mat)
     else face([p,P,Q,q],col,mat,null,[n,N,N,n])
     p=P;q=Q;n=N
   }
 }
 function cyl(x,y,z,r,h,col,mat='plain',rTop=r,sides=14){rod(x,y-h/2,z,x,y+h/2,z,r,col,mat,sides,rTop)}
 function ball(x,y,z,rx,ry,rz,col,mat='plain'){
   const count=max(rx,ry,rz)>.3?16:10,lat=count/2
   let last
   for(let j=0;j<=lat;j++){
     const t=PI*j/lat,a=sin(t),b=cos(t),row=[]
     for(let i=0;i<=count;i++){
       const angle=PI*2*i/count,c=cos(angle)*a,s=sin(angle)*a
       row.push([[x+c*rx,y+b*ry,z+s*rz],[c,b,s]])
       if(j&&i){
         let set=[last[i-1],last[i],row[i],row[i-1]]
         if(j===1)set.shift()
         if(j===lat)set.pop()
         face(set.map(p=>p[0]),col,mat,null,set.map(p=>p[1]))
       }
     }
     last=row
   }
 }
 function panel(x,y,z,w,h,yaw,id){
   const a=w*.5*cos(yaw),b=w*.5*sin(yaw)
   face([[x-a,y-h*.5,z+b],[x+a,y-h*.5,z-b],[x+a,y+h*.5,z-b],[x-a,y+h*.5,z+b]],'#ffffff',id,[[0,0],[1,0],[1,1],[0,1]])
 }
 function sign(x,y,z,w,h,text,color,bg,yaw=0,style='sans'){
   const id='sign'+labels.length
   labels.push({id,w,h,text,color,bg,style});panel(x,y,z,w,h,yaw,id)
 }
 function screen(x,y,z,w,h,yaw=0){panel(x,y,z,w,h,yaw,'screen')}
 function shell(fc,wc,cc,fm='wood',wm='plaster',cm='plaster'){
   box(0,-.065,D*.5,W,.13,D,fc,fm)
   box(0,H+.065,D*.5,W,.13,D,cc,cm)
   for(const x of [-1,1])box(x*(W+.12)/2,H*.5,D*.5,.12,H,D,wc,wm)
   for(const z of [-.06,D+.06])box(0,H*.5,z,W,H,.12,wc,wm)
 }
 function light(x,y,z,col,radius,power=1){lights.push({x,y,z,rgb:rgb(col),radius,power})}
 function spot(x,z,label,title,body,sound='chime',range=2.2){spots.push({x,z,label,title,body,sound,range,id:++auto})}
 function block(x,z,w,d,yaw=0){blocks.push({x,z,w,d,yaw,c:cos(yaw),s:sin(yaw)})}
 function blocked(x,z,r=.27){
   if(abs(x)>W/2-r||z>D-r||z<r+.17)return true
   for(const q of blocks){
     const X=x-q.x,Z=z-q.z
     const u=max(0,abs(X*q.c-Z*q.s)-q.w/2),v=max(0,abs(X*q.s+Z*q.c)-q.d/2)
     if(u*u+v*v<r*r)return true
   }
   return false
 }
 room.build({box,cyl,rod,ball,quad,sign,light,block,spot,shell,screen})
 // Solid entry leaves, divided glass, bronze kick plates and cast pulls.
 box(doorX,1.2,.048,2.1,2.4,.083,'#38281e','walnut')
 for(const side of [-1,1]){
   const x=doorX+side*.485
   box(x,1.165,.091,.953,2.3,.074,'#885638','wood')
   box(x,.495,.133,.743,.65,.044,'#492816','walnut')
   box(x,.495,.16,.679,.58,.02,'#734126','wood')
   box(x,.106,.136,.87,.164,.019,'#a78456','metal')
   box(x,1.592,.14,.754,1.234,.02,'#d3edf5','glass')
   for(const u of [-.385,0,.385])box(x+u,1.591,.164,.034,1.254,.035,'#613d29','wood')
   for(const y of [.982,1.39,1.80,2.21])box(x,y,.168,.806,.035,.03,'#674331','wood')
   box(x-side*.402,1.03,.197,.083,.32,.025,'#bd9d5c','metal')
   ball(x-side*.402,1.03,.245,.044,.05,.052,'#f4c275','metal')
   box(doorX+side*1.037,1.25,.106,.137,2.5,.19,'#5e3922','wood')
 }
 box(doorX,2.418,.134,2.29,.139,.23,'#573320','wood')
 box(doorX,2.535,.141,2.38,.074,.254,'#986437','wood')
 box(doorX,2.74,.083,.47,.211,.112,'#372f2d','metal')
 sign(doorX,2.74,.145,.428,.169,'E X I T','#ffdfc4','#94301c',PI)
 box(doorX,.012,.27,2.15,.024,.284,'#a38b6a','metal')
 function closest(x,z){
   let score=Infinity,pick=null
   for(const p of spots){
     const d=hypot(p.x-x,p.z-z)
     if(d<p.range&&d<score&&(!room.visible||room.visible(p,x,z))){pick=p;score=d}
   }
   return pick
 }
 return {room,groups,blocks,spots,lights,labels,blocked,closest}
}
