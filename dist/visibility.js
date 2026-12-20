// Keep all source triangles. Give the renderer local bounding boxes so the
// GPU can skip the rest of an entire block, road or grove when off camera.
export function splitScenery(scene) {
 const B=BABYLON
 let width=18
 const cell=x=>Math.floor(x/width+.5)
 for(const m of scene.meshes.slice()){
   if(!m.getTotalIndices||m.getTotalIndices()<10500||m.alwaysSelectAsActiveMesh||
        m.hasThinInstances||m.subMeshes.length!==1||!m.isWorldMatrixFrozen||m.parent||
        m.material?.needAlphaBlending()||m.layerMask===2)continue
   const {extendSize:e,center:c}=m.getBoundingInfo().boundingBox
   if(Math.max(e.x,e.z)<10||Math.hypot(c.x,c.z)>250)continue
   const v=m.getVerticesData('position'),idx=m.getIndices()
   width=/cut curbs|iron and copper/.test(m.name)?42:18
   const groups=new Map()
   for(let i=0;i<idx.length;i+=3){
     const a=idx[i]*3,b=idx[i+1]*3,d=idx[i+2]*3
     const id=cell((v[a]+v[b]+v[d])/3)+1024*cell((v[a+2]+v[b+2]+v[d+2])/3)
     let q=groups.get(id)
     if(!q)groups.set(id,q={lo:1e10,hi:0,list:[]})
     q.lo=Math.min(q.lo,idx[i],idx[i+1],idx[i+2]);q.hi=Math.max(q.hi,idx[i],idx[i+1],idx[i+2])
     q.list.push(idx[i],idx[i+1],idx[i+2])
   }
   if(groups.size<2||groups.size>48)continue
   const ordered=Array.from(groups.values()).flatMap(g=>g.list)
   m.setIndices(ordered,null,false)
   m.releaseSubMeshes()
   let off=0
   for(const g of groups.values()){
     const batch=new B.SubMesh(0,g.lo,g.hi-g.lo+1,off,g.list.length,m)
     batch.refreshBoundingInfo()
     off+=g.list.length
   }
   m.computeWorldMatrix(true)
 }
}

// Babylon populates _distanceToCamera only in its transparent draw queue.
// Cache one measurement per visible submesh per frame. The fine park surface
// overlaps the coarser terrain, so always submit the latter after the park.
export function orderScenery(scene,camera){
 function rank(sub){
   const stamp=scene.getFrameId()
   if(sub._cantonFrame===stamp)return sub._cantonDistance
   const mesh=sub.getMesh()
   const p=sub.getBoundingInfo().boundingSphere.centerWorld,c=camera.position
   const d=(p.x-c.x)**2+(p.y-c.y)**2+(p.z-c.z)**2
   sub._cantonFrame=stamp
   return sub._cantonDistance=mesh.alwaysSelectAsActiveMesh?1e12:mesh.metadata?.baseGround?1e9+d:d
 }
 const nearFirst=(a,b)=>rank(a)-rank(b)
 scene.setRenderingOrder(0,nearFirst,nearFirst,null)
}
