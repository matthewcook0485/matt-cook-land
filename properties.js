import * as T from 'three'
// Require an exact source ID AND ring match so a later survey cannot silently
// move a custom building onto another lot.
export function selectProperty(row,records){
 const property=records?.[row[1]]
 if(!property)return null
 if(JSON.stringify(row[2])!==JSON.stringify(property.outline))throw Error('Re-register property '+row[1])
 return property
}
export async function readProperties(loader){
 const records=await (await fetch('/canton/properties.json')).json()
 for(let prop of Object.values(records)){
  const scene=(await loader.loadAsync('/canton/'+prop.file)).scene
  scene.updateMatrixWorld()
  let positions=[],colors=[]
  scene.traverse(o=>{
   if(!o.isMesh)return
   let g=o.geometry,p=g.attributes.position,v=new T.Vector3()
   for(let i=0;i<(g.index?.count??p.count);i++){
    v.fromBufferAttribute(p,g.index?g.index.getX(i):i).applyMatrix4(o.matrixWorld)
    positions.push(v.x,v.y,v.z);colors.push(...o.material.color.toArray())
   }
   g.dispose();o.material.dispose()
  })
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  prop.mesh=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  prop.mesh.name=prop.label
  await new Promise(resolve=>requestAnimationFrame(resolve))
 }
 return records
}
export function putProperty(group,prop,bottom){
 let o=prop.mesh.clone(),[a,b]=prop.anchor
 o.position.set(a,bottom,b);group.add(o)
 let [x,h,z,w,d,title,sub]=prop.sign
 const c=document.createElement('canvas');c.width=512;c.height=144
 const ctx=c.getContext('2d');ctx.fillStyle=sub?'#15181d':'#3e3426';ctx.fillRect(0,0,512,144)
 ctx.fillStyle='#fff1d7';ctx.textAlign='center';ctx.font='64px sans-serif'
 ctx.fillText(title,256,sub?74:96,486)
 if(sub){ctx.font='31px sans-serif';ctx.fillText(sub,256,117)}
 let texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
 let sign=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture}))
 sign.rotation.y=Math.PI/2;sign.position.set(a+x,bottom+h,b+z);group.add(sign)
}
export const walnut={
 m1984754ed1b2:[0xb0c8bd,0x395655,0.94,1],
 m5948e04e6b7c:[0xe4cb9c,0x7d4938,0.73,0],
 m2db871c16d79:[0xabbfcb,0x344c63,0.92,2],
 m0da35362b245:[0xce9e7a,0x783c2f,0.56,1]
}
