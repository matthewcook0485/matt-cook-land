// Local details of Jones Park. Coordinates in metres east and north.
const B=BABYLON, {cos,sin,PI}=Math
export function parkDetails(scene,ground,low){
 const MB=B.MeshBuilder,pieces=[],dark='#182120',metal='#253330',brass='#bd9657',gold='#e7c47e',stone='#d5cfc1'
 const compact=low&&!!(scene.metadata?.fast||scene.metadata?.software)
 const ironwork=new B.StandardMaterial('Wrought iron and enamel',scene)
 ironwork.specularColor=new B.Color3(.18,.16,.13)
 // Frustum and distance tests belong to each landmark. A shared material
 // preserves the color and shadow response of the original single assembly.
 function finish(name,limit=280){
   const mesh=B.Mesh.MergeMeshes(pieces.splice(0),true,true)
   mesh.name='Jones Park | '+name
   mesh.isPickable=false;mesh.material=ironwork;mesh.layerMask=1
   if(limit){mesh.metadata={caster:true};mesh.addLODLevel(limit,null)}
   mesh.receiveShadows=true;mesh.freezeWorldMatrix()
   return mesh
 }
 const panels=new Map()
 function place(o,x,y,z,c){
   o.position.set(x,y,z);o.isPickable=false
   if(c){
     const col=B.Color3.FromHexString(c),t=[]
     for(let i=0;i<o.getTotalVertices();i++)t.push(col.r,col.g,col.b,1)
     o.setVerticesData('color',t);pieces.push(o)
   }
   return o
 }
 function round(x,y,z,rb,rt,h,c,n=32){return place(MB.CreateCylinder('Casting',{diameterBottom:rb*2,diameterTop:rt*2,height:h,tessellation:n},scene),x,y,z,c)}
 function box(x,y,z,width,height,depth,c,rot=0){
   const m=place(MB.CreateBox('Base',{width,height,depth},scene),x,y,z,c)
   m.rotation.y=rot;return m
 }
 const tx=(name,w,h,cuts=false)=>{
   const m=new B.StandardMaterial(name,scene)
   const texture=m.diffuseTexture=new B.DynamicTexture(name,{width:w,height:h},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
   texture.anisotropicFilteringLevel=4
   if(cuts){texture.hasAlpha=true;m.useAlphaFromDiffuseTexture=true;m.alphaCutOff=.48;m.transparencyMode=B.Material.MATERIAL_ALPHATEST}
   m.emissiveColor=new B.Color3(.065,.066,.06);m.specularColor=new B.Color3(.08,.08,.08)
   return [m,texture,texture.getContext()]
 }
 function panel(x,y,z,w,h,a,mat){
   const q=place(MB.CreatePlane('Lettering',{width:w,height:h},scene),x,y,z)
   q.rotation.y=a;q.material=mat
   if(!panels.has(mat))panels.set(mat,[])
   panels.get(mat).push(q)
   return q
 }
 const clockTime=parkClock(scene,ground,low,tx)
 // Scrollwork, shaped sign and planter near the SE approach.
 const [sign,board,cx]=tx('Jones Park enamel',1536,640,true)
 const green='#67959a',cream='#e9dfcb',rim='#312124'
 const ink='#171916',wine='#52212c'
 function fillSign(c){cx.fillStyle=c;cx.fill();cx.lineWidth=9;cx.strokeStyle=rim;cx.stroke()}
 const ellipse=(x,y,u,v,c)=>{cx.beginPath();cx.ellipse(x,y,u,v,0,0,2*PI);fillSign(c)}
 ellipse(768,320,759,296,wine)
 cx.fillStyle=wine;cx.fillRect(158,11,1220,618);cx.lineWidth=9;cx.strokeStyle=rim;cx.strokeRect(158,11,1220,618)
 cx.fillStyle=green;cx.fillRect(204,54,1128,532);cx.strokeRect(204,54,1128,532)
 cx.beginPath();cx.moveTo(189,180);cx.lineTo(1347,180);cx.bezierCurveTo(1423,180,1423,460,1347,460);cx.lineTo(189,460);cx.bezierCurveTo(113,460,113,180,189,180);cx.closePath();fillSign(cream)
 cx.textAlign='center';cx.fillStyle=ink;cx.font='bold 88px Georgia,serif'
 cx.fillText('Established 1830',768,151,1060)
 cx.font='900 170px Georgia,serif';cx.fillText('JONES PARK',768,376,1193)
 cx.lineWidth=3;cx.strokeStyle='#858379';cx.strokeText('JONES PARK',765,372,1193)
 cx.font='bold 77px Georgia,serif';cx.fillText('CITY OF CANTON',768,549,1045)
 for(let i of [-1,1]){
   cx.save();cx.translate(768+i*642,320);cx.scale(i,1);cx.strokeStyle=cream;cx.lineWidth=4;cx.fillStyle=cream
   cx.beginPath();cx.moveTo(-3,-180);cx.bezierCurveTo(66,-144,69,139,-3,180);cx.stroke()
   for(let j=-4;j<=4;j++){
      const x=52-2.9*j*j,y=j*36
      cx.beginPath();cx.arc(x+8,y,9,-1,4);cx.stroke()
      cx.save();cx.translate(x-16,y);cx.rotate(j*.25);cx.beginPath();cx.ellipse(0,0,5,13,-.44,0,2*PI);cx.fill();cx.restore()
   }
   cx.restore()
 }
 board.update()
 const x=8.4,z=-37.45,y=ground(x,z),a=0
 for(const i of [-1,1]){
   panel(x,y+1.188,z-.047*i,2.17,.904,i===1?0:PI,sign)
   const u=x+i*1.145
   box(u,y+.993,z,.059,2.017,.059,ink)
   box(u,y+1.977,z,.104,.058,.104,ink)
   round(u,y+2.056,z,.073,.009,.16,ink,8)
 }
 // The two wrought iron rails use mirrored scrolls on transparent glass.
 const [scroll,iron,drawing]=tx('Scalloped wrought iron',1536,160,true)
 drawing.strokeStyle=ink;drawing.lineWidth=14;drawing.lineCap='round'
 for(let j=0;j<12;j++){
   let x=64+128*j
   drawing.beginPath();drawing.moveTo(x-64,134);drawing.bezierCurveTo(x-49,16,x+67,11,x+50,83)
   drawing.bezierCurveTo(x+38,133,x-13,115,x+7,88);drawing.stroke()
 }
 iron.update();scroll.backFaceCulling=false
 for(const h of [.602,1.784]){
   panel(x,y+h,z,2.26,.217,0,scroll)
   for(const d of [-.108,.108])box(x,y+h+d,z,2.27,.042,.052,ink)
 }
 finish('enamel sign frame')
 const mx=1.62,mz=-30.65
 monument(scene,ground,low,tx)
 const flagZ=-15.37,Fy=ground(mx,flagZ)
 round(mx,Fy+6.26,flagZ,.071,.037,12.51,'#acaea7')
 round(mx,Fy+.097,flagZ,.151,.148,.19,metal)
 const staff=finish('flagstaff')
 if(compact){
   round(mx,Fy+6.26,flagZ,.071,.037,12.51,'#acaea7',10)
   round(mx,Fy+.097,flagZ,.151,.148,.19,metal,12)
   staff.addLODLevel(5.48,finish('flagstaff silhouette',0))
 }
 const [cloth,stars,s]=tx('Stars and Stripes',512,270)
 for(let i=0;i<13;i++){s.fillStyle=i%2?'#fff8eb':'#bc353a';s.fillRect(0,270/13*i,512,22)}
 s.fillStyle='#233761';s.fillRect(0,0,204,146);s.font='13px serif';s.fillStyle='white'
 for(let i=0;i<9;i++)for(let j=0;j<6-i%2;j++)s.fillText('★',10+33*j+i%2*16,17+15*i)
 stars.update();cloth.backFaceCulling=false
 const flag=MB.CreateGround('Canton flagpole',{width:2.45,height:1.28,subdivisionsX:16,subdivisionsY:3,updatable:true},scene)
 flag.rotation.x=-PI/2;flag.position.set(mx+1.225,Fy+11.78,flagZ);flag.material=cloth
 flag.addLODLevel(230,null)
 const fp=flag.getVerticesData('position')
 // Merge each sign by
 // material within each object, keeping the animated flag independent.
 for(const [mat,group] of panels){
   const q=group.length===1?group[0]:B.Mesh.MergeMeshes(group,true,true)
   q.name='Jones Park | '+mat.name+' details'
   q.material=mat;q.layerMask=1;q.isPickable=false;q.addLODLevel(130,null)
   q.freezeWorldMatrix()
 }
 panels.clear()
 let prev=-100
 return {blocked:(x,z,r)=>Math.abs(x-mx)<1.23+r&&Math.abs(z-mz)<r+.83||Math.abs(x-8.4)<r+1.18&&Math.abs(z+37.45)<r+.1,update(t){
   if(t-prev<.04||Math.abs(scene.activeCamera.position.x)>180)return
   prev=t;clockTime()
   for(let i=0;i<fp.length;i+=3){
     const k=(fp[i]+1.225)/2.45
     fp[i+1]=k*(.178*sin(k*11-4.7*t)+.077*cos(k*19-6.3*t+fp[i+2]*.93))
   }
   flag.updateVerticesData('position',fp,false,false)
 }}
}

// A 1922 Pompeo Coppini memorial. The honour roll faces Elm, the relief
// faces into the park. Paint original figurative forms in local tablet
// coordinates, then project them onto a shallow, contoured bronze casting.
function monument(scene,ground,low,tx){
  const size=1024
  const [mat,sheet,g]=tx('Jones Park | granite, eagle and bronze',size,size)
  mat.emissiveColor=new B.Color3(.018,.018,.019)
  mat.specularColor=new B.Color3(.145,.144,.139);mat.specularPower=39
  g.scale(size/1024,size/1024)
  let state=1922
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  function grad(a,b,x,y,...colors){
    const f=g.createLinearGradient(a,b,x,y)
    colors.forEach((t,i)=>f.addColorStop(i/(colors.length-1),t))
    return f
  }
  function paint(fill,stroke,width=1){
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function oval(x,y,w,h,a,...colors){
    g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);paint(...colors)
  }
  // Path segments describe the modeled cast relief. The forms are redrawn
  // once with canvas commands so this also works on the offline QA renderer.
  function art(path,...colors){
    g.beginPath()
    const words=path.trim().split(/\s+/)
    for(let i=0;i<words.length;){
      const c=words[i++],a=()=>Number(words[i++])
      if(c==='M')g.moveTo(a(),a())
      if(c==='L')g.lineTo(a(),a())
      if(c==='C')g.bezierCurveTo(a(),a(),a(),a(),a(),a())
      if(c==='Q')g.quadraticCurveTo(a(),a(),a(),a())
      if(c==='Z')g.closePath()
    }
    paint(...colors)
  }
  const gloss=(x,y,u,v)=>grad(x,y,u,v,'#1e2627','#4a4d45','#918675','#4d524f','#202a29','#192324')
  const edge='#121918',shine='#a59a84',oxide='#43504b'
  const granite=[741,12,1014,260],white=0xffffff
  const speckle=(x,y,w,h,n,c,d,s=1)=>{
    for(let i=0;i<n;i++){
      const r=rand()*1.9*s
      rect(x+rand()*w,y+rand()*h,r,r*.754,i%2?c:d)
    }
  }
  rect(0,0,1024,1024,'#c7c5bc')
  rect(733,0,291,273,'#c7c7c4')
  speckle(735,0,286,272,6834,'#35302c5b','#f3eee3ba')
  rect(975,973,49,51,'#ffffff')
  // The south bronze. Preserve two columns of 55 individual relief rows,
  // without guessing names that cannot be read in the photographs.
  rect(1,1,351,729,grad(0,0,297,689,'#111c20','#2c3434','#263536','#161f20'))
  g.textBaseline='middle';g.textAlign='center'
  function lettering(s,x,y,w,px){
    g.font=px+'px Georgia,serif';g.fillStyle='#101719';g.fillText(s,x+.8,y+1,w)
    g.fillStyle='#beaf8c';g.fillText(s,x,y,w)
  }
  for(const [i,t] of ['IN HONOR OF','THE SONS OF FULTON COUNTY','WHO GAVE THEIR LIVES','IN THE WORLD WAR','1914 – 1919'].entries())
    lettering(t,177,43+i*23,283,i===4?21:18)
  for(let j=0;j<55;j++)for(const x of [26,186]){
    const n=35+rand()*50
    for(let k=0;k<n;k+=1.9){
      if(k%17>14)continue
      rect(x+k,153+9.28*j,.82,2.5+rand()*2.5,'#9c9278')
      if(rand()<.7)rect(x+k,153+9.28*j,1.61,.65,'#cfbc92')
    }
  }
  lettering('ERECTED BY',177,678,178,10)
  lettering('MR. AND MRS. U. S. GRANT ORENDORFF',177,691,307,11.2)
  lettering('1922',177,705,90,11.3)
  for(const x of [12,339])for(const y of [78,302,544,706]){
    oval(x,y,4,4,0,edge);oval(x-.75,y-.9,3.1,3.2,0,'#877963')
  }
  speckle(6,18,336,697,1156,'#04080932','#ddd3b20f')
  // Side inscription and smaller tablet set at an angle below the north face.
  rect(739,281,280,97,'#c4c5c4')
  speckle(743,284,269,90,1000,'#67645c37','#f0eee97a')
  g.font='35px Georgia,serif';g.fillStyle='#efebe0';g.fillText('PRO PATRIA',881,332,219)
  g.fillStyle='#414343';g.fillText('PRO PATRIA',879,330,219)
  rect(741,411,276,162,'#b5b4a9')
  for(const [y,h] of [[429,28],[469,78]]){
    rect(752,y,254,h,'#49483f')
    rect(757,y+4,243,h-8,'#353932')
    for(let j=y+8;j<y+h-5;j+=6)for(let k=0;k<40;k++)if(rand()>.23)rect(763+5.74*k,j,4,1.5,'#b2a886')
  }
  // North panel. America offers a wreath above a kneeling civilian's shield.
  g.save();g.translate(363,15);g.scale(1.024,1.037)
  rect(-4,-12,354,698,grad(15,6,303,682,'#0d1415','#354341','#182122','#43504e'))
  art('M 4 677 L 11 49 Q 28 -9 170 -3 Q 328 3 333 49 L 340 678',null,'#111818',10)
  const robe=grad(77,0,247,0,'#192221','#333b39','#777161','#403f36','#45473d','#172323')
  art('M 68 595 C 51 533 79 312 94 259 C 72 240 32 218 63 175 Q 81 110 140 114 L 161 93 L 198 99 L 228 139 L 285 387 Q 290 520 238 614 Z',robe,edge,4)
  for(let i=0;i<8;i++){
    const x=104+i*17,k=i*9
    art('M '+(x+26)+' 175 Q '+(x+16)+' 263 '+(x-13)+' 392 Q '+(x-27)+' '+(406+k)+' '+(x-19)+' 583',null,i%2?'#282f2a':'#635f51',4)
  }
  art('M 133 112 Q 139 95 132 84 Q 111 55 140 41 Q 153 18 183 28 Q 222 28 214 56 Q 231 83 197 103 L 198 128 Z',gloss(133,31,201,79),edge,3)
  for(let i=0;i<10;i++){
    const a=i*.357
    oval(175-38*cos(a),77-41*sin(a),9,13,a-.4,gloss(163-38*cos(a),61-41*sin(a),180-38*cos(a),74-41*sin(a)),edge,.85)
  }
  art('M 150 55 Q 157 44 178 51 L 196 72 L 189 94 Q 182 107 171 113 Q 160 118 153 109 L 147 96 L 144 72 Z',gloss(127,58,198,85),edge,1.2)
  art('M 148 74 Q 154 68 163 73 M 168 73 Q 177 67 184 73 M 164 75 L 158 89 L 166 90 M 156 97 Q 160 94 171 97',null,'#1c2120',2.2)
  art('M 140 110 L 178 146 L 202 105 L 236 131 Q 164 188 90 164 Q 131 132 140 110 Z',gloss(143,92,158,183),edge,3)
  art('M 103 146 Q 168 165 201 145 M 134 127 L 158 141 M 184 120 L 199 102',null,'#898174',2.2)
  art('M 115 176 C 119 207 85 231 80 253 L 65 276 L 68 290 Q 90 285 93 266 C 113 246 139 216 141 176 Z',gloss(85,213,125,237),edge,2.8)
  // Elliptical shield behind the raised arm, with bevel and reflected edge.
  oval(236,266,67,151,.522,gloss(147,180,301,246),edge,4.2)
  oval(235,265,59,140,.522,grad(212,155,267,363,'#2a2f2e','#54554e','#777264','#2e3633'),'#252725',3)
  art('M 150 319 Q 185 283 216 272 L 247 241 Q 254 230 264 198 L 269 179 L 282 165 Q 295 162 299 179 L 285 201 L 266 251 L 237 285 L 197 327 L 191 361 L 162 378 Z',gloss(196,235,240,288),edge,3)
  for(let i=0;i<4;i++)oval(274+i*6,176+i*4,5.1,10,.6,gloss(267+i*6,166+i*4,281+i*6,181+i*4),edge,1.2)
  art('M 196 319 Q 220 287 233 280 M 243 249 Q 252 254 264 259 M 251 234 L 270 243',null,'#393931',3)
  // A knee, foot and folded drapery project against the base of the casting.
  art('M 153 501 L 215 432 Q 244 404 261 429 Q 278 450 246 504 L 237 576 L 186 563 Z',gloss(190,443,249,519),edge,4)
  art('M 201 507 L 239 456 L 233 501 L 227 557 Z',gloss(212,467,256,475),edge,2.4)
  art('M 135 300 L 158 315 L 186 306 Q 205 357 190 390 Q 192 419 166 466 L 169 509 Q 116 544 91 509 Q 112 477 103 448 Q 81 414 94 354 L 142 328 Z',gloss(73,346,212,402),edge,3)
  art('M 114 361 Q 166 331 190 372 Q 206 408 169 408 Q 155 418 119 404 Z',gloss(147,337,163,410),edge,1.7)
  for(let i=0;i<3;i++){
    g.save();g.translate(0,i*19)
    art('M 120 412 Q 153 429 182 409 L 175 423 Q 154 445 116 428 Z',gloss(146,404,147,438),edge,2)
    g.restore()
  }
  art('M 120 316 Q 104 314 83 308 L 70 290 Q 72 271 107 273 Q 124 268 133 278 L 150 276 L 149 283 L 159 291 Q 154 299 147 308 L 163 333 L 138 341 Z',gloss(86,255,117,335),edge,2)
  art('M 120 277 L 121 288 L 137 284 M 145 281 L 151 290 M 114 299 Q 102 289 104 302 Q 110 314 117 307 M 138 310 L 150 329',null,'#312f29',2.7)
  for(let i=0;i<14;i++){
    const a=i*.239
    const x=103+32*cos(a),y=291-22*sin(a)
    oval(x,y,5,10,.41+i*.56,gloss(x-7,y-5,x+1,y+8),'#252d28',1.1)
  }
  art('M 111 377 Q 125 408 104 441 Q 96 460 90 478 Q 74 517 79 562 L 91 579 L 76 598 L 58 592 Q 51 532 64 465 L 77 419 Q 71 375 94 362 Z',gloss(54,435,117,451),edge,3)
  oval(99,395,24,39,.308,gloss(72,388,126,405),edge,1.6)
  art('M 97 491 Q 125 517 161 489 L 216 527 L 246 573 Q 170 561 85 539 Z',gloss(137,481,128,554),edge,4)
  art('M 96 522 C 113 543 187 523 245 561 Q 268 571 255 589 Q 247 610 213 603 L 111 598 L 77 602 Q 102 580 91 549 Z',gloss(195,517,182,605),edge,3)
  art('M 99 562 Q 136 596 232 593 Q 259 598 240 615 Q 227 627 129 609 L 75 616 L 91 591 Q 98 573 99 562 Z',gloss(156,573,153,625),edge,3)
  art('M 69 579 L 68 592 M 74 578 L 74 595 M 79 576 L 81 592 M 120 531 Q 166 552 188 551',null,'#908575',1.8)
  art('M 236 531 Q 303 527 301 580 L 256 590 Z',gloss(274,512,294,589),edge,3)
  art('M 63 634 L 107 631 L 113 622 L 115 632 L 266 640 L 111 642 L 107 650 L 104 641 L 66 645 Z',gloss(82,624,82,650),edge,1)
  speckle(8,30,323,623,2355,'#122a2a30','#cee4b417',1.25)
  g.restore()
  // The eagle looks into the park. Its raised wings continue around to the
  // back of the cap. The reverse has the folded ends of the carved feathers.
  const stone=(x,y,u,v)=>grad(x,y,u,v,'#77776e','#d5d2c5','#989b92','#5c6059')
  for(const reverse of [false,true]){
    g.save();g.translate(reverse?747:252,739)
    rect(-247,0,494,221,'#bbbcb8')
    for(const k of [-1,1]){
      g.save();g.scale(k,1)
      const dx=reverse?9:22
      g.translate(dx,0);g.scale(reverse?.99:.954,1)
      art('M 0 85 Q 12 71 24 40 Q 39 14 64 38 Q 151 139 236 152 L 216 167 Q 102 151 62 113 L 8 108 Z',stone(126,54,106,139),'#666c66',2)
      for(let i=0;i<7;i++){
        const f=i*8.4
        g.save();g.translate(-i*1.5,f*.71);g.scale(1-i*.068,1-i*.065)
        art('M 35 39 Q 110 107 221 151 Q 197 174 36 68 Z',stone(100,72,95,105),'#74766f',1.6)
        g.restore()
      }
      if(!reverse){
        for(let j=0;j<3;j++)for(let i=0;i<5;i++){
          const x=i*15+j*3,y=60+j*15+i*5
          oval(x,y,12,9,.52,stone(x,y-15,x+2,y+13),'#656863',1.4)
        }
      }
      g.restore()
    }
    if(!reverse){
      art('M -22 108 L -35 76 Q -7 54 -15 19 L -8 9 Q 19 4 19 13 L 31 19 L 34 27 Q 20 22 11 25 Q 6 52 35 79 L 24 102 Z',stone(-24,43,29,42),'#676d64',2.1)
      oval(9,16,3,2,0,'#505248')
      for(let i=-2;i<=2;i++)art('M '+(i*4)+' 32 L '+(i*7)+' 64 L '+(i*11)+' 79',null,'#797b71',2)
      for(const k of [-1,1]){
        g.save();g.scale(k,1)
        for(let i=0;i<3;i++)oval(12+i*7,103,4,9,.17,stone(i*7+8,96,i*7+19,111),'#616659',1)
        art('M 15 115 Q 47 137 95 139 Q 75 153 31 131 L 59 151 Q 41 164 17 136 Z',stone(55,131,48,159),'#74756b',1.5)
        g.restore()
      }
      art('M -31 121 L 0 115 L 31 121 L 29 165 L 0 181 L -29 165 Z',stone(-42,130,35,139),'#626960',2.6)
      for(let i=-3;i<=3;i++)rect(i*8,136,2,38-4*Math.abs(i),'#656962')
      for(let i=-4;i<=4;i++)oval(i*6,126,1.8,2,0,'#e2dfd0')
      for(let j=0;j<11;j++)oval(-24-j*5,107+j*3.6,8,4,j%2?.6:-.34,'#848679','#535950',1)
    }else{
      art('M -63 69 Q -42 51 -43 36 Q -7 28 43 36 Q 42 51 63 69 L 22 121 L -8 129 L -55 113 Z',stone(-65,93,-65,146),'#7b7e79',1.8)
      for(let j=-3;j<=3;j++)oval(j*10,90,5,41,-j*.084,stone(j*10,53,j*10,127),'#8b8a7e',1)
    }
    speckle(-237,26,467,171,1347,'#3939343a','#fffcf222',1.1)
    g.restore()
  }
  sheet.update(true)
  const Y=ground(1.62,-30.65)+.041
  function model(level){
    const near=level===0,far=level===2
    const {face,axis,block,finish}=casting(scene,['granite cenotaph','memorial panels','memorial silhouette'][level],mat,1.62,Y,-30.65)
    const gray=0xc4c6c9,shadow=0x85847d,light=0xf1f1f0
    block(1.205,.79,-.038,.245,white,granite)
    if(far){
      // Explicit distant geometry keeps both inscriptions and profile visible.
      block(.678,.418,1.016,2.512,white,granite)
      for(let j=0;j<4;j++){
        const p=axis(j),a=j%2?.483:.946,b=j%2?.418:.678
        face([p(-a,.245,j%2?.946:.483),p(a,.245,j%2?.946:.483),
          p(b,1.02,j%2?.678:.418),p(-b,1.02,j%2?.678:.418)],white,granite)
        if(j%2){
          face([p(-.418,2.452,.678),p(.418,2.452,.678),p(.427,2.675,.79),p(-.427,2.675,.79)],white,granite)
          face([p(-.427,2.675,.79),p(.427,2.675,.79),p(.427,3.136,.13),p(-.427,3.136,.13)],white,granite)
          continue
        }
        face([p(-.337,1.02,.421),p(.337,1.02,.421),p(.337,2.526,.421),p(-.337,2.526,.421)],white,j?[365,17,709,708]:[6,8,344,714])
        const bottom=j?252:747
        for(const k of [-1,1]){
          const p0=[p(0,2.51,.417),p(.678*k,2.452,.418),p(.79*k,2.675,.419),p(.13*k,3.136,.419)]
          const uv=[[bottom,931],[bottom+207*k,941],[bottom+241*k,887],[bottom+40*k,772]]
          face(k>0?p0:p0.reverse(),white,(k>0?uv:uv.reverse()).flat())
        }
        face([p(0,2.51,.417),p(.13,3.136,.419),p(-.13,3.136,.419)],white,[bottom,931,bottom+40,772,bottom-40,772])
      }
      face([[-.13,3.136,-.427],[.13,3.136,-.427],[.13,3.136,.427],[-.13,3.136,.427]],white,granite)
      return finish()
    }
    block(.344,.427,.245,1.036,white,granite)
    block(.342,.435,.248,.366,white,granite)
    const spread=.949
    for(const j of [0,2]){
      const p=axis(j),north=j===2
      const panel=(a,b,y,h,w,c,t)=>face([p(a,y,w),p(b,y,w),p(b,h,w),p(a,h,w)],c,t)
      panel(-.679,.679,1.021,2.437,.36,light,granite)
      panel(-.678,.678,2.426,2.628,.361,shadow)
      panel(-.677,.677,1.021,1.03,.361,shadow)
      const n=near?7:2
      function foot(t){return [.675+.272*(1-t)**2,.347+t*.676,.421+.062*(1-t)**2]}
      for(const k of [-1,1]){
        for(let i=-1;i<n;i++){
          const [a,l,w]=i<0?[spread,.245,.483]:foot(i/n),[b,h,r]=foot((i+1)/n)
          const front=[p(k*.334,l,w),p(k*a,l,w),p(k*b,h,r),p(k*.334,h,r)]
          face(k>0?front:front.reverse(),white,[745,101,1009,169],.971,.971)
          const gap=[p(k*.334,l,.412),p(k*.334,h,.412),p(k*.334,h,r),p(k*.334,l,w)]
          face(k<0?gap:gap.reverse(),gray,granite)
          const side=[p(k*a,l,w),p(k*a,l,0),p(k*b,h,0),p(k*b,h,r)]
          face(k>0?side:side.reverse(),white,[745,110,1004,186])
        }
        const upright=[p(k*.334,1.019,.421),p(k*.675,1.019,.421),p(k*.675,2.439,.421),p(k*.334,2.439,.421)]
        face(k>0?upright:upright.reverse(),white,granite,.97,1)
        const inset=[p(k*.334,1.024,.362),p(k*.334,1.024,.421),p(k*.334,2.44,.421),p(k*.334,2.44,.362)]
        face(k>0?inset:inset.reverse(),0xc6c6c3,granite)
      }
      // An arched silhouette frames the bronze. The north side stands proud
      // of the recess at the shield, arm, head and folded knee.
      const cols=near&&north?13:near?8:5,rows=near&&north?24:near?3:2
      const point=(i,k)=>{
        const x=i/cols,z=k/rows,t=x*2-1
        const y=1.033+z*(1.527-.115*(1-Math.sqrt(1-t*t)))
        const v=(y-1.033)/1.527
        const u=north?363+348*x:5+343*x,s=north?13+698*(1-v):5+715*(1-v)
        const bump=(a,b,r,h)=>Math.exp(-(((x-a)/r)**2+((z-b)/h)**2))
        const depth=north&&near?.046*bump(.52,.838,.189,.21)+.058*bump(.665,.611,.19,.22)+
          .102*bump(.404,.457,.228,.15)+.095*bump(.54,.216,.295,.138):0
        return [p(.674*t*.5,y,.373+depth),u,s]
      }
      for(let i=0;i<cols;i++)for(let k=0;k<rows;k++){
        const q=[point(i,k),point(i+1,k),point(i+1,k+1),point(i,k+1)]
        face(q.map(a=>a[0]),white,q.flatMap(a=>a.slice(1)))
      }
      panel(-.392,.392,1.017,1.051,.441,0x4c514d)
      face([p(-.392,1.051,.441),p(.392,1.051,.441),p(.392,1.051,.363),p(-.392,1.051,.363)],0x434842)
      // Full-profile granite crest. The wing surface extends beyond the
      // upright stone and the eagle's head rises above the central ridge.
      const profile=north?[[0,3.268],[.043,3.235],[.068,3.095],[.122,3.089],[.18,3.164],[.239,3.114],[.53,2.846],[.782,2.694],[.797,2.655]]:
       [[0,3.111],[.146,3.108],[.225,3.074],[.49,2.853],[.79,2.68],[.797,2.655]]
      const U=x=>(north?252:747)+x*306,V=y=>740+(3.276-y)*244
      const line=(x,y)=>p(x,y,.435+.028*Math.abs(x))
      const arch=x=>Math.abs(x)>=.337?2.427:2.457+.12*Math.sqrt(1-(x/.337)**2)
      for(const k of [-1,1]){
        for(let i=1;i<profile.length;i++){
          const [a,b]=profile[i-1],[c,d]=profile[i]
          const x=k*a,X=k*c,l=.91*x,h=.91*X
          const q=[line(l,arch(l)),line(h,arch(h)),line(X,d),line(x,b)]
          const uv=[[U(l),V(arch(l))],[U(h),V(arch(h))],[U(X),V(d)],[U(x),V(b)]]
          face(k>0?q:q.reverse(),white,(k>0?uv:uv.reverse()).flat())
          const top=[line(x,b),line(X,d),p(X,Math.min(d,3.109),0),p(x,Math.min(b,3.109),0)]
          face(k>0?top:top.reverse(),white,granite)
        }
        const side=[line(k*.725,2.427),p(k*.725,2.427,0),p(k*.797,2.655,0),line(k*.797,2.655)]
        face(k>0?side:side.reverse(),gray,granite)
        const e=[line(k*.34,2.427),line(k*.725,2.427),p(k*.725,2.427,0),p(k*.34,2.427,0)]
        face(k<0?e:e.reverse(),gray,granite)
        const lip=[p(k*.675,2.388,.418),p(k*.675,2.388,0),p(k*.725,2.429,0),line(k*.725,2.429)]
        face(k>0?lip:lip.reverse(),light,granite)
        const soffit=[p(k*.336,2.409,.42),p(k*.675,2.388,.418),line(k*.725,2.429),line(k*.336,2.429)]
        face(k>0?soffit:soffit.reverse(),light,granite)
      }
      // A beveled lip turns from the cap down to the recessed arched plaque.
      for(let i=0;i<cols;i++){
        const q=point(i,rows)[0],r=point(i+1,rows)[0]
        const a=-.337+.674*i/cols,b=-.337+.674*(i+1)/cols
        face([q,r,p(b,arch(b)+.066,.425),p(a,arch(a)+.066,.425)],0xd3d1c9,granite)
      }
    }
    for(const j of [1,3]){
      const p=axis(j)
      face([p(-.421,1.021,.675),p(.421,1.021,.675),p(.421,2.437,.675),p(-.421,2.437,.675)],white,granite)
      face([p(-.284,1.707,.677),p(.284,1.707,.677),p(.284,1.892,.677),p(-.284,1.892,.677)],white,[744,285,1012,372])
    }
    // The small joint between cap and body is solid on all sides.
    block(.69,.366,2.418,2.513,gray,granite)
    const P=axis(2)
    face([P(-.416,.001,1.031),P(.416,.001,1.031),P(.416,.352,.773),P(-.416,.352,.773)],white,[745,416,1012,566])
    for(const k of [1,-1]){
      const left=[P(.416*k,.001,1.031),P(.416*k,.001,.753),P(.416*k,.352,.773)]
      face(k===1?left:left.reverse(),gray,granite)
    }
    return finish()
  }
  const main=model(0),fast=low&&(scene.metadata?.fast||scene.metadata?.software)
  main.metadata={caster:true}
  main.addLODLevel(fast?6.8:11,model(1));main.addLODLevel(fast?15:33,model(2))
  main.addLODLevel(166,null)
}

// Static survey details share one draw per object and one atlas per object.
// Coordinates are metres above the path. A single material is reused at all
// three viewing distances, including the four running clock faces.
function casting(scene,name,material,x,y,z){
  const pos=[],col=[],uv=[],indices=[],solid=[1000,1000,1004,1004]
  function face(pts,c=0xffffff,T=solid,lo=1,hi=lo){
    const v=pos.length/3,[a,b,d,e]=T,t=T.length===4?[a,e,d,e,d,b,a,b]:T
    for(let i=0;i<pts.length;i++){
      const p=pts[i],f=(i<2?lo:hi)/255
      pos.push(p[0]+x,p[1]+y,p[2]+z)
      uv.push(t[2*i]/1024,1-t[2*i+1]/1024)
      col.push((c>>16)*f,((c>>8)&255)*f,(c&255)*f,1)
    }
    indices.push(v,v+1,v+2)
    if(pts.length>3)indices.push(v,v+2,v+3)
  }
  function axis(j){
    const normalX=[0,-1,0,1][j],normalZ=[-1,0,1,0][j]
    return (u,v,w)=>[w*normalX-u*normalZ,v,w*normalZ+u*normalX]
  }
  function block(w,d,l,h,c,t=solid){
    for(let j=0;j<4;j++){
      const p=axis(j),s=j%2?d:w,r=j%2?w:d
      face([p(-s,l,r),p(s,l,r),p(s,h,r),p(-s,h,r)],c,t,.81,1)
    }
    face([[-w,h,-d],[w,h,-d],[w,h,d],[-w,h,d]],c,t)
    face([[w,l,-d],[-w,l,-d],[-w,l,d],[w,l,d]],c,t,.64)
  }
  function turn(rings,n,flute=0){
    const p=(i,[h,r])=>{
      const R=r-(i%2?flute:0),a=i*2*PI/n
      return [R*sin(a),h,-R*cos(a)]
    }
    for(let j=1;j<rings.length;j++){
      const b=rings[j-1],t=rings[j]
      for(let i=0;i<n;i++){
        const pts=[p(i,b),p(i+1,b),p(i+1,t)]
        if(t[1])pts.push(p(i,t))
        face(pts,t[2],solid,flute&&i%2?.83:1)
      }
    }
  }
  function finish(){
    const vd=new B.VertexData(),m=new B.Mesh('Jones Park | '+name,scene)
    vd.positions=pos;vd.indices=indices;vd.colors=col;vd.uvs=uv;vd.normals=[]
    B.VertexData.ComputeNormals(pos,indices,vd.normals)
    vd.applyToMesh(m)
    m.material=material;m.layerMask=1;m.isPickable=false;m.receiveShadows=true
    m.freezeWorldMatrix()
    return m
  }
  return {axis,face,turn,block,finish}
}

function parkClock(scene,ground,low,tx){
  const [mat,sheet,g]=tx('Millennium clock',1024,1024)
  mat.specularColor=new B.Color3(.24,.23,.22);mat.specularPower=58
  mat.emissiveColor=new B.Color3(.034,.038,.043)
  const ink=0x16202b,cast=0x202a35,black=0x101923,brass=0xb99a60,gold=0xdcbc74
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const ellipse=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill()}
  const gradient=(x,y,u,v,stops)=>{
    const p=g.createLinearGradient(x,y,u,v)
    for(const [k,c] of stops)p.addColorStop(k,c)
    return p
  }
  const metal=gradient(785,7,998,225,[[0,'#967947'],[.23,'#ffdd91'],[.44,'#977742'],[.69,'#ddbb78'],[1,'#7b613b']])
  fill(0,0,1024,1024,'#151f2a')
  fill(977,977,47,47,'white')
  // S-scrolls cast in opposing pairs around a diamond on the black spandrels.
  g.save();g.translate(777,9)
  for(let j=0;j<2;j++){
    g.save()
    if(j)g.transform(0,1,1,0,0,0)
    const path=()=>{
      g.beginPath();g.moveTo(62,76);g.bezierCurveTo(91,113,161,76,112,48)
      g.bezierCurveTo(95,39,88,58,100,63)
      g.bezierCurveTo(120,61,116,79,101,79)
      g.bezierCurveTo(55,65,78,3,124,22)
      g.bezierCurveTo(151,30,166,70,180,53)
      g.bezierCurveTo(188,43,177,38,169,40)
      g.bezierCurveTo(159,32,177,16,193,31)
      g.bezierCurveTo(208,44,193,75,171,64)
      g.bezierCurveTo(153,55,146,36,121,32)
      g.bezierCurveTo(174,60,121,121,62,76);g.closePath()
    }
    g.save();g.translate(4,5);path();g.fillStyle='#06090e';g.fill();g.restore()
    path();g.fillStyle=metal;g.fill();g.strokeStyle='#f3dc9b';g.lineWidth=1.1;g.stroke()
    g.restore()
  }
  g.beginPath();g.moveTo(19,19);g.lineTo(57,29);g.lineTo(68,68);g.lineTo(28,56);g.closePath()
  g.fillStyle=metal;g.fill();g.lineWidth=1.5;g.strokeStyle='#fbd991';g.stroke()
  g.beginPath();g.moveTo(31,31);g.lineTo(51,36);g.lineTo(57,56);g.lineTo(36,52);g.closePath()
  g.fillStyle='#2b2927';g.fill();g.restore()
  const labels=[[8,779,483,897],[8,901,483,1019]]
  for(const [a,b,c,d] of labels)fill(a,b,c-a,d-b,gradient(0,b,0,d,[[0,'#cfcecb'],[.18,'#f7f5ed'],[1,'#eff1ee']]))
  g.fillStyle='#111822';g.textAlign='center';g.textBaseline='middle'
  g.font='bold 37px Georgia,serif';g.fillText('CITY OF',245,807,195)
  g.font='bold 66px Georgia,serif';g.fillText('CANTON',245,862,395)
  g.font='91px Georgia,serif';g.fillText('2000',245,962,302)
  // Fluted pedestal panels are bordered by a thin gilt moulding.
  fill(772,252,241,695,'#111b23')
  const inset=(w,y,shade,line)=>{
    g.beginPath();g.moveTo(893-w,891);g.lineTo(893-w,365);g.lineTo(866,y)
    g.lineTo(920,y);g.lineTo(893+w,365);g.lineTo(893+w,891);g.closePath()
    g.strokeStyle=shade;g.lineWidth=line;g.stroke()
  }
  inset(79,304,'#060c13',21);inset(73,305,'#89744e',11);inset(71,303,'#dfc27d',5)
  inset(65,309,'#272e33',5)
  // A real-time Central clock. Check the expensive timezone formatter once per minute.
  const central=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'numeric',hour12:false})
  let minute=-1
  function clockTime(){
    const ms=Date.now(),stamp=Math.floor(ms/60000)
    if(stamp===minute)return
    minute=stamp
    const [hh,mm]=central.format(new Date(ms)).split(':').map(Number)
    g.save();g.translate(384,384)
    const opal=g.createRadialGradient(-119,-110,18,0,0,383)
    for(const [n,c] of [[0,'#fefff8'],[.72,'#e9f0f2'],[.913,'#d3dde1'],[1,'#738087']])opal.addColorStop(n,c)
    ellipse(0,0,383,opal)
    g.lineWidth=1.9;g.strokeStyle='#687273'
    for(const r of [347,362]){g.beginPath();g.arc(0,0,r,0,PI*2);g.stroke()}
    g.fillStyle='#172331'
    for(let i=0;i<60;i++){
      const p=i%5===0
      g.fillRect(p?-3.1:-1.35,-362,p?6.2:2.7,p?15:10);g.rotate(PI/30)
    }
    // Narrow, radially set chapter numerals. The dial uses watchmakers' IIII.
    for(const num of ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']){
      g.save()
      const w=num.length*22
      g.translate(-w*.5,-339)
      const slash=(a,b,size)=>{
        g.beginPath();g.moveTo(a-size/2,0);g.lineTo(a+size/2,0);g.lineTo(b+size/2,97);g.lineTo(b-size/2,97);g.closePath();g.fill()
      }
      for(const n of num){
        if(n==='I')slash(11,11,9.4)
        else {slash(1,n==='V'?11:21,8.8);slash(21,n==='V'?11:1,3)}
        g.fillRect(1,0,20,2.4)
        if(n!=='V')g.fillRect(1,95,20,2.5)
        g.translate(22,0)
      }
      g.restore();g.rotate(PI/6)
    }
    // Fine strokes depict the scale of the maker's mark, whose text is indistinct.
    for(let j=0;j<2;j++)for(let i=-17+5*j;i<18-5*j;i++)if(i%7!==0)fill(i*4,-68+12*j,2,5+i%3,'#505763')
    for(const [a,len,w] of [[(hh%12+mm/60)*PI/6,221,18],[mm*PI/30,317,12]]){
      g.save();g.rotate(a)
      for(const shade of [true,false]){
        g.save()
        if(shade)g.translate(3,5)
        g.beginPath();g.moveTo(-w*.52,16);g.lineTo(-w*.53,-len*.45);g.lineTo(-w*1.11,-len*.648)
        g.lineTo(-w*.53,-len*.764);g.lineTo(0,-len);g.lineTo(w*.53,-len*.764)
        g.lineTo(w*1.11,-len*.648);g.lineTo(w*.53,-len*.45);g.lineTo(w*.52,16)
        g.fillStyle=shade?'#1d28344b':'#172534';g.fill();g.restore()
      }
      g.restore()
    }
    ellipse(0,0,25,'#202c36');ellipse(-3,-2,17,'#15232d')
    g.beginPath();g.arc(0,0,372,0,PI*2);g.clip()
    const gleam=gradient(-310,-275,328,240,[[0,'#cfe4ef55'],[.47,'#d9f2ff0e'],[.49,'#c6dce11b'],[1,'#ffffff00']])
    fill(-375,-375,750,750,gleam)
    g.restore();sheet.update(true)
  }
  clockTime()
  const Y=ground(1.66,-18.3)+.042
  function model(level){
    const near=level===0,far=level===2
    const n=[16,8,6][level],N=[36,18,12][level]
    const {axis,face,turn,block,finish}=casting(scene,['millennium clock','clock castings','clock silhouette'][level],mat,1.66,Y,-18.30)
    // Proportions measured against the City's June festival photo and the
    // straight-on view with the gazebo behind. Height includes the finial.
    if(!far)block(.263,.263,-.092,.056,0xb7b09e)
    block(.194,.194,.05,.284,ink)
    if(!far)block(.194,.194,.282,.303,brass)
    block(.174,.174,.303,1.121,ink)
    for(let j=0;j<4;j++){
      const p=axis(j)
      const panel=(a,b,l,h,w,c,t)=>face([p(a,l,w),p(b,l,w),p(b,h,w),p(a,h,w)],c,t)
      panel(-.122,.122,.321,1.125,.1752,0xffffff,[777,260,1006,938])
      face([p(-.174,1.12,.174),p(.174,1.12,.174),p(.089,1.264,.089),p(-.089,1.264,.089)],cast)
      if(!far){
        // A gabled apron returns on each of the four faces.
        for(const k of [-1,1]){
          panel(.16*k-.009,.16*k+.009,.35,1.031,.1758,brass)
          const f=[p(k*.178,1.088,.176),p(k*.071,1.193,.176),p(k*.071,1.224,.176),p(k*.178,1.122,.176)]
          face(k<0?f:f.reverse(),cast)
          const t=[p(k*.179,1.121,.177),p(k*.07,1.224,.177),p(k*.07,1.234,.177),p(k*.179,1.135,.177)]
          face(k<0?t:t.reverse(),brass)
        }
        panel(-.071,.071,1.193,1.224,.177,cast)
        panel(-.071,.071,1.224,1.233,.178,brass)
        face([p(-.071,1.233,.177),p(.071,1.233,.177),p(.079,1.255,.091),p(-.079,1.255,.091)],ink)
      }
    }
    if(far){
      turn([[1.18,.152],[1.389,.119,ink],[1.621,.105,cast],[1.654,.085,brass],[2.29,.073,cast],[2.521,.261,ink]],n)
    }else{
    turn(near?[[1.196,.128],[1.241,.134,cast],[1.269,.139,ink],[1.289,.121,ink],[1.319,.13,cast],[1.341,.13,ink],[1.37,.108,brass],[1.389,.11,ink]]:
      [[1.189,.133],[1.342,.117,ink],[1.38,.102,brass]],n)
    turn([[1.37,.105],[1.593,.104,cast]],near?32:n,near?.014:0)
    turn([[1.584,.105],[1.609,.119,brass],[1.634,.092,ink],[1.664,.082,cast]],n)
    turn([[1.64,.082],[2.281,.071,cast]],near?32:n,far?0:.008)
    turn([[2.272,.082],[2.294,.086,brass],[2.37,.116,black],[2.456,.194,ink],[2.518,.286,cast]],n)
    }
    block(.452,.452,2.516,2.814,ink)
    block(.457,.457,2.814,3.734,ink)
    if(!far){
      block(.461,.461,2.798,2.822,cast)
      block(.468,.468,3.718,3.751,cast)
    }
    if(far){
      turn([[3.721,.241],[3.946,.074,cast],[4.031,.067,brass],[4.127,0,ink]],n)
    }else{
    turn([[3.715,.283],[3.776,.167,cast],[3.858,.096,ink],[3.893,.087,cast],[3.938,.071,black]],n)
    turn([[3.932,.069],[3.973,.094,brass],[3.984,.091,cast],[4.003,.046,brass],[4.036,.033,ink]],n)
    turn([[4.021,.025],[4.043,.05,cast],[4.088,.055,cast],[4.119,.038,ink],[4.131,0,cast]],n)
    }
    for(let j=0;j<4;j++){
      const p=axis(j)
      face([p(-.408,2.562,.454),p(.408,2.562,.454),p(.408,2.764,.454),p(-.408,2.764,.454)],0xffffff,labels[j%2])
      const y=3.271
      for(const k of [-1,1])for(const v of [-1,1]){
        const a=k<0?-.428:.19,b=a+.238,l=v<0?y-.43:y+.192,h=l+.238
        face([p(a,l,.458),p(b,l,.458),p(b,h,.458),p(a,h,.458)],0xffffff,
          [k<0?778:1006,v>0?9:237,k<0?1006:778,v>0?237:9])
      }
      // Layered black bezels protect a recessed dial behind a narrow brass lip.
      const rings=near?[[.428,.457],[.418,.479,cast],[.408,.517,black],[.399,.522,brass],[.391,.515,ink],[.374,.512,black],[.366,.519,brass],[.357,.514,ink]]:
       far?[[.358,.467]]:[[.424,.457],[.389,.518,ink],[.358,.515,brass]]
      const bezel=(a,[r,w])=>p(cos(a)*r,y+sin(a)*r,w)
      const last=rings[rings.length-1]
      for(let i=0;i<N;i++){
        const a=i*2*PI/N,b=(i+1)*2*PI/N
        for(let k=1;k<rings.length;k++){
          const t=rings[k-1],u=rings[k]
          face([bezel(a,t),bezel(b,t),bezel(b,u),bezel(a,u)],u[2])
        }
        face([bezel(a,last),bezel(b,last),p(0,y,last[1])],0xffffff,
          [384+379*cos(a),384-379*sin(a),384+379*cos(b),384-379*sin(b),384,384])
      }
    }
    return finish()
  }
  const main=model(0),fast=low&&(scene.metadata?.fast||scene.metadata?.software)
  main.metadata={caster:true}
  main.addLODLevel(fast?5.2:9,model(1))
  main.addLODLevel(fast?15:28,model(2))
  main.addLODLevel(176,null)
  return clockTime
}
