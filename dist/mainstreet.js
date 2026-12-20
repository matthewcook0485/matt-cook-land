// North Main, from Spruce to Sycamore. Source notes keyed by houses.json ID.
// East is +X, north +Z. All local widths and depths are metres.
export const mainHeights = {
  668:5.3,4708:3.52,5300:3.81,666:4.86,6470:4.1,4746:3.95,4976:6.52,
  4324:3.78,5674:3.76,1750:3.18,1807:5.13,4407:5.56,381:4.7,3011:4.2
}
export const mainPlaces = [
  ['AutoZone',-28,388],['Associates in Dentistry',-38,428],['Rock Valley Physical Therapy',-25,452],
  ['Sherwin-Williams',-12,490],['BeMobile',-27,612],['Beltone',-13,656],
  ['Walgreens',-10,717],['Papa Johns',-10,770],['High Hope$',-10,792],
  ['Hardee’s',-27,807],['Chubb’s Package Liquors',-12,821],['O’Reilly Auto Parts',-24,977],
  ['TBK Bank',-9,977],['Dairy Queen',-24,1048]
].map(([name,x,z],i)=>({name,x,z,id:'NM'+(i+1),angle:x<-18?-1.57:1.57,action:'Chime',response:name+' · North Main Street'}))

const white=0xffffff, cream=0xf3ead9,steel=0x8a9193, iron=0x242d32,red=0xbd2533,green=0x136451,blue=0x14487f, black=0x15191d
const css=k=>'#'+k.toString(16).padStart(6,'0')
function palette(B,scene,low) {
  const size=low?1024:2048
  const tex=new B.DynamicTexture('Main · shopfronts',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  const c=tex.getContext(),uv=(x,y,w,h)=>[(x+1)/1024,1-(y+h-1)/1024,(x+w-1)/1024,1-(y+1)/1024]
  const fill=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
  const scale=tex.getSize().width/1024
  c.scale(scale,scale)
  fill(0,0,1024,1024,'#fff')
  const mats={plain:uv(10,792,30,30)}
  let state=632
  const rand=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  const tile=(name,n,paint)=>{
    const x=n*128
    c.save();c.translate(x,896);c.beginPath();c.rect(0,0,128,128);c.clip()
    paint()
    for(let i=0;i<1600;i++)fill(128*rand(),128*rand(),.75,.75,rand()<.5?'#ffffff1c':'#35251615')
    c.restore();mats[name]=uv(x,896,128,128)
  }
  for(const [i,name] of ['brick','block','sand'].entries())tile(name,i,()=>{
    fill(0,0,128,128,'#baa996')
    let h=[5,16,6][i],w=[15,40,17][i]
    for(let j=0;j<128/h;j++)for(let k=-1;k<128/w;k++){
      const x=k*w+(j%2)*w/2,y=j*h
      fill(x,y,w-.52,h-.6,i===0?['#8c4435','#a45338','#9f543c','#944333'][Math.floor(rand()*4)]:i===1?'#ece4d6':rand()<.5?'#dfc8a8':'#c8b59b')
      fill(x,y,w-.5,1,'rgba(25,18,5,'+rand()*.19+')')
    }
  })
  for(let i=0;i<2;i++)tile('glazing'+i,3+i,()=>{
    let g=c.createLinearGradient(0,0,14,132)
    ;(i?['#203548','#658aa2','#819594','#374239','#112432']:['#131924','#3b565e','#7b908e','#504b3a','#202834']).forEach((a,k)=>g.addColorStop(k/4,a))
    fill(0,0,128,128,g)
    for(let j=0;j<40;j++){const x=rand()*128;fill(x,70+Math.sin(.2*x)*5+rand()*23,7+rand()*8,37,'#181e1c32')}
    for(let j=0;j<4;j++)fill(rand()*105,28+rand()*14,16,1.4,'#fff3bf7a')
    if(!i)for(let j=0;j<3;j++)fill(0,86+j*14,128,2,'#ebdbbf42')
    c.transform(1,0,-.3,1,30,0)
    for(const w of [0,15,74])fill(w,0,w===0?11:4,128,'#ffffff13')
  })
  tile('sheet',5,()=>{for(let i=0;i<128;i+=8){fill(i,0,1.5,128,'#927f76');fill(i+2,0,2,128,'#eaeaea')}})
  tile('louver',6,()=>{for(let i=0;i<128;i+=6){fill(0,i,128,5,'#546269');fill(0,i+1,128,3,'#334048')}})
  const signs=new Map()
  function print(text,bg,ink,style='bold',font='Arial, sans-serif'){
    const key=text+'-'+bg+'-'+ink
    if(signs.has(key))return signs.get(key)
    const index=signs.size,x=(index%4)*256,y=Math.floor(index/4)*64
    if(y>=768)throw Error('North Main sign atlas full')
    c.save();c.translate(x,y)
    fill(0,0,256,64,css(bg))
    c.fillStyle=css(ink);c.textAlign='center';c.textBaseline='middle'
    c.font=style+' 46px '+font
    if(text==='DQ'||text==='W'){
      if(text==='DQ'){
        c.fillStyle='#f8a122';c.fillRect(0,0,256,5)
        c.fillStyle='#1b70a3';c.fillRect(0,58,256,6)
        c.fillStyle=css(ink)
      }
      c.translate(128,34)
      c.scale(text==='DQ'?2.25:3.72,1)
      c.fillText(text,0,0,80)
    }else if(text==='AutoZone')c.fillText(text,147,34,195)
    else c.fillText(text,128,34,238)
    c.restore()
    const result=uv(x,y,256,64)
    signs.set(key,result)
    return result
  }
  const mat=new B.StandardMaterial('Main · brick, awnings and glass',scene)
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=low?2:4
  mat.diffuseTexture=tex;mat.specularColor=new B.Color3(.028,.028,.028)
  mat.maxSimultaneousLights=2;mat.backFaceCulling=false;mat.twoSidedLighting=true
  return {mats,mat,print,commit:()=>tex.update(true)}
}

export function makeMainStreet(scene,terrain,low=false){
  const B=BABYLON,{ground,houses}=terrain,{mats,mat,print,commit}=palette(B,scene,low)
  let verts=[],ix=[],uv=[],colors=[],clusters=[]
  function quad(a,b,c,d,tint=white,tile='plain',shade=.86) {
    const start=verts.length/3,[l,v,r,t]=typeof tile==='string'?mats[tile]:tile
    verts.push(...a,...b,...c);ix.push(start,start+1,start+2);uv.push(l,v,r,v,r,t)
    if(d){verts.push(...d);ix.push(start,start+2,start+3);uv.push(l,t)}
    for(let k=0;k<(d?4:3);k++){
      let s=(k<2?shade:1)/255
      colors.push((tint>>16)*s,((tint>>8)&255)*s,(tint&255)*s,1)
    }
  }
  function flush(name){
    const m=new B.Mesh('Main · '+name,scene),d=new B.VertexData()
    d.positions=verts;d.indices=ix;d.colors=colors;d.uvs=uv;d.normals=[]
    B.VertexData.ComputeNormals(verts,ix,d.normals);d.applyToMesh(m)
    m.material=mat;m.metadata={caster:false};m.receiveShadows=true;m.isPickable=false;m.freezeWorldMatrix()
    const b=m.getBoundingInfo().boundingSphere
    clusters.push([m,b.centerWorld.x,b.centerWorld.z,(b.radiusWorld+(low?234:352))**2])
    m.setEnabled(false);verts=[];ix=[];uv=[];colors=[]
  }
  function frame(X,Z,Y,dx=1,dz=0,L=0){
    const P=(u,h,w)=>[X+dx*u+dz*w,Y+h,Z+dz*u-dx*w]
    function face(u,h,w,a,b,col,t='plain',shade=.92){
      const l=u-a*.5,r=u+a*.5
      quad(P(l,h,w),P(r,h,w),P(r,h+b,w),P(l,h+b,w),col,t,shade)
    }
    function box(u,h,w,a,b,d,col,t='plain'){
      const l=u-a*.5,r=u+a*.5,f=w+d*.5,k=w-d*.5,v=h+b
      face(u,h,f,a,b,col,t)
      quad(P(r,h,k),P(l,h,k),P(l,v,k),P(r,v,k),col,t)
      for(const s of [l,r])quad(P(s,h,k),P(s,h,f),P(s,v,f),P(s,v,k),col)
      quad(P(l,v,k),P(r,v,k),P(r,v,f),P(l,v,f),col)
      if(h>0)quad(P(l,h,k),P(r,h,k),P(r,h,f),P(l,h,f),col,'plain',.55)
    }
    function pane(u,width,count,door=-1,h=2.8,w=.09,trim=iron,glass=0){
      const a=width/count
      for(let i=0;i<count;i++){
        const x=u-width/2+a*(i+.5),sill=i===door?.03:.54
        face(x,sill-.04,w,a,h-sill+.08,trim)
        const uvs=mats['glazing'+glass]
        const tex=i%2?[uvs[2]-.012,uvs[1],uvs[0]+.008,uvs[3]]:uvs
        face(x,sill,w+.028,a-.106,h-sill,i%3===1?0xe2ebe8:white,tex,1)
        if(i===door){
          box(x,sill,w+.08,.052,h-sill,.06,trim)
          for(const k of [-1,1])box(x+.103*k,1,w+.135,.038,.5,.046,steel)
          box(x,2.14,w+.09,a,.06,.064,trim)
        }else box(x,.43,w+.07,a,.1,.094,trim)
      }
      box(u,h+.04,w+.05,width+.13,.09,.13,trim)
    }
    function slope(u,h,w,width,rise,depth,col,tile='sheet',lip=.17,inset=0){
      const a=u-width/2,b=u+width/2
      quad(P(a,h,w),P(b,h,w),P(b-inset,h+rise,w-depth),P(a+inset,h+rise,w-depth),col,tile)
      box(u,h-lip,w-.032,width,lip,.076,col)
      if(!inset)for(let j of [a,b])quad(P(j,h,w),P(j,h,w-depth),P(j,h+rise,w-depth),null,col)
    }
    function sign(u,h,w,a,b,...spec){
      box(u,h,w-.073,a,b,.13,spec[1])
      face(u,h+.012,w,a-.02,b-.025,white,print(...spec),1)
    }
    return {P,L,face,box,pane,slope,sign}
  }
  function property(id,wall,color=white){
    const row=houses[id],p=[],H=mainHeights[id]
    for(let i=2;i<row.length;i+=2)p.push([row[i]/100,row[i+1]/100])
    const Y=Math.max(...p.map(([x,z])=>ground(x,z)))
    const edges=p.map(([x,z],j)=>{
      const [x2,z2]=p[(j+1)%p.length],L=Math.hypot(x2-x,z2-z),F=frame((x+x2)/2,(z+z2)/2,Y,(x2-x)/L,(z2-z)/L,L)
      const n=Math.ceil(L/(wall==='sheet'?6:5.1))
      for(let k=0;k<n;k++)F.face(L*((k+.5)/n-.5),-1.45,.038,L/n+.001,H+1.5,color,wall,.71)
      F.box(0,H-.045,0,L+.09,.16,.25,iron)
      if(L>2)F.box(-L/2,-1.2,.016,.095,H+1.24,.105,wall==='brick'?0x914632:0xc8b9a4)
      return F
    })
    return {edges,Y,H}
  }
  function pole(x,z,h,w,a,bg,...spec){
    const f=frame(x,z,ground(x,z))
    f.box(0,-.21,0,.34,h+.26,.31,iron)
    f.box(0,-.2,0,.77,.61,.76,steel)
    f.box(0,h,0,w+.18,a+.19,.38,bg)
    for(const s of [1,-1])frame(x,z,ground(x,z),s,0).sign(0,h+.09,.218,w,a,...spec)
  }
  function plant(x,z,y,span=2){
    const f=frame(x,z,y)
    f.box(0,0,0,span,.8,1.65,0xcac8c3,'louver')
    f.box(0,.8,0,span+.08,.1,1.73,0xa9aeaa)
    for(let a of [-.4,.4])f.box(a,.9,0,.66,.03,.62,iron)
  }
  function star(F,u,h,w,r) {
    for(let i=0;i<10;i++){
      const at=j=>{const a=Math.PI*j/5,R=j%2?r*.49:r;return F.P(u+Math.sin(a)*R,h+Math.cos(a)*R,w)}
      quad(F.P(u,h,w),at(i),at(i+1),null,0xffc330,'plain',1)
    }
    // Small raised face on the two roof stars.
    if(h>2){
      for(const k of [-1,1]) F.face(u+.16*k*r,h+.04*r,w+.027,.078*r,.16*r,iron)
      for(let j=0;j<9;j++){
        const a=(j-4)/4
        F.face(u+a*.27*r,h+(-.22+.13*a*a)*r,w+.034,.071*r,.055*r,iron)
      }
    }
  }
  // Spruce and Ash. The rectangular parts store is set back past the
  // forecourt. The long strip immediately north opens onto its north lot.
  {
    const {edges:e,Y,H}=property(668,'block'),az=['AutoZone',white,0xd13821,'italic bold']
    for(const [i,t] of e.entries()){
      for(const [h,s,k] of [[3.1,.19,black],[3.29,.35,0xe3471c],[3.64,.12,0xff9a40],[4.9,.28,0xef431d]])t.box(0,h,.1,t.L+.1,s,.14,k)
      if(i===3||i===2){
        t.pane(i===3?-3:0,i===3?15:10,i===3?9:6,i===3?4:-1,2.92)
        t.sign(0,3.32,.23,10.8,1.55,...az)
        for(let j=0;j<5;j++){
          const x=-5.05+j*.33
          quad(t.P(x,3.59,.27),t.P(x+.15,3.59,.27),t.P(x+.65,4.62,.27),t.P(x+.5,4.62,.27),0xf47722)
        }
      }
    }
    for(const u of [-9,-5,-1,3])e[3].box(u,-.48,1.28,.165,1.46,.165,0xe6b140)
    plant(-68,390,Y+H);pole(-34,363,4,4.8,1.35,iron,...az)
  }
  {
    const {edges:e,Y,H}=property(4708,'sand'),rust=0x973a31
    for(const f of e)f.slope(0,2.78,1.22,f.L+2.42,1.2,2.6,rust,'sheet',.14,2.6)
    const north=e[0]
    const bays=['Associates in Dentistry','336','344','350']
    for(let j=0;j<4;j++){
      const u=-20.38+j*13.55
      north.pane(u,10.72,6,1,2.44,.105,0x5c4c44,1)
      north.box(u-6,-.85,.72,.29,3.74,.31,cream)
      north.sign(u,2.34,1.34,j===0?7.8:1.44,.63,bays[j],cream,0x273e55)
    }
    e[3].pane(0,7.3,4,-1,2.43,.09,0x5c4c44,1)
    e[3].sign(0,2.3,1.38,9.3,.83,bays[0],cream,0x273e55)
    for(let j=0;j<2;j++)plant(-55-j*19,411,Y+H)
  }
  {
    const {edges:e,Y,H}=property(5300,'block'),f=e[2]
    const rv=['Rock Valley',white,0x126788,'italic bold']
    for(let j of [1,2,3,5,7]){
      const t=e[j];t.slope(0,2.89,.78,t.L+1.56,1.1,1.2,0x99362d,'sheet',.17,1.2)
      if(j!==2)t.pane(0,t.L-2,Math.floor(t.L/2.5),j===1?3:-1,2.62,.1,0x574238)
    }
    f.pane(0,13.8,8,4,2.66,.11,0x574238,1)
    f.sign(0,3,.9,8.4,1.27,...rv)
    f.sign(0,2.56,.9,8.4,.47,'PHYSICAL THERAPY',0x126788,white)
    const top=frame(-52,452.5,Y)
    top.box(0,H+.01,0,25,.18,12,0xa64939,'sheet')
    plant(-67,451,Y+H)
  }
  {
    const {edges:e,Y,H}=property(666,'block'),sw=['SHERWIN-WILLIAMS',0x125695,white]
    for(const j of [0,5]){
      const f=e[j]
      f.box(0,3.27,.22,f.L,.98,.37,0x125695)
      f.box(0,3.13,.22,f.L,.14,.41,red)
      f.sign(0,3.24,.44,Math.min(f.L-1,13.31),1,...sw)
      f.pane(j===5?4.5:0,j===5?15.2:11.6,8,j===5?4:-1,2.91,.125,0x343d43)
      f.box(j===5?4.5:0,2.93,.73,j===5?16:12,.15,1.45,0xf4efe5)
    }
    const chips=[0x1563a4,0x3b897d,0x84a456,0xe7b448,0xd55936,0x773851]
    for(let i=0;i<chips.length;i++)e[5].face(-11.9+i*1.32,.52,.092,1.25,2.23,chips[i])
    plant(12,499,Y+H)
  }
  flush('Spruce to Ash')
  // Olive — the narrow west-side phone shop, the hearing centre and
  // Walgreens. The projecting 45° vestibule faces Main and Vine.
  {
    const {edges:e,Y,H}=property(6470,'brick'),f=e[1],logo=['verizon',black,white]
    f.box(0,2.98,.28,f.L,1.23,.52,black)
    f.box(0,2.68,.95,f.L,.29,1.86,0x393736)
    f.sign(0,3,.62,7,1.32,...logo)
    f.sign(8.6,3.12,.62,4.8,.88,'BeMobile',black,white)
    f.face(0,2.76,1.89,f.L,.117,0xee2635)
    for(const u of [-9.7,0,9.7]){
      f.pane(u,8.75,5,u===0?2:-1,2.51)
      f.box(u-4.73,-1,.15,.48,3.73,.39,iron)
    }
    for(let k=0;k<4;k++)f.face(-12.6+k*1.8,1.06,.22,.89,1.12,k%2?0xf9eddd:0x9d242d)
    plant(-58,607,Y+H)
  }
  {
    const {edges:e,Y,H}=property(4746,'sand')
    for(const j of [2,3]){
      const f=e[j],a=j===2?9.8:12.4
      f.pane(0,a,6,j===3?2:-1,2.52,.1,0x684938,1)
      f.slope(0,2.55,1.22,a+1,.8,1.28,0x64473a)
      f.sign(0,3.18,.65,6.22,1.14,'Beltone',0x135c9c,white,'bold','Georgia,serif')
    }
    plant(8,662,Y+H)
  }
  {
    const {edges:e,Y,H}=property(4976,'brick')
    const logo=['Walgreens',cream,red,'italic bold','Georgia, serif']
    for(const [id,f] of e.entries()){
      f.box(0,4.18,.09,f.L,2.2,.22,cream,'block')
      f.box(0,H-.02,.12,f.L+.35,.19,.36,cream)
      if(id===0||id===3){
        const dir=id===0?1:-1
        for(let j=0;j<(id===0?4:5);j++){
          const u=(7.67+j*6.05-f.L/2)*dir
          f.pane(u,4.64,3,-1,3.05,.12,0x28453d)
          f.slope(u,3.09,1.38,5.12,1.03,1.32,0x245b48,'sheet',.25)
          f.box(u-3*dir,-.8,.18,.57,5.06,.38,white,'brick')
          f.box(u-3*dir,4.08,.2,.8,.24,.56,cream)
        }
        const p=(11.85-f.L/2)*dir
        f.sign(p,4.33,.27,13.75,1.86,...logo)
        f.sign(p+dir*11.42,4.64,.27,8.1,1.04,'PHARMACY',cream,red)
      }
    }
    const v=frame(14.39,717.02,Y,-Math.SQRT1_2,-Math.SQRT1_2)
    v.box(0,-.62,0,7.4,8.8,5.18,cream,'block')
    v.box(0,7.89,0,7.83,.36,5.7,0xb7966e)
    v.box(0,8.25,0,7.62,.28,5.49,cream)
    for(const x of [-3.06,3.06]){
      v.box(x,-.6,2.64,.92,8.41,.5,white,'brick')
      v.box(x,3.1,2.74,1.18,.25,.61,cream)
    }
    v.pane(0,4.96,3,1,2.95,2.62,0x293b3e)
    v.slope(0,3.1,4.87,5.32,1.16,2.3,green,'sheet',.21)
    v.face(0,4.16,2.65,4.98,3.51,white,'glazing1')
    for(let j=-2;j<=2;j++)v.box(j,4.1,2.68,.068,3.6,.1,iron)
    v.sign(0,4.69,2.91,2.68,2.58,'W',red,white,'italic bold','Georgia, serif')
    // Pharmacy bay faces the back drive.
    e[2].box(0,3.31,2.41,9.5,.74,5.1,cream)
    e[2].sign(0,3.3,5.04,6,.78,'DRIVE THRU',red,white)
    e[2].pane(0,3.26,2,-1,2.37)
    for(const i of [-4,4])e[2].box(i,-.6,4.5,.65,4,.66,white,'brick')
    for(const [x,z] of [[29,703],[46,693],[47,704]])plant(x,z,Y+H,2.9)
    pole(-5,728,4.55,5.52,1.5,red,...logo)
  }
  flush('Olive and Vine')
  // Vine to Myrtle. Two orthogonal signs at Papa Johns, the red
  // Hardee’s roof and star, and the package store on the opposite lot.
  {
    const {edges:e,Y,H}=property(4324,'block')
    for(const [i,f] of e.entries()){
      f.box(0,3.17,.24,f.L+.17,.7,.45,white)
      f.box(0,3.87,.22,f.L+.31,.18,.56,green)
      f.box(0,2.86,.31,f.L+.09,.22,.63,green)
      if(i===1||i===2){
        f.pane(0,f.L-2.2,i===1?4:6,i===2?2:-1,2.65,.12,green)
        f.sign(0,2.93,.71,6.95,1.25,'PAPA JOHNS',white,red)
        f.box(0,4.18,.64,6.99,.073,.14,green)
        f.box(0,2.88,.64,6.99,.073,.14,green)
      }
    }
    plant(8,772,Y+H,1.52)
  }
  {
    const {edges:e,Y,H}=property(5674,'sheet',0xe7e6df)
    for(const i of [0,1]){
      const f=e[i];f.box(0,2.75,.25,f.L,.98,.53,iron)
      f.sign(0,2.73,.54,7.84,1.05,'HIGH HOPE$',iron,0xcedeae)
      f.pane(0,i===0?6.7:15.4,i===0?4:8,i===1?3:-1,2.54)
    }
    plant(26,792,Y+H)
  }
  {
    const {edges:e,Y,H}=property(1750,'sand')
    const logo=['Hardee’s',0xb92627,white,'italic bold','Georgia,serif']
    // Hipped perimeter with inset flat mechanical deck. Use an outer
    // rectangle above the small north-west notch in the footprint.
    const cx=-69.75,cz=809.38,hx=10.57,hz=9.79
    for(const [x,z,dx,dz,L] of [[cx,cz-hz,1,0,2*hx],[cx+hx,cz,0,1,2*hz],[cx,cz+hz,-1,0,2*hx],[cx-hx,cz,0,-1,2*hz]]){
      const f=frame(x,z,Y,dx,dz)
      f.slope(0,3.21,.46,L+.92,1.4,3.02,0xb12827,'sheet',.27,3.02)
      f.box(0,2.74,.12,L+.55,.2,.55,0xe0c994)
      f.box(0,2.62,.06,L+.12,.12,.48,0x703c2d)
      f.box(0,4.55,-2.55,L-5.03,.13,.17,0x822721)
    }
    e[2].pane(2.11,12.4,7,3,2.56,.11,0x332b27)
    e[1].pane(4.55,8.1,4,1,2.53,.1,0x332b27)
    e[3].pane(1.42,4.9,3,-1,2.4)
    e[3].slope(1.42,2.37,1.13,5.4,.55,1.13,red)
    for(const i of [1,2]){
      const f=e[i]
      for(let j of [-2.6,2.6])f.box(j,3.86,-.31,.142,.24,1.71,iron)
      f.sign(0,3.47,.58,8.18,1.65,...logo)
      star(f,-4.05,4.31,.64,1.28)
    }
    star(e[2],-6.85,1.49,.115,1.49)
    pole(-31,808,5.18,4.84,1.6,0x921e23,...logo)
    plant(-72,808,Y+H,1.5)
  }
  {
    const {edges:e,Y,H}=property(1807,'block',0xd1cabc)
    for(const j of [2,3,5]){
      const f=e[j]
      f.box(0,3.67,.17,f.L,1.44,.41,0x90362e)
      f.box(0,3.23,.79,f.L,.44,1.59,0xcfb48c)
      if(j!==5){
        f.pane(0,19.5,10,j===3?4:-1,3.15,.11,iron)
        f.sign(0,3.68,.48,16.9,1.41,'CHUBB’S PACKAGE LIQUORS',0x90362e,cream)
        for(let k=-2;k<=2;k++)f.box(k*5.5,-.58,1.24,.23,3.84,.23,0x8f3a32)
      }
    }
    const ev=frame(18,819,Y)
    ev.box(0,-.71,0,.92,2.55,.63,steel)
    ev.face(0,.41,.34,.71,1.19,iron);ev.face(0,.98,.37,.44,.38,0x5bafbc)
    ev.sign(0,1.56,.43,.8,.32,'EV',green,white)
    plant(20,841,Y+H);plant(4,838,Y+H)
  }
  flush('Vine to Myrtle')
  // Birch, on opposite sides of the offset intersections.
  {
    const {edges:e,Y,H}=property(4407,'block',0xe6dcca)
    const r=['O’Reilly',0x195a38,white,'italic bold','Georgia,serif']
    for(const [i,f] of e.entries()){
      f.box(0,3.4,.1,f.L,1.96,.23,0x235f3e)
      f.box(0,3.21,.16,f.L,.19,.36,0xb43129)
      f.box(0,5.36,.16,f.L,.25,.38,0xb43129)
      if(i===5||i===2){
        const u=i===5?-1.6:0
        f.pane(u,i===5?17:10,i===5?9:6,i===5?4:-1,3.09,.12,0x34493d)
        f.sign(u-2.1,3.59,.36,7.5,1.57,...r)
        f.sign(u+3.68,3.71,.36,4.24,1.21,'AUTO PARTS',white,0xb43225)
        for(let j=-2;j<=2;j++)f.box(u+j*2.2,-.6,1.26,.17,1.58,.17,0xf5c635)
      }
    }
    plant(-43,977,Y+H)
    pole(-30,996,3.4,4.6,1.29,white,...r)
  }
  {
    const {edges:e,Y,H}=property(381,'brick',0xf1ddc7)
    const tbk=['TBK BANK',0x172c46,white]
    for(const i of [0,1,7]){
      const f=e[i]
      f.box(0,3.56,.21,f.L,1.17,.46,0xe5d5bf)
      f.box(0,3.28,.58,f.L,.24,1.12,0x263948)
      for(let j=-1;j<=1;j++){
        const u=j*(i===0?8.45:6.62)
        f.pane(u,4.92,3,(i===1||i===0)&&!j?1:-1,3.12,.11,0x425a62,1)
        for(const k of [-1,1])f.box(u+2.86*k,-.45,.18,.35,3.78,.54,white,'block')
      }
      f.sign(0,3.5,.53,6.54,1.26,...tbk)
    }
    // Narrow canopy over the teller extension, east of the main bank.
    const d=e[4]
    d.box(0,3.31,1.82,d.L+1,.6,4.08,cream)
    d.box(0,3.91,1.82,d.L+1.26,.22,4.22,0x203243)
    d.box(0,-.46,3.25,.58,3.89,.62,white,'brick')
    d.pane(0,2.4,2,-1,2.76,.12,iron)
    d.sign(0,3.33,3.96,2.9,.54,'DRIVE UP',0x172c46,white)
    pole(-3,963,1.5,4.36,1.04,cream,...tbk)
    plant(19,994,Y+H)
  }
  {
    const {edges:e,Y,H}=property(3011,'brick'),dq=['DQ',0xc62231,white,'italic bold','Georgia,serif']
    for(const [i,f] of e.entries()){
      f.box(0,3.22,.17,f.L,1,.37,0xf2e1cb)
      f.box(0,4.22,.17,f.L+.1,.17,.5,0xb5232a)
      if(i===0||i===5){
        f.pane(0,i===0?10.4:18,i===0?6:10,i===5?6:-1,2.91,.14,0x343c3e,1)
        f.slope(0,2.92,1.11,f.L-.5,.76,1.04,0xaf272d,'sheet',.21)
      }
    }
    const f=e[0]
    f.box(0,-.45,.72,3.76,6.13,1.52,white,'sand')
    f.box(0,5.63,.72,3.98,.24,1.78,0x43352e)
    f.sign(0,3.42,1.62,3.38,1.82,...dq)
    f.sign(0,2.71,1.64,3.52,.68,'Grill & Chill',0x1f4868,white)
    e[5].sign(-5,3.42,1.21,5.6,.87,'Dairy Queen',0xc62231,white)
    e[3].pane(3.4,3,2,-1,2.4)
    e[3].slope(3.4,2.46,1.24,4.22,.6,1.28,red)
    pole(-31,1025,3.95,3.7,1.86,0x30518c,...dq)
    plant(-68,1053,Y+H,1.56)
  }
  flush('Birch and Sycamore')
  commit()
  return (x,z)=>{
    for(const [m,a,b,r] of clusters){
      const enabled=(a-x)**2+(b-z)**2<r
      if(enabled!==m.isEnabled())m.setEnabled(enabled)
    }
  }
}
