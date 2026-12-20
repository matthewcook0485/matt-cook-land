// Compare wall targets with built rings, including detached outbuildings.
// The observer always remains on the named street. These visibility checks
// concern intervening building outlines only, not trees or parked vehicles.
import {removed} from './dist/reconcile.js'
const {floor,hypot,min,max,abs,round}=Math, cell=40, epsilon=.0001
const key=(i,j)=>i+j*1024
function boxes(x,z,X,Z,cb){
 for(let i=floor(min(x,X)/cell);i<=floor(max(x,X)/cell);i++)
  for(let j=floor(min(z,Z)/cell);j<=floor(max(z,Z)/cell);j++)
   if(cb(key(i,j)))return true
 return false
}
function put(map,k,v){
 const arr=map.get(k)
 if(arr)arr.push(v)
 else map.set(k,[v])
}
export function study(raw,segs) {
 const grid=new Map(),segments=new Map(),count={stops:0,obscured:0,improved:0,pairs:0,remaining:0}
 const pairs={}
 for(const [id,r] of raw.entries()){
   if(removed.has(id))continue
   const p=[]
   for(let k=2;k<r.length;k+=2)p.push([r[k]/100,r[k+1]/100])
   for(let i=0;i<p.length;i++){
     const [a,b]=p[i],[u,v]=p[(i+1)%p.length]
     const edge={id,a,b,dx:u-a,dz:v-b}
     boxes(a,b,u,v,k=>put(grid,k,edge))
   }
 }
 for(const s of segs)put(segments,s.e.name,s)
 function blocked(x,z,u,v,id){
   const dx=u-x,dz=v-z
   return boxes(x,z,u,v,k=>{
     for(const wall of grid.get(k)||[]){
       if(wall.id===id)continue
       const den=dx*wall.dz-dz*wall.dx
       if(abs(den)<epsilon)continue
       const q=wall.a-x,r=wall.b-z,t=(q*wall.dz-r*wall.dx)/den,f=(q*dz-r*dx)/den
       if(f>=0&&f<=1&&t>epsilon&&t<1-epsilon)return true
     }
   })
 }
 function view(p,part,nx,nz){
   count.stops++
   const [id,X,Z,U,V]=p.row, x=X/100,z=Z/100,u=U/100,v=V/100
   const code=id+(part?'-'+part:''),d=hypot(u-x,v-z)
   const hidden=blocked(x,z,u,v,id)
   if(hidden)count.obscured++
   const list=[]
   if(d>=3.5&&d<155){
    for(const s of segments.get(p.s.e.name)){
      if(abs(s.x-x)>s.len+38||abs(s.z-z)>s.len+38)continue
      const tx=s.dx/s.len,tz=s.dz/s.len
      const projection=(x-s.x)*tx+(z-s.z)*tz
      for(const off of [0,6,-6,10,-10,15,-15,22,-22,29,-29,36,-36]){
        const at=min(s.len,max(0,projection+off))
        const a=round(100*(s.x+tx*at))/100,b=round(100*(s.z+tz*at))/100
        const delta=hypot(a-x,b-z),range=hypot(a-u,b-v)
        if(delta<4||delta>37||range<6||range>d+22)continue
        const axial=((x-u)*(a-u)+(z-v)*(b-v))/(d*range)
        if(axial<.38||(a-u)*nx+(b-v)*nz<-.15*range)continue
        if(blocked(a,b,u,v,id))continue
        list.push({x:a,z:b,s,at,delta,range,axial})
      }
    }
   }
   let a=x,b=z
   if(hidden&&list.length){
     const score=e=>e.delta+6*(1-e.axial)+.35*e.range
     const q=list.sort((l,r)=>score(l)-score(r))[0]
     a=q.x;b=q.z
     p.row[1]=round(100*a);p.row[2]=round(100*b)
     p.s=q.s;p.offset=q.s.d0+q.at
     count.improved++
   }else if(hidden){
     count.remaining++;pairs[code]=null;return
   }
   let best=null,cost=Infinity
   for(const q of list){
     const sep=hypot(q.x-a,q.z-b)
     const dot=((q.x-u)*(a-u)+(q.z-v)*(b-v))/(q.range*hypot(a-u,b-v))
     if(sep<7.5||dot>.975||dot<.28)continue
     const score=abs(dot-.818)+abs(sep-13)*.009+q.range*.001
     if(score<cost){best=q;cost=score}
   }
   if(best){
    pairs[code]=[round(best.x*100),round(best.z*100)]
    count.pairs++
   }
 }
 return {view,pairs,count}
}
