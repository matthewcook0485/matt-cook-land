import {asset} from './assets.js'
import {surveyed, surveyEaves, surveyParts} from './frontages.js'
import {removed} from './reconcile.js'
import {districtHeights} from './districts.js'
import {makeFrontage} from './roadside.js'
import {grow} from './ecology.js'
import {crownHeight,readCanopy} from './canopy-fit.js'
import {groundField} from './course.js'
import {fastGround} from './fast-material.js'
import {surfaceMaterial} from './surfaces.js'
/* Local metre grid. The same triangles support the camera, player, tires and streamed
 * color tiles. OSM polygons and Microsoft massing are ODbL, see SOURCES.md. */
import {S,half,key,tile,indexLand,paintGround,runway,apron} from './ground-painter.js'
const B = BABYLON
const sq = n=>n*n
function distance(x,z,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const u=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return sq(x-a[0]-dx*u)+sq(z-a[1]-dz*u);
}
function touches(x,z,p,w) {
  for(let i=1;i<p.length;i++) if(distance(x,z,p[i-1],p[i])<w*w) return true;
  return false;
}
function inside(x,z,rings,r) {
  let hit=false;
  for(const p of rings)for(let i=1;i<p.length;i++){
    let a=p[i-1],b=p[i];
    if((a[1]>z)!=(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) hit=!hit;
    if(r>0 && Math.abs(z-a[1])<=r+Math.abs(b[1]-a[1]) && distance(x,z,a,b)<r*r) return true;
  }
  return hit;
}
const load=asset
export async function makeTerrain(scene,graph,low){
  const image=new Image(); image.src=scene.metadata?.fast?'lite-cover.webp':'cover.webp';
  if(scene.metadata?.fast)groundField(scene)
  // Decode cover photography in parallel with terrain and grid construction.
  const ready=image.decode().catch(()=>{image.src='biomes.jpg';return image.decode()}).then(()=>null,error=>error)
  const [raw,geo,canopy,houses,treeInfo,crowns]=await Promise.all([
    load('relief.bin','arrayBuffer'),load('landscape.json'),
    load('trees.bin','arrayBuffer'),load('houses.json'),
    load('canopy.bin','arrayBuffer').then(b=>new Uint8Array(b)).catch(()=>null),
    load('canopy-fit.bin','arrayBuffer').catch(()=>null)]);
  const h=new Int16Array(raw), original=new Int16Array(canopy);
  const {seeds,fits,extraTop}=readCanopy(original,crowns);
  if(h.length!==1153**2)throw new Error('Invalid Canton terrain grid');
  // Interpolate on the NW–SW–NE and NE–SW–SE triangles used by makeChunk.
  // The georeference is that of 3DEP, X east, Z north, Y = NAVD88 minus 200 m.
  function ground(x,z){
    const u=Math.max(0,Math.min(1151.99999,512+x*.1)), v=Math.max(0,Math.min(1151.99999,640-z*.1));
    const i=Math.floor(u), j=Math.floor(v), n=i+j*1153, a=u-i, b=v-j;
    return (a+b<=1 ? h[n]*(1-a-b)+h[n+1]*a+h[n+1153]*b
      :h[n+1154]*(a+b-1)+h[n+1153]*(1-a)+h[n+1]*(1-b))*.01;
  }
  const {bucket,put}=indexLand(graph,geo)
  for(let i=0;i<houses.length;i++){
    if(removed.has(i))continue;
    let a=houses[i],H=districtHeights[i]||({1979:11,4032:11,1843:10.5,1613:11,3537:11,4906:11,4109:13.8,1002:4,3227:6.9,2948:13})[i]||a[0]/100,p=[];
    for(let j=2;j<a.length;j+=2)p.push([a[j]/100,a[j+1]/100]);
    if(i===4109)p.splice(3,2,[-50.22,169.01]);
    const r=surveyed(i)
    if(r)H=surveyEaves(i,H)
    const shapes=r?surveyParts(i,p):[p]
    for(let k=0;k<shapes.length;k++){
     const shape=shapes[k]
     put('shadows',{p:shape,dx:H*.48/.84,dz:H*.33/.84},shape,H*.72+1)
     // Porches each leave a separate, softer contact shape on the ground.
     if(!r)continue
     const home=i===5123?r.row[k]:i===5205&&k===2?r.east:r
     if(!home||home.porch==='none'||(i===2837&&k>0)||(i===5205&&k===1))continue
     const [a,b]=i===5123?shape:p.slice(home.edge,home.edge+2).concat([p[0]])
     const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1
     const X=(b[0]-a[0])/L,Z=(b[1]-a[1])/L
     const at=(q,t)=>[a[0]+q*X+t*Z,a[1]+q*Z-t*X]
     const wide=['wrap','full','enclosed'].includes(home.porch)
     const j=home.front.findIndex(t=>t==='d')
     const center=L*(home.frontAt?.[j]??(j<0?.5:(j+.5)/home.front.length))
     const span=wide?L*.49:home.porch==='stoop'?.76:1.3
     const depth=home.porchDepth??(wide?1.88:home.porch==='covered'?1.55:.94)
     const left=wide?.09:Math.max(.03,center-span),right=wide?L-.09:Math.min(L-.03,center+span)
     const footprint=[at(left,0),at(left,depth),at(right,depth),at(right,0)]
     put('shadows',{p:footprint,dx:.21,dz:.16,porch:true},footprint,.6)
    }
  }
  // Collision uses compact 16 m bins. Canopy draws and shadows retain the
  // original 160 m buckets and insertion order, including boundary overlaps.
  const head=new Int32Array(768*768),next=new Int32Array(seeds.length/2);
  const stem=i=>(7+(i*131%421)/52)*.021;
  const treeCell=(i,j)=>i+384+(j+384)*768;
  const scanned=treeInfo?.length===original.length;
  for(let k=0;k<seeds.length;k+=2){
    const x=seeds[k]*.2,z=seeds[k+1]*.2;
    if(Math.abs(x)<16&&Math.abs(z)<40)continue;
    const fit=fits?fits[k/2]:0
    if(fits&&!fit)continue // No collision, shade or foliage on omitted ground.
    const scan=k>=original.length?extraTop[(k-original.length)/2]:scanned&&treeInfo[k]
    const tree={x,z,h:crownHeight(fit,scan,7+(k*131%421)/52),stem:stem(k),fit}
    // A canopy sample describes foliage, not the stem or collision clearance.
    bucket(tile(x),tile(z)).trees.push(tree);
    const r=Math.max(15,tree.h*.89,fit?tree.h*.39+12:0),east=tile(x+r),north=tile(z+r);
    for(let j=tile(z-r);j<=north;j++)for(let i=tile(x-r);i<=east;i++)bucket(i,j).leaves.push(tree);
    const id=treeCell(Math.floor(x/16),Math.floor(z/16));
    next[k/2]=head[id];head[id]=k/2+1;
  }
  function surface(x,z,r=0){
    const t=bucket(tile(x),tile(z));
    if(x< -2950 && (touches(x,z,[[-3970,1582],[-2966,1588]],10)||touches(x,z,[[-3439,1216],[-3432,1584]],6)))return "asphalt";
    if(x< -3280 && (touches(x,z,runway,11)||touches(x,z,apron,6)))return 'asphalt';
    let paving=false;
    for(const e of t.roads){
      if(touches(x,z,e.p,e.w))return 'asphalt';
      if(e.urban&&!paving){
        if(!e.walk)paving=touches(x,z,e.p,e.w+2.2)
        else for(let i=1;i<e.p.length;i++){
          const a=e.p[i-1],b=e.p[i]
          const left=(b[0]-a[0])*(z-a[1])>(b[1]-a[1])*(x-a[0])
          const d=e.walk[left?1:0]
          if(d<0)continue
          const offset=Math.sqrt(distance(x,z,a,b))-e.w
          if(d===0?offset<=2.12:Math.abs(offset-d*.1)<.785){paving=true;break}
        }
      }
    }
    if(x>-85&&x< -35&&z>149&&z<195)return 'concrete';
    for(const lake of t.water) if(inside(x,z,lake.rings,r))return 'water';
    const pad=frontage?.apronSurface?.(x,z); if(pad)return pad;
    return paving|| (Math.abs(x)<48&&Math.abs(z)<84&&(x< -12||x>15||z< -36||z>40||
      Math.abs(x-1.5)<2.08||Math.abs(z+20)<2.75||Math.abs(z)<2||Math.abs(z-20)<2||
      sq(x-1.5)+sq(z+8)<sq(4.6)||sq(x-1.7)+sq(z-8)<sq(6.65)))?'concrete':'grass';
  }
  function blocked(x,z,r=.3){
    const t=bucket(tile(x),tile(z));
    if(t.water.length&&surface(x,z,r)==='water')return true;
    if(r>14||Math.abs(x)>6100||Math.abs(z)>6100){
      for(const tree of t.leaves)if(sq(tree.x-x)+sq(tree.z-z)<sq(r+tree.stem))return true;
      return false;
    }
    const span=r+.32,east=Math.floor((x+span)/16),north=Math.floor((z+span)/16);
    for(let j=Math.floor((z-span)/16);j<=north;j++)
      for(let i=Math.floor((x-span)/16);i<=east;i++)
        for(let q=head[treeCell(i,j)]-1;q>=0;q=next[q]-1){
          const k=q*2;
          if(sq(seeds[k]*.2-x)+sq(seeds[k+1]*.2-z)<sq(r+stem(k)))return true;
        }
    return false;
  }
  let frontage; frontage=makeFrontage(graph,houses,blocked);
  const failure=await ready
  if(failure)throw failure
  const live=new Map(),groves=new Map(),dirty=new Set()
  const cap=scene.getEngine().getCaps().maxTextureSize||2048
  // WebGL 1 rounds mipmapped textures to powers of two. Match the actual
  // canvas dimensions so no unpainted strip appears on those devices.
  const pot=scene.getEngine().needPOTTextures
  // A single georeferenced base texture is always available when travelling.
  // Move raster work off the critical path, even when Worker is unavailable.
  const approach=new B.StandardMaterial('Canton · arrival roads',scene)
  const base=approach.diffuseTexture=new B.Texture(scene.metadata?.fast?'approach-small.webp':'approach.webp',scene,false,true,B.Texture.BILINEAR_SAMPLINGMODE)
  base.wrapU=base.wrapV=B.Texture.CLAMP_ADDRESSMODE
  approach.specularColor=B.Color3.Black()
  const lean=scene.metadata?.fast
  const sizes=[lean?1024:low?1536:2048,lean?320:low?384:768,128].map(n=>Math.min(cap,pot?2**Math.ceil(Math.log2(n)):n))
  const direct=()=>scene.lights.some(l=>l.getShadowGenerator?.())
  const pools=[[],[],[]]
  const swaps=new WeakMap()
  const stats={worker:false,queued:0,uploaded:0,retired:0,reused:0}
  function atlas(c,level,bitmap){
    const size=sizes[level]
    let tex=pools[level].pop()
    if(tex&&!bitmap&&swaps.has(tex)){tex.dispose();tex=null}
    if(tex)stats.reused++
    else{
      // Adopt the worker output without a full-size Canvas2D copy where
      // supported. Babylon keeps this canvas for WebGL context restoration.
      let swap
      if(bitmap&&level<2&&typeof document!=='undefined'&&scene.getEngine().webGLVersion>=2){
        try{
          const canvas=document.createElement('canvas')
          canvas.width=canvas.height=size
          swap=canvas.getContext('bitmaprenderer')
        }catch{}
      }
      tex=new B.DynamicTexture('Street atlas',swap?.canvas||size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
      if(swap)swaps.set(tex,swap)
      tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE
      tex.anisotropicFilteringLevel=scene.metadata?.fast||scene.metadata?.software?1:low?4:8
    }
    const ctx=tex.getContext()
    if(bitmap&&swaps.has(tex))swaps.get(tex).transferFromImageBitmap(bitmap)
    else if(bitmap)ctx.drawImage(bitmap,0,0)
    else paintGround(ctx,c.i*S-half,c.j*S-half,size,c.t,image,frontage,direct())
    tex.update(true)
    stats.uploaded++
    return tex
  }
  function retire(c){
    if(!c.mat)return
    const pool=pools[c.level],tex=c.mat.diffuseTexture
    c.mat.dispose(false,false)
    if(pool.length<(c.level===0?0:c.level===1?1:4))pool.push(tex)
    else tex.dispose()
  }
  // Geometry and foliage have their own lifetimes. The existing ground stays
  // visible during rasterization and its mesh never needs to be rebuilt on LOD.
  function finish(c,level,bitmap){
    const tex=atlas(c,level,bitmap)
    if(c.level<0)c.mesh.setVerticesData(B.VertexBuffer.UVKind,UV)
    if(c.mat&&level<2&&c.level<2){
      const old=c.mat.diffuseTexture
      c.mat.diffuseTexture=tex
      if(scene.metadata?.fast)c.mat.setTexture('pavement',tex)
      if(c.level===1&&!pools[1].length)pools[1].push(old)
      else old.dispose()
    }else{
      retire(c)
      const fast=scene.metadata?.fast&&level<2
      const mat=c.mat=fast?fastGround(scene,tex):new B.StandardMaterial('Prairie',scene)
      mat.diffuseTexture=tex
      if(!fast){
        mat.specularColor=new B.Color3(.03,.03,.03)
        if(level<2)surfaceMaterial(mat)
      }
      c.mesh.material=mat
      c.mesh.receiveShadows=level!==2
    }
    c.level=level
  }
  const count=S/10,stride=count+1,N=stride*stride
  const UV=new Float32Array(N*2),faces=new Uint16Array(count*count*6)
  for(let v=0,f=0;v<=count;v++)for(let u=0;u<=count;u++){
    const k=v*stride+u
    UV[2*k]=u/count;UV[2*k+1]=1-v/count
    if(v<count&&u<count){
      faces[f++]=k;faces[f++]=k+stride;faces[f++]=k+1
      faces[f++]=k+1;faces[f++]=k+stride;faces[f++]=k+stride+1
    }
  }
  function makeChunk(i,j){
    const X=i*S-half,Z=j*S-half,t=bucket(i,j)
    const mesh=new B.Mesh('Canton grid '+i+','+j,scene)
    const data=new B.VertexData(),p=new Float32Array(N*3),norm=new Float32Array(N*3)
    const boundary=Math.hypot(i*S-575,j*S-675)>5258-S*.71
    const idx=boundary?[]:faces
    for(let v=0;v<=count;v++)for(let u=0;u<=count;u++){
      const x=X+u*10,z=Z+S-v*10,k=v*stride+u,b=k*3
      p[b]=x;p[b+1]=ground(x,z);p[b+2]=z
      const dx=ground(x-10,z)-ground(x+10,z),dz=ground(x,z-10)-ground(x,z+10),
        length=Math.sqrt(dx*dx+dz*dz+400)
      norm[b]=dx/length;norm[b+1]=20/length;norm[b+2]=dz/length
      // Match the steel perimeter collar at the circular map boundary.
      if(boundary&&v<count&&u<count&&sq(x+5-575)+sq(z-5-675)<sq(5258)){
        idx.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
      }
    }
    // Tile indices -30..37 west to east, -29..38 south to north.
    const arrival=new Float32Array(N*2)
    for(let k=0;k<N;k++){
      arrival[2*k]=(i+30+UV[2*k])/68
      arrival[2*k+1]=(j+29+UV[2*k+1])/68
    }
    mesh.material=approach
    data.positions=p;data.uvs=arrival;data.indices=idx;data.normals=norm
    data.applyToMesh(mesh);mesh.isPickable=false;mesh.layerMask=1
    mesh.metadata={baseGround:true};mesh.freezeWorldMatrix()
    return {i,j,t,mesh,level:-1,group:key(Math.floor(i/2),Math.floor(j/2))}
  }
  // Distant and middle trees use identical geometry, grouped into 320 m
  // stands. Rebuild only a stand whose membership changed.
  const queuedGroves=new Map()
  function refreshGroves(){
    for(const group of dirty){
      queuedGroves.get(group)?.()
      queuedGroves.delete(group)
      const make=()=>{
      queuedGroves.delete(group)
      groves.get(group)?.dispose()
      const trees=[]
      for(const c of live.values())if(c.group===group&&c.target!==0)trees.push(...c.t.trees)
      if(trees.length)groves.set(group,grow(scene,ground,trees,2,low))
      else groves.delete(group)
      }
      const sample=scene.metadata?.jobs&&Array.from(live.values()).find(c=>c.group===group&&c.target!==0)
      if(sample)queuedGroves.set(group,scene.metadata.jobs.add(sample.i*S,sample.j*S,120,make))
      else make()
    }
    dirty.clear()
  }

  let worker,active,arrived,deadline=0,disposed=false
  function fallback(){
    worker?.terminate()
    worker=null;stats.worker=false;deadline=0
    arrived?.close();arrived=null;active=null
  }
  if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap==='function'){
    try{
      worker=new Worker(new URL('./ground-worker.js',import.meta.url),{type:'module'})
      deadline=performance.now()+8000
      worker.onerror=e=>{e.preventDefault();fallback()}
      worker.onmessageerror=fallback
      worker.onmessage=({data})=>{
        if(disposed||!worker){data.bitmap?.close();return}
        if(data.error){fallback();return}
        deadline=0
        if(data.ready)stats.worker=true
        else arrived=data.bitmap
      }
      createImageBitmap(image).then(source=>{
        if(worker&&!disposed)worker.postMessage({graph,geo,paintCells:frontage.paintCells,image:source},[source])
        else source.close()
      }).catch(fallback)
    }catch{fallback()}
  }
  function pump(){
    // A suspended tab can be frozen for minutes. Give a live raster job
    // a chance to deliver its pending message on the first frame back.
    if(deadline&&performance.now()>deadline){
      if(typeof document!=='undefined'&&document.visibilityState==='hidden')return
      if(performance.now()-deadline>1200)deadline=performance.now()+3000
      else fallback()
    }
    if(arrived){
      const {c,level}=active
      if(live.get(key(c.i,c.j))===c&&c.target===level)finish(c,level,arrived)
      else stats.retired++
      arrived.close();arrived=null;active=null
    }
    if(active||!stats.queued||worker&&!stats.worker)return
    let best,rank=Infinity
    stats.queued=0
    for(const c of live.values())if(c.level!==c.target){
      stats.queued++
      // Discard large, now distant tiles before accumulating replacements.
      const cost=c.level===0?-1:c.d+.045*Math.hypot(c.i*S-eyeX,c.j*S-eyeZ)
      if(cost<rank){rank=cost;best=c}
    }
    if(!best)return
    const level=best.target
    if(worker){
      active={c:best,level};deadline=performance.now()+5000
      const {i,j,t:{shadows,leaves}}=best
      try{worker.postMessage({i,j,size:sizes[level],direct:direct(),shadows,leaves,marks:frontage.marks?.(i,j)})}
      catch{fallback()}
    }else{
      finish(best,level)
      stats.queued--
    }
  }
  scene.onBeforeRenderObservable.add(pump)
  scene.onDisposeObservable.addOnce(()=>{disposed=true;fallback()})

  let eyeX=Infinity,eyeZ=Infinity
  function update(x,z){
    if((x-eyeX)**2+(z-eyeZ)**2<4)return
    eyeX=x;eyeZ=z
    const radius=scene.metadata?.fast?155:scene.metadata?.lite?225:low?320:455
    const wanted=new Set()
    for(let j=tile(z-radius);j<=tile(z+radius);j++){
      for(let i=tile(x-radius);i<=tile(x+radius);i++){
        if(Math.hypot(i*S-575,j*S-675)>5258+S*.71)continue
        const d=Math.hypot(Math.max(0,Math.abs(x-i*S)-half),Math.max(0,Math.abs(z-j*S)-half))
        if(d>radius)continue
        const k=key(i,j)
        wanted.add(k)
        let c=live.get(k)
        if(!c){
          c=makeChunk(i,j);live.set(k,c);dirty.add(c.group)

        }
        c.d=d
        const level=d<(c.target===0?54:33)?0:d<(c.target===1?172:133)?1:2
        if((c.target===0)!==(level===0)){
          c.cancel?.();c.cancel=null;c.close?.dispose();c.close=null;dirty.add(c.group)
          if(level===0){
            const make=()=>{c.close=grow(scene,ground,c.t.trees,0,low);c.cancel=null}
            if(scene.metadata?.jobs)c.cancel=scene.metadata.jobs.add(i*S,j*S,65,make)
            else make()
          }
        }
        c.target=level
      }
    }
    for(const [k,c] of live)if(!wanted.has(k)){
      c.cancel?.();c.close?.dispose();c.mesh.dispose();retire(c);dirty.add(c.group);live.delete(k)
    }
    refreshGroves()
    stats.queued=0
    for(const c of live.values())if(c.level!==c.target)stats.queued++
  }
  function localCanopy(x,z){
    const list=[]
    for(let i=tile(x-43);i<=tile(x+43);i++)for(let j=tile(z-43);j<=tile(z+43);j++){
      for(const tree of bucket(i,j).trees)if((tree.x-x)**2+(tree.z-z)**2<43**2)list.push(tree)
    }
    return list
  }
  return {ground,surface,blocked,update,houses,frontage,covers:geo.covers,stats,localCanopy}
}
