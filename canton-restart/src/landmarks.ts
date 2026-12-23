import * as T from 'three/webgpu'
import {night} from './city'
import {vec3} from 'three/tsl'
export function square(scene:T.Scene){
 const g=new T.Group()
 const trim=new T.MeshStandardMaterial({color:0x943729,roughness:.44})
 const bulbs=new T.MeshStandardNodeMaterial({color:0xffe2ae})
 bulbs.emissiveNode=vec3(2,1.45,.73).mul(night)
 function box(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material){
  const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m)
  obj.position.set(x,y,z);g.add(obj)
 }
 function sign(words:string,w:number,h:number,x:number,y:number,z:number,angle:number){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=160
  const c=canvas.getContext('2d')!
  c.fillStyle='#173239';c.fillRect(0,0,1024,160);c.fillStyle='#ffe1a4';c.strokeStyle='#cf9357'
  c.lineWidth=6;c.strokeRect(10,10,1004,140);c.font='bold 96px Georgia';c.textAlign='center';c.fillText(words,512,112,956)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  mesh.position.set(x,y,z);mesh.rotation.y=angle;g.add(mesh)
 }
 box(2.45,.29,9.3,-39.7,3.37,-28.3,trim)
 box(2.51,.13,9.38,-39.7,3.57,-28.3,bulbs)
 box(.23,1.46,9.35,-38.53,4.22,-28.3,trim)
 sign('M A J E S T I C',9.2,1.35,-38.39,4.24,-28.3,Math.PI/2)
 sign('CANTON  •  CITY HALL',6.1,.99,-26.19,4.28,46,Math.PI/2)
 scene.add(g)
}
