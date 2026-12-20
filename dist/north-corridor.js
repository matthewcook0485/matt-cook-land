// Main Street north of the last residential blocks. All coordinates in local metres.
// Footprint ids also set the collision shell heights via districtHeights.
export const northHeights={
  5164:5.28,6854:4.57,4031:5.22,4409:3.26,6559:3.63,3782:5.15,
  5082:4.65,2189:4.96,2478:3.10,5340:6.48,865:5.31
}
// The arrivals stay close to the road, across the forecourts from the actual addresses.
export const northPlaces=[
  ['Art Hossler Auto Plaza',2000,-106,3618,-1.47],
  ['State Farm',2010,-96,3754,-1.44],
  ['Davis Auto Center site',2051,-84,3774,1.68],
  ["Casey's",2020,-93,3802,-1.42],
  ["Slaight’s",2061,-73,3868,1.45],
  ['Lakeland Community Church',2075,-36,4075,1.57],
  ['The Loft of Canton',2081,2,4214,1.62],
  ['Farm King',2091,60,4342,1.57],
  ['Davis Ford',2111,129,4554,1.55]
].map(([name,num,x,z,angle],i)=>({name,x,z,angle,id:'D-north-'+(i+1),action:'Chime',response:name+' · '+num+' N Main St'}))

// 3782 is an open gas canopy. Its solid parts are two long low islands.
// Inverse of the rendering frame, centred on the mean of the four corners.
const cx=-115.555,cz=3805.9275,cos=.992528,sin=-.122021
// Keep small props separate from street-graph collision so thru traffic
// does not pay for detailed tests outside this kilometre.
const spaces=new Map()
function occupy(x,z,angle,hw,hd){
  const data=[x,z,Math.cos(angle),Math.sin(angle),hw,hd],d=Math.hypot(hw,hd)+2
  for(let i=Math.floor((x-d)/24);i<=Math.floor((x+d)/24);i++)
   for(let j=Math.floor((z-d)/24);j<=Math.floor((z+d)/24);j++){
     const id=i+j*512
     if(!spaces.has(id))spaces.set(id,[])
     spaces.get(id).push(data)
   }
}
export function northBlocked(x,z,r=.35){
  if(z<3501||z>4631||x< -255||x>270)return false
  if(Math.abs(x-cx)<=10+r&&Math.abs(z-cz)<=11+r){
    const u=(x-cx)*cos+(z-cz)*sin,w=(x-cx)*sin-(z-cz)*cos
    if(Math.abs(Math.abs(u)-3.32)<.72+r&&Math.abs(w)<4.68+r)return true
  }
  const local=spaces.get(Math.floor(x/24)+512*Math.floor(z/24))
  if(local)for(const [a,b,c,s,hw,hd] of local){
    if(Math.abs((x-a)*c+(z-b)*s)<hw+r&&Math.abs((x-a)*s-(z-b)*c)<hd+r)return true
  }
  return false
}

const white=0xffffff, cream=0xf3ead9,steel=0x8a9193, iron=0x242d32,red=0xbd2533,green=0x136451,blue=0x14487f, black=0x15191d
const css=k=>'#'+k.toString(16).padStart(6,'0')
function palette(B,scene,low) {
  const size=Math.min(low?1024:2048,scene.getEngine().getCaps().maxTextureSize||2048)
  const tex=new B.DynamicTexture('N Main · shopfronts',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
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
    if(y>=768)throw Error('North Main sign atlas full')
    c.save();c.translate(x,y)
    fill(0,0,256,64,css(bg))
    c.fillStyle=css(ink);c.textAlign='center';c.textBaseline='middle'
    c.font=style+' 46px '+font
    if(text==='LAKELAND'){
      fill(11,39,233,5,'#46a8c2')
      c.font='bold 37px Arial, DejaVu Sans, sans-serif';c.textAlign='left'
      c.fillStyle='#9c9a97';c.fillText(text,10,29,218)
      c.fillStyle=css(ink);c.fillText(text,10,27,218)
      c.textAlign='right';c.font='14px Arial, DejaVu Sans, sans-serif';c.fillText('COMMUNITY CHURCH',244,53,169)
    }else if(text==='Ford'){
      c.beginPath();c.ellipse(128,32,115,29,0,0,Math.PI*2);c.fillStyle='#064988';c.fill()
      c.strokeStyle='white';c.lineWidth=1.8;c.stroke()
      c.fillStyle='white';c.font='bold italic 49px Georgia';c.translate(128,34);c.scale(1.54,1);c.fillText(text,0,0,108)
    }else if(text==='FARM KING'||text==='DAVIS'){
      c.font='bold 46px Arial, DejaVu Sans, sans-serif';c.translate(128,34);c.scale(text==='DAVIS'?1.56:1,1)
      c.fillStyle='#998880';c.fillText(text,1,1.3,233)
      c.fillStyle=css(ink);c.fillText(text,0,0,233)
    }else if(text==='State Farm'){
      c.font='italic bold 39px Arial, DejaVu Sans, sans-serif'
      for(let j=0;j<3;j++){
       c.beginPath();c.ellipse(j===0?32:j===1?21:43,j===0?24:40,12,8,0,0,Math.PI*2);c.fill()
       c.strokeStyle=css(bg);c.lineWidth=1.8;c.stroke()
      }
      c.fillText(text,153,34,188)
    }else if(text==='FUEL'){
      fill(0,1,256,16,'#faab41')
      for(let i=0;i<3;i++){
        fill(5+i*84,21,78,26,'white')
        fill(6+i*84,50,76,9,['#e4e556','#65a46f','#45648e'][i])
      }
    }else if(text==="Casey's"){
      c.font='bold 52px Georgia';c.fillText(text.toUpperCase(),128,34,239)
    }else if(text==='SERVICE'){
      c.font='bold 42px Arial, DejaVu Sans, sans-serif';c.fillText('SERVICE',128,34,222)
    }else{
      c.fillText(text,128,34,238)
    }
    c.restore()
    const result=uv(x,y,256,64)
    signs.set(key,result)
    return result
  }
  const mat=new B.StandardMaterial('N Main · brick, awnings and glass',scene)
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=low?2:4
  mat.diffuseTexture=tex;mat.specularColor=new B.Color3(.028,.028,.028)
  mat.maxSimultaneousLights=2;mat.backFaceCulling=false;mat.twoSidedLighting=true
  return {mats,mat,print,commit:()=>tex.update(true)}
}

export function makeNorthCorridor(scene,terrain,low=false){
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
  function flush(name,range=low?269:415){
    const m=new B.Mesh('N Main · '+name,scene),d=new B.VertexData()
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
    const row=houses[id],p=[],H=northHeights[id]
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
  function trimEdge(f,a,b,width,tint,d=.12){
    const [x,y,z]=f.P(...a),[X,Y,Z]=f.P(...b),dx=X-x,dz=Z-z,L=Math.hypot(dx,dz)
    const shift=(x,z,dir)=>[x+dir*dz/L,z-dir*dx/L]
    const p=(x,y,z,k,j)=>{const [u,v]=shift(x,z,k*d*.5);return [u,y+j*width*.5,v]}
    for(const s of [-1,1]){
      quad(p(x,y,z,s,-1),p(X,Y,Z,s,-1),p(X,Y,Z,s,1),p(x,y,z,s,1),tint)
      quad(p(x,y,z,-1,s),p(X,Y,Z,-1,s),p(X,Y,Z,1,s),p(x,y,z,1,s),tint)
    }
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
  // Static dealer inventory. Each body has its own direction and wheelbase;
  // cars appear in rows set back from the occupied streets in the orthophoto.
  function vehicle(x,z,yaw,index,truck=false){
    const f=frame(x,z,ground(x,z)+.056,Math.cos(yaw),Math.sin(yaw)),L=truck?5.07:4.42
    occupy(x,z,yaw,.958,L/2)
    const pt=(u,d)=>{const [a,,b]=f.P(u,0,d);return [a,ground(a,b)+.101,b]}
    quad(pt(-1.038,2.14),pt(1.038,2.14),pt(1.038,-2.14),pt(-1.038,-2.14),0x545257)
    const color=[0xcdd3d4,0xf1efe9,0x575a5a,0x37476e,0x97333b,0x303238,0xe5e4df,0xa8b1bb][index%8]
    const h=truck?.98:.88,top=truck?1.79:1.49,depth=L/2
    f.box(0,.279,0,1.832,h-.245,L,color)
    for(const s of [-1,1]){
      f.box(0,.272,s*depth,1.861,.156,.1,truck?0xb2b8bb:0x383836)
      for(const k of [-1,1]){
        f.face(k*.675,.63,s*(depth+.022),.428,.18,s===1?0xffefd0:red)
        const z1=s*(depth-.79)
        const tire=(a,r)=>f.P(k*.968,.343+Math.cos(a)*r,z1+Math.sin(a)*r)
        for(let j=0;j<(low?6:8);j++){
          const da=low?Math.PI/3:Math.PI/4,a=j*da,b=(j+1)*da
          quad(tire(a,.338),tire(b,.338),tire(b,.181),tire(a,.181),rubber)
          if(!low)quad(tire(a,.181),tire(b,.181),f.P(k*.969,.343,z1),null,steel)
        }
      }
    }
    const rear=truck?-.46:-1.56,front=1.34
    const glass=0x435569
    for(const s of [-1,1]){
      quad(f.P(s*.906,h,rear),f.P(s*.906,h,front),f.P(s*.822,top,.674),f.P(s*.822,top,rear+.23),glass,'glazing1')
      f.box(s*.886,h,.085,.035,top-h,.095,iron)
      f.box(s*.977,h+.029,.732,.161,.093,.211,color)
    }
    for(const [w,t] of [[rear,rear+.23],[front,.674]])quad(f.P(-.906,h,w),f.P(.906,h,w),f.P(.822,top,t),f.P(-.822,top,t),glass,'glazing1')
    f.box(0,top,(rear+.904)*.5,1.69,.059,.674-rear-.23,color)
    if(truck)f.box(0,h+.038,-1.505,1.55,.046,1.763,0x363636)
    f.box(0,.655,depth+.021,.806,.25,.073,0x313439,'louver')
    f.face(0,.416,depth+.067,.319,.151,cream)
  }
  function vehicles(x,z,n,yaw,dx,dz,phase){
    for(let i=0;i<n;i++)vehicle(x+i*dx,z+i*dz,yaw,phase+i,(i+phase)%3===0)
  }
  // Art Hossler. The stepped showroom is on the NE of the solar-topped service
  // wing. A detached, much narrower shed follows the western roof outline.
  {
    const {edges:e,H,Y}=property(5164,'block',0xe4e3dd),f=e[5],blue=0x134e81
    const title=['ART HOSSLER',white,0x274258],company=['CHEVROLET',blue,white]
    for(const i of [3,4,5,6]){
      const a=e[i]
      a.pane(0,a.L-.49,Math.max(3,Math.floor(a.L/1.65)),i===5?6:-1,3.39,.098,alum,1)
      a.box(0,3.5,.44,a.L+.72,1.58,.96,white)
      a.box(0,3.41,.68,a.L+.98,.127,.71,blue)
      a.box(0,5.09,.42,a.L+.92,.142,1.12,alum)
      for(let j=1;j<a.L/1.48;j++)a.face(j*1.48-a.L/2,3.54,.933,.018,1.52,0x919da4)
    }
    f.sign(4.8,3.595,.994,10.94,1.45,...title)
    f.sign(-6.6,3.59,.984,7.96,1.33,...company)
    for(const x of [-2.436,1.502])f.box(x,-.21,.583,.41,6.21,1.32,blue)
    f.box(-.467,4.857,.575,4.34,1.45,1.41,blue)
    f.box(-.467,5.323,1.366,2.34,.391,.119,yellow)
    f.box(-.467,5.177,1.373,.923,.692,.124,yellow)
    f.box(-.467,3.29,1.271,4.49,.2,2.45,blue)
    f.box(-.467,3.43,2.46,4.54,.107,.163,alum)
    e[6].sign(0,3.55,1.016,10.35,1.43,'DODGE   Jeep   RAM',white,iron)
    for(const x of [-11.4,-5.92,7.95,13.335])ramp(e[1],x,4.16,true)
    for(const x of [-13.48,8.63,16.29,22.33])ramp(e[9],x,4.35)
    e[1].sign(.53,3.76,.189,5.89,.962,'SERVICE',blue,white)
    for(const x of [-4.71,.32,5.42])ramp(e[0],x,4.1)
    const sun=frame(-179.75,3604,Y+H+.067)
    for(let k=0;k<3;k++)for(let i=0;i<22;i++){
      const x=k*5.19-5.19,d=i*2.83-30
      sun.box(x,.016,d,4.62,.118,2.56,0x424a57)
      sun.slope(x,.162,d+1.34,4.587,.211,2.54,0x47576e,'plain',.05)
      sun.box(x,.26,d,.031,.12,2.41,0x80858b)
    }
    const shed=property(6854,'sheet',0xe2e1dc).edges[3]
    for(let i=0;i<9;i++)ramp(shed,-29.46+i*7.417,4.28)
    lot(-167.55,3529,-112.54,3598.55,0xa9abac)
    lot(-152.88,3598.56,-111.55,3639.86,0xa8a9a6)
    lot(-215.61,3638.02,-139.9,3676.61,0xb0b1ad)
    lot(-113.1,3558,-104.85,3573.44,0xb0afa8)
    for(const x of [-149,-142,-126,-119])lines(x,3540.04,6,2.87,5.23,true)
    lines(-119.43,3582.45,17,2.94,5.68,true)
    for(const x of [-148.24,-116.8])light(x,3569.49)
    pole(-112.27,3612.51,4.01,4.94,1.368,blue,...company)
    flush('Art Hossler Auto Plaza • solar roof and service shops',low?207:314)
    vehicles(-117,3542.44,6,-1.57,0,2.815,0)
    vehicles(-116.76,3592.24,9,-1.57,0,2.847,4)
    vehicles(-122.97,3628.18,8,3.14,-2.927,0,7)
    vehicles(-181.24,3645.71,8,3.12,-2.969,0,1)
    flush('Art Hossler • dealer inventory',low?136:220)
  }

  // 2051 N Main. Former Davis Auto Center. The large projecting showroom
  // runs west toward Main. The long lower shop forms the south leg of the T.
  {
    const {edges:e,Y,H}=property(4031,'sheet',0xe7e4db)
    const navy=0x284c6a
    for(const i of [2,3,4]){
      const f=e[i]
      f.box(0,3.631,.186,f.L+.204,1.591,.433,white)
      f.box(0,3.511,.238,f.L+.554,.17,.681,navy)
      f.pane(0,f.L-.527,9,i===3?4:-1,3.33,.083,0x353f45,1)
      for(let j=-3;j<=3;j++)f.face(j*1.916,3.701,.414,.021,1.44,0xbcbfc2)
    }
    e[3].sign(.11,3.716,.451,7.32,1.471,'DAVIS',white,deep)
    e[3].box(0,3.031,1.08,4.07,.266,2.01,white)
    for(const x of [-1.863,1.863])e[3].box(x,-.34,1.934,.12,3.48,.134,navy)
    for(const x of [-16.53,-11.31,-6.09,5.95,11.17,16.39])ramp(e[5],x,4.29,true)
    for(const x of [-6.673,-1.263,4.147])ramp(e[7],x,4.57)
    e[5].sign(0,3.255,.175,5.84,1,'SERVICE',white,navy)
    for(let i=0;i<4;i++)e[0].pane(-7.99+i*5.23,3.21,2,i===1?0:-1,2.65,.145,steel)
    e[6].pane(0,6.08,4,1,2.47,.15,steel)
    for(const x of [-9.82,2.72])plant(x,3746,Y+H+.012,2.63)
    lot(-63.56,3711.1,-14.38,3760.93,0xb4b3ad)
    lot(-63.53,3760.91,-30.61,3777.02,0xb8b7b3)
    lot(-63.53,3777.024,-14.21,3792,0xb8b9b4)
    lot(-63.53,3792.06,11.57,3815.7,0xbdbcb8)
    lot(-81.75,3764.65,-63.565,3775.62,0xb3b3b1)
    lot(-12.45,3711.72,6.66,3718.41,0xb1b0a9)
    lines(-62.46,3717.58,15,2.8,5.7,true,white)
    lines(-62.46,3782.55,10,2.8,5.7,true,white)
    lines(-6.76,3792.14,5,2.79,5.53,false,white)
    for(const z of [3722.64,3788.52])light(-52.67,z,8.46)
    flush('Davis Auto Center • former showroom and garages')
    vehicles(-59.86,3730.83,6,1.571,0,2.81,5)
    vehicles(-59.86,3783.99,6,1.571,0,2.81,3)
    vehicles(-6.33,3795.44,4,Math.PI,2.79,0,3)
    flush('2051 • display rows',low?133:210)
  }
  // West side. The insurance office and Casey's have separate paved lots.
  {
    const {edges:e}=property(4409,'brick')
    const f=e[3],sf=['State Farm',white,0xc92a32,'italic bold']
    cap(f,0,3.21,.62,f.L+1.27,17.59,2.475,0x695947,5.24)
    f.pane(-3.7,3.89,3,-1,2.429,.106,cream)
    f.pane(1.243,3.68,3,0,2.498,.113,cream,1)
    f.box(-.034,2.49,.96,3.103,.29,1.86,cream)
    f.sign(-.064,2.659,1.928,3.667,.662,...sf)
    for(const x of [-1.41,1.41])f.box(x,-.267,1.677,.154,2.79,.154,cream)
    for(let i of [0,2])for(let x of [-4.919,.185,4.71])e[i].pane(x,1.864,2,-1,2.379,.106,cream)
    pole(-111.88,3752.12,1.43,3.05,.931,white,...sf)
    lot(-125.15,3748.81,-104.61,3771.67,0xb5b4ae)
    lot(-139.3,3744.41,-125.17,3751.51,0xb3b2ae)
    lines(-119.57,3749.42,5,2.671,5.28)
  }
  {
    const {edges:e}=property(6559,'brick'),f=e[1],cherry=0xc41e28,buff=0xf2e5cd,spec=["Casey's",cherry,white]
    cap(f,0,3.702,.234,f.L+.64,13.563,1.542,0x7f776c,3.28)
    for(const a of e){
      a.box(0,2.718,.144,a.L+.36,.861,.38,buff)
      a.box(0,3.494,.215,a.L+.58,.209,.513,cherry)
      a.box(0,2.64,.214,a.L+.38,.113,.48,cherry)
    }
    f.pane(-2.151,14.175,10,4,2.565,.113,0x493833)
    f.sign(-2.697,2.975,.533,5.24,1.27,...spec)
    f.box(5.8,.003,.591,2.403,1.97,.972,0xedeee9)
    f.sign(5.8,1.196,1.092,1.8,.484,'I C E',white,blue)
    e[0].pane(2.56,3.64,3,-1,2.356,.123,0x493833)
    for(let i=0;i<7;i++)column(f,-9.18+i*2.25,-.246,1.172,.085,1.287,0xbe342d,'plain',6)
    // Two 1.44 x 9.36 m fuel islands sit below a 14.65 x 17.97 m open roof.
    // The roof footprint supplies the direction of both rows of dispensers.
    const base=ground(cx,cz),p=frame(cx,cz,base,cos,sin)
    p.box(0,4.379,0,14.759,.745,18.146,0xe7dfce)
    p.box(0,5.089,0,14.84,.102,18.224,0xd1d0c8)
    p.box(0,4.499,0,14.836,.127,18.217,0xe78d24)
    p.box(0,4.672,0,14.84,.426,18.222,cherry)
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5,D=i%2?7.44:9.125
      frame(cx,cz,base,cos*Math.cos(a)-sin*Math.sin(a),sin*Math.cos(a)+cos*Math.sin(a)).sign(0,4.398,D+.143,3.63,.832,...spec)
    }
    for(const u of [-3.32,3.32]){
      p.box(u,-.077,0,1.436,.286,9.35,0xc0beba)
      p.box(u,.181,0,1.448,.065,9.359,yellow)
      p.box(u,.208,0,.364,4.191,.572,buff)
      p.box(u,.236,0,.459,.727,.643,cherry)
      for(const d of [-2.834,2.834]){
        p.box(u,.239,d,.646,1.121,1.421,cherry)
        p.box(u,1.344,d,.667,.583,1.426,iron)
        for(const j of [-.639,.639]){
          p.box(u,1.925,d+j,.393,.418,.081,steel)
          for(let side of [-1,1]){
            p.box(u+side*.356,1.29,d+j,.046,.892,.047,black)
            p.box(u+side*.388,1.062,d+j*.838,.072,.419,.094,green)
          }
        }
        p.box(u,2.339,d,.822,.239,1.581,cherry)
        for(const side of [-1,1]){
          const [x,y,z]=p.P(u,0,d)
          const sidewall=frame(x,z,y,-sin*side,cos*side)
          sidewall.face(0,1.416,.351,.573,.363,sky)
          sidewall.face(0,1.452,.362,.489,.286,deep,'glazing1')
          sidewall.face(0,.827,.349,1.249,.371,white,print('FUEL',red,white))
        }
      }
      for(let j of [-4.284,4.284])for(let side of [-.449,.449])column(p,u+side,.223,j,.076,.944,red,'plain',6)
    }
    for(let d of [-6.249,0,6.249])for(let x of [-5.667,0,5.667])p.box(x,4.31,d,.566,.077,.598,0xffefce)
    lot(-145.15,3788.52,-101.7,3798.77,0xbdbbbb)
    lot(-130.11,3798.775,-101.714,3824.41,0xb9b8b2)
    lot(-145.58,3821.14,-130.12,3824.42,0xbbbab4)
    lot(-101.71,3792.15,-99.07,3802.54,0xb6b7b0)
    pole(-102.91,3822.69,3.956,4.205,1.367,cherry,...spec)
    flush('Cypress • insurance office and Casey’s open pump canopy')
  }

  // Slaight's • roof plan and location between the former dealer and Walmart
  // corroborated by the marked 2051 property aerial.
  function rider(f,u,d,k){
    const [x,,z]=f.P(u,0,d)
    occupy(x,z,Math.atan2(f.dz,f.dx),.595,.8)
    const col=k%3===1?0x2f6ba9:0xf8be23
    function tire(x,z,r){
      const p=(a,b)=>f.P(u+x, r+.078+r*Math.sin(a)*b,d+z+r*Math.cos(a)*b)
      for(let i=0;i<9;i++){
        const a=i*2*Math.PI/9,b=(i+1)*2*Math.PI/9
        quad(p(a,1),p(b,1),p(b,.48),p(a,.48),rubber)
        quad(p(a,.48),p(b,.48),p(a,0),null,alum)
      }
    }
    f.box(u,.092,d,1.247,.116,1.064,col)
    f.box(u,.198,d,.79,.294,1.536,rubber)
    f.box(u,.458,d+.426,.667,.33,.752,col)
    f.box(u,.784,d+.407,.617,.09,.627,0x212327)
    f.face(u,.482,d+.818,.59,.251,iron,'louver')
    f.face(u,.701,d+.822,.539,.053,cream)
    f.box(u,.487,d-.44,.582,.163,.444,black)
    f.box(u,.632,d-.624,.52,.391,.094,rubber)
    f.box(u,.558,d+.03,.069,.451,.07,iron)
    f.box(u,.996,d+.03,.43,.057,.197,black)
    for(let j of [-1,1]){
      tire(j*.524,-.536,.311);tire(j*.469,.553,.203)
      f.box(u+j*.433,.637,d-.501,.267,.084,.631,col)
    }
  }
  {
    const {edges:e,Y,H}=property(5082,'sheet',0xd9d9cf)
    const roof=0x36757f,f=e[3]
    const title=['SLAIGHT’S',white,0x274f80,'italic bold']
    cap(f,0,H+.069,.515,f.L+1.073,29.434,1.66,roof)
    cap(e[6],0,H+.103,.512,e[6].L+.974,59.145,1.81,roof)
    f.pane(0,16.914,11,5,3.15,.126,0x2a414a,1)
    f.box(0,3.319,.146,18.961,1.278,.389,0xe3e1d9)
    f.sign(0,3.39,.414,7.087,1.566,...title)
    f.sign(-6.252,3.472,.443,4.654,.968,'YAMAHA',white,0xdc2230)
    f.sign(6.286,3.475,.442,4.627,.975,'POLARIS',0x134677,white)
    f.slope(0,2.755,2.296,4.733,.546,2.235,roof,'sheet')
    for(let x of [-2.187,2.187])f.box(x,-.702,2.092,.116,3.429,.118,roof)
    for(let i of [2,4]){
      e[i].pane(0,24.708,12,i===4?8:-1,2.825,.14,iron,1)
      e[i].box(0,3.074,.185,27.971,.194,.377,roof)
      e[i].sign(0,3.347,.21,8.198,1.047,'Cub Cadet',yellow,black,'italic bold')
    }
    for(const x of [-8.872,3.412,8.831])ramp(e[5],x,4.005)
    for(const x of [-4.348,4.345])ramp(e[0],x,4.085)
    e[5].sign(-2.822,2.859,.175,5.825,.918,'SERVICE',white,iron)
    lot(-57.92,3834.31,-.576,3863.69,0x676772)
    lot(-57.91,3863.704,-28.682,3889.241,0x656771)
    lot(-28.671,3882.912,-.339,3891.146,0x72747a)
    lot(-67.569,3843.7,-57.924,3855.72,0x716d74)
    lines(-53.56,3835.287,8,2.825,5.291)
    light(-51.248,3877.167)
    pole(-61.37,3884.75,3.336,4.646,1.056,blue,...title)
    flush('2061 • Slaight’s power equipment')
    const front=frame(-46.162,3883.856,ground(-46.162,3883.856),0,-1)
    for(let i=0;i<8;i++)rider(front,i*1.861,0,i)
    for(let i=0;i<5;i++)rider(frame(-23+i*1.82,3860.29,ground(-23+i*1.82,3860.29)),0,0,i+1)
    flush('2061 • mower display',low?110:184)
  }

  // Lakeland • two circular tile piers beneath a curved projecting fascia.
  // Camera-facing feature widths taken in proportion to the five-bay glazed entry.
  {
    const {edges:e,H}=property(2189,'block',0xdbbd94)
    const f=e[4],off=0xf6f5ef,bronze=0x332d2a
    for(const t of e){
      t.box(0,H-.729,.141,t.L+.14,.696,.28,off)
      t.box(0,H-.893,.173,t.L+.26,.149,.32,bronze)
      t.box(0,H+.005,.169,t.L+.216,.102,.324,bronze)
    }
    f.box(0,2.954,1.259,f.L,.993,2.596,0xe9d5b8)
    f.box(0,3.717,1.259,f.L,.237,2.687,off)
    for(const x of [-19.61,-13.35,-7.21,7.21,13.35,19.61]){
      column(f,x,-.19,2.361,.052,3.218,off,'plain',7)
      f.box(x,2.955,2.019,.239,.096,.322,0xfff3d3)
    }
    f.box(0,2.907,1.104,9.745,4.116,2.117,off)
    f.box(0,6.962,1.105,9.762,.104,2.136,bronze)
    f.box(0,2.905,2.571,6.906,4.128,2.301,off)
    f.box(0,6.969,2.553,6.91,.115,2.361,bronze)
    for(const s of [-1,1]){
      function corner(i,h,r){
        const a=i*Math.PI/18
        return f.P(s*(3.454+1.426*r*Math.sin(a)),h,2.168+1.557*r*Math.cos(a))
      }
      for(let j=0;j<9;j++){
        const a=corner(j,2.907,1),b=corner(j+1,2.907,1),c=corner(j+1,6.978,1),d=corner(j,6.978,1)
        quad(a,b,c,d,off,'plain',.92)
        quad(d,c,corner(j+1,7.074,1),corner(j,7.074,1),bronze)
        quad(a,b,corner(j,2.907,0),null,0xbeb3a4)
        quad(d,c,corner(j,6.978,0),null,0xe5e4dd)
      }
      // The tile rings of these two piers are horizontal courses of red-brown tile.
      for(let h=0;h<4;h++)column(f,s*3.237,h*.797-.131,2.276,.815,.796,white,'tile',low?9:16)
      column(f,s*3.237,-.064,2.276,.832,.164,0xc7b498)
    }
    f.face(-.05,4.078,3.744,6.473,1.686,white,print('LAKELAND',off,0x282521),1)
    f.box(0,-.26,1.094,4.978,3.154,2.023,bronze)
    const entry=at(f,0,0,2.11)
    for(let i=-2;i<=2;i++){
      const x=i*.965
      entry.face(x,-.166,.049,.937,3.052,0x87888a,'glazing0')
      entry.box(x-.473,-.201,.078,.055,3.076,.083,bronze)
      entry.box(x,2.167,.087,.928,.089,.079,bronze)
      entry.box(x,.283,.072,.929,.066,.099,bronze)
      if(i)entry.box(x-Math.sign(i)*.324,.913,.139,.032,.422,.053,steel)
    }
    entry.face(0,.96,.093,.659,1.188,0x2181a8)
    entry.face(0,1.188,.117,.621,.205,white,print('WELCOME',0x2181a8,white))
    for(const x of [-1.624,1.624])f.box(x,2.882,3.079,.436,.048,.294,0xc4c0af)
    const bench=at(f,5.911,0,1.096)
    for(const x of [-.635,.635]){
      bench.box(x,-.19,0,.059,.671,.489,iron)
      bench.box(x,.414,0,.052,.228,.399,iron)
    }
    for(let i=0;i<4;i++){
      bench.box(0,.436,.117*i-.125,1.423,.051,.103,0x9b673d)
      bench.box(0,.549+.081*i,-.187,1.428,.07,.049,0x99623d)
    }
    lot(34.59,4048.7,97.93,4109.15,0xc4c2be)
    lot(91.55,4062.37,97.98,4087.64,0xccc7b7,.073)
    lines(40.81,4059.37,15,3.127,5.357)
    lines(42.76,4093.45,13,3.113,5.238)
    for(let i=0;i<13;i++)lot(79.75+i*.809,4070.5,79.971+i*.809,4079.211,0xf7d355,.102)
    const atm=frame(-2.2,4046.21,ground(-2.2,4046.21),0,-1)
    occupy(-2.2,4046.21,0,.818,1.14)
    atm.box(0,.012,0,2.27,2.7,1.632,0xc5c4bc)
    atm.box(0,2.682,0,2.448,.402,2.527,0x245485)
    atm.sign(0,2.308,1.352,1.942,.683,'CEFCU',0x245485,white)
    atm.box(0,.42,.902,.963,1.628,.252,0x283844)
    atm.face(0,1.192,1.042,.649,.506,sky,'glazing1')
    atm.face(0,.838,1.048,.68,.243,0xb7b8be,'louver')
    lot(-5.31,4041.03,3.97,4051.04,0xbdb9ab)
    flush('Buckeye • Lakeland Community Church and the parking lot ATM')
  }
  // The Loft of Canton • four radiating one-storey wings.
  {
    const {edges:e}=property(2478,'sand')
    const clay=0x835646,brown=0x563a2c,dark=0x37261f
    for(const [i,L] of [[2,42.6],[9,41.54],[16,32.47],[27,30.17],[22,28.4]]){
      cap(e[i],0,3.284,.59,e[i].L+1.062,L,i===22?2.29:2.441,clay,Math.min(6.24,e[i].L*.43))
    }
    for(const [i,k] of [[0,7],[3,7],[8,7],[13,5],[15,5],[17,5],[21,2],[22,5],[23,3],[26,5],[28,4]]){
      const f=e[i]
      f.box(0,2.959,.31,f.L,.219,.781,brown)
      for(let j=0;j<k;j++){
        const x=f.L*((.5+j)/k-.5)
        f.face(x,.644,.077,1.84,1.582,dark)
        for(const s of [-.417,.417])f.face(x+s,.73,.095,.783,1.416,0xd1ccc6,'glazing1')
        f.box(x,.575,.129,1.982,.132,.244,0xcfb9a0)
        f.box(x,2.131,.148,1.843,.137,.221,cream)
      }
    }
    const f=e[5]
    f.box(0,.019,2.67,10.557,.151,5.41,0xcdbca9)
    cap(f,0,2.978,5.673,11.53,10.243,2.948,clay,0,true)
    // Leave the canopy gable open underneath a pair of dark beams.
    f.box(0,2.655,4.261,9.851,.241,.287,dark)
    for(const s of [-1,1]){
      for(let w of [1.08,4.41]){
        let x=s*(w>3?3.19:4.54)
        f.box(x,.085,w,.658,3.063,.673,white,'brick')
        f.box(x,.123,w,.702,.181,.718,0x8c7560)
        f.box(x,3.081,w,.706,.114,.704,brown)
      }
      trimEdge(f,[0,5.836,5.708],[s*5.765,2.904,5.708],.198,dark,.171)
      f.box(s*1.422,2.793,4.261,.106,2.099,.122,dark)
      f.box(s*3.133,2.798,4.261,.108,1.211,.142,dark)
    }
    f.pane(.47,7.136,7,4,2.746,.179,dark)
    f.box(.475,2.749,.16,7.27,.204,.204,dark)
    for(let i=0;i<4;i++){
      const u=-3.77+.759*i
      f.box(u,.577,1.913,.631,.123,.597,0x98816a)
      f.box(u,.655,1.729,.62,.591,.127,0xa89883)
      for(let t of [-.252,.252])f.box(u+t,.132,1.921,.041,.617,.511,iron)
    }
    lot(54.741,4165.06,68.41,4249.14,0x999995)
    lot(68.41,4205.62,88.24,4212.88,0xc8b6a8)
    lines(55.26,4166.35,26,2.988,5.418,true,white)
    const plinth=frame(46.55,4232.277,ground(46.55,4232.277),0,-1)
    plinth.box(0,-.133,0,4.047,.783,.831,white,'sand')
    plinth.box(0,.591,0,4.223,.143,.914,brown)
    plinth.sign(0,.718,.369,3.854,1.143,'The Loft',cream,0x315358,'bold','Georgia')
    flush('2081 • The Loft of Canton')
  }

  // Farm King. The west entrance projects 4.3 m into the main forecourt.
  // White field with red wraparound moulding, four red columns, black vestibule.
  {
    const {edges:e,H}=property(5340,'block',0xe2e2e3),f=e[7]
    const crimson=0xc32830,hot=0xe13b42,lightgray=0xe7e7e5,spec=['FARM KING',lightgray,crimson]
    for(const i of [0,3,4,5,9]){
      const v=e[i]
      v.box(0,3.388,.119,v.L,.167,.214,0x999a9a)
      v.box(0,3.554,.078,v.L,.119,.113,lightgray)
      for(let j=1;j<v.L/5.918;j++)v.face(j*5.918-v.L/2,-1.09,.059,.034,H+1.056,0xaca9a4)
    }
    f.box(0,3.104,1.67,18.478,3.92,3.613,crimson)
    f.box(0,3.312,3.443,17.955,3.474,.111,lightgray)
    f.box(0,3.038,1.687,18.451,.105,3.601,hot)
    f.box(0,6.963,1.678,18.539,.153,3.688,hot)
    f.sign(0,3.341,3.589,17.873,3.378,...spec)
    f.box(0,2.968,1.659,17.682,.084,3.328,0xd1cfc0)
    for(let s of [-1,1]){
      for(let u of [4.463,7.681])column(f,u*s,-.782,3.245,.096,3.892,crimson,'plain',8)
      f.box(s*9.244,3.367,1.703,.064,3.237,2.989,lightgray)
      f.box(s*4.654,-.466,1.762,.624,1.081,.602,0x887f70)
      f.box(s*4.654,.613,1.762,.687,.098,.653,iron)
      f.face(s*4.654,.452,2.072,.502,.113,black)
      f.box(s*6.16,-.575,1.391,.061,1.348,.062,iron)
      f.sign(s*6.16,.082,1.453,.732,.583,'OPEN',white,blue)
    }
    f.box(0,-.647,.712,8.294,3.61,1.452,iron)
    for(let j=0;j<8;j++){
      const u=-3.535+j*1.011
      f.face(u,-.48,1.464,.931,2.404,0xc0c3ca,'glazing0')
      f.face(u,2.025,1.467,.93,.788,sky,'glazing1')
      f.box(u,.47,1.512,.999,.095,.093,iron)
      if(j===3||j===4)f.box(u+Math.sign(u)*.306,.283,1.558,.039,.533,.042,alum)
    }
    for(const x of [-17.113,-11.641,-6.169])ramp(e[4],x,4.41)
    e[4].sign(-11.623,4.414,.248,12.02,1.184,'TIRE SERVICE',white,crimson)
    for(let i=0;i<4;i++){
      const x=-27.443+5.311*i
      ramp(e[3],x,4.133)
      e[3].box(x,-1.128,.644,4.324,.777,1.398,0x676662)
    }
    for(let i=0;i<4;i++){
      const u=-14.196+7.733*i,a=e[5]
      a.box(u,-.548,1.911,5.427,.885,2.194,0xb2a28a,'sheet')
      for(let j=0;j<3;j++)a.box(u,.198+j*.266,1.924,5.336,.178,2.105,[0x9d5c36,0x938673,0x786951][j])
    }
    // Yellow-striped loading zone directly off the entrance.
    lot(91.24,4289.48,155.332,4390.54,0xb8b5ab)
    lot(155.335,4289.44,229.26,4296.02,0xb4b0a2)
    lot(155.343,4350.978,159.48,4390.46,0xb9b6ae)
    lot(155.337,4296.44,159.564,4332.66,0xc0bfb7)
    lot(79.26,4294.76,91.19,4303.27,0xbab8ac)
    for(let i=0;i<11;i++)lot(136.473+i*1.228,4337.413,136.64+i*1.228,4346.094,0xf8c84e,.11)
    for(let x of [91.89,107.55,113.399])for(let z of [4302.61,4349.73])lines(x,z,11,3.183,5.81,true,0xecc960)
    for(const z of [4310.42,4371.84])light(111.86,z,9.372)
    pole(74.68,4322.158,5.174,7.471,1.947,crimson,...spec)
    flush('2091 • Farm King',low?325:487)
    vehicles(110.38,4351.21,3,-1.54,0,3.17,4)
    vehicles(94.941,4318.34,3,-1.57,0,3.17,1)
    flush('2091 • customer parking',low?128:206)
  }

  // Davis Ford. Long east-west showroom and service bar just north of Alder.
  {
    const {edges:e}=property(865,'sheet',0xd6dadb)
    const f=e[4],a=e[3],navy=0x0c4778
    f.pane(0,15.02,9,5,3.228,.119,steel,1)
    f.box(0,3.36,.456,16.37,2.003,1.013,0xd6d8da)
    f.box(0,3.254,.592,16.497,.233,1.163,navy)
    f.sign(-3.212,3.675,1.076,8.185,1.37,'DAVIS',0xd6d8da,0x1a456d)
    f.sign(4.44,3.407,1.123,6.21,1.861,'Ford',0xd6d8da,white)
    f.box(1.744,2.957,1.674,4.264,.277,3.244,navy)
    for(const x of [-.186,3.672])f.box(x,-.413,3.117,.133,3.419,.156,navy)
    a.pane(28.91,22.707,13,8,3.23,.12,steel,1)
    a.box(29.008,3.252,.427,24.571,.207,1.044,navy)
    a.sign(29.018,3.548,.274,14.591,1.279,'DAVIS FORD',white,navy)
    for(let i=0;i<8;i++)ramp(a,-35.833+i*6.497,4.772,true)
    for(let j of [-27.585,-7.266,13.137])ramp(e[5],j,4.64)
    a.sign(-13.797,4.12,.198,7.738,.906,'SERVICE',navy,white)
    lot(150.028,4531.844,162.92,4608.03,0xb6b6b1)
    lot(162.93,4563.51,243.853,4596.28,0xbab9b4)
    lot(162.93,4531.85,237.413,4547.127,0xbdbdb6)
    lines(153.97,4541.859,21,2.95,5.869,true)
    lines(168.193,4564.647,13,2.816,5.859)
    pole(147.629,4554.865,4.814,5.046,1.794,steel,'Ford',0xd6d8da,white)
    flush('2111 • Davis Ford')
    vehicles(156.121,4543.336,3,1.57,0,2.936,2)
    vehicles(156.15,4566.989,12,1.57,0,2.944,0)
    vehicles(169.554,4567.77,9,3.145,2.817,0,6)
    flush('2111 • truck and car rows',low?157:240)
  }
  commit()
  function update(x,z){
    for(const [mesh,a,b,r2] of clusters){
      const show=(x-a)**2+(z-b)**2<r2
      if(mesh.isEnabled()!==show)mesh.setEnabled(show)
    }
  }
  return update
}
