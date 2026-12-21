import {Scene} from '@babylonjs/core/scene.js'
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera.js'
import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import '@babylonjs/core/Meshes/thinInstanceMesh.js'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder.js'
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer.js'
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial.js'
import {Texture} from '@babylonjs/core/Materials/Textures/texture.js'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture.js'
import {Vector2,Vector3,Vector4} from '@babylonjs/core/Maths/math.vector.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight.js'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight.js'
import {vertex,fragment,skyVertex,skyFragment} from './surfaces.js'
import {surfaceData} from '../../src/surface.js'
import {LightCache} from './shade.js'
import {Cast} from './rig.js'
import {Stream} from './stream.js'

const sun=new Vector3(-.76,.59,.32).normalize()
const groundDistance=(x,z,b)=>Math.hypot(Math.max(0,b[0]-x,x-b[3]),Math.max(0,b[2]-z,z-b[5]))
const high={far:570,mid:234,near:104,limit:106e6}
const modest={far:360,mid:160,near:77,limit:65e6}
const small={far:252,mid:104,near:61,limit:44e6}
const makeMaterial=(scene,name,fast=false,sky=false)=>{
  const m=new ShaderMaterial(name,scene,{
    vertexSource:sky?skyVertex:vertex,fragmentSource:sky?skyFragment:fragment
  },{
    attributes:sky?['position']:['position','paint'],
    uniforms:['world','viewProjection','sun','eye','player','dusk','clock','haze','offset','pitchSize'],
    samplers:sky?['grain']:['grain','leaves','depthField'],
    defines:fast?['FAST']:[]
  })
  m.backFaceCulling=false
  m.setVector3('sun',sun)
  return m
}
let surface
export class View {
  constructor(engine,pack,report) {
    this.engine=engine
    this.pack=pack
    this.report=report
    this.software=/SwiftShader|llvmpipe|software/i.test(engine.getGlInfo().renderer)
    this.touch=matchMedia('(pointer:coarse)').matches
    const scene=this.scene=new Scene(engine)
    scene.useRightHandedSystem=true
    scene.skipPointerMovePicking=true
    scene.autoClear=true
    scene.fogMode=Scene.FOGMODE_LINEAR
    scene.fogStart=65
    scene.fogEnd=346
    scene.fogColor=new Color3(.78,.84,.88)
    this.stream=new Stream(pack,this,report)
    this.refresh=()=>this.dirty=true
    this.cast=new Cast(scene,pack,report,this.refresh)
    this.cam=new FreeCamera('Observer',Vector3.Zero(),scene)
    this.cam.minZ=.11; this.cam.maxZ=14800
    this.cam.inputs.clear()
    this.fill=new HemisphericLight('Sky',new Vector3(0,1,0),scene)
    this.key=new DirectionalLight('Afternoon',sun.negate(),scene)
    this.fill.groundColor=new Color3(.56,.38,.28)
    this.fill.diffuse=new Color3(.77,.85,1)
    this.key.diffuse=new Color3(1,.835,.66)
    const leaf=new Texture(pack.leaf.file,scene,false,false,Texture.TRILINEAR_SAMPLINGMODE,this.refresh,()=>report('Leaf material missing'))
    this.shade=new LightCache(scene,pack,this.refresh,report)
    const tex=RawTexture.CreateRGBATexture(surface??=surfaceData(512),512,512,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE)
    tex.wrapU=tex.wrapV=Texture.WRAP_ADDRESSMODE
    tex.anisotropicFilteringLevel=this.software?1:4
    this.full=makeMaterial(scene,'Weathered finishes')
    this.quick=makeMaterial(scene,'Distant surfaces',true)
    this.air=makeMaterial(scene,'Sky',false,true)
    for(const m of [this.full,this.quick]){
      m.setTexture('leaves',leaf)
      m.setTexture('depthField',this.shade.tex)
      m.setFloat('pitchSize',1/2048)
    }
    for(const m of [this.full,this.quick,this.air])m.setTexture('grain',tex)
    const sky=CreateBox('Daylight',{size:2},scene)
    sky.alwaysSelectAsActiveMesh=true
    sky.isPickable=false
    sky.material=this.air
    this.air.disableDepthWrite=true
    this.uploads=0
    this.draws=this.triangles=this.load=0
    this.clock=0
    this.dirty=true
    this.models=new Map()
  }
  mesh(name,xyz,rgba){
    const m=new Mesh(name,this.scene)
    m.isPickable=false
    m.isUnIndexed=true
    m.setVerticesData('position',xyz,false,3)
    m.setVerticesBuffer(new VertexBuffer(this.engine,rgba,'paint',{type:VertexBuffer.UNSIGNED_BYTE,normalized:true,size:4,stride:4}))
    m.material=this.full
    return m
  }
  upload({key,tile,part,data}){
    const {positions,paint,groups,models}=data
    const bytes=positions.byteLength+paint.byteLength+models.reduce((s,m)=>s+m.matrices.byteLength,0)
    const slot={key,tile,part,bytes,groups,models}
    this.uploads++
    if(tile==='model'){
      const source=this.mesh(part,positions,paint)
      source.setEnabled(false)
      this.models.set(part,source)
    }else for(const g of groups){
      const end=g.first+g.length
      const m=g.mesh=this.mesh(key,positions.subarray(3*g.first,3*end),paint.subarray(4*g.first,4*end))
      if(tile!=='base')m.freezeWorldMatrix()
    }
    this.dirty=true
    return slot
  }
  release(s){
    for(const g of s.groups)g.mesh?.dispose()
    for(const t of s.models)t.mesh?.dispose()
    this.dirty=true
  }
  resize(profile,fast) {
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const eco=profile==='eco'
    let pixels=this.software&&fast?145000:eco?440000:this.touch?1000000:2100000
    if(fast&&!this.software)pixels*=.58
    const cap=this.software?1.45:Math.min(devicePixelRatio,eco?1:this.touch?1.3:1.65)
    const s=this.scale=Math.min(cap,Math.sqrt(pixels/(w*h)))
    this.engine.setSize(Math.max(1,Math.floor(w*s)),Math.max(1,Math.floor(h*s)))
    this.cam.fov=(w<h?76:60)*Math.PI/180
  }
  present(p,world,dt,settings){
    const {profile,dusk,shell}=settings
    const now=performance.now()
    const reach=profile==='high'?high:profile==='eco'||this.software?small:modest
    const ready=this.stream.update(p,reach,shell)
    const {x,y,yaw,driving,pitch,look,cockpit}=p
    const h=world.floor(x,y)
    this.shade.update(x,y,h)
    if(!ready)return false
    const a=yaw+look,si=Math.sin(a),co=Math.cos(a)
    const chase=driving?!cockpit:p.follow
    let back=chase?(driving?7.55:4.15):0
    for(let r=.45;r<back;r+=.36)if(!world.clear(x-r*si,y-r*co,.14)){back=r-.4;break}
    const cam=this.cam
    cam.position.set(x-si*back,h+(driving?1.37:1.64)+back*(driving?.29:.187),-y+co*back)
    if(driving&&cockpit)cam.position.set(x-.35*Math.cos(yaw)-.23*Math.sin(yaw),h+1.175,-y-.35*Math.sin(yaw)+.23*Math.cos(yaw))
    cam.rotation.set(pitch-(chase?(driving?.23:.175):driving?.07:0),-a,0)
    this.cast.update(p,h,!driving&&back>.7)
    const pose=[x,y,pitch,yaw,look,chase,driving,profile,dusk,shell,innerWidth,innerHeight].join(',')
    if(this.pose!==pose){this.moved=now;this.dirty=true}
    this.pose=pose
    const moving=now-this.moved<420
    if(moving)this.load=Math.max(0,Math.min(20,this.load+(dt>.041?2:-.7)))
    const fast=moving&&(this.software||profile==='eco'||profile==='auto'&&this.load>11)
    if(fast!==this.fast){this.fast=fast;this.dirty=true}
    if(!this.dirty&&this.software&&now-this.last<350)return true
    this.last=now
    this.dirty=false
    this.resize(profile,fast)
    const lite=fast&&this.software
    this.scene.fogEnd=reach.far
    this.key.intensity=dusk?1.17:2.68
    this.fill.intensity=dusk?.68:1.7
    this.clock+=dt
    for(const m of [this.air,this.quick,this.full]){
      m.setVector3('eye',cam.position)
      m.setFloat('clock',this.clock)
      m.setFloat('dusk',+dusk)
      m.setFloat('haze',reach.far*1.12)
      m.setVector4('player',new Vector4(x,-y,driving?2:chase?1:0,yaw))
      m.setVector2('offset',new Vector2(...this.shade.offset))
    }
    for(const slot of this.stream.live.values())this.show(slot,p,h,reach,lite)
    this.scene.render()
    this.draws=this.engine._drawCalls.current
    this.triangles=Math.floor(this.scene.getActiveIndices()/3)
    this.rendered=(this.rendered||0)+1
    return true
  }
  show(slot,p,h,reach,lite){
    const {tile,part,groups,models}=slot
    if(tile==='model')return
    const {x,y,yaw,driving,cockpit}=p
    const live=this.stream.live
    const material=lite?this.quick:this.full
    if(tile==='base'){
      for(const {mesh:m} of groups){
        const visible=part==='shell'||driving&&((part==='cockpit')===cockpit)
        m.isVisible=visible
        if(visible&&part!=='shell'){
          m.position.set(x,h-.035,-y)
          m.rotation.y=-yaw
          m.material=material
        }
      }
      return
    }
    for(const g of groups){
      const m=g.mesh,dist=groundDistance(x,-y,g.box)
      if(part==='canopy'&&live.has(tile+'/mid')||dist>reach[part]){
        m.isVisible=false;continue
      }
      const dd=dist*(lite?2.45:1)
      const idx=dd<13?-1:dd<22?0:dd<37?1:dd<60?2:dd<95?3:dd<144?4:dd<232?5:6
      const len=idx<0||part==='far'||part==='canopy'?g.length:g.cuts[idx]
      m.isVisible=len>0
      if(len){
        m.subMeshes[0].verticesCount=len
        const mat=dist>98?this.quick:material
        if(m.material!==mat)m.material=mat
      }
    }
    for(const record of models){
      const {model,matrices}=record
      const src=this.models.get(model)
      if(!src)continue
      if(!record.mesh){
        const m=record.mesh=src.clone(slot.key+' '+model,null,true)
        m.setEnabled(true)
        m.isPickable=false
        record.output=new Float32Array(matrices.length)
        m.thinInstanceSetBuffer('matrix',record.output,16,false)
        m.alwaysSelectAsActiveMesh=true
        m.freezeWorldMatrix()
      }
      const m=record.mesh
      const a=p.yaw+p.look,s=Math.sin(a),c=Math.cos(a)
      const max=part==='near'?(lite?47:86):lite?92:reach.mid+16
      let count=0
      for(let j=0;j<matrices.length;j+=16){
        const dx=matrices[j+12]-x,dz=matrices[j+14]+y,d2=dx*dx+dz*dz
        if(d2>max*max)continue
        const front=dx*s-dz*c
        if(front< -16||Math.abs(dx*c+dz*s)>22+front*Math.max(1,innerWidth/innerHeight*.65))continue
        record.output.set(matrices.subarray(j,j+16),16*count++)
      }
      m.isVisible=!!count
      if(count){
        m.material=material
        m.thinInstanceCount=count
        m.thinInstanceBufferUpdated('matrix')
      }
    }
  }
  dispose(){
    this.stream.dispose()
    this.cast.dispose()
    this.shade.dispose()
    this.scene.dispose()
  }
}
