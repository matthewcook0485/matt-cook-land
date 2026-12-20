// Locust Street and East Chestnut. Local metres in the Canton scene.
// Separate surveyed footprints receive roof and collision in this module.
export const locustHeights={5972:3.23,3348:3.91,29:5.27,3995:4.93,1606:8.71,4283:4.13}
export const locustPlaces=[
  ['Country Line Bar and Grill','725 W Locust St',-1319.22,244.8,-.03],
  ['West Canton Marathon','302 W Locust St',-554.95,208.62,-2.82],
  ['Jimmy John’s','58 W Locust St',-128.81,207.077,-3.1],
  ['Dunkin’ and Baskin-Robbins','59 W Locust St',-102.8,210.31,-.268],
  ['Rent-A-Center','230 N Main St',-27.44,273.13,-.923],
  ['Arby’s','260 N Main St',-28.93,310.54,-1.241],
  ['St Mary Catholic Church','159 E Chestnut St',229.89,77.7,-.198],
  ['Former St Peter’s Church','170 E Locust St',218.36,205.57,2.811]
].map(([name,address,x,z,angle],i)=>({id:'D-locust-'+(i+1),name,x,z,angle,action:'Chime',response:name+' · '+address}))

const spaces=new Map()
function occupy(x,z,angle,hw,hd){
  const item=[x,z,Math.cos(angle),Math.sin(angle),hw,hd],d=Math.hypot(hw,hd)+2
  for(let i=Math.floor((x-d)/18);i<=Math.floor((x+d)/18);i++)
   for(let j=Math.floor((z-d)/18);j<=Math.floor((z+d)/18);j++){
     const id=i+j*512
     if(!spaces.has(id))spaces.set(id,[])
     spaces.get(id).push(item)
   }
}
export function locustBlocked(x,z,r=.35){
  if(z<71||z>345||x< -1365||x>246)return false
  const local=spaces.get(Math.floor(x/18)+512*Math.floor(z/18))
  if(local)for(const [a,b,c,s,hw,hd] of local){
    if(Math.abs((x-a)*c+(z-b)*s)<hw+r&&Math.abs((x-a)*s-(z-b)*c)<hd+r)return true
  }
  return false
}
const white=0xffffff, cream=0xf3ead9,steel=0x8a9193, iron=0x242d32,red=0xbd2533,green=0x136451,blue=0x14487f, black=0x15191d
const css=k=>'#'+k.toString(16).padStart(6,'0')
function palette(B,scene,low) {
  const size=Math.min(1024,scene.getEngine().getCaps().maxTextureSize||2048)
  const tex=new B.DynamicTexture('Locust · shopfronts',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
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
  tile('tile',7,()=>{
    fill(0,0,128,128,'#b49d8e')
    for(let y=0;y<128;y+=16) for(let x=0;x<128;x+=6)fill(x+.61,y+.86,5.28,14.5,rndTile())
    function rndTile(){return ['#8b4b33','#a75939','#ae6848','#b9745d'][Math.floor(rand()*4)]}
  })
  const signs=new Map()
  function print(text,bg,ink,style='bold',font='Arial, DejaVu Sans, sans-serif'){
    const key=text+'-'+bg+'-'+ink
    if(signs.has(key))return signs.get(key)
    const index=signs.size,x=(index%4)*256,y=Math.floor(index/4)*64
    if(y>=768)throw Error('Locust sign atlas full')
    c.save();c.translate(x,y)
    fill(0,0,256,64,css(bg))
    c.fillStyle=css(ink);c.textAlign='center';c.textBaseline='middle'
    c.font=style+' 46px '+font
    const sans='Arial, DejaVu Sans, sans-serif'
    const centered=(s,x,y,w,size,color,weight='bold',family=sans)=>{
      c.font=weight+' '+size+'px '+family;c.fillStyle=color;c.fillText(s,x,y,w)
    }
    if(text==='FATHER PATRICK'){
      centered('FATHER',128,13,58,13,'#f0d89e','bold','Georgia')
      centered('PATRICK',128,29,63,14,'#fff1bd','bold','Georgia')
      for(let i=0;i<4;i++)fill(104+i*2,41+4*i,48-i*4,1.15,'#9d906d')
    }else if(text==='Country Line'){
      centered('COUNTRY LINE',128,13,204,14,'#312b25','bold','Georgia')
      centered('BAR AND GRILL',128,52,226,14,'#312b25','bold','Georgia')
      for(let i=0;i<2;i++){
        c.fillStyle=i?'#754331':'#32445d'
        c.beginPath();c.moveTo(97+i*26,21);c.lineTo(126+i*26,21);c.lineTo(126+i*26,31)
        c.lineTo(150+i*26,39);c.lineTo(98+i*26,39);c.fill()
      }
    }else if(text==='Dunkin'){
      centered('DUNKIN',120,24,217,41,'#ff7600','900')
      centered('’',237,23,16,45,'#c91354')
      centered('BASKIN  ROBBINS',128,51,208,17,'#235997')
    }else if(text==='Arby’s'){
      c.strokeStyle='white';c.lineWidth=3
      c.beginPath();c.moveTo(29,35);c.quadraticCurveTo(15,28,80,23);c.quadraticCurveTo(130,-12,176,23)
      c.quadraticCurveTo(234,28,227,33);c.stroke()
      centered(text,128,42,180,40,'white','bold','Georgia')
    }else if(text==='MARATHON'){
      centered('M',37,35,62,56,'#b92737','bold')
      centered(text,155,33,178,32,'#174988','bold')
    }else if(text==='JIMMY JOHN’S'){
      centered(text,128,24,242,37,'#f6eee2')
      centered('S A N D W I C H E S',128,51,221,17,'#eb4847')
    }else if(text==='RENT-A-CENTER'){
      fill(8,20,47,24,'#f6c300');centered('RAC',32,34,44,18,'#26291c')
      centered('RENT-A-CENTER',154,33,190,30,'#9d1425')
    }else{
      c.fillText(text,128,34,238)
    }
    c.restore()
    const result=text==='FATHER PATRICK'?uv(x+92,y,72,64):uv(x,y,256,64)
    signs.set(key,result)
    return result
  }
  const mat=new B.StandardMaterial('Locust · brick, awnings and glass',scene)
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=low?2:4
  mat.diffuseTexture=tex;mat.specularColor=new B.Color3(.028,.028,.028)
  mat.maxSimultaneousLights=2;mat.backFaceCulling=false;mat.twoSidedLighting=true
  return {mats,mat,print,commit:()=>tex.update(true)}
}

export function makeLocust(scene,terrain,low=false){
  spaces.clear()
  const B=BABYLON,{ground,houses}=terrain,{mats,mat,print,commit}=palette(B,scene,low)
  let verts=[],ix=[],uv=[],colors=[];const clusters=[]
  function quad(a,b,c,d,tint=white,tile='plain',shade=.86) {
    const start=verts.length/3,[l,v,r,t]=typeof tile==='string'?mats[tile]:tile
    verts.push(...a,...b,...c);ix.push(start,start+1,start+2);uv.push(l,v,r,v,r,t)
    if(d){verts.push(...d);ix.push(start,start+2,start+3);uv.push(l,t)}
    for(let k=0;k<(d?4:3);k++){
      let s=(k<2?shade:1)/255
      colors.push((tint>>16)*s,((tint>>8)&255)*s,(tint&255)*s,1)
    }
  }
  function flush(name,range=low?226:337){
    const m=new B.Mesh('Locust · '+name,scene),d=new B.VertexData()
    d.positions=verts;d.indices=ix;d.colors=colors;d.uvs=uv;d.normals=[]
    B.VertexData.ComputeNormals(verts,ix,d.normals);d.applyToMesh(m)
    m.material=mat;m.metadata={caster:false};m.receiveShadows=true;m.isPickable=false;m.freezeWorldMatrix()
    const b=m.getBoundingInfo().boundingSphere
    clusters.push([m,b.centerWorld.x,b.centerWorld.z,(b.radiusWorld+range)**2])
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
    return {P,L,face,box,pane,slope,sign,dx,dz}
  }
  function property(id,wall,color=white){
    const row=houses[id],p=[],H=locustHeights[id]
    for(let i=2;i<row.length;i+=2)p.push([row[i]/100,row[i+1]/100])
    const Y=Math.max(...p.map(([x,z])=>ground(x,z)))
    const edges=p.map(([x,z],j)=>{
      const [x2,z2]=p[(j+1)%p.length],L=Math.hypot(x2-x,z2-z),F=frame((x+x2)/2,(z+z2)/2,Y,(x2-x)/L,(z2-z)/L,L)
      const n=Math.ceil(L/(wall==='sheet'?6:5.1))
      for(let k=0;k<n;k++)F.face(L*((k+.5)/n-.5),-1.45,.038,L/n+.001,H+1.5,color,wall,.80)
      F.box(0,H-.045,0,L+.09,.16,.25,wall==='brick'?0x5d4233:0x65676c)
      if(L>2)F.box(-L/2,-1.2,.016,.095,H+1.24,.105,wall==='brick'?0x914632:color===white?0xd8d4cd:color)
      return F
    })
    return {edges,Y,H}
  }
  function pole(x,z,h,w,a,bg,...spec){
    const f=frame(x,z,ground(x,z))
    occupy(x,z,0,.391,.391)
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
  const yellow=0xf7be32,alum=0xd3d6d6,deep=0x17232e
  function column(f,u,h,w,r,H,tint,tex='plain',sides=low?8:14,R=r){
    const p=(i,y,d)=>f.P(u+Math.cos(i*2*Math.PI/sides)*d,y,w+Math.sin(i*2*Math.PI/sides)*d)
    for(let i=0;i<sides;i++){
      quad(p(i,h,r),p(i+1,h,r),p(i+1,h+H,R),p(i,h+H,R),tint,tex,.67+.13*Math.sin(i*Math.PI*2/sides))
    }
  }
  function cap(f,u,h,w,width,length,hgt,tint,hip=0,open=false){
    // Ridge follows sightline from front to back.
    const l=u-width*.5,r=l+width,d=w-length
    const a=f.P(l,h,w),b=f.P(r,h,w),c=f.P(r,h,d),e=f.P(l,h,d),top=f.P(u,h+hgt,w-hip),rear=f.P(u,h+hgt,d+hip)
    quad(a,top,rear,e,tint,'sheet');quad(top,b,c,rear,tint,'sheet')
    if(!open)quad(a,b,top,null,hip?tint:0x664a3d,hip?'sheet':'plain')
    quad(c,e,rear,null,hip?tint:0x664a3d,hip?'sheet':'plain')
    for(const x of [l,r])f.box(x,h-.117,w-length*.5,.153,.19,length+.12,tint)
    f.box(u,h-.12,w,width,.176,.13,tint)
    f.box(u,h-.12,d,width,.176,.13,tint)
  }
  // Paving is sampled on a short grid to follow 3DEP. No new roads or collision.
  function lot(x,z,X,Z,tint=0x77797e,height=.052,step=4.49){
    const n=Math.ceil((X-x)/step),m=Math.ceil((Z-z)/step)
    const pt=(i,j)=>{let a=x+(X-x)*i/n,b=z+(Z-z)*j/m;return [a,ground(a,b)+height,b]}
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)
      quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),tint,'plain',.993)
  }
  function lines(x,z,count,step,length,across=false,col=0xe6dab7){
    for(let i=0;i<=count;i++){
      let a=x+(across?0:step*i),b=z+(across?step*i:0)
      lot(a,b,a+(across?length:.105),b+(across?.105:length),col,.091,2.58)
    }
  }
  function rectangle(x,z,X,Z,Y,H,col,wall='block',roof=0xd5d5cc,solid=true){
    const edges=[
      frame((x+X)*.5,z,Y,1,0,X-x),frame(X,(Z+z)*.5,Y,0,1,Z-z),
      frame((x+X)*.5,Z,Y,-1,0,X-x),frame(x,(z+Z)*.5,Y,0,-1,Z-z)
    ]
    for(const f of edges){
      const n=Math.ceil(f.L/5.57),m=Math.ceil(H/4.5)
      for(let j=0;j<n;j++)for(let h=0;h<m;h++){
        f.face(((j+.5)/n-.5)*f.L,-1.67+h*(H+1.67)/m,.007,f.L/n+.002,(H+1.67)/m,col,wall,h?.99:.67)
      }
      f.box(0,H-.039,.035,f.L+.145,.16,.19,0xbdb9ad)
    }
    quad([x,H+Y,z],[X,H+Y,z],[X,H+Y,Z],[x,H+Y,Z],roof,'plain',.987)
    if(solid)occupy((x+X)*.5,(z+Z)*.5,0,(X-x)*.5,(Z-z)*.5)
    return edges
  }
  // Projected offset from an oriented façade, so a footprint corner has no seam.
  function footprint(f,u,d,w,l){
    const [x,y,z]=f.P(u,0,d)
    occupy(x,z,Math.atan2(f.dz,f.dx),w/2,l/2)
  }
  function lintel(f,u,y,w,h,tint=cream,fill=0x9691a9,d=.11,ornate=false){
    const point=f.P,r=w*.49,b=h-r*1.28
    f.face(u,y-.05,d,w+.19,b+.1,tint)
    f.face(u,y,d+.02,w,b,fill,'glazing1')
    for(let j=-1;j<=1;j+=2){
      const center=point(u,y+b,d+.015)
      for(let i=0,n=low?3:6;i<n;i++){
        const p=(k,dr,D)=>{
          const a=k/n
          return point(u+j*(1-a)*(1+.42*a)*(r+dr),y+b+a*(1.28+.23*(1-a))*(r+dr),d+D)
        }
        quad(p(i,0,.015),p(i+1,0,.015),center,null,fill)
        quad(p(i,0,.027),p(i+1,0,.027),p(i+1,.102,.027),p(i,.102,.027),tint)
      }
      if(ornate)f.face(u+j*w*.288,y,d+.057,.026,b+.166,0xc7bc98)
    }
    f.face(u,y,d+.053,.043,h-.015,tint)
    for(let i=1;i<=(ornate?3:1);i++)f.face(u,y+i*b/(ornate?3:2),d+.064,w,.036,tint)
    f.box(u,y-.122,d+.029,w+.33,.116,.223,tint)
  }
  function towerCross(f,u,y,d,size){
    f.box(u,y,d,.088*size,1.59*size,.11*size,cream)
    f.box(u,y+1.02*size,d,1.006*size,.088*size,.113*size,cream)
  }
  function brickWall(f,H,bottom=-.63,color=white,tex='brick'){
    const n=Math.ceil(f.L/5.27),m=Math.ceil((H-bottom)/4.12)
    for(let k=0;k<n;k++)for(let j=0;j<m;j++)
      f.face(f.L*((k+.5)/n-.5),bottom+j*(H-bottom)/m,.018,f.L/n+.003,(H-bottom)/m+.001,color,tex,j?.978:.80)
  }
  function gableWall(f,u,y,width,rise,d,c,trim){
    const p=f.P
    for(const j of [-1,1]){
      const x=u+j*width*.5
      quad(p(x,y,d),p(u,y,d),p(u,y+rise,d),null,c,'brick')
      quad(p(x,y-.04,d+.031),p(u,y+rise-.04,d+.031),p(u,y+rise+.165,d+.031),p(x,y+.165,d+.031),trim)
    }
  }
  // Country Line, just north of the split with Old West Locust.
  {
    const {edges:e,H,Y}=property(5972,'sheet',0xb9a693)
    const f=e[2],pine=0x21463c,base=0xb58d67
    for(const a of e){
      for(let i=0,n=Math.ceil(a.L/5);i<n;i++)
        a.face(a.L*((i+.5)/n-.5),-.57,.083,a.L/n,1.421,base,'sand')
      a.box(0,.832,.08,a.L+.085,.082,.132,0xaf805a)
      a.box(0,H-.25,.145,a.L+.631,.387,.403,pine,'sheet')
    }
    cap(e[3],0,H+.122,.53,19.07,39.1,2.97,pine)
    for(const a of [e[1],e[3]])gableWall(a,0,H+.111,18.59,2.96,.548,0xdbc9b8,pine)
    // The front vestibule interrupts the long green eave with a transverse peak.
    const u=1.175
    f.box(u,-.24,.992,3.49,3.619,2.025,0xbead9e,'sheet')
    f.box(u,3.198,1.146,3.91,.176,2.434,pine)
    quad(f.P(u-1.93,3.27,2.683),f.P(u+1.93,3.27,2.683),f.P(u,3.968,2.683),null,0xbead9e,'sheet')
    cap(f,u,3.379,2.654,4.17,5.076,.702,pine)
    for(let s of [-1,1]){
      const end=u+s*2.095,p=f.P
      quad(p(end,3.176,2.732),p(u,3.883,2.732),p(u,4.196,2.732),p(end,3.481,2.732),pine,'sheet')
      f.box(u+s*1.402,-.197,1.31,.768,1.015,1.618,base,'sand')
      f.box(u+s*1.402,.811,1.31,.802,.079,1.688,0xc3a37e)
      for(let [j,n] of ['5','2','7'].entries())f.face(u+s*1.103,1.38+j*.128,2.021,.179,.124,white,print(n,0xc9b39a,iron))
    }
    f.pane(u,1.925,1,0,2.109,2.053,alum)
    f.box(u,2.253,2.078,1.238,.916,.131,0x754f36)
    f.sign(u,2.284,2.189,1.165,.847,'Country Line',cream,iron)
    f.box(u,3.23,2.115,.139,.133,.186,red)
    for(let a of [u+2.634,u-7.743,-10.7,-14.1]){
      f.box(a,1.026,.115,1.45,1.088,.142,cream)
      f.face(a,1.084,.209,1.305,.974,white,'glazing0')
      f.face(a,1.075,.236,.067,.981,cream)
    }
    f.sign(u+2.879,1.273,.342,.489,.4,'OPEN',deep,white)
    f.box(u,-.254,2.811,3.153,.281,1.604,0xb9b6b2)
    f.box(u,.027,2.709,.952,.029,1.243,black)
    footprint(f,u,1.017,3.48,1.984)
    // Oblique stall lines follow the frontage bearing and the slight slope.
    for(let i=-5;i<=4;i++){
      let t=i*3.244,pt=(a,b)=>{const [x,y,z]=f.P(a,0,b);return [x,ground(x,z)+.092,z]}
      quad(pt(t,4.51),pt(t+.09,4.51),pt(t+.09,9.66),pt(t,9.66),0xf3b932)
    }
    // A second green canopy projects from the east end over the paved terrace.
    f.slope(13.018,2.375,9.18,8.568,.741,9.133,pine,'sheet',.184)
    for(const t of [8.975,12.998,17.041]){
      f.box(t,-.245,8.947,.153,2.729,.159,0x555341)
      footprint(f,t,8.947,.161,.161)
    }
    f.box(13.018,2.239,8.948,8.483,.153,.163,0x555341)
    flush('Old West Locust • Country Line')
  }
  // The three pump islands are obstacles. The canopy remains open below.
  {
    const {edges:e,H,Y}=property(3348,'block',0xdbd2be)
    const f=e[0],navy=0x164686,carmine=0xcc1b35
    for(const a of e){
      a.box(0,2.631,.113,a.L+.325,.874,.347,navy)
      a.box(0,3.441,.203,a.L+.421,.061,.331,carmine)
      a.box(0,2.626,.217,a.L+.409,.068,.322,white)
    }
    f.pane(-.578,15.079,10,5,2.488,.117,deep,1)
    f.sign(.923,2.716,.448,5.25,.662,'EZ STREET',navy,white)
    f.box(8.131,-.075,.58,2.507,1.963,.979,alum)
    f.sign(8.14,1.17,1.138,1.966,.511,'I C E',white,red)
    e[3].pane(4.339,6.025,4,-1,2.435,.093,deep)
    for(let i=0;i<7;i++)column(f,-7.26+2.196*i,-.14,.971,.081,1.233,yellow,'plain',6)
    const X=-564.141,Z=190.327,h=ground(X,Z),p=frame(X,Z,h)
    p.box(0,4.395,0,25.737,.915,8.633,white)
    p.box(0,4.421,0,25.817,.191,8.711,navy)
    p.box(0,5.224,0,25.816,.09,8.71,carmine)
    for(let i=0;i<4;i++){
      const ang=i*Math.PI*.5
      frame(X,Z,h,Math.cos(ang),Math.sin(ang)).sign(0,4.506,i%2?13.036:4.497,3.82,.77,'MARATHON',white,navy)
    }
    for(const u of [-8.23,0,8.23]){
      occupy(X+u,Z,0,.774,3.678)
      p.box(u,-.157,0,1.565,.327,7.442,0xd4d1c8)
      p.box(u,.15,0,1.575,.056,7.486,navy)
      p.box(u,.184,0,.471,4.254,.789,white)
      for(const d of [-2.021,2.021]){
        p.box(u,.197,d,.72,1.092,1.512,navy)
        p.box(u,1.278,d,.756,.628,1.546,deep)
        p.box(u,1.905,d,.798,.164,1.576,red)
        for(const k of [-1,1]){
          const side=frame(X+u,Z-d,h,0,k)
          side.face(0,1.343,.398,.732,.488,steel)
          side.face(0,1.394,.42,.603,.37,white,'glazing0')
          side.face(0,.611,.391,1.237,.402,white,print('MARATHON',white,navy))
          if(!low)for(let i of [-1,1]){
            side.box(i*.697,.801,.425,.064,1.281,.042,black)
            side.box(i*.651,1.034,.496,.092,.417,.104,green)
          }
          column(p,u+k*.522,.208,d*1.614,.061,.863,carmine,'plain',6)
        }
        p.box(u,4.343,d,.622,.063,.49,0xfff7d3)
      }
    }
    lot(-592.83,172.629,-545.077,200.153,0xb4b0a7)
    lines(-589.197,172.939,11,3.062,4.91,false,white)
    pole(-547.66,198.823,3.512,4.44,1.44,navy,'MARATHON',white,navy)
    flush('West Locust • Avenue C pumps')
  }
  function guard(f,u,y,d,w,h,col=iron,n=6){
    for(let i=0;i<=n;i++)f.box(u+w*(i/n-.5),y,d,.054,h,.054,col)
    f.box(u,y+h,d,w+.08,.066,.066,col)
    f.box(u,y+.104,d,w+.08,.035,.056,col)
  }
  function pad(f,u,y,d,w,depth,accent=iron){
    f.box(u,y,d*.5,w,.135,d,accent)
    for(let i of [-1,1])f.box(u+w*.447*i,y-.9,d-.09,.048,.91,.049,accent)
    if(!low)for(let i=0;i<7;i++)f.box(u+w*(i/7-.425),y+.135,d*.5,.066,.066,d,iron)
  }
  function chalk(f,u,h,w,i=0){
    f.box(u,h,w,.72,1.147,.094,iron)
    f.face(u,h+.042,w+.064,.646,1.069,[0x82412a,0xce5f29,0x5a312b][i])
    for(let j=0;j<4;j++)f.face(u,h+.79+j*.057,w+.076,j%2?.402:.479,.021,cream)
    for(let j=0;j<6;j++)f.face(u,h+.208+j*.066,w+.079,.44-Math.abs(j-3)*.056,.06,[0xdead63,0x885724,0xc14c18,0xe7c851,0x92ac2d,0xdead63][j])
  }
  function billboard(x,z,size,h,base,...spec){
    const Y=ground(x,z)
    const m=frame(x,z,Y)
    occupy(x,z,0,.407,1.544)
    m.box(0,-.08,0,.775,.845,3.393,base)
    m.box(0,.722,0,.441,h+.05,.427,steel)
    m.box(0,h+.551,0,.487,size*.455,size,base)
    for(const j of [1,-1])frame(x,z,Y,0,j).sign(0,h+.68,.283,size-.105,size*.382,...spec)
  }
  // West Locust shops. Their roofs postdate the footprint data.
  {
    const W=-139.227,E=-122.666,Z=174.356,N=184.692,Y=ground(-129,180),H=5.173
    const e=rectangle(W,Z,E,N,Y,H,0xccbba5,'block',white)
    const f=e[2]
    for(let k=0;k<4;k++){
      let a=e[k]
      a.box(0,H-.353,.151,a.L+.417,.255,.342,deep)
      a.box(0,2.754,.093,a.L+.227,.088,.312,black)
      a.box(0,2.85,.227,a.L+.211,.067,.114,red)
      a.face(0,-.208,.047,a.L,.594,0x7d6560,'brick')
    }
    f.pane(-1.254,11.156,7,1,2.614,.147,black)
    f.box(-.631,2.923,.127,10.775,2.981,.329,black)
    f.sign(-.631,3.38,.411,8.944,2.009,'JIMMY JOHN’S',black,cream)
    f.box(-.631,5.807,.144,10.943,.123,.511,red)
    for(const u of [-3.614,1.797]){
      f.slope(u,2.384,1.149,4.446,.453,1.117,0x851522,'plain',.147)
      for(let v of [-1,0,1])f.face(u+v*.914,2.367,1.19,.083,.121,white)
    }
    e[1].pane(.355,6.662,4,1,2.739,.133,black)
    e[1].sign(.211,3.318,.196,5.57,1.225,'JIMMY JOHN’S',black,cream)
    e[0].pane(2.615,3.086,2,-1,2.577,.13,iron)
    e[0].box(2.604,.816,.409,3.416,.081,.748,alum)
    e[0].slope(2.632,2.393,.981,3.442,.371,.981,red,'plain')
    for(let i=0;i<3;i++)chalk(e[2],-5.74+i*3.97,.961,.263,i)
    e[3].box(-.371,.011,.064,1.248,2.286,.102,iron)
    lot(-150.409,163.39,-99.47,198.308,0x727377)
    lot(-141.852,173.111,-116.593,185.96,0xb4b2a7,.067)
    lines(-148.463,192.384,13,3.026,5.646)
    lines(-105.619,166.737,8,3.035,5.431,true)
    guard(e[1],0,.078,5.551,8.716,.985)
    for(let z of [175.416,180.597])for(let x of [-120.132,-118.142]){
      const b=frame(x,z,ground(x,z))
      column(b,0,.074,0,.086,.796,iron)
      b.box(0,.884,0,1.225,.078,1.179,steel)
      b.box(0,.888,0,1.213,.089,1.167,0x685d4c)
    }
    for(const [x,z] of [[-131.9,181.6],[-135.7,179.2]])plant(x,z,H+Y+.08)
    // Central tower, white walls and folded blue band can be seen behind Arby's.
    const y=ground(-113,250),g=rectangle(-118.764,241.639,-107.422,260.534,y,4.753,0xf0eee7,'plain',0x575458)
    const f0=g[0],coffee=0x624133,pink=0xc81152,royal=0x214d7d
    for(const a of g){
      a.box(0,4.606,.04,a.L+.214,.184,.217,0x625856)
      a.face(0,-.237,.072,a.L,.651,0xa09c97)
    }
    f0.box(-2.339,-.265,.278,4.13,6.061,.713,0xab825b,'sheet')
    for(let i=0;i<13;i++)f0.face(-2.339,2.545+i*.232,.683,4.137,.029,coffee)
    f0.face(-2.339,0,.668,4.027,2.422,coffee)
    f0.pane(-2.22,2.04,1,0,2.411,.734,cream,1)
    f0.sign(-2.424,3.175,.819,3.961,1.284,'Dunkin',white,pink)
    f0.box(-2.339,5.773,.286,4.223,.127,.783,coffee)
    f0.pane(2.082,4.514,3,-1,2.766,.115,iron)
    f0.box(2.57,2.793,.178,5.938,.439,.423,royal)
    f0.box(5.364,.017,.171,.428,2.84,.429,royal)
    g[1].box(-9.118,.014,.166,.411,3.214,.427,royal)
    g[1].pane(-6.357,4.781,3,-1,2.625,.115,iron)
    g[1].box(-6.721,2.786,.151,5.633,.444,.453,royal)
    g[1].pane(3.617,2.352,2,-1,2.378,.123,0x565453)
    g[1].box(3.617,.947,.373,2.711,.12,.754,alum)
    g[1].box(3.617,2.453,.654,3.193,.153,1.329,royal)
    g[1].sign(-.211,2.718,.286,4.885,1.187,'Dunkin',white,pink)
    g[2].box(.996,.002,.053,1.239,2.19,.103,0x565046)
    for(let u of [-3.55,1.294,5.612])g[3].box(u,2.917,.191,.302,.295,.438,steel)
    lot(-123.316,223.278,-92.389,268.112,0xafaea5)
    lot(-118.723,224.393,-97.587,238.51,0x87847e,.071)
    lines(-118.602,224.761,6,3.128,5.994,false,white)
    lines(-98.494,241.222,6,3.069,5.695,true,white)
    for(let x of [-118.727,-112.23,-107.582])column(f0,x+113.093,-.064,1.589,.077,1.012,0xd86b27)
    pole(-95.014,225.601,2.752,4.431,1.124,royal,'Dunkin',white,pink)
    plant(-111.66,257.44,y+4.761,1.593)
    flush('Locust • coffee and sandwiches')
  }
  {
    // North Main. Three sides appear in the project engineer’s aerial view.
    const {edges:e,Y,H}=property(3995,'block',0xc3b196)
    const burgundy=0x743743
    for(let k=0;k<4;k++){
      const a=e[k]
      a.box(0,H-.137,.092,a.L+.235,.162,.239,0xbdaca6)
      a.box(0,-.23,.056,a.L+.141,.488,.165,0x7b614b)
      for(let j=0;j<Math.floor(a.L/10);j++){
        const u=-a.L*.5+3.151+j*10.671
        a.box(u,-.12,.179,.083,H+.056,.117,0x8c817a)
      }
    }
    const f=e[0],s=e[1]
    s.box(0,1.588,.138,s.L+.129,4.114,.287,burgundy,'sheet')
    s.box(0,5.693,.157,s.L+.241,.113,.365,cream)
    e[2].sign(-15.319,3.052,.276,11.132,1.021,'RENT-A-CENTER',0xc6b7a6,red)
    f.pane(4.113,20.735,13,5,2.691,.114,iron,1)
    f.sign(5.23,3.059,.285,13.84,1.182,'RENT-A-CENTER',0xdccbbc,red)
    f.box(4.248,2.78,.819,22.447,.198,1.709,burgundy)
    for(const u of [-4.067,1.959,9.77,12.718])chalk(f,u,1.006,.213,1)
    for(const u of [-20.1,-17.7,-14.1])f.box(u,0,.163,1.819,2.237,.239,0x887b72)
    lot(-89,249.237,-35.146,281.215,0x7c7c79)
    lines(-85.711,250.014,15,3.247,5.608,false)
    lines(-62.556,273.419,8,3.083,5.847)
    for(let x of [-47.225,-60.463,-76.10])plant(x,286.207,Y+H+.024)
    // The 2025 roof is set on an east-west axis. White tower and charcoal
    // returns interlock over the east windows, open rails by the north door.
    const y=ground(-63,318.683),g=rectangle(-85.671,313.072,-52.936,323.758,y,4.357,0xe9e3dd,'plain',white)
    const cherry=0xb52229,smoke=0x443e3c
    for(let a of g){
      a.box(0,2.482,.157,a.L+.221,.346,.416,cherry)
      a.box(0,-.231,.049,a.L+.089,.66,.178,smoke)
      a.box(0,4.289,.073,a.L+.134,.113,.228,cream)
    }
    const east=g[1],north=g[2]
    east.box(0,-.17,.346,4.667,5.674,.826,white)
    for(let i of [-1,1]){
      east.box(i*3.979,2.74,.167,3.351,1.997,.411,smoke)
      east.box(i*3.979,2.457,.249,3.351,.312,.522,cherry)
      east.pane(i*3.929,2.587,2,i>0?0:-1,2.45,.117,iron)
    }
    east.pane(.03,3.457,3,-1,2.481,.853,iron)
    east.box(0,2.429,.574,4.772,.373,.657,cherry)
    east.box(.096,3.141,.815,2.089,1.611,.146,cherry)
    east.face(.093,3.149,.901,2.023,1.589,white,print('Arby’s',cherry,white))
    east.box(.04,5.455,.413,4.747,.135,.913,cream)
    pad(east,3.867,2.391,1.682,2.551,cherry)
    north.box(-12.841,2.736,.213,7.297,1.982,.486,smoke)
    north.box(-6.788,2.791,.211,4.851,2.419,.492,white)
    north.box(-1.881,2.754,.137,4.732,2.082,.433,smoke)
    north.pane(-1.049,2.771,2,-1,2.337,.102,iron)
    north.box(-1.115,.964,.396,2.761,.091,.819,alum)
    north.box(1.093,.035,.239,.159,3.264,.195,cherry)
    pad(north,-1.192,2.441,1.063,2.338,cherry)
    north.sign(-12.533,3.226,.521,4.461,1.127,'Arby’s',cherry,white)
    g[0].pane(8.627,11.612,8,3,2.721,.15,iron)
    g[0].sign(10.133,3.047,.23,4.536,1.127,'Arby’s',cherry,white)
    g[3].box(0,0,.146,1.549,2.463,.23,smoke)
    for(let [u,i] of [[-4.174,0],[.345,1]])chalk(east,u,.817,i?.974:.219,i)
    for(let x of [-67.261,-70.162])plant(x,318.274,y+4.461,2.277)
    for(let x of [-83,-87.06,-91.103])lines(x,326.98,1,3.197,5.729)
    lot(-105.211,296.931,-37.217,333.994,0x67696a)
    lot(-88.871,311.202,-47.015,326.288,0xc8c1b8,.07)
    lines(-104.449,299.657,10,3.111,5.327,false,white)
    lines(-76.477,298.485,11,3.083,5.735,false,white)
    lines(-104.403,312.704,6,3.02,5.597,true,white)
    for(let j=0;j<6;j++)lot(-65.427+j*.603,308.123,-65.211+j*.603,310.374,cream,.1)
    for(let x of [-49.992,-49.173,-48.34])column(frame(x,319.491,ground(x,319.491)),0,.104,0,.089,1.284,iron,'plain',6)
    billboard(-36.691,331.047,3.463,.419,black,'Arby’s',cherry,white)
    flush('North Main • Spruce drive-through')
  }
  // East Chestnut. The 2022 transverse ridge crosses x=225 near z=106.
  // The diocese's south elevation gives the details absent in the scan.
  {
    const cx=225.04,Y=ground(225.05,94.306),roof=0x4c6157,stone=0xead2ac,dark=0x5e3930
    const bands=(f,h,parapet=false)=>{
      brickWall(f,h)
      f.box(0,-.135,.048,f.L+.046,.371,.124,0xbbae91)
      f.box(0,2.448,.036,f.L+.06,.137,.187,stone)
      f.box(0,h-.295,.085,f.L+.085,.18,.194,dark)
      f.box(0,h-.089,.086,f.L+.19,.176,.273,parapet?stone:dark)
      if(!low&&!parapet)for(let i=0,n=Math.floor(f.L/.422);i<n;i++)
        f.face(f.L*((i+.5)/n-.5),h-.531,.046,.207,.237,0x764134)
    }
    function volume(x,z,X,Z,H,peak=0,angle=false){
      const e=[frame((x+X)/2,z,Y,1,0,X-x),frame(X,(z+Z)/2,Y,0,1,Z-z),
        frame((x+X)/2,Z,Y,-1,0,X-x),frame(x,(z+Z)/2,Y,0,-1,Z-z)]
      for(let f of e)bands(f,H)
      occupy((x+X)/2,(z+Z)/2,0,(X-x)/2,(Z-z)/2)
      if(peak){
        const f=e[angle?1:0]
        cap(f,0,H,.185,f.L+.51,(angle?X-x:Z-z)+.38,peak,roof,0,true)
        for(const i of [angle?1:0,angle?3:2])gableWall(e[i],0,H,f.L+.16,peak,.237,white,0x714132)
      }else quad([x,Y+H,z],[X,Y+H,z],[X,Y+H,Z],[x,Y+H,Z],0x938d82)
      return e
    }
    // Nave, two lower projecting ends of transept and the low northwest sacristy.
    const nave=volume(220.18,91.067,229.95,116.297,8.586,4.993)
    const wing=volume(215.263,103.344,234.424,109.297,8.494,3.702,true)
    const sac=volume(213.716,108.468,220.256,116.525,3.786,.685,true)
    sac[3].pane(-.469,4.416,3,0,2.462,.133,0x695643)
    for(let s of [1,3]){
      const a=nave[s]
      for(let i=0;i<6;i++){
        const u=(i-2.5)*3.7
        if(i===3)continue
        lintel(a,u,3.365,1.161,4.264,stone,0xe7cba4,.117,true)
        if(s===1&&i<2)continue
        a.box(u-1.757,-.193,.186,.414,7.315,.411,0xa45c3c,'brick')
        a.box(u-1.757,7.114,.186,.446,.165,.448,stone)
      }
      lintel(wing[s],0,2.96,2.174,5.375,stone,0xc7af85,.177,true)
      for(let j of [-1,1]){
        const f=wing[s]
        f.box(j*2.824,-.093,.217,.681,8.672,.451,0xb45d4a,'brick')
        f.box(j*2.824,8.559,.253,.723,.175,.463,stone)
      }
      for(let k of [0,2])lintel(wing[k],s===1?7.201:-7.438,3.762,1.303,3.732,stone,0xcbd2ad,.117,true)
    }
    // Faceted front bay. Independent walls line up on a common circumcircle.
    const xf=223.644,zf=91.348,rad=4.168,ht=9.51
    const pt=(i,y,r=rad)=>[xf-r*Math.cos(i*Math.PI/5),Y+y,zf-r*Math.sin(i*Math.PI/5)]
    for(let i=0;i<5;i++){
      const a=pt(i,0),b=pt(i+1,0),l=Math.hypot(b[0]-a[0],b[2]-a[2])
      const f=frame((a[0]+b[0])*.5,(a[2]+b[2])*.5,Y,(b[0]-a[0])/l,(b[2]-a[2])/l,l)
      bands(f,ht)
      f.box(-l*.5,-.093,.016,.174,ht-.177,.181,dark)
      if(i>=1&&i<=3){
        f.box(0,5.491,.085,l+.114,.164,.215,stone)
        lintel(f,0,5.671,.89,2.882,stone,0x534a51,.143,true)
        for(let j of [-1,1])f.face(j*.287,5.783,.231,.042,2.347,0x65504a)
        if(!low)for(let k=0;k<10;k++)for(let v=0;v<3;v++){
          const x=(v-1)*.229,y=5.883+.21*k
          quad(f.P(x-.084,y,.244),f.P(x,y-.074,.244),f.P(x+.084,y,.244),f.P(x,y+.074,.244),[0x44362d,0x5b3e38,0x665636,0x393849,0x2b4048][(v*3+k*7)%5])
        }
      }
      if(i===1||i===3)lintel(f,0,2.973,.853,1.797,dark,0x69605d,.105)
      else if(i===2){
        lintel(f,0,2.863,.567,1.869,0xbba787,0x484553,.112)
        f.face(0,2.964,.196,.047,1.472,0x635342)
        f.box(0,1.108,.139,1.108,1.153,.225,stone)
        f.box(0,1.052,.163,1.233,.128,.301,0xe9d4b0)
        f.box(0,2.235,.163,1.203,.117,.301,stone)
        f.face(0,1.224,.264,.901,.928,0x736650)
        f.face(0,1.252,.281,.849,.879,white,print('FATHER PATRICK',0x342f2a,stone))
        for(let x of [-.407,.407])for(let y of [1.285,2.084])f.face(x,y,.296,.039,.036,0xd7c898)
      }
      quad(pt(i,ht,rad+.238),pt(i+1,ht,rad+.238),[xf,Y+13.289,zf],null,roof,'sheet')
      quad(pt(i,ht-.077,rad+.248),pt(i+1,ht-.077,rad+.248),pt(i+1,ht+.094,rad+.248),pt(i,ht+.094,rad+.248),dark)
      footprint(f,0,-.322,l,.79)
    }
    occupy(xf,zf-1.576,0,3.528,1.591)
    // Join the half-cone to the taller nave and conceal the two internal gables.
    for(let j of [-1,1])quad([xf+j*(rad+.23),Y+ht,zf],[xf,Y+13.289,zf],[cx,Y+13.547,zf+4.352],[cx+j*4.942,Y+8.581,zf+5.698],roof,'sheet')
    // Bell tower, crenellation and inset portal.
    const tx=230.121,tz=89.541,w=4.972,top=14.719
    const side=(i,size,w0=0)=>{
      let a=i*Math.PI*.5
      return frame(tx+Math.sin(a)*(size*.5+w0),tz-Math.cos(a)*(size*.5+w0),Y,Math.cos(a),Math.sin(a),size)
    }
    const entry=side(0,w)
    occupy(tx,tz,0,w*.5,w*.5)
    for(let i=0;i<4;i++){
      const f=side(i,w)
      bands(f,top)
      f.box(0,top-.539,.12,w+.184,.226,.216,dark)
      lintel(f,0,7.363,1.047,5.792,dark,0x64655e,.141)
      if(!low)for(let k=0;k<20;k++)
        f.face(0,7.551+k*.231,.236,.985,.115,k%5===0?0x352d24:0x554e41)
      if(i===0||i===1){
        for(let j of [-1,1]){
          f.box(j*2.179,-.184,.209,.614,6.294,.467,0xd4b095,'brick')
          f.box(j*2.179,6.032,.23,.694,.139,.513,stone)
          f.box(j*2.179,2.444,.229,.718,.148,.517,stone)
          f.box(j*2.179,6.13,.233,.418,3.711,.311,0xd8b298,'brick')
          f.box(j*2.179,9.84,.238,.481,.114,.377,stone)
        }
        f.box(0,5.742,.297,w+.193,.173,.633,stone)
        for(let k=0;k<6;k++){
          let u=(k-2.5)*.867
          f.box(u,5.901,.213,.513,.439,.449,0xcf9e84,'brick')
          f.box(u,6.309,.216,.585,.08,.475,stone)
        }
      }
    }
    // A second entrance shares the lower stone courses with the belfry.
    const west=volume(215.446,87.33,219.986,94.043,5.762,1.136)
    for(let j of [-1,1]){
      west[0].box(j*1.936,-.123,.162,.552,5.898,.384,0xd7b7a1,'brick')
      west[0].box(j*1.936,5.68,.202,.643,.136,.447,stone)
      west[0].box(j*1.936,2.442,.201,.578,.147,.446,stone)
    }
    function entrance(d){
      const P=d.P
      // Each concentric course projects farther out than the glass.
      function curve(j,k,r,depth){
        const t=1-k
        return P(j*r*t*(1+.32*k),3.066+k*(1.183+.151*t)*r,depth)
      }
      for(let j of [-1,1]){
        const n=low?5:10
        for(let i=0;i<n;i++){
          const a=i/n,b=(i+1)/n
          for(let [lo,hi,z,tint] of [[1.101,1.154,.285,stone],[1.154,1.238,.317,0x532d25],[1.238,1.461,.389,i%2?0x9e4838:0x8d3b28],[1.461,1.528,.407,stone]]){
            quad(curve(j,a,lo,z),curve(j,b,lo,z),curve(j,b,hi,z),curve(j,a,hi,z),tint)
            if(lo===1.238)quad(curve(j,a,lo,.287),curve(j,b,lo,.287),curve(j,b,lo,z),curve(j,a,lo,z),0x572c25)
          }
          quad(curve(j,a,1.115,.248),curve(j,b,1.115,.248),P(0,3.065,.248),null,0x564837)
          const C=P(0,3.134,.265)
          quad(curve(j,a,1.009,.27),curve(j,b-.012,1.009,.27),C,null,[0x8c6543,0x4a6159,0x355976,0x8d403b,0xb08345][(i+2)%5])
        }
        d.box(j*1.365,-.048,.177,.357,3.146,.462,0xd3a889,'brick')
        d.box(j*1.173,-.047,.21,.079,3.12,.251,0x6f4533)
        d.box(j*1.113,.004,.269,.079,3.112,.064,stone)
        d.box(j*1.364,3.018,.226,.483,.113,.474,stone)
      }
      d.box(0,-.044,.137,2.228,3.117,.141,0x645d4d)
      d.box(0,2.872,.214,2.205,.162,.137,cream)
      d.face(0,3.073,.291,.055,1.299,0xb49e7d)
      for(let j of [-1,1]){
        const x=j*.539
        d.face(x,.039,.219,1.047,2.815,0xf5efe0)
        for(let i=0;i<3;i++){
          d.face(x,.169+i*.857,.236,.863,.712,stone)
          d.face(x,.234+i*.857,.246,.749,.611,0xe8dfcb)
        }
        d.box(j*.133,1.056,.311,.051,.307,.094,dark)
        // Deep green wreath ring, ribbon tails and pale bow.
        const R=(k,r,z)=>P(x+Math.cos(k)*r,1.807+Math.sin(k)*r,z)
        for(let i=0,n=low?10:18;i<n;i++){
          const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
          quad(R(a,.208,.304),R(b,.208,.304),R(b,.307,.321),R(a,.307,.321),i%2?0x255736:0x194531)
          if(!low)quad(R(a,.245,.326),R(a+.231,.241,.326),R(a+.083,.336,.343),null,i%2?0x456b40:0x2e6442)
        }
        for(let k of [-1,1]){
          quad(P(x,1.553,.345),P(x+.157*k,1.622,.348),P(x+.131*k,1.486,.351),null,0x918d80)
          quad(P(x,1.555,.34),P(x+.071*k,1.51,.344),P(x+.126*k,1.382,.354),P(x+.018*k,1.399,.354),0xbdb5a2)
          quad(P(x,1.569,.351),P(x+.144*k,1.633,.358),P(x+.125*k,1.516,.36),null,white)
          quad(P(x,1.584,.353),P(x+.064*k,1.548,.352),P(x+.096*k,1.407,.362),P(x+.022*k,1.439,.366),0xffefd9)
        }
      }
      d.box(0,.005,.75,3.126,.089,1.413,0xb8b2ac)
      d.box(0,.026,1.62,3.292,.043,.349,0xb2aba3)
    }
    entrance(entry);entrance(west[0])
    // Low rectangular brick garden with a round centre shrub and upright sprays.
    const garden=frame(xf,86.02,Y)
    occupy(xf,86.02,0,2.352,.537)
    garden.box(0,-.162,0,4.705,.557,1.086,0xe8baa4,'brick')
    garden.box(0,.371,0,4.742,.082,1.142,0x844033)
    garden.box(0,.447,0,4.342,.039,.805,0x493b2c)
    function bush(x,y,z,size,scale,tint){
      const n=low?6:10
      const p=(i,a)=>garden.P(x+size*Math.cos(a)*Math.cos(Math.PI*2*i/n),y+size*scale*Math.sin(a),z+size*Math.cos(a)*Math.sin(Math.PI*2*i/n))
      for(let j=0;j<n;j++){
        const C=j%3?tint:0x3e622d
        for(let a of [-1.01,-.311,.391])quad(p(j,a),p(j+1,a),p(j+1,a+.702),p(j,a+.702),C)
        quad(p(j,1.093),p(j+1,1.093),p(0,Math.PI/2),null,0x547236)
      }
    }
    column(garden,0,.423,0,.043,.498,0x583d2d,'plain',6)
    bush(0,1.023,0,.365,.98,0x38502a)
    for(let j of [-1,1]){
      for(let i=0;i<5;i++)bush(j*(.332+i*.397),.511,.154,.231,.658,i%2?0x4a6d32:0x627c3c)
      for(let i=0;i<16;i++){
        const t=i*2.391,b=i%5*.059+.103,q=.916+.122*Math.cos(i*1.313)
        const u=j*1.483
        quad(garden.P(u-.034,.434,0),garden.P(u+.063,.434,.016),garden.P(u+Math.cos(t)*b,q,Math.sin(t)*b),null,i%2?0x556d33:0x72924c)
      }
    }
    lot(215.746,83.351,219.758,87.315,0xbcb5ac)
    // Bell chamber with round belfry vent and two tapered lantern courses.
    entry.box(0,top-.034,-w*.5,w+.114,.146,w+.114,0x544639)
    for(let i=0;i<4;i++){
      let f=side(i,2.92)
      brickWall(f,16.635,top-.017)
      f.box(0,16.555,.076,3.123,.157,.179,cream)
      for(let j=0,n=low?10:18;j<n;j++){
        const p=(a,r,d)=>f.P(Math.cos(a*2*Math.PI/n)*r,15.711+Math.sin(a*2*Math.PI/n)*r,d)
        quad(p(j,.464,.064),p(j+1,.464,.064),f.P(0,15.711,.064),null,iron)
        quad(p(j,.464,.075),p(j+1,.464,.075),p(j+1,.537,.075),p(j,.537,.075),dark)
      }
    }
    const axis=frame(tx,tz,Y)
    for(let i=0;i<2;i++){
      const r=1.143-i*.242,b=16.664+i*1.681
      column(axis,0,b,0,r,1.663,cream,'plain',8,r-.024)
      column(axis,0,b+1.587,0,r+.211,.153,0x956c55,'plain',8)
      for(let j=0;j<8;j++){
        const a=(j+.5)*Math.PI*.25
        const f=frame(tx+.92*r*Math.sin(a),tz-.92*r*Math.cos(a),Y,Math.cos(a),Math.sin(a))
        f.face(0,b+.207,.02,r*.523,1.121,0xc0b3a6)
        f.face(0,b+.249,.04,r*.413,1.03,0xf2e5cf)
      }
    }
    const tip=[tx,Y+25.69,tz]
    for(let j=0;j<8;j++){
      const p=i=>[tx+1.036*Math.cos(i*Math.PI*.25),Y+20.043,tz+1.036*Math.sin(i*Math.PI*.25)]
      quad(p(j),p(j+1),tip,null,j%2?0x44645d:0x50665d)
    }
    towerCross(axis,0,25.39,0,.914)
    lot(228.113,82.982,232.251,87.185,0xbdb6ab)
    lot(234.804,84.964,236.062,119.329,0xc8c2ba)
    // Street lamp visible from the corner.
    const L=frame(215.455,85.721,ground(215.455,85.721))
    occupy(215.455,85.721,0,.221,.221)
    column(L,0,-.041,0,.145,.618,iron)
    column(L,0,.568,0,.067,3.635,iron,'plain',8,.053)
    column(L,0,4.128,0,.197,.489,cream,'plain',6,.286)
    column(L,0,4.612,0,.316,.216,iron,'plain',6,.053)
    for(let i=0;i<6;i++)L.box(.218*Math.cos(Math.PI*i/3),4.109,.218*Math.sin(Math.PI*i/3),.026,.551,.035,iron)
    flush('Chestnut • St Mary spire',low?310:416)
  }
  {
    const {edges:e,H,Y}=property(4283,'brick',0xdcbda6)
    const f=e[2],bluegray=0x566777
    cap(f,0,H+.113,.314,f.L+.661,e[1].L+.684,3.004,bluegray,0,true)
    for(const a of [e[0],e[2]])gableWall(a,0,H+.112,a.L+.348,2.993,.394,0xdcbda6,cream)
    for(const a of [e[1],e[3]]){
      for(let i=0;i<6;i++){
        const u=(i-2.5)*3.712
        lintel(a,u,.92,1.152,2.594,cream,0xc8c0ba,.136)
        a.box(u-1.581,-.332,.139,.332,3.911,.317,0xdcc6b6,'brick')
        a.box(u-1.581,3.541,.146,.387,.112,.357,0xe7dcc6)
      }
    }
    for(let s of [-1,1])lintel(f,s*3.558,1.167,1.049,2.413,cream,0xded0c0,.122)
    f.box(0,-.241,.666,3.604,3.529,1.373,0xe2caba,'brick')
    lintel(f,0,.123,2.013,2.935,cream,0x775943,1.387)
    for(let s of [-1,1])f.box(s*.441,.118,1.509,.854,2.039,.082,0x7c3831)
    cap(f,0,3.267,1.702,4.129,2.501,1.132,bluegray)
    footprint(f,0,.728,3.61,1.422)
    towerCross(f,0,6.982,-.152,.887)
    f.box(0,.043,2.043,3.592,.108,1.131,0xc6bcad)
    flush('East Locust • St Peter’s')
  }
  commit()
  return function update(x,z){
    for(const [m,a,b,r] of clusters){
      const enabled=(x-a)**2+(z-b)**2<r
      if(m.isEnabled()!==enabled)m.setEnabled(enabled)
    }
  }
}
