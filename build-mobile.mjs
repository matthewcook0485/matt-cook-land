// Separate GPU-ready tiers. Keep storefront signs and park lettering sharp.
// Resize broad texture fields instead. Sources remain the full-detail assets.
import {createRequire} from 'node:module'
import fs from 'node:fs'
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const targets=[
 ['cover.webp',1800,1800,87],['weather.jpg',2048,512,90],
 ['plaza.webp',832,2080,92],['plaza-shadow.webp',416,1040,89],
 ['leaves.webp',896,896,92],['beds.webp',768,768,89],
 ['roof-patches.webp',1024,1024,90]
]
let saved=0
for(const [file,w,h,quality] of targets){
 const old=await loadImage('dist/'+file),canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
 ctx.imageSmoothingQuality='high';ctx.drawImage(old,0,0,w,h)
 saved+=(old.width*old.height-w*h)*4*(file.startsWith('cover')?2:1)
 fs.writeFileSync('dist/lite-'+file.split('.')[0]+'.webp',canvas.toBuffer('image/webp',quality))
}
console.log('Estimated uncompressed RGBA savings incl. worker cover copy, excluding mips:',saved)
