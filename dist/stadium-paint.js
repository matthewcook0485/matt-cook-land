// One display-list command for the entire stadium. This routine is shared by
// the worker and the main-thread fallback and only runs for nearby atlas cells.
export function stadiumPaint(c,size){
 c.save()
 const {PI}=Math
 const chalk='#f0efe3',edge='#e8e6ce'
 const area=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
 const stroke=(k,w)=>{c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 const path=(x,y,X,Y)=>{c.moveTo(x,y);c.lineTo(X,Y)}
 const sign=(text,x,y,angle,h,maxWidth,k)=>{
   c.save();c.translate(x,y);c.rotate(angle);c.scale(1,-1)
   c.font='900 '+h+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=k;c.fillText(text,0,0,maxWidth);c.restore()
 }
 // The field and the track do not share a center. The high straightaway
 // continues well beyond the curve beneath the home grandstand.
 c.translate(311.8,1255.65);c.rotate(-.0208)
 const R=40.16,L=50.3,width=8.06
 const ring=r=>{
   c.beginPath();c.moveTo(-L,-r);c.lineTo(L,-r)
   c.arc(L,0,r,-PI*.5,PI*.5);c.lineTo(-L,r)
   c.arc(-L,0,r,PI*.5,1.5*PI);c.closePath()
 }
 const band=(r,k)=>{ring(r);c.fillStyle=k;c.fill()}
 band(R+.47,'#bfbaa9');band(R,'#4c4856')
 for(let n=1;n<=5;n++)band(R-n*width/6,n%2?'#4d4756':'#50495a')
 band(R-width,'#6c8447')
 area(-79,R-width,169.6,width,'#4d4859')
 if(size>=256){
   // Six racing lanes and both boundaries. Align the hatch marks and numbers
   // on the long straights and follow the actual bends with continuous arcs.
   for(let j=0;j<=6;j++){
     let r=R-j*width/6
     ring(r);stroke(edge,j%6?.086:.146)
     c.beginPath();path(-79,r,-L,r);path(L,r,90.54,r);stroke(edge,.095)
   }
   if(size>=768){
     c.beginPath()
     path(49.1,R-width,49.1,R);path(50.3,R-width,50.3,R)
     path(-51.4,R-width,-51.4,R)
     for(let i=0;i<6;i++){
       const v=R-width+(i+.5)*width/6
       path(-38.2-i*2.63,-v-.66,-38.2-i*2.63,-v+.66)
       path(58.8+i*1.32,v-.64,58.8+i*1.32,v+.64)
       sign(String(i+1),52.31,v,-PI*.5,1.31,1.01,chalk)
     }
     stroke(chalk,.119)
     for(const x of [-41,-20,0,20,41]){
       for(const z of [-36,36]){
         const k=x===0?'#cdb56b':'#8faeba'
         for(let i=-3;i<4;i++)area(x-.14,z+i*1.1,.28,.098,k)
       }
     }
   }
 }
 c.restore()
 c.save();c.translate(307.30,1253.8);c.rotate(-.0208)
 const yard=.9144,A=60*yard,B=24.384
 // Natural grass in the local aerial, including both end zones. Use painted
 // white boundaries and two opposing runs of numbers.
 area(-A,-B,2*A,2*B,'#718a45')
 for(let n=-12;n<12;n++){
   const u=n*5*yard
   area(u,-B,5*yard,2*B,n%2?'#648245':'#698646')
   if(size>=512)for(let j=0;j<5;j++){
     const x=u+j*yard
     area(x,-B,yard*.89,2*B,(n+2*j)%3?'rgba(218,213,143,.031)':'rgba(45,73,33,.056)')
   }
 }
 c.strokeStyle=chalk;c.lineWidth=.19;c.strokeRect(-A,-B,2*A,2*B)
 c.beginPath()
 for(let i=-10;i<=10;i++)path(i*5*yard,-B,i*5*yard,B)
 stroke(chalk,.126)
 if(size>=384){
   c.beginPath()
   for(let s of [-1,1]){
     for(let i=-49;i<50;i++){
       if(i%5===0)continue
       const x=i*yard
       path(x,s*8.128,x,s*(8.128+.606))
       path(x,s*(B-.11),x,s*(B-.72))
     }
     path(s*47*yard,-.28,s*47*yard,.28)
     path(s*45*yard,-B,s*45*yard,-B+.42)
     path(-A,s*(B+1.71),A,s*(B+1.71))
   }
   stroke(edge,.106)
   for(let i=-4;i<=4;i++)for(const s of [-1,1]){
     const u=i*10*yard,v=s*17.38
     sign(String(50-10*Math.abs(i)),u,v,s>0?PI:0,2.71,2.98,chalk)
     if(!i)continue
     const step=i<0?-1:1,X=u+step*1.8
     c.beginPath();c.moveTo(X+.72*step,v);c.lineTo(X,v-.28);c.lineTo(X,v+.28);c.closePath();c.fillStyle=chalk;c.fill()
   }
   // Team boxes stay inside the track. This leaves a clear spectator route.
   c.setLineDash([.92,1.17]);c.beginPath()
   for(let s of [-1,1]){
     path(-22.86,s*26.16,-22.86,s*28.93);path(-22.86,s*28.93,22.86,s*28.93);path(22.86,s*28.93,22.86,s*26.16)
   }
   stroke(edge,.115)
   c.setLineDash([])
 }
 c.restore()
}
