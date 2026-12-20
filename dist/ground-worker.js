// No WebGL or Babylon context in this worker. One transferable bitmap at a
// time bounds the raster queue, including after rapid jumps between places.
import {S,half,indexLand,paintGround} from './ground-painter.js'
import {frontagePaint} from './pavement.js'
let bucket,image,frontage
const surfaces=new Map()
self.onmessage=({data})=>{
  try{
    if(data.graph){
      bucket=indexLand(data.graph,data.geo).bucket
      frontage=frontagePaint(data.graph,data.paintCells)
      image=data.image
      self.postMessage({ready:true})
      return
    }
    const {i,j,direct,size,leaves,shadows,marks}=data
    let canvas=surfaces.get(size)
    if(!canvas){
      canvas=new OffscreenCanvas(size,size)
      surfaces.set(size,canvas)
    }
    const t=bucket(i,j)
    paintGround(canvas.getContext('2d',{alpha:false}),i*S-half,j*S-half,size,
      {...t,leaves,shadows,marks},image,frontage,direct)
    const bitmap=canvas.transferToImageBitmap()
    self.postMessage({bitmap},[bitmap])
  }catch(e){
    self.postMessage({error:String(e)})
  }
}
