// South Main to the Fifth Avenue industrial corridor. The clinic drive, wash
// lanes and corrected factory outline use their own meshes and collision.
export const southHeights={
  5959:3.19,3540:11.17,3252:8.15,3288:3.74,2433:4.67,6309:5.58,4900:6.11,
  2740:3.71,4616:4.21,6417:5.91,6847:2.92,6591:3.51
}
export const southPlaces=[
  ['Canton Area Heritage Center','111 S Main St',-21.24,-233.47,1.61],
  ['Graham Medical Group and Axline','180 S Main St',-37.2,-282.5,-1.55],
  ['Cook Polymer','225 S 3rd Ave',500.18,-421.3,-1.405],
  ['Canton Family Restaurant','169 S 5th Ave',630.06,-303.8,1.69],
  ['5th Avenue Tire and Auto','215 S 5th Ave',630.28,-377.61,1.63],
  ['Topline Motor Works','300 S 5th Ave',617.58,-485.23,-1.87],
  ['Midwest Cedar and Timber','406 S 5th Ave',616.39,-580.46,-1.68],
  ['American Grille','525 S 5th Ave',627.22,-818.7,1.54],
  ['5th Avenue Car Wash','616 S 5th Ave',614.12,-921.44,-1.57],
  ['Ameren Illinois','660 S 5th Ave',613.31,-958.41,-1.55],
  ['Hannam’s Dairy Dream','310 E Linn St',393.65,-1143.4,3.15],
  ['Oversea Chinese Restaurant','450 E Linn St',585.63,-1147.43,3.14]
].map(([name,address,x,z,angle],i)=>({id:'D-south-'+(i+1),name,x,z,angle,action:'Chime',response:name+' · '+address}))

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
export function southBlocked(x,z,r=.35){
  if(z< -1206||z> -175||x< -151||x>696)return false
  const local=spaces.get(Math.floor(x/18)+512*Math.floor(z/18))
  if(local)for(const [a,b,c,s,hw,hd] of local){
    if(Math.abs((x-a)*c+(z-b)*s)<hw+r&&Math.abs((x-a)*s-(z-b)*c)<hd+r)return true
  }
  return false
}
const white=0xffffff, cream=0xf3ead9,steel=0x8a9193, iron=0x242d32,red=0xbd2533,green=0x136451,blue=0x14487f, black=0x15191d
const css=k=>'#'+k.toString(16).padStart(6,'0')
function palette(B,scene,low) {
  const size=Math.min(low?1024:2048,scene.getEngine().getCaps().maxTextureSize||2048)
  const tex=new B.DynamicTexture('South Canton · shopfronts',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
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
    if(y>=768)throw Error('South Canton sign atlas full')
    c.save();c.translate(x,y)
    fill(0,0,256,64,css(bg))
    c.fillStyle=css(ink);c.textAlign='center';c.textBaseline='middle'
    c.font=style+' 46px '+font
    const sans='Arial, DejaVu Sans, sans-serif'
    const centered=(s,x,y,w,size,color,weight='bold',family=sans)=>{
      c.font=weight+' '+size+'px '+family;c.fillStyle=color;c.fillText(s,x,y,w)
    }
    if(text==='Canton Area Heritage Center'){
      centered('H',29,33,42,52,'#828783','normal','Georgia')
      centered('CANTON AREA',154,23,164,24,'#524f50','normal','Georgia')
      centered('HERITAGE CENTER',148,46,198,20,'#6b6864','normal','Georgia')
      fill(50,24,23,1.7,'#8e8373');fill(226,24,18,1.7,'#8e8373')
      for(let x of [9,247])for(let y of [8,56])fill(x-1,y-1,2,2,'#6f6b62')
    }else if(text==='Graham Plaza'){
      centered('Graham',128,14,111,24,'white','bold','Georgia')
      centered('Professional',128,36,108,19,'white','normal','Georgia')
      centered('Plaza',128,53,96,17,'white','normal','Georgia')
    }else if(text==='Graham'){
      centered('GRAHAM',91,17,171,30,'#786650','bold','Georgia')
      centered('GRAHAM',91,15,171,30,'white','bold','Georgia')
      centered('MEDICAL GROUP',129,44,242,25,'#786650','bold','Georgia')
      centered('MEDICAL GROUP',129,42,242,25,'white','bold','Georgia')
    }else if(text==='Axline Pharmacy'){
      centered(text,96,33,180,33,'#f2eee9','normal')
      for(let i=0;i<3;i++){
        c.beginPath();c.arc(198+i*20,31,8,0,Math.PI*2);c.strokeStyle='#c33559';c.lineWidth=1.28+i*1.05;c.stroke()
      }
    }else if(text==='Hannam’s'){
      centered(text,128,34,241,55,'#c32938','bold','Georgia')
    }else if(text==='DAIRY DREAM'){
      centered(text,128,34,241,58,'#f6f1dc')
    }else if(text==='OVERSEA'){
      centered(text,133,19,226,31,'#ae1320')
      centered('CHINESE RESTAURANT',133,46,229,19,'#ae1320')
    }else if(text==='OPEN'){
      for(let m=0;m<3;m++){
        c.beginPath();c.ellipse(128,32,120-m*2.35,28-m*1.1,0,0,Math.PI*2)
        c.strokeStyle=m===0?'#05a8e3':'#1367bf';c.lineWidth=1.75;c.stroke()
      }
      centered(text,128,35,171,47,'#fa5564')
    }else if(text==='COOK'){
      centered(text,130,35,234,58,'#534741','normal','Georgia')
      centered(text,128,32,234,58,'#fff3de','normal','Georgia')
    }else if(text==='AMEREN'){
      centered('Ameren',128,27,221,42,'#217449','italic bold')
      centered('ILLINOIS',179,52,127,16,'#3f653d')
    }else{
      c.fillText(text,128,34,238)
    }
    c.restore()
    const result=text==='Graham Plaza'?uv(x+70,y,116,64):uv(x,y,256,64)
    signs.set(key,result)
    return result
  }
  const mat=new B.StandardMaterial('South Canton · brick, awnings and glass',scene)
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=low?2:4
  mat.diffuseTexture=tex;mat.specularColor=new B.Color3(.028,.028,.028)
  mat.maxSimultaneousLights=2;mat.backFaceCulling=false;mat.twoSidedLighting=true
  return {mats,mat,print,commit:()=>tex.update(true)}
}

export function makeSouthCorridor(scene,terrain,low=false){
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
    const m=new B.Mesh('South Canton · '+name,scene),d=new B.VertexData()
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
    const row=houses[id],p=[],H=southHeights[id]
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
  const yellow=0xf7be32,sky=0xc6d3de,alum=0xd3d6d6,deep=0x17232e,rubber=0x28292d
  function at(f,u,h,w){
    const [x,y,z]=f.P(u,h,w)
    return frame(x,z,y,f.dx,f.dz)
  }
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
  function light(x,z,H=7.3){
    const f=frame(x,z,ground(x,z))
    occupy(x,z,0,.32,.32)
    column(f,0,-.05,0,.325,.745,0xc8c6ba)
    column(f,0,.63,0,.108,H-.64,0x48494c,'plain',6,.071)
    f.box(0,H-.064,0,1.63,.08,.11,0x404346)
    for(const s of [-.95,.95]){
      f.box(s,H-.079,0,.62,.136,.42,0x414043)
      f.box(s,H-.104,0,.531,.028,.361,0xffefc2)
    }
  }
  function ramp(f,u,w,both=false){
    // Custom long-window garage door, steel apron and guide rails.
    const x=u-w/2,H=3.87,c=both?0xb5c6d2:0xd4d2cf
    f.face(u,-.48,.083,w+.25,H+.65,0x333937)
    f.face(u,-.29,.104,w,H+.25,c)
    for(let y=.42;y<H;y+=.474)f.face(u,y,.122,w,.025,steel)
    for(let i=0;i<5;i++){
      const a=x+w*(i+.5)/5
      f.face(a,1.58,.125,w*.161,.348,iron)
      f.face(a,1.607,.131,w*.149,.291,sky,'glazing1')
    }
    for(let i of [-1,1]){
      f.box(u+i*w*.52,-.42,.153,.133,H+.65,.15,0x747373)
      column(f,u+i*w*.563,-.5,.68,.092,1.45,yellow,'plain',6)
    }
    f.box(u,H+.074,.22,w+.47,.21,.36,iron)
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
  function bench(f,x,w,k=0x794e3a){
    for(let i=0;i<5;i++){
      f.box(x,.564,w+.105*i-.21,1.806,.051,.087,k)
      f.box(x,.704+i*.108,w-.244,.008+1.79,.083,.057,k)
    }
    for(let j of [-.771,.771]){
      f.box(x+j,-.112,w,.041,.698,.393,iron)
      f.box(x+j,.521,w-.189,.053,.68,.051,iron)
      f.box(x+j,.779,w,.051,.053,.468,iron)
      f.box(x+j,.579,w+.192,.043,.23,.043,iron)
    }
  }
  function framed(f,u,y,width,h,n,m,d=.089,joint=alum){
    f.face(u,y,d,width,h,0xb9c7ce,'glazing1')
    for(let k=0;k<=n;k++){
      const x=u+(k/n-.5)*width
      f.box(x,y,d+.063,.056,h,.085,joint)
    }
    for(let k=0;k<=m;k++)f.box(u,y+h*k/m,d+.062,width,.051,.085,joint)
  }
  function stoop(f,x,w,d,r){
    f.box(x,-.334,d,w,.468,r,0xc9b9a9)
    f.box(x,.131,d,w+.052,.087,r+.046,0xe1d5c6)
  }

  // Heritage Center and Graham Home Medical. The low L faces the west
  // parking court, with a separate room at the south end of the long leg.
  {
    const {edges:e,H}=property(5959,'brick',0xb8b5aa),f=e[4]
    const ivory=0xfff5e6,trim=0xcac1a7
    for(const j of [0,1,2,3,4,5]){
      const a=e[j]
      a.box(0,H-.37,.297,a.L+.57,.331,.841,ivory)
      a.box(0,H+.015,.082,a.L+.366,.209,.416,0x8b7b66)
    }
    cap(f,0,H+.174,.53,29.626,17.28,1.932,0x968575,5.33)
    cap(e[1],0,H+.173,.47,29.978,17.755,1.873,0x968575,5.642)
    const name='Canton Area Heritage Center'
    for(const x of [-9.239,-4.116,4.13,10.633]){
      f.box(x,.589,.075,2.952,1.927,.185,ivory)
      framed(f,x,.711,2.719,1.677,5,3,.183,ivory)
      f.box(x,2.395,.147,3.184,.241,.301,ivory)
      f.box(x,.55,.111,3.022,.123,.324,0xb79976)
    }
    f.sign(1.564,1.381,.175,1.817,.466,name,ivory,iron)
    f.face(4.31,1.46,.305,.982,.533,white,print('OPEN',0x1f342c,0xceb783))
    for(let x of [-12.076,7.358]){
      f.box(x,-.088,.126,1.523,2.604,.193,ivory)
      f.face(x,.018,.249,1.38,2.361,0x858b80,'glazing1')
      f.box(x,2.128,.259,1.427,.056,.081,ivory)
      f.box(x+.45,.88,.337,.037,.462,.056,0xd2c393)
      f.face(x,1.77,.277,.392,.155,white,print(x>0?'111':'101',iron,white))
    }
    f.box(0,2.648,1.02,f.L+.57,.273,2.039,ivory)
    for(let i=-3;i<4;i++){
      f.box(i*4.588,2.537,1.193,.133,.263,1.931,trim)
      f.box(i*4.588,-.302,1.949,.133,2.986,.151,trim)
    }
    f.box(0,-.297,.502,28.635,.36,1.069,0xc1ab8d,'sand')
    for(let x of [-12.076,7.358])stoop(f,x,2.188,1.681,3.37)
    // White porch rail between the entry breaks. A return runs to the wall.
    function fence(r,x,length,w){
      const top=.996
      r.box(x,.216,w,length,.076,.104,ivory)
      r.box(x,top,w,length,.081,.128,ivory)
      r.box(x,top+.073,w,length+.049,.034,.151,white)
      for(let i=0,n=Math.ceil(length/(low?.231:.138));i<n;i++){
        const a=x-length*.5+length*(i+.5)/n
        if(low)r.face(a,.29,w+.021,.059,top-.296,ivory)
        else r.box(a,.283,w,.042,top-.276,.047,ivory)
      }
      for(let t of [-length*.5,length*.5]){
        r.box(x+t,.116,w,.116,1.053,.116,white)
        r.box(x+t,1.146,w,.145,.066,.145,ivory)
      }
    }
    f.box(-6.752,-.204,1.091,14.201,.371,2.198,0xbfb7a6)
    fence(f,-7.779,6.261,2.062)
    fence(f,-2.286,4.432,2.062)
    const [fx,fy,fz]=f.P(-5.501,0,2.059)
    occupy(fx,fz,Math.atan2(f.dz,f.dx),5.474,.077)
    // Directory at the south end of the main parking court.
    const X=-13.79,Z=-247.643,cobalt=0x164a88,nblue=0x153962
    const sign=frame(X,Z,ground(X,Z),0,-1)
    sign.box(0,-.113,0,2.886,.256,1.461,0xb1a99a)
    sign.box(0,.142,0,2.694,.044,1.262,0x6c523e)
    sign.box(0,-.17,0,2.195,.717,.674,0xdeaf8d,'brick')
    sign.box(0,.497,0,2.254,.103,.721,0xab9a85)
    sign.box(0,.588,0,1.989,3.542,.363,cobalt)
    sign.box(0,4.101,0,2.035,.108,.436,nblue)
    for(const k of [-1,1]){
      const a=frame(X,Z,ground(X,Z),0,k)
      a.face(0,2.785,.208,1.827,1.298,white,print('Graham Plaza',cobalt,white))
      for(const side of [-1,1])a.box(side*.914,.619,.209,.116,3.456,.114,nblue)
      for(let i=0;i<3;i++){
        let h=.732+i*.688
        a.box(0,h,.19,1.663,.614,.069,0xf2efe6)
        // The white panels are visible, but their small copy is unresolved.
        a.face(-.623,h+.158,.239,.259,.282,[0x537ea4,0x649283,0x987768][i])
        for(let j=0;j<3;j++)a.face(.131,h+.189+j*.095,.245,j===1?1.021:.842,.027,0x718295)
      }
    }
    occupy(X,Z,0,.528,1.37)
    e[2].pane(0,12.073,7,4,2.363,.14,ivory,1)
    e[2].sign(0,2.284,.82,8.065,.706,'Graham Home Medical',0x21557a,white)
    e[5].pane(1.981,4.69,3,-1,2.272,.127,ivory,1)
    lot(-18.24,-274.025,5.12,-221.31,0x888883)
    lot(5.122,-274.044,24.17,-248.93,0x878786)
    lines(-17.49,-267.334,6,2.87,5.27,true)
    lines(3.275,-272.93,6,2.78,4.863)
    flush('South Main • heritage windows and office court')
  }

  // Graham Medical Group. Builder and pharmacy photos show the two-storey
  // glass addition against a taller wing and the drive below the canopy.
  {
    const Y=ground(-74.42,-282.41),tan=0xc6ae85,cream=0xe5d3b6,navy=0x31517b,pale=0xeee6cf
    const old=rectangle(-117.42,-316.679,-75.95,-295.1,Y,13.73,0xb8a28a,'block')
    const add=rectangle(-117.42,-295.06,-74.10,-270.149,Y,9.628,tan,'block')
    const f=old[1],a=add[1]
    for(let j=0;j<4;j++){
      const h=1.59+j*3.048
      for(let x of [-14.13,-2.314,10.55])framed(old[0],x,h,8.71,1.241,4,1,.051)
      for(let x of [-5.42,4.116])framed(f,x,h,6.77,1.055,3,1,.066)
      for(let x of [-6.133,3.11])framed(old[3],x,h,6.24,1.014,4,1)
    }
    for(let i of [0,1,3])old[i].box(0,3.118,.14,old[i].L,.269,.298,0xa49b8d)
    const front=frame(-73.987,-281.61,Y,0,1)
    // Blue cap, round glass bay and flanking high window walls.
    for(const k of [1,2,3]){
      const t=add[k]
      t.box(0,8.332,.181,t.L+.369,1.305,.371,navy)
      t.box(0,9.575,.159,t.L+.521,.127,.501,0x1c3449)
      for(let j=0;j<t.L/3;j++)t.face(-t.L/2+j*3,8.358,.383,.025,1.261,0x21354c)
    }
    for(let i=0;i<9;i++){
      const ang=j=>(j/9-.5)*2.49
      const point=(j,h,R)=>front.P(-10.243+R*Math.sin(ang(j)),h,-1.116+R*Math.cos(ang(j)))
      const patch=(u,U,y,Y,c,t='plain',r=3.284)=>quad(point(u,y,r),point(U,y,r),point(U,Y,r),point(u,Y,r),c,t)
      patch(i,i+1,-.61,7.859,0x98adbd,'glazing1')
      patch(i,i+1,7.85,9.57,navy)
      patch(i,i+.076,-.39,7.89,pale,'plain',3.311)
      for(let k=0;k<7;k++)patch(i,i+1,k*1.241,k*1.241+.052,pale,'plain',3.312)
      quad(point(i,9.571,3.284),point(i+1,9.571,3.284),front.P(-10.243,9.571,-1.116),null,steel)
    }
    occupy(-73.815,-291.83,0,1.986,2.803)
    occupy(-73.201,-286.469,0,.997,3.52)
    front.box(-4.828,-.53,.265,6.921,11.381,.992,tan,'block')
    front.box(-4.828,10.761,.293,7.131,.24,1.241,cream)
    front.sign(-4.71,8.147,.946,5.069,1.614,'Graham',tan,white)
    framed(front,-4.812,.006,5.632,6.838,4,4,.793)
    const portal=at(front,-4.77,0,.946)
    portal.pane(0,4.995,4,1,2.932,.106,alum,1)
    portal.face(-1.816,1.538,.153,1.077,.208,white,print('180 S MAIN',deep,white))
    framed(front,4.671,.002,11.716,7.864,5,6,.083)
    for(let x of [-1.365,5.47,10.616])column(front,x,-.723,.455,.273,9.064,pale)
    front.box(4.646,3.627,.311,11.899,.442,.668,cream)
    const ax=['Axline Pharmacy',0x31303a,white]
    front.sign(2.101,3.781,.797,6.809,1.091,...ax)
    front.face(2.284,2.791,.215,.886,.334,white,print('OPEN',deep,red))
    front.face(2.333,1.669,.215,3.521,.716,white,print(...ax))
    bench(front,2.049,1.492,0xc5bdae)
    const n=add[2]
    for(let i of [-12.832,1.169,15.81]){
      const w=i>10?9.42:11.72
      for(let y of [.922,4.928])framed(n,i,y,w,3.055,4,3,.146)
      n.box(i,4.052,.27,w+.504,.751,.566,cream)
      for(let x of [i-w*.506,i+w*.506])column(n,x,.03,.39,.212,8.305,cream)
    }
    add[3].sign(-4.896,6.583,.375,6.849,1.821,'Graham',tan,white)
    for(let y of [.817,4.821])framed(add[3],5.667,y,9.191,3.123,3,3,.089)
    // Original eaves span the covered drive at x -74.1 through -61.3.
    const deck=frame(-74.1,-279.907,Y,0,1)
    deck.box(0,4.415,6.137,13.021,.517,13.687,cream)
    deck.box(0,4.904,6.14,13.144,.696,13.869,navy)
    deck.box(0,5.536,6.14,12.885,.126,13.679,0x92979a)
    for(let j of [-5.51,5.51])for(let depth of [1.088,11.795]){
      deck.box(j,-.752,depth,.738,5.232,.737,tan)
      deck.box(j,-.212,depth,.933,.489,.966,cream)
      deck.box(j,4.183,depth,.971,.311,.963,cream)
      occupy(-74.1+depth,-279.907+j,0,.471,.471)
    }
    for(const u of [-3.163,0,3.163])for(const k of [2.794,6.428,10.204])deck.box(u,4.319,k,.481,.123,.491,0xfff6dc)
    lot(-134.2,-268.62,-43.14,-202.42,0x7e7b79)
    light(-95.319,-224.314,6.989)
    light(-67.918,-251.674,6.989)
    lot(-74.065,-318.42,-39.067,-268.64,0x838182)
    lot(-74,-290.73,-69.92,-270.097,0xc7bfb3,.085)
    lot(-69.921,-290.72,-69.71,-270.093,red,.114)
    lines(-51.07,-316.16,31,2.942,5.673,true)
    for(const x of [-116.65,-110.67,-94.36,-88.45,-69.922,-63.89])lines(x,-262.08,14,2.901,5.573,true)
    for(const x of [-105.86,-79.52])plant(x,-305.004,Y+13.75,2.128)
    flush('Graham Medical Group • Axline and the outpatient drive')
  }

  // Cook Polymer Technology. The older source sheds were replaced by one
  // contiguous roof from x 409.7 to 472.8, traced from the 2025 0.75 m mosaic.
  {
    const Y=ground(440,-409.34),limestone=0xe2dbca,cream=0xf2eddb
    const e=rectangle(409.71,-409.35,472.82,-367.79,Y,8.15,white,'brick')
    const f=e[0]
    for(let i=0;i<4;i++){
      const u=e[i],n=i%2?6:9
      u.box(0,.032,.109,u.L+.09,.607,.254,limestone)
      u.box(0,6.752,.149,u.L+.452,.206,.484,limestone)
      u.box(0,7.534,.238,u.L+.591,.499,.62,cream)
      u.box(0,8.002,.248,u.L+.634,.245,.749,limestone)
      for(let j=0;j<n;j++){
        if(!i&&Math.abs(j-4)<2||i===2&&j===3)continue
        const q=u.L*((j+.5)/n-.5)
        u.box(q,1.022,.086,3.167,4.289,.152,limestone)
        framed(u,q,1.283,2.798,3.802,3,4,.184,0x343e44)
        u.box(q,.911,.143,3.436,.213,.239,cream)
        u.box(q,5.204,.157,3.4,.172,.271,cream)
      }
    }
    f.box(0,.116,2.246,22.921,5.952,4.722,limestone)
    for(let u of [-7.98,-3.987,3.987,7.98])framed(f,u,.603,2.862,4.829,3,4,4.641,iron)
    occupy(441.265,-411.652,0,11.41,2.326)
    at(f,0,.217,4.659).pane(0,3.876,3,1,3.84,.07,iron)
    f.box(0,5.394,3.104,23.872,.528,6.338,cream)
    f.box(0,5.876,3.146,23.818,1.816,6.474,white,'brick')
    f.box(0,7.646,3.115,24.411,.268,6.793,limestone)
    for(let u of [-10.472,-5.89,5.89,10.472]){
      column(f,u,.049,5.734,.378,5.451,limestone)
      for(const [h,r,H] of [[.079,.542,.694],[.723,.468,.243],[5.001,.413,.232],[5.218,.554,.217]])column(f,u,h,5.734,r,H,cream)
    }
    f.sign(0,6.023,6.451,8.889,1.385,'COOK',0x96543a,cream)
    for(let j=0;j<3;j++)f.box(0,.041+j*.144,6.977-j*.299,5.352,.177,1.451,limestone)
    for(const x of [429.192,443.92]){
      const roof=frame(x,-388.46,Y+8.15)
      roof.box(0,0,0,.379,.717,41.81,0xc9c9c9)
      roof.box(0,.629,0,.501,.116,41.957,0xe7e6e3)
    }
    rectangle(443.34,-367.78,454.62,-363.96,Y,8.253,white,'brick')
    for(let j of [-11.455,-6.229])ramp(e[2],j,4.252)
    lot(421.24,-359.412,471.03,-341.52,0x918e8c)
    lot(410.63,-425.81,475.36,-416.09,0xb5b2ad)
    lot(475.39,-425.574,497.451,-396.049,0xb6b4b2)
    lot(399.53,-433.272,411.142,-411.424,0xb7b2aa)
    lines(425.39,-346.833,14,3.052,5.189,false,white)
    const slab=frame(440.231,-430.705,ground(440.231,-430.705))
    slab.box(0,-.152,0,8.362,1.074,1.341,0xb9b4a7,'block')
    slab.box(0,.856,0,8.511,.263,1.423,0xc7c2b3)
    slab.sign(0,.093,.772,6.333,.847,'COOK',0x888884,cream)
    occupy(440.231,-430.705,0,4.22,.721)
    flush('Third Avenue • Cook Polymer manufacturing wing')
  }

  // Fifth Avenue east. The restaurant occupies the red roof north of Walnut.
  {
    const {edges:e,H}=property(3288,'brick',0xe8d3b8)
    const f=e[1],cherry=0x954335,ink=0x2b3434
    cap(f,0,H+.17,1.14,f.L+2.266,16.172,2.336,cherry,4.875)
    for(let t of e){
      t.box(0,2.747,.092,t.L+.419,.813,.372,0xe7cfab)
      t.box(0,2.681,.568,t.L+1.14,.123,1.256,cherry)
      t.slope(0,2.94,1.14,t.L+2.226,.932,1.187,cherry,'sheet',.228,1.153)
    }
    for(let x of [-6.73,-3.21,3.224,6.73])f.pane(x,2.727,2,-1,2.487,.114,ink,1)
    for(let k of [0,2])e[k].pane(0,10.936,7,k?1:4,2.45,.159,ink,1)
    f.box(0,-.381,.713,3.105,3.247,1.438,0xdebc98)
    at(f,0,0,1.421).pane(0,2.752,2,1,2.634,.086,ink)
    f.sign(0,2.939,1.57,10.931,1.183,'CANTON FAMILY RESTAURANT',0xfff8df,0x8f3229)
    for(let x of [-7.691,7.691])bench(f,x,1.556)
    pole(644.82,-316.44,3.544,5.713,1.417,cherry,'FAMILY RESTAURANT',cream,cherry)
    lot(635.872,-322.54,661.936,-280.266,0xb4afa3)
    lot(661.973,-297.947,682.811,-281.098,0xbdb9af)
    lines(646.04,-321.04,6,2.9,5.152)
    lines(644.012,-292.793,9,2.821,5.068)
  }
  {
    const {edges:e}=property(2433,'sheet',0xf1eeea)
    const f=e[1],s=e[0],tire=0x272a2b
    f.box(0,3.308,.176,13.244,1.213,.497,0x304566)
    f.pane(-2.464,6.836,4,1,2.889,.136,iron)
    f.sign(0,3.513,.568,12.136,.998,'5th Avenue Tire & Auto',0x304566,white)
    ramp(f,3.547,3.89)
    for(const x of [-12.236,-7.34,-2.444,2.452])ramp(s,x,4.102)
    for(const x of [-4.729,-3.823,-2.917])for(let j=0;j<4;j++){
      column(f,x,-.202+j*.224,1.079,.382,.202,tire,'plain',10)
      column(f,x,-.025+j*.224,1.079,.335,.031,0x353535,'plain',10)
    }
    lot(634.8,-384.83,644.029,-355.82,0x9e9c96)
    lot(644.032,-371.902,676.64,-358.074,0xb2afa3)
    flush('Fifth at Walnut • restaurant and service')
  }
  {
    const {edges:e,Y,H}=property(6309,'sheet',0xc3c9c9)
    const red=0xa62d2c
    for(let i of [0,3,4,6,7]){
      const t=e[i]
      t.box(0,4.722,.154,t.L+.373,.498,.384,red)
      t.box(0,5.223,.175,t.L+.361,.361,.409,0x424c4c)
    }
    for(let u of [-10.966,-5.468,0,5.468,10.966])ramp(e[6],u,4.136)
    e[4].pane(0,13.801,7,2,3.011,.123,iron)
    e[4].sign(0,3.261,.278,13.116,1.491,'TOPLINE MOTOR WORKS',iron,white,'italic bold')
    for(let j of [-5.71,.26,6.23])ramp(e[7],j,4.47)
    for(let j=0;j<4;j++)plant(588.126,-496+j*10,Y+H+.036,1.759)
    lot(595.625,-482.416,614.086,-454.227,0xb5b2ae)
    lot(577.036,-520.173,615.23,-501.781,0xb0aea8)
  }
  {
    const {edges:e,Y,H}=property(4900,'block',0xe5ded0)
    const f=e[5],blue=0x164e68
    for(let i of [0,2,4,5,6,7]){
      const t=e[i]
      t.box(0,4.782,.365,t.L+.534,.535,.931,blue)
      t.box(0,5.297,.134,t.L+.295,.793,.358,0xbab8ad)
    }
    f.pane(0,12.764,7,4,2.913,.122,0x295053,1)
    f.sign(0,3.207,.37,14.317,1.359,'MIDWEST CEDAR & TIMBER',cream,0x244334)
    for(let x of [-14.436,-8.46,-2.484,3.492,9.468])ramp(e[4],x,4.875)
    for(let x of [-15.481,-8.361,-1.241,5.879,12.999])ramp(e[0],x,5.06)
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
      const x=575.36+i*3.29,z=-597.09-j*2.34
      const r=frame(x,z,ground(x,z))
      for(let k=0;k<4;k++)r.box(0,.078+k*.217,0,3.09,.185,1.383,[0xb9885b,0xd6a46d,0xbc834d,0xeab37b][k])
      for(let s of [-1.101,1.101])r.box(s,.068,0,.062,.89,1.422,0x474d48)
    }
    occupy(588.55,-599.43,0,14.78,3.11)
    const top=frame(555.664,-585.273,Y+H+.097)
    for(let i=0;i<18;i++){
      top.box(i*2.627-21,.032,0,2.561,.134,3.913,0x3d4e61)
      top.box(i*2.627-21,.167,0,.041,.045,3.916,alum)
    }
    lot(585.19,-572.306,613.415,-563.326,0xb1aea3)
    lot(568.01,-608.711,613.451,-590.356,0xbfb6a9)
    flush('Fifth Avenue • motor works and lumber')
  }
  {
    const {edges:e}=property(2740,'brick',0xcfb9ad)
    const f=e[4],trim=0x414743,clay=0x87352d
    cap(e[0],0,3.766,.706,e[0].L+1.422,34.826,1.177,0x67483b,4.94)
    cap(f,0,3.774,.711,f.L+1.422,14.832,1.487,0x684136,4.646)
    for(let i of [0,4,5]){
      const t=e[i]
      t.pane(0,t.L-1.35,Math.floor(t.L/2.063),i===4?4:2,2.453,.114,trim)
      t.slope(0,2.512,1.304,t.L+.638,.605,1.271,clay,'sheet',.18,.591)
    }
    const label=['AMERICAN GRILLE',cream,0x9b342b,'bold','Georgia']
    f.sign(0,3.082,1.426,11.214,1.126,...label)
    e[0].sign(0,3.083,1.424,10.293,1.08,...label)
    pole(635.197,-831.04,3.506,4.537,1.2,trim,...label)
    lot(635.047,-874.122,653.22,-811.363,0xb4afa7)
    lot(653.223,-875.317,677.555,-832.842,0xb9b4ad)
    lines(645.14,-861.771,6,3.015,5.03,true)
    lines(655.701,-844.59,6,2.83,5.352)
  }
  // 616 S Fifth. The short-axis bays are open east to west. A service
  // room occupies the centre. Wall collisions use the same centre cuts.
  {
    const x=574.638,z=-921.624,Y=ground(x,z),f=frame(x,z,Y,0,1),H=4.214
    const fascia=0x235280,fill=0xe8dfd0
    f.box(0,3.216,0,34.431,.937,9.492,fill)
    f.box(0,3.863,0,34.549,.383,9.613,fascia)
    f.box(0,H,0,34.284,.094,9.389,0x9d9fa1)
    for(let j=0;j<=8;j++){
      const u=(j-4)*4.214
      f.box(u,-.187,0,.286,3.411,8.877,white,'block')
      f.box(u,-.183,4.451,.326,3.413,.128,fascia)
      occupy(x,z+u,0,4.463,.158)
      if(j===8)continue
      const c=u+2.107
      if(j===3){
        f.box(c,-.211,0,3.928,3.471,8.874,fill)
        f.box(c,.078,4.519,1.255,2.418,.182,blue)
        f.sign(c,2.466,4.612,2.435,.548,'CHANGE',white,fascia)
        occupy(x,z+c,0,4.448,1.973)
      }else{
        f.box(c,3.107,0,2.633,.128,.354,0xffefd3)
        f.box(c,.018,0,3.923,.054,8.991,0x817f7b)
        f.box(u+.247,.954,3.718,.214,.936,.448,steel)
        f.box(u+.243,2.041,1.442,.183,1.124,.123,iron)
        f.box(u+.237,1.657,1.447,.113,.439,.089,red)
      }
    }
    f.sign(.035,3.208,4.971,12.812,1.255,'5th AVENUE CAR WASH',fascia,white)
    lot(552.873,-941.397,608.536,-895.338,0x929494)
    for(let j of [-10.581,2.107,10.533]){
      f.box(j,.109,13.884,.699,1.916,.844,alum)
      f.box(j,1.894,13.884,.838,.312,.944,fascia)
      occupy(x+13.884,z+j,0,.42,.42)
    }
  }
  {
    const {edges:e,Y,H}=property(6417,'brick',0xbdbaac)
    e[0].pane(-5.274,12.63,6,1,2.897,.116,iron,1)
    e[0].sign(-5.24,3.417,.197,7.934,1.814,'AMEREN',white,green)
    for(let u of [-25.134,-16.819,-8.504,-.189,8.126,16.441,24.756])ramp(e[5],u,5.663)
    for(let j=0;j<3;j++)plant(562.163+j*13.024,-955.283,Y+H+.021,2.075)
    for(let i=0;i<6;i++)e[1].pane(-27.376+i*10.298,6.192,3,-1,3.199,.13,steel)
    lot(541.295,-1004.83,606.877,-973.41,0xbab5a6)
    lot(604.35,-972.6,609.86,-942.814,0xa09e96)
    lines(551.881,-992.727,13,3.762,6.443)
    flush('Fifth • grille, wash bays and operating centre')
  }
  // Hannam’s. A pearly white walk-up window band under the blue gable.
  // The large double sign, blue picnic tables and lower reader board
  // are visible in the local press photograph of the reopening.
  {
    const {edges:e,H}=property(6847,'sheet',0xe6ded0),f=e[0],navy=0x245284,top=0x406a8c
    cap(f,0,2.98,1.896,11.998,17.193,1.505,top,0,true)
    quad(f.P(-5.991,2.987,1.925),f.P(5.991,2.987,1.925),f.P(0,4.48,1.925),null,top,'sheet')
    f.box(0,2.754,.894,11.836,.217,2.149,0xebeae5)
    f.box(0,2.867,1.879,11.998,.171,.201,navy)
    f.box(0,3.353,1.975,.911,.689,.064,0xe9dfce)
    f.face(0,3.422,2.019,.771,.551,white,'louver')
    for(let k of [-5.429,-1.241,4.982]){
      f.box(k,-.433,1.683,.105,3.238,.099,white)
      f.box(k,-.278,1.682,.172,1.032,.187,navy)
    }
    for(let t of e){
      t.box(0,-.37,.13,t.L+.292,.775,.291,cream)
      t.box(0,.419,.123,t.L+.272,.107,.273,navy)
      t.box(0,2.461,.141,t.L+.313,.271,.256,cream)
    }
    for(let u of [-3.37,-.356,2.866]){
      f.box(u,.869,.142,2.631,1.67,.236,navy)
      f.face(u,1.01,.267,2.428,1.251,white,'glazing0')
      f.box(u,1.028,.311,.042,1.227,.062,cream)
      f.box(u,.964,.429,2.738,.099,.743,navy)
      f.box(u,1.078,.437,2.671,.047,.736,white)
      f.sign(u,2.163,.301,2.518,.465,u< -1?'CONES':u<1?'ORDER':'PICK UP',white,navy)
    }
    f.face(-.72,1.658,.324,.623,.354,white,print('OPEN',iron,white))
    e[1].pane(-3.826,5.982,4,-1,2.327,.155,navy)
    e[3].pane(-1.23,2.653,2,1,2.31,.126,navy)
    // Narrow marquee mast near the north-east corner of the front court.
    const x=402.426,z=-1156.143,Y=ground(x,z),pole=frame(x,z,Y,0,1)
    column(pole,0,-.27,0,.133,6.771,iron)
    pole.box(0,5.395,0,4.673,2.681,.381,0x817e70)
    pole.box(0,3.166,0,3.041,1.063,.387,0x8e8c82)
    occupy(x,z,0,.178,.178)
    for(let d of [1,-1]){
      const s=frame(x,z,Y,0,d)
      s.sign(0,6.721,.223,4.57,.854,'Hannam’s',white,0xb92b36)
      s.sign(0,5.472,.233,4.57,1.249,'DAIRY DREAM',0x183b8a,white)
      s.box(0,7.566,.166,4.537,.42,.181,0xf9e9b9)
      for(let j=0;j<=16;j++)for(let h of [7.68,7.878])s.face(j*.269-2.148,h,.273,.061,.063,0x735d48)
      s.sign(0,3.354,.242,2.887,.633,'SOFT SERVE',0xf9f3dc,iron)
    }
    const patio=frame(405.861,-1166.904,ground(405.861,-1166.904))
    for(const x of [-3.252,0,3.252]){
      patio.box(x,.827,0,2.144,.074,.755,white)
      for(let d of [-.664,.664]){
        patio.box(x,.501,d,2.13,.081,.353,navy)
        for(let k of [-.743,.743])patio.box(x+k,-.239,d*.771,.066,1.063,.059,steel)
      }
      occupy(405.861+x,-1166.904,0,1.064,.808)
    }
    lot(384.314,-1151.61,399.115,-1149.24,0xcec9b5)
    lot(384.186,-1186.26,425.059,-1166.167,0x666670)
    lot(398.979,-1166.161,424.952,-1152.62,0x686975)
    lines(407.29,-1158.403,5,3.065,5.331,false,white)
    lines(390.21,-1183.36,8,2.989,5.321,false,white)
    flush('East Linn • Hannam’s Dairy Dream')
  }
  {
    const {edges:e}=property(6591,'sheet',0xa8947f),f=e[3],trim=0x322b27,lemon=0xffdd68
    for(let i of [0,2,3]){
      const t=e[i]
      t.face(0,-.677,.092,t.L+.087,1.374,0xb78c73,'brick')
      t.box(0,.709,.145,t.L+.194,.124,.219,0xeeeedc)
      t.box(0,2.852,.579,t.L+.404,.261,1.241,trim)
      t.box(0,3.082,.618,t.L+.397,.362,1.177,0x726157)
    }
    f.sign(5.745,3.126,1.279,9.273,1.711,'OVERSEA',lemon,red)
    for(let u of [2.174,5.886]){
      f.box(u,.763,.166,3.212,1.681,.227,alum)
      f.face(u,.832,.284,3.061,1.514,0x9b8d86,'glazing0')
      f.box(u,.708,.283,3.205,.054,.052,0xfff9e2)
      f.box(u,2.451,.275,3.231,.053,.047,0xfff9e2)
      f.box(u,2.796,.784,.332,.062,.316,0xfff7d5)
    }
    f.sign(2.22,1.411,.447,1.351,.562,'OPEN',0x151224,red)
    f.sign(2.22,1.128,.453,1.386,.286,'CHINESE FOOD',0x151225,red)
    for(let i=0;i<3;i++)for(let j=0;j<5;j++){
      const x=4.735+j*.589
      f.face(x,.948+i*.396,.301,.522,.292,[0xbc6437,0xe5c68d,0x895842,0xc79677][(i+j)%4])
      f.face(x,1.182+i*.396,.318,.498,.039,0xffefd1)
    }
    f.pane(9.329,2.328,2,0,2.347,.151,cream)
    f.pane(-5.631,9.394,6,1,2.597,.169,trim)
    f.sign(-5.604,3.098,1.306,8.744,1.119,'PANORAMA',trim,white)
    lot(575.617,-1158.984,605.394,-1150.837,0x8a8987)
    lines(577.781,-1158.71,8,3.184,5.131,false,white)
    flush('East Linn • restaurant lights')
  }
  commit()
  return function update(x,z){
    for(const [m,a,b,r] of clusters){
      const enabled=(x-a)**2+(z-b)**2<r
      if(m.isEnabled()!==enabled)m.setEnabled(enabled)
    }
  }
}
