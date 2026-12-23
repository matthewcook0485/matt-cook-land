import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {night} from './city'
import {vec3} from 'three/tsl'
export function props(scene:T.Scene){
 const parts:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,c:number){
  const count=g.attributes.position.count,colors=new Float32Array(count*3)
  const color=new T.Color(c)
  for(let i=0;i<count;i++)color.toArray(colors,3*i)
  g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
 }
 add(new T.CylinderGeometry(.105,.23,4.7,7).toNonIndexed().translate(0,2.35,0),0x583c2a)
 let seed=275
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<12;i++){
  const a=i*2.4,r=1.68*Math.sqrt(i/14),h=7.5-r*1.6+random()*.8
  const g=new T.IcosahedronGeometry(1.3+random()*.81,0).scale(1,1.18,1)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const k=1+.18*Math.sin(47*p.getX(j)+12*p.getY(j)+22*p.getZ(j))
   p.setXYZ(j,p.getX(j)*k,p.getY(j)*k,p.getZ(j)*k)
  }
  g.computeVertexNormals()
  add(g.translate(Math.cos(a)*r,h,Math.sin(a)*r),[0x739340,0x557338,0x849849,0x466231][i%4])
 }
 const trees=new T.InstancedMesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),1024)
 const glow=new T.MeshStandardNodeMaterial({color:0xffeed9})
 glow.emissiveNode=vec3(5,3.3,1.3).mul(night)
 const lamps=new T.InstancedMesh(new T.SphereGeometry(.31,8,6),glow,512)
 trees.castShadow=true
 trees.count=lamps.count=0
 scene.add(trees,lamps)
 const obj=new T.Object3D()
 return (chunks:{trees:number[][],lamps:number[][]}[])=>{
  trees.count=lamps.count=0
  for(const ch of chunks){
   for(const [x,y,z,s] of ch.trees){
    if(trees.count===1024)break
    obj.position.set(x,y,z);obj.scale.setScalar(s);obj.rotation.y=x+z;obj.updateMatrix()
    trees.setMatrixAt(trees.count,obj.matrix)
    trees.setColorAt(trees.count++,new T.Color().setRGB(.68+.36*s,.68+.3*s,.65+.31*s))
   }
   for(const [x,y,z] of ch.lamps){
    obj.position.set(x,y,z);obj.scale.setScalar(1);obj.updateMatrix()
    lamps.setMatrixAt(lamps.count++,obj.matrix)
   }
  }
  for(const mesh of [trees,lamps]){
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
}
