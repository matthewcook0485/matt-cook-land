// Low-resolution, georeferenced fallback. It shows the road network during a jump,
// while all full-resolution terrain layers are painted in distance order.
import {createRequire} from 'node:module'
import fs from 'node:fs'
const {loadImage,createCanvas,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.Path2D=Path2D
globalThis.BABYLON=createRequire(import.meta.url)('./dist/babylon.js')
const {cityStreets}=await import('./dist/reconcile.js')
const {indexLand,S,half,paintGround}=await import('./dist/ground-painter.js')
const image=await loadImage('dist/cover.webp')
const graph=cityStreets(JSON.parse(fs.readFileSync('dist/street_graph.json')))
const {bucket}=indexLand(graph,JSON.parse(fs.readFileSync('dist/landscape.json')))
const step=32,side=68*step
const map=createCanvas(side,side),out=map.getContext('2d'),tile=createCanvas(64,64),ctx=tile.getContext('2d')
for(let j=-29;j<=38;j++)for(let i=-30;i<=37;i++){
  const X=i*S-half,Z=j*S-half,t=bucket(i,j)
  ctx.resetTransform()
  paintGround(ctx,X,Z,64,t,image,{paintRoads(){},paint(){}},false)
  out.drawImage(tile,(i+30)*step,(38-j)*step,step,step)
}
const final=createCanvas(2048,2048)
final.getContext('2d').drawImage(map,0,0,2048,2048)
fs.writeFileSync('dist/approach.webp',final.toBuffer('image/webp',80))
const small=createCanvas(1024,1024)
small.getContext('2d').drawImage(final,0,0,1024,1024)
fs.writeFileSync('dist/approach-small.webp',small.toBuffer('image/webp',80))
