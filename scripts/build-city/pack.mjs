import {Document,NodeIO,Logger} from '@gltf-transform/core'
import {EXTMeshoptCompression,KHRMeshQuantization} from '@gltf-transform/extensions'
import {meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import fs from 'node:fs'
import readline from 'node:readline'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
for await(const line of readline.createInterface({input:process.stdin})){
 const [path,groups]=JSON.parse(line)
 const doc=new Document().setLogger(new Logger(Logger.Verbosity.ERROR)),buffer=doc.createBuffer(),mesh=doc.createMesh()
 doc.createScene().addChild(doc.createNode().setMesh(mesh))
 for (const [name,verts] of Object.entries(groups)){
  if(!verts.length)continue
  const pos=[],norm=[],col=[],uv=[]
  for(let i=0;i<verts.length;i+=3){
   const [a,b,c]=verts.slice(i,i+3)
   const [x,y,z]=b.map((v,j)=>v-a[j]),[u,v,w]=c.map((v,j)=>v-a[j])
   const n=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...n)
   if(len<1e-7)continue
   for(const p of [a,b,c]){
    pos.push(...p.slice(0,3));norm.push(...n.map(d=>d/len))
    uv.push(...p.slice(3,5));col.push(...p.slice(5,8).map(s=>Math.pow(s/255,2.2)))
   }
  }
  if(!pos.length)continue
  const attr=(data,type)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(new Float32Array(data))
  const mat=doc.createMaterial(name).setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(.83)
  if(name.startsWith('trim_'))mat.setExtras({ktx2:['','_normal','_orm'].map(s=>'trim/'+name+s+'.ktx2')})
  mesh.addPrimitive(doc.createPrimitive().setMaterial(mat).setAttribute('POSITION',attr(pos,'VEC3')).setAttribute('NORMAL',attr(norm,'VEC3')).setAttribute('TEXCOORD_0',attr(uv,'VEC2')).setAttribute('COLOR_0',attr(col,'VEC3')))
 }
 await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeTexcoord:16}))
 const bytes=await io.writeBinary(doc)
 const check=await io.readBinary(bytes)
 if(!check.getRoot().listMeshes().length||!check.getRoot().listExtensionsRequired().some(e=>e.extensionName==='EXT_meshopt_compression'))throw Error(path)
 fs.writeFileSync(path,bytes);console.log(path)
}
