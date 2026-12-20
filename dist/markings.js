import {stadiumPaint} from './stadium-paint.js'
// A compact display list shared by the worker and synchronous fallback.
// Each item belongs to every intersected cell, in original paint order.
export function paintDistricts(c,commands,size){
 if(!commands?.length)return
 c.save();c.lineCap=c.lineJoin='round';c.setLineDash([])
 for(const op of commands){
   if(op[0]===3){stadiumPaint(c,size);continue}
   if(op[0]===0){
     const [,pts,color,w]=op
     if(w&&w<.2&&size<256)continue
     c.beginPath();c.moveTo(pts[0][0],pts[0][2])
     for(let j=1;j<pts.length;j++)c.lineTo(pts[j][0],pts[j][2])
     if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
     else{c.closePath();c.fillStyle=color;c.fill()}
   }else if(op[0]===1){
     const [,x,z,turn,W,D,text,bg,color]=op
     c.save();c.translate(x,z);c.rotate(turn);c.scale(1,-1)
     c.fillStyle=bg;c.fillRect(-W*.5,-D*.5,W,D)
     c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='900 '+D*.85+'px Arial,sans-serif'
     c.fillText(text,0,0,W*.94);c.restore()
   }else if(op[0]===2){
     const [,x,z,H]=op
     c.fillStyle='rgba(32,40,24,.24)';c.beginPath();c.ellipse(x+1,z+1,H*.39,H*.27,.43,0,Math.PI*2);c.fill()
   }
 }
 c.restore()
}
