// Given the NAIP tiles shipped with the game, make a three-metre colour field.
// Preserve changes in albedo and vegetative cover but suppress roof/vehicle
// highlights and blue shadows before the 3D objects and shadows are drawn.
import {createRequire} from 'node:module'
import fs from 'node:fs'
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const image=createCanvas(3600,3600),out=image.getContext('2d')
const sample=createCanvas(1200,1200).getContext('2d')
const {min,max}=Math
const sat=x=>Math.min(1,Math.max(0,x))
const count=[0,0,0,0]
for(let page=0;page<144;page++){
 const src=await loadImage('dist/air/'+page+'.webp')
 sample.drawImage(src,0,0)
 const rgb=sample.getImageData(0,0,1200,1200).data
 const tile=out.createImageData(300,300)
 for(let j=0;j<300;j++)for(let i=0;i<300;i++){
  let sum=0,light=0,green=0,tone=0,dark=0
  for(let y=0;y<4;y++){
   let k=((j*4+y)*1200+i*4)*4
   for(let x=0;x<4;x++,k+=4){
    const r=rgb[k],g=rgb[k+1],b=rgb[k+2]
    const value=.28*r+.53*g+.19*b,paint=sat((g-b-5)*.045+(g-r)*.018)
    const weight=.32+paint*.68
    sum+=weight;light+=value*weight;tone+=(g-r)*weight;green+=paint;dark+=sat((110-value)/60)
   }
  }
  const n=(j*300+i)*4,shade=sat((light/sum-52)/143),vegetation=sat(green/14+.2),warm=sat(.48-tone/sum/55),m=dark/16
  const lightness=shade*.52+.46
  tile.data[n]=(160-47*vegetation+26*warm-15*m)*lightness
  tile.data[n+1]=(156+10*vegetation-11*warm-13*m)*lightness
  tile.data[n+2]=(139-64*vegetation+6*warm-6*m)*lightness
  tile.data[n+3]=255
  count[min(3,Math.floor(vegetation*4))]++
 }
 out.putImageData(tile,(page%12)*300,Math.floor(page/12)*300)
}
fs.writeFileSync('dist/cover.webp',image.toBuffer('image/webp',89))
console.log(count)
