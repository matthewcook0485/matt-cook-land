// Rebuild the diagram in the field notes. All columns use the same metre grid.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {parkingLayout,paintParking} from './dist/parking-fit.js'
const {Image,createCanvas,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
const {covers}=JSON.parse(readFileSync('dist/landscape.json')),images={}
const study=[[45,'Old West Locust Street'],[58,'East Chestnut Street near Second Avenue'],[75,'East Chestnut Street near Fourth Avenue'],[85,'West Locust Street west of Avenue A']]
const page=createCanvas(1200,1534),ctx=page.getContext('2d')
function label(s,x,y,font,color){
 ctx.fillStyle=color;ctx.font=font+'px sans-serif';ctx.fillText(s,x,y)
}
ctx.fillStyle='#101b27';ctx.fillRect(0,0,page.width,page.height)
label('Parking rows in Canton',40,57,'bold 37','#f9f9ef')
label('All views face north. Each row uses one scale across all three columns.',40,94,'21','#c3ccd7')
for(const [k,title] of ['2025 aerial','Earlier grid','Fitted rows'].entries()){
 label(title,40+380*k,148,'bold 23',k===2?'#8bedd6':'#e7edf5')
}
for(const [j,[id,name]] of study.entries()){
 const rings=covers[id][1],lot=parkingLayout(rings)
 const W=360,H=252,Y=j*323+212
 const cx=lot.x+lot.w/2,cz=lot.z+lot.d/2
 const t=Math.min((W-10)/lot.w,(H-10)/lot.d)
 label(name,40,Y-16,'19','#becde0')
 for(let col=0;col<3;col++){
   const X=40+380*col
   ctx.save()
   ctx.beginPath();ctx.rect(X,Y,W,H);ctx.clip()
   ctx.translate(X+W/2,Y+H/2);ctx.scale(t,-t);ctx.translate(-cx,-cz)
   for(let u=Math.floor((cx-W/t/2+4825)/900);u<=Math.floor((cx+W/t/2+4825)/900);u++)
   for(let v=Math.floor((6075-cz-H/t/2)/900);v<=Math.floor((6075-cz+H/t/2)/900);v++){
     const i=u+v*12
     if(!images[i]){
       const a=new Image();a.src=readFileSync('dist/air/'+i+'.webp');await a.decode();images[i]=a
     }
     ctx.save();ctx.translate(-4825+900*u,6075-900*v);ctx.scale(.75,-.75);ctx.drawImage(images[i],0,0);ctx.restore()
   }
   const path=new Path2D()
   for(const ring of rings){
     path.moveTo(...ring[0]);for(const p of ring.slice(1))path.lineTo(...p)
     path.closePath()
   }
   ctx.fillStyle='rgba(7,15,26,.52)'
   ctx.fillRect(cx-W/t,cz-H/t,2*W/t,2*H/t)
   ctx.save();ctx.clip(path)
   if(col===0){
      const u=Math.floor((cx+4825)/900),v=Math.floor((6075-cz)/900)
      ctx.save();ctx.translate(-4825+900*u,6075-900*v);ctx.scale(.75,-.75);ctx.drawImage(images[u+12*v],0,0);ctx.restore()
   }else if(col===1){
     ctx.fillStyle='#8d8a81';ctx.fill(path)
     for(let i=3*Math.floor(lot.x/3);i<lot.x+lot.w;i+=3)
     for(let z=16*Math.floor(lot.z/16);z<lot.z+lot.d;z+=16){
       ctx.fillStyle='#cfcab7';ctx.fillRect(i,z,.13,10);ctx.fillRect(i,z+5,3,.13)
     }
   }else paintParking(ctx,lot,1536)
   ctx.restore()
   ctx.lineWidth=1.4/t;ctx.strokeStyle='#98e8d6';ctx.stroke(path)
   ctx.restore()
 }
}
label('USDA NAIP 2025     /     © OpenStreetMap contributors, ODbL 1.0     /     Modeled striping',40,1502,'17','#b5c6d4')
writeFileSync('dist/reference/parking-study.webp',page.toBuffer('image/webp',93))
