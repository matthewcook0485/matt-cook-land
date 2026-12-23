import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function vehicle(){
 const car=new T.Group(),parts:T.BufferGeometry[]=[]
 const paint=0xae241c,black=0x171d22,chrome=0xa9a59b
 function block(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=.04){
  const g=new RoundedBoxGeometry(w,h,d,2,r)
  g.translate(x,y,z)
  const color=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)color.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)
  return g
 }
 block(0,-.04,0,1.92,.64,4.54,paint,.16)
 block(0,.19,-.08,1.84,.39,4.24,paint,.15)
 block(0,.53,-.25,1.65,.65,2.43,0x25353c,.24)
 block(0,.84,-.29,1.51,.12,1.91,paint,.08)
 block(0,-.19,-2.23,1.87,.15,.15,black)
 block(0,.17,-2.253,1.71,.19,.065,black)
 block(0,.04,-2.305,.45,.16,.03,0xd9cbbc)
 block(0,.32,-2.07,1.86,.06,.29,black)
 block(0,.02,2.27,1,.25,.03,black)
 for(const side of [-1,1]){
  block(side*.817,.56,-.32,.052,.53,.12,black)
  block(side*.79,.54,-1.29,.09,.54,.1,paint)
  block(side*1.01,.44,.64,.24,.135,.18,paint)
  block(side*.7,-.25,-2.32,.17,.11,.14,chrome)
  block(side*.96,-.24,0,.065,.1,2.1,black)
  for(const z of [-.88,.28])block(side*.923,.24,z,.04,.04,.18,chrome)
 }
 const body=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.28}))
 body.castShadow=true
 car.add(body)
 const rear=new T.MeshStandardMaterial({color:0xff1607,emissive:0xff1203}),front=new T.MeshStandardMaterial({color:0xfaf8dd,emissive:0xffefd4})
 for(const side of [-1,1])for(const end of [-1,1]){
  const lamp=new T.Mesh(new RoundedBoxGeometry(.53,.117,.074,2,.038),end<0?rear:front)
  lamp.position.set(.59*side,.17,2.278*end);car.add(lamp)
 }
 const tag=document.createElement('canvas')
 tag.width=320;tag.height=128
 const brush=tag.getContext('2d')!
 brush.fillStyle='#e8e6d8';brush.fillRect(0,0,320,128)
 brush.fillStyle='#1a3658';brush.font='bold 28px Georgia';brush.textAlign='center';brush.fillText('ILLINOIS',160,27)
 brush.fillStyle='#192634';brush.font='bold 78px monospace';brush.fillText('MCL 78',160,103)
 brush.fillStyle='#a23f29';brush.fillRect(0,116,320,12)
 const plate=new T.CanvasTexture(tag);plate.colorSpace=T.SRGBColorSpace
 const back=new T.Mesh(new T.PlaneGeometry(.52,.208),new T.MeshBasicMaterial({map:plate}))
 back.position.set(0,.024,-2.329);back.rotation.y=Math.PI;car.add(back)
 const wheels:T.Group[]=[]
 for(let i=0;i<4;i++){
  const w=new T.Group(),side=i%2?1:-1
  w.position.set(side*.86,-.36,i<2?1.35:-1.35)
  for(const [r,d,c] of [[.36,.26,0x111314],[.235,.275,0x9c9b94],[.17,.281,0x333638]]){
   const tire=new T.Mesh(new T.CylinderGeometry(r,r,d,20).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color:c}))
   w.add(tire)
  }
  wheels.push(w);car.add(w)
 }
 return {car,wheels,front,rear}
}
