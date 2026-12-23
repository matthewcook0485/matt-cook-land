import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {night} from './city'
import {vec3,uv} from 'three/tsl'
export function props(scene:T.Scene){
 const fallback=scene.userData.fast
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
 for(let i=0;i<(fallback?6:12);i++){
  const a=i*2.4,r=1.68*Math.sqrt(i/14),h=7.5-r*1.6+random()*.8
  const g=new T.IcosahedronGeometry((fallback?1.49:1.3)+random()*.81,0).scale(1,1.18,1)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const k=1+.18*Math.sin(47*p.getX(j)+12*p.getY(j)+22*p.getZ(j))
   p.setXYZ(j,p.getX(j)*k,p.getY(j)*k,p.getZ(j)*k)
  }
  g.computeVertexNormals()
  const normals=g.attributes.normal
  for(let j=0;j<p.count;j++){
   const unit=new T.Vector3().fromBufferAttribute(p,j).normalize()
   normals.setXYZ(j,unit.x,unit.y,unit.z)
  }
  add(g.translate(Math.cos(a)*r,h,Math.sin(a)*r),[0x739340,0x557338,0x849849,0x466231][i%4])
 }
 const trees=new T.InstancedMesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,flatShading:false}),1024)
 const glow=new T.MeshStandardNodeMaterial({color:0xffeed9})
 glow.emissiveNode=vec3(5,3.3,1.3).mul(night)
 const lamps=new T.InstancedMesh(new T.SphereGeometry(.31,8,6),glow,512)
 trees.castShadow=!fallback
 trees.count=lamps.count=0
 const mat=new T.MeshBasicNodeMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 mat.colorNode=vec3(1,.65,.28)
 mat.opacityNode=uv().sub(.5).length().mul(2).oneMinus().max(0).mul(.58).mul(night)
 const pools=new T.InstancedMesh(new T.PlaneGeometry(11,11).rotateX(-Math.PI/2),mat,512)
 const leaf=document.createElement('canvas')
 leaf.width=leaf.height=128
 const brush=leaf.getContext('2d')!
 for(let i=0;i<520;i++){
  const a=random()*6.28,r=58*Math.sqrt(random())
  brush.fillStyle=['#59743a','#8d9e47','#829242','#495f2c'][i%4]
  brush.beginPath();brush.ellipse(64+Math.sin(a)*r,64+Math.cos(a)*r,3,6,a,0,6.29);brush.fill()
 }
 const tex=new T.CanvasTexture(leaf);tex.colorSpace=T.SRGBColorSpace
 const cards=new T.InstancedMesh(mergeGeometries([0,1.57].map(a=>new T.PlaneGeometry(7.9,6.5).rotateY(a).translate(0,6.1,0))),new T.MeshLambertMaterial({map:tex,alphaTest:.52,side:T.DoubleSide}),1024)
 scene.add(trees,lamps,cards,pools)
 const obj=new T.Object3D()
 return (chunks:{trees:number[][],lamps:number[][]}[])=>{
  trees.count=lamps.count=0
  for(const ch of chunks){
   for(const [x,y,z,s] of ch.trees){
    if(trees.count===1024)break
    obj.position.set(x,y,z);obj.scale.setScalar(s);obj.rotation.y=x+z;obj.updateMatrix()
    cards.setMatrixAt(trees.count,obj.matrix)
    trees.setMatrixAt(trees.count,obj.matrix)
    trees.setColorAt(trees.count++,new T.Color().setRGB(.68+.36*s,.68+.3*s,.65+.31*s))
   }
   for(const [x,y,z] of ch.lamps){
    obj.position.set(x,y,z);obj.scale.setScalar(1);obj.updateMatrix()
    lamps.setMatrixAt(lamps.count++,obj.matrix)
    obj.position.y-=Math.hypot(x,z)<105?4.71:8.61;obj.updateMatrix()
    pools.setMatrixAt(lamps.count-1,obj.matrix)
   }
  }
  cards.count=trees.count;pools.count=lamps.count
  for(const mesh of [trees,lamps,cards,pools]){
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
}
