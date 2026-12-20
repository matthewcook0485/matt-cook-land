// 2 and 46–82 North Main Street, Canton. See west-detail-notes.md for the
// placement and exterior references. All materials are drawn locally.
const B = BABYLON
const {hypot,sin,cos,PI,min,max,ceil} = Math
const brick=[0,0,768,512], glass=[768,0,256,512], drapes=[1024,0,256,512],
   terrazzo=[1280,0,256,256], black=[1280,256,256,120], oval=[1536,0,420,236],
   civic=[512,832,448,108], solid=[1972,8,64,64], canopy=[0,512,1024,320],
   lobby=[1024,512,576,448], poster=[1600,512,216,336], slate=[1816,512,208,272],
   hedge=[0,832,416,192],recess=[416,832,96,192]
const fuller=[1536,236,512,92], chamber=[1536,328,512,92], antique=[1536,420,512,92],
   marble=[1280,376,256,136],diMark=[1956,76,92,156],houseNo=[1024,960,112,64],
   brassPlate=[1136,960,464,64],fanLight=[512,940,448,84]
const white=0xffffff, coal=0x19191d, bronze=0x422c22
const corn=[1602,856,202,168],projector=[1820,796,216,228]
function paint(scene,low){
  const width=min(low?1024:2048,scene.getEngine().getCaps().maxTextureSize)
  const atlas=new B.DynamicTexture('Main · city brick, theatre glass and lettering',{width,height:width/2},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  atlas.anisotropicFilteringLevel=low?2:8
  const c=atlas.getContext()
  let s=11732
  const random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
  function tile([x,y,w,h],fn){
    c.save()
    c.setTransform(width/2048,0,0,width/2048,x*width/2048,y*width/2048)
    c.beginPath();c.rect(0,0,w,h);c.clip();fn(w,h);c.restore()
  }
  const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
  function grad(x,y,w,h,colors,horizontal=false){
    const g=c.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    rect(x,y,w,h,g)
  }
  function ellipse(x,y,a,b,f){
    c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);c.fillStyle=f;c.fill()
  }
  function ink(x,y,sz,t,maxWidth,col='#fff7df',font='bold',face='Georgia,serif'){
    c.font=font+' '+sz+'px '+face;c.fillStyle=col;c.textBaseline='middle';c.textAlign='center'
    c.fillText(t,x,y,maxWidth)
  }
  function grit(w,h,n,maxL=2){
    for(let i=0;i<n;i++)rect(random()*w,random()*h,.5+random()*maxL,.6+random()*maxL,i%3?'#11090024':'#ffffcd24')
  }
  rect(0,0,width,width/2,'#fff')
  tile(brick,(w,h)=>{
    rect(0,0,w,h,'#b18874')
    const clay=['#a45036','#a55b40','#8c4531','#a34d37','#974532','#9a4936','#ae6141','#914233']
    for(let y=0;y<32;y++)for(let i=-1;i<16;i++){
      const x=i*48+(y%2)*24,v=y*16
      rect(x,v,47,15,'#6a382c');rect(x+.65,v+.3,46,13.6,clay[random()*clay.length|0])
      rect(x+1,v+.5,45,.9,'#ffd4a732')
      for(let j=0;j<6;j++)rect(x+random()*36,v+random()*12,11,1.7,j%2?'#42180622':'#ffe2b816')
    }
    grit(w,h,15500,1.55)
  })
  tile(glass,(w,h)=>{
    grad(0,0,w,h,['#95a9ba','#735644','#362e2f','#35424b'])
    for(let x=0;x<w;x+=14){
      rect(x,0,12,h,'#d1c6ad4e');rect(x+11,0,2,h,'#15212e70')
    }
    for(let i=0;i<18;i++){
      const x=random()*w,y=200+random()*42
      rect(x,y,31,128,'#29182538');rect(x+3,y+16,12,22,'#0b182432')
    }
    grad(0,0,w,h,['#120e16b5','#25191900','#ccccd411','#00000040'],true)
    grad(0,0,w,100,['#13161a9b','#0f151d00'])
  })
  // Layer a reflected street and the white posts of the park bandstand
  // over the cinema glass. Use the local horizon rather than generic glare.
  function parkInGlass(w,h,k){
    c.save();c.scale(w/576,h/448);c.globalAlpha=k
    grad(0,0,576,330,['#88abcbb0','#cadaec57','#d9dbe537','#171c1c7a'])
    for(let i=0;i<20;i++){
      const y=126+37*random()
      rect(28*i,y,27,231-y,'#34323baf');rect(28*i-2,y-4,30,6,'#aba598a4')
      for(let j=0;j<2;j++)rect(28*i+j*11+3,y+7,8,20,'#192128ba')
    }
    for(let i=0;i<56;i++)ellipse(i*10,117+38*random(),random()*34+14,random()*46+22,i%2?'#13281c8b':'#4c5f3e6e')
    for(const x of [65,93,233,244,489]){
      rect(x,104,5,140,'#17291fe5');rect(x+1,133,2,99,'#ada08647')
    }
    for(let i=0;i<6;i++)rect(307+i*23,163,5,70,'#d2d1c2b4')
    c.beginPath();c.moveTo(293,169);c.lineTo(344,139);c.lineTo(364,122);c.lineTo(388,145);c.lineTo(443,169);c.closePath()
    c.fillStyle='#745641b3';c.fill()
    rect(298,169,142,5,'#e8e2cac3');rect(301,228,135,8,'#efe5ccb0')
    rect(0,243,576,11,'#95887c7b');rect(0,254,576,64,'#74757871')
    for(const x of [80,455]){
      rect(x-36,244,108,19,'#162228d3');rect(x-17,228,63,17,'#26363bb3')
      for(const u of [-16,48])ellipse(x+u,264,8,8,'#151c1fea')
    }
    c.transform(1,0,-.23,1,0,0)
    for(const x of [40,92,103,108,273,524,557])rect(x,0,5+x%27,448,'#c1dbf32a')
    c.restore()
  }
  tile(drapes,(w,h)=>{
    grad(0,0,w,h,['#19212d','#0b1216','#291b18'])
    for(const side of [1,-1]){
      c.save()
      if(side<0){c.translate(w,0);c.scale(-1,1)}
      c.beginPath();c.moveTo(0,0);c.lineTo(125,0);c.bezierCurveTo(116,150,58,190,68,280);c.lineTo(82,h);c.lineTo(0,h);c.closePath();c.clip()
      grad(0,0,w,h,['#a67768','#d5b19e','#aa8270'])
      for(let x=0;x<128;x+=12)grad(x,0,12,h,['#583126a6','#ffe9c069','#78332d50'],true)
      c.restore()
    }
    parkInGlass(w,h,.46)
    grad(0,0,w,h,['#241411a6','#2217100a','#9e867f26','#140c1280'])
  })
  tile(terrazzo,(w,h)=>{
    grad(0,0,w,h,['#202023','#313238','#232328'])
    for(let i=0;i<4500;i++)rect(random()*w,random()*h,random()*2+.25,random()*2+.25,['#eeeef292','#c6bc905b','#19192467','#0a0c149b'][i%4])
  })
  tile(black,(w,h)=>grad(0,0,w,h,['#343438','#282731','#101118']))
  tile(oval,(w,h)=>{
    c.scale(w/512,h/288);w=512;h=288
    rect(0,0,w,h,'#e8e5d9')
    for(const [r,col] of [[246,'#655478'],[241,'#f7f4e1']])ellipse(w/2,h/2,r,r*.544,col)
    for(let i=0;i<19;i++){
      const a=PI*(1.13+.74*i/18)
      rect(w/2+cos(a)*206,130+sin(a)*103,3,34,'#cfb899')
    }
    ink(256,119,107,'CANTON',432,'#533967','900')
    ink(256,183,31,'I L L I N O I S',238,'#4c365c')
    for(const x of [108,405])ellipse(x,193,47,11,'#c49240')
    ink(256,225,20,'1825',130,'#56344b')
  })
  tile(civic,(w,h)=>{
    c.scale(w/512,h/128);w=512;h=128
    rect(0,0,w,h,'#261f20')
    rect(4,5,w-8,h-10,'#b19973');rect(9,10,w-18,h-20,'#292626')
    ink(256,44,41,'CITY OF CANTON',420)
    ink(256,89,24,'2 NORTH MAIN STREET',378,'#fff3d3','normal','sans-serif')
  })
  tile(houseNo,(w,h)=>{rect(0,0,w,h,"#15151a");ink(56,34,52,"62",89)})
  // Small shopfront details are packed beside existing signs in the same
  // 2048 × 1024 sheet. No per-shop materials or additional texture pages.
  tile(marble,(w,h)=>{
    grad(0,0,w,h,['#234a3e','#2e564c','#0c352f','#1f4641'])
    for(let i=0;i<29;i++){
      const x=random()*w,y=random()*h
      c.strokeStyle=['#adc79e70','#153d39aa','#76948968','#d0cda23a'][i%4]
      c.lineWidth=.45+random()*1.8
      c.beginPath();c.moveTo(x,y)
      for(let j=1;j<=20;j++)c.lineTo(x-5*j+random()*7,y+3.3*j+random()*4+sin(2*j))
      c.stroke()
    }
    grit(w,h,1840,1)
    rect(0,0,w,4,'#0c191b');rect(0,4,w,2,'#93ad8e');rect(2,0,2,h,'#0d2627')
  })
  tile(fanLight,(w,h)=>{
    grad(0,0,w,h,['#152129','#728ea1','#40585a','#333530'])
    for(let j=0;j<12;j++){
      const x=w*j/12
      rect(x,0,6,h,'#18272c');rect(x+6,0,2,h,'#85a491')
      rect(x+8,2,w/12-9,h-3,j%3?'#d2c8b524':'#ebfeff2f')
      rect(x+10,8,2,h-35,'#ecf6f747')
    }
    rect(0,1,w,6,'#11241f');rect(0,h-5,w,4,'#aab795')
  })
  const lettering=(area,tones,title,second,face,size)=>{
    tile(area,(w,h)=>{
      grad(0,0,w,h,tones)
      for(let i=0;i<w;i+=7)rect(i,0,.85,h,'#080b092b')
      grit(w,h,2200,1.75)
      const gold=area!==chamber
      const type=c.createLinearGradient(0,14,0,79)
      for(const [offset,paint] of [[0,'#fff1b4'],[.36,'#f8d07c'],[.55,'#ba7933'],[.78,'#f8d183'],[1,'#b57b42']])type.addColorStop(offset,paint)
      if(gold)for(const y of [8,h-10]){
        rect(9,y,w-18,2,'#e2c37e');rect(9,y+2,w-18,2,'#271609')
      }
      const y=second?28:47
      ink(258,y+3,size,title,467,'#080d0f','bold',face)
      ink(256,y,size,title,467,gold?type:'#f0efdc','bold',face)
      if(second){
        rect(42,48,w-84,1,'#d5d7cf86')
        ink(256,68,31,second,422,'#ffffff','normal','Georgia,serif')
      }
      grad(0,0,w,h*.25,['#08080caa','#00000000'])
    })
  }
  lettering(fuller,['#123a2b','#174635','#0c392e'],'FULLER’S JEWELRY','','Georgia,serif',53)
  lettering(chamber,['#17212e','#1e3038','#0e1920'],'SPOON RIVER PARTNERSHIP','Canton Area Chamber','Georgia,serif',33)
  lettering(antique,['#1c5440','#255f4f','#114136'],'ORENDORFF EMPORIUM','','Georgia,serif',48)
  tile(diMark,(w,h)=>{
    rect(0,0,w,h,'#efe6d7')
    const berry='#7f2942'
    c.save();c.translate(43,67);c.rotate(-.27)
    ellipse(2,-17,22,16,berry);ellipse(0,0,42,6.4,berry)
    ellipse(5,9,16,18,berry);ellipse(-10,8,8,13,berry)
    c.restore()
    c.beginPath();c.moveTo(35,77);c.quadraticCurveTo(44,103,17,117)
    c.quadraticCurveTo(38,134,77,114);c.quadraticCurveTo(43,100,52,82)
    c.fillStyle=berry;c.fill()
  })
  tile(brassPlate,(w,h)=>{
    grad(0,0,w,h,['#2f231c','#29201a','#231e1a'])
    ink(232,33,46,'FIRST LIGHT',398,'#fff4cf','bold','Georgia,serif')
  })
  tile(canopy,(w,h)=>{
    grad(0,0,w,h,['#121316','#494951','#16171f','#262831','#121113'],true)
    // Faint vertical joints and edge wear in the painted metal.
    grad(0,0,w,72,['#49495384','#0e112132','#32333a00'])
    for(let j=1;j<8;j++){
      rect(j*128,0,2,h,'#02030558');rect(j*128+2,0,1,h,'#efe6dd20')
    }
    grit(w,h,2400,1.2)
    c.lineWidth=4;c.strokeStyle='#f6f5f0'
    c.beginPath();c.moveTo(305,236);c.lineTo(42,236);c.lineTo(42,50)
    c.bezierCurveTo(268,15,756,15,982,50);c.lineTo(982,236);c.lineTo(719,236);c.stroke()
    c.beginPath();c.ellipse(512,239,193,61,0,0,2*PI);c.stroke()
    // Thin geometric strokes keep the sign legible across platforms.
    const type={
      M:[0,1,0,0,.5,.57,1,0,1,1],
      A:[0,1,0,.28,.04,.12,.19,.03,.36,0,1,0,1,1,null,null,0,.59,1,.59],
      J:[.11,1,.46,.98,.73,.87,.85,.69,.85,0,0,0],
      E:[1,0,0,0,0,1,1,1,null,null,0,.5,.84,.5],
      S:[.95,.12,.79,.03,.57,0,.34,.01,.13,.1,.08,.21,.11,.31,.26,.39,.81,.61,.94,.71,.94,.83,.84,.93,.64,.99,.31,1,.04,.9],
      T:[0,0,1,0,null,null,.5,0,.5,1],I:[.5,0,.5,1],
      H:[0,0,0,1,null,null,0,.51,1,.51,null,null,1,0,1,1],
      R:[0,1,0,0,.67,0,.92,.08,1,.23,.91,.38,.71,.47,0,.5,null,null,.28,.5,1,1]
    }
    const glyph=(g,x,y,w,h,sw)=>{
      const a=type[g]
      c.lineWidth=sw;c.lineJoin='round';c.lineCap='round';c.beginPath()
      let start=true
      for(let i=0;i<a.length;i+=2){
        if(a[i]==null){start=true;continue}
        c[start?'moveTo':'lineTo'](x+w*a[i],y+h*a[i+1]);start=false
      }
      c.stroke()
    }
    const chars='MAJESTIC'
    type.C=[1,.12,.82,.03,.56,0,.29,.04,.12,.16,.05,.34,.05,.68,.14,.86,.32,.96,.55,1,.84,.96,1,.88]
    for(let i=0;i<8;i++){
      const k=i-3.5
      glyph(chars[i],512+111*k-34,53+k*k*1.9,68,104,11)
    }
    for(let i=0;i<7;i++)glyph('THEATRE'[i],367+i*44,210,27,58,5.5)
    for(const u of [15,w-15])for(let y=18;y<h;y+=60){
      ellipse(u+2,y+2,4,4,'#06060a');ellipse(u,y,3,3,'#72747b')
    }
  })
  tile(lobby,(w,h)=>{
    grad(0,0,w,h,['#170f11','#7d4831','#331b14','#120e11'])
    for(let i=0;i<7;i++){
      const x=16+i*22
      rect(x,70+i*8,16,171-i*9,'#23171a');rect(x+4,78+i*8,9,140-i*8,'#a56445')
    }
    grad(189,122,235,111,['#5e2f1d','#edc390','#6c3325'])
    ink(304,171,40,'Majestic',170,'#7e3c29','italic')
    for(let i=0;i<6;i++){
      ellipse(100+73*i,38,7,4,'#fff7d3');rect(380+i*28,250,25,52,'#a16a33')
    }
    for(let i=0;i<9;i++)rect(253+i*24,224,22,6,i%2?'#f0d9ae':'#b78c65')
    rect(212,244,300,21,'#3a2622');rect(133,325,358,93,'#181518')
    for(let i=0;i<27;i++)rect(random()*w,13+random()*h,13+random()*38,random()*82,'#73929d12')
    parkInGlass(w,h,.82)
    grit(w,h,1450)
  })
  tile(poster,(w,h)=>{
    grad(0,0,w,h,['#082b48','#246787','#ce8337','#2b1723'])
    ink(108,54,37,'CINEMA',176,'#ffdfa4')
    ellipse(117,174,72,72,'#ffdf9a')
    for(let i=0;i<6;i++)ellipse(117+43*cos(i*PI/3),174+43*sin(i*PI/3),16,16,'#344457')
    ellipse(117,174,6,6,'#333332')
    ink(108,291,30,'MAJESTIC',184)
  })
  tile(corn,(w,h)=>{
    grad(0,0,w,h,['#48172a','#92312b','#f1bb77'])
    for(let i=0;i<16;i++){
      const x=i*w/15
      c.beginPath();c.moveTo(102,93);c.lineTo(x,i%2?0:h);c.lineTo(x+16,i%2?0:h);c.closePath();c.fillStyle='#fff6d31f';c.fill()
    }
    ink(101,21,22,'FRESH',147,'#ffdda3')
    rect(54,66,96,54,'#f8e2bf')
    for(let k=0;k<5;k++)rect(54+20*k,67,11,52,'#c04035')
    for(let i=0;i<53;i++){
      const a=101+(random()-.5)*87,b=44+random()*23+Math.abs(a-102)*.22
      ellipse(a,b,6.5,4.3,['#fcd374','#f6df92','#fff3c4'][i%3])
    }
    ink(101,142,23,'POPCORN',169,'#651729')
  })
  tile(projector,(w,h)=>{
    grad(0,0,w,h,['#313747','#4c5767','#b58143'])
    ink(108,26,24,'CANTON',194,'#ffe8b7')
    ink(108,53,14,'M A J E S T I C',178)
    for(const x of [83,124]){
      ellipse(x,97,19,19,'#221c26');ellipse(x,97,11,11,'#b89c65')
      ellipse(x,97,4,4,'#29212c')
    }
    rect(61,117,87,42,'#211e22');rect(77,156,12,11,'#211e22');rect(128,156,12,11,'#211e22')
    rect(146,128,14,17,'#211e22');rect(157,124,7,24,'#211e22')
    c.beginPath();c.moveTo(164,127);c.lineTo(216,104);c.lineTo(216,163);c.lineTo(164,144);c.fillStyle='#ffe7a177';c.fill()
    ink(108,198,24,'THEATRE',175,'#fff2ca')
  })
  tile(slate,(w,h)=>{
    rect(0,0,w,h,'#101217')
    ink(104,40,28,'MAJESTIC',173);ink(104,77,17,'T H E A T R E',172)
    rect(18,99,172,2,'#f5e2c8');ink(104,132,19,'BOX OFFICE',177)
    for(let i=0;i<5;i++)rect(36,167+i*10,i%2?100:133,1.6,'#d7cbb9')
  })
  tile(hedge,(w,h)=>{
    grad(0,0,w,h,['#788339','#465524','#1f2718'])
    for(let i=0;i<4400;i++)ellipse(random()*w,random()*h,1+random()*4,1+random()*2,['#9ea0517a','#252e1ea2','#cad78249','#374b199f'][i%4])
  })
  tile(recess,(w,h)=>grad(0,0,w,h,['#150f18','#58443a','#111219'],true))
  atlas.update()
  return atlas
}

export function makeWestDetail(scene,terrain,low=false){
  const atlas=paint(scene,low),ground=terrain.ground
  const material=new B.StandardMaterial('2 and 62 North Main',scene)
  material.diffuseTexture=atlas
  material.specularColor=new B.Color3(.046,.044,.043)
  material.ambientColor=new B.Color3(.12,.12,.12)
  material.maxSimultaneousLights=2
  // Local coordinates run from a viewer's left to right along the wall.
  // Positive depth projects toward the curb. The host renders the structural roof.
  const out=[],zones=[]
  let p,d
  function start(){d={pos:[],idx:[],col:[],uv:[]}}
  function finish(name,range){
    const m=new B.Mesh(name,scene),v=new B.VertexData()
    v.positions=d.pos;v.indices=d.idx;v.colors=d.col;v.uvs=d.uv;v.normals=[]
    B.VertexData.ComputeNormals(d.pos,d.idx,v.normals)
    v.applyToMesh(m)
    m.material=material;m.isPickable=false;m.metadata={caster:true}
    m.receiveShadows=true;m.addLODLevel(range,null);m.freezeWorldMatrix();out.push(m)
  }
  function frame([x,z],[X,Z],base){
    const len=hypot(X-x,Z-z),a=(X-x)/len,b=(Z-z)/len
    p=(u,y,r=0)=>[x+u*a+r*b,base+y,z+u*b-r*a]
    return len
  }
  function barrier(a,b,l,r){
    const ps=[p(a,0,l),p(a,0,r),p(b,0,r),p(b,0,l)]
    const x=ps.map(t=>t[0]),z=ps.map(t=>t[2])
    zones.push([min(...x),min(...z),max(...x),max(...z)])
  }
  function quad(a,b,c,e,col=white,t=solid,dark=.92,light=1,u0=0,u1=1,f0=0,f1=1){
    const [x,y,w,h]=t,i=d.pos.length/3
    const r=(col>>16)/255,g=((col>>8)&255)/255,l=(col&255)/255
    const L=(x+2+u0*(w-4))/2048,R=(x+2+u1*(w-4))/2048
    const D=1-(y+h-2-f0*(h-4))/1024,H=1-(y+h-2-f1*(h-4))/1024
    d.pos.push(...a,...b,...c);d.idx.push(i,i+1,i+2)
    d.col.push(r*dark,g*dark,l*dark,1,r*dark,g*dark,l*dark,1,r*light,g*light,l*light,1)
    d.uv.push(L,D,R,D,R,H)
    if(e){d.pos.push(...e);d.idx.push(i,i+2,i+3);d.col.push(r*light,g*light,l*light,1);d.uv.push(L,H)}
  }
  function face(a,b,y,h,r,...args){quad(p(a,y,r),p(b,y,r),p(b,h,r),p(a,h,r),...args)}
  function box(a,b,y,h,l,r,col,t=solid,both=false){
    face(a,b,y,h,r,col,t,.8,1)
    quad(p(a,y,l),p(a,y,r),p(a,h,r),p(a,h,l),col,solid,.64,.88)
    quad(p(b,y,r),p(b,y,l),p(b,h,l),p(b,h,r),col,solid,.73,.93)
    quad(p(a,h,r),p(b,h,r),p(b,h,l),p(a,h,l),col)
    if(both||!low)quad(p(a,y,l),p(b,y,l),p(b,y,r),p(a,y,r),col,solid,.52,.54)
    if(both)face(b,a,y,h,l,col,t)
  }
  function pole(u,y,z,r,R,h,col,N=8){
    const v=(a,t,s)=>p(u+sin(a)*s,y+t,z+cos(a)*s)
    for(let k=0;k<N;k++){
      const a=2*PI*k/N,b=2*PI*(k+1)/N
      quad(v(a,0,r),v(b,0,r),v(b,h,R),v(a,h,R),col,solid,.83,1)
    }
  }
  function globe(u,y,z,r,col,N=low?6:8){
    for(let k=-2;k<2;k++){
      const a=k*PI/4,b=(k+1)*PI/4
      pole(u,y+r*sin(a),z,.001+r*cos(a),.001+r*cos(b),r*(sin(b)-sin(a)),col,N)
    }
  }
  function cable(a,b,r,col){
    const [x,y,z]=a,[X,Y,Z]=b
    const m=(u,v,w)=>p(x+u,y+v,z+w),n=(u,v,w)=>p(X+u,Y+v,Z+w)
    // Two crossed ribbons span the plane transverse to the dominant axis.
    // Skipping the parallel ribbon also avoids zero-area faces on level runs.
    const axes=[Math.abs(X-x),Math.abs(Y-y),Math.abs(Z-z)]
    const skip=axes.indexOf(max(...axes))
    const offsets=[[r,0,0],[0,r,0],[0,0,r]]
    for(let k=0;k<3;k++){
      if(k===skip)continue
      const [u,v,w]=offsets[k]
      const v1=m(-u,-v,-w),v2=m(u,v,w),v3=n(u,v,w),v4=n(-u,-v,-w)
      quad(v1,v2,v3,v4,col);quad(v4,v3,v2,v1,col)
    }
  }
  // Keep the scale of each course near 8.4 cm even on very narrow piers.
  function clay(a,b,y,h,r,tint=white){
    const nx=ceil((b-a)/4.04),ny=ceil((h-y)/2.69)
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const l=a+4.04*i,v=y+2.69*j
      face(l,min(b,l+4.04),v,min(h,v+2.69),r,tint,brick,v<.1?.65:.99,1,0,min(1,(b-l)/4.04),0,min(1,(h-v)/2.69))
    }
  }
  function shrub(u,y,z,rx,h,rz){
    const n=low?6:9
    for(let k=0;k<n;k++){
      const t=(a,r,v)=>p(u+rx*r*sin(a),y+v*h,z+rz*r*cos(a))
      const a=k*2*PI/n,b=a+2*PI/n
      quad(t(a,.72,0),t(b,.72,0),t(b,1,.45),t(a,1,.45),white,hedge,.48,.85,k/n,(k+1)/n,0,.6)
      quad(t(a,1,.45),t(b,1,.45),t(b,.76,.89),t(a,.76,.89),white,hedge,.85,1,k/n,(k+1)/n,.6,1)
      quad(t(a,.76,.89),t(b,.76,.89),p(u,y+h,z),null,white,hedge,.92,1)
    }
  }
  function plaque(u,y,z){
    const N=low?24:40
    function at(a,r){return p(u+cos(a)*1.12,y+.691*sin(a),r)}
    for(let k=0;k<N;k++){
      const a=k*PI*2/N,b=(k+1)*PI*2/N
      const i=d.uv.length
      quad(p(u,y,z),at(a,z),at(b,z),null,white,oval,1,1)
      // Circular fan samples the oval artwork without alpha sorting.
      for(const [j,dx,dy] of [[0,0,0],[1,cos(a),sin(a)],[2,cos(b),sin(b)]]){
        d.uv[i+j*2]=(oval[0]+oval[2]*(.5+.488*dx))/2048
        d.uv[i+j*2+1]=1-(oval[1]+oval[3]*(.5-.479*dy))/1024
      }
      quad(at(a,z-.07),at(b,z-.07),at(b,z),at(a,z),0xbcad9c)
    }
  }
  function officeBay(u,r,i,door){
    const left=u-r,right=u+r,top=7.53
    // Windows sit back from the curved brick soffits and masonry returns.
    face(left,right,-.18,top,.085,0x5d4838,recess,.75,.88)
    if(door){
      const w=1.17
      for(const side of [-1,1]){
        const x=u+side*w*.49
        face(x-.53,x+.53,.1,2.35,.16,0x76645d,glass)
        box(x-.58,x+.58,.025,.23,.14,.2,bronze)
        box(x-.55,x+.55,.92,1,.14,.21,bronze)
        box(x-.48*side-.024,x-.48*side+.024,.84,1.37,.21,.3,0xb9a681)
      }
      box(u-.04,u+.04,0,2.46,.13,.22,bronze)
      box(left,right,2.35,2.47,.14,.22,bronze)
      face(left+.11,right-.11,2.48,3.02,.13,0x9b8e78,glass)
      box(left-.23,right+.23,2.98,3.68,.22,1.89,0x643829,solid,true)
      clay(left-.23,right+.23,2.98,3.68,1.9)
      box(left-.3,right+.3,3.68,3.775,.22,1.94,0x5d4435)
      face(u-1.2,u+1.2,3.05,3.63,1.926,white,civic)
      pole(u,3.77,1.66,.124,.068,.31,bronze)
      globe(u,4.25,1.66,.225,0xf7f2db)
    }
    for(let level=0;level<2;level++){
      const y=level?4.32:.17,h=level?top-.08:2.9
      if(level||!door){
        const pane=i%3===0?0x99969c:level?0xb2adb0:0x8c969a
        for(let j=0;j<3;j++){
          const a=left+.09+j*(2*r-.18)/3,b=a+(2*r-.18)/3
          face(a,b,y,h,.115,(i+j+level)%4?pane:0x5b6573,glass,.85,1)
          if(j)box(a-.028,a+.028,y,h,.11,.167,0x251b1b)
        }
        box(left,right,y-.11,y,.095,.185,bronze)
        box(left,right,h,h+.085,.095,.185,bronze)
      }
    }
    if(!door)face(left,right,2.98,4.24,.14,0x423437,black)
    for(const a of [left,right])box(a-.052,a+.052,-.18,top,.1,.208,bronze)
    // Segmental brick arch with an extruded inner face and radial joints.
    const N=i>=10?(low?8:12):low?12:27
    for(let k=0;k<N;k++){
      const arc=(j,ext,z)=>{const a=PI*(1-j/N);return p(u+(r+ext)*cos(a),top+(1.26+ext)*sin(a),z)}
      const a=arc(k,0,.55),b=arc(k+1,0,.55)
      quad(b,a,arc(k,0,.089),arc(k+1,0,.089),0x6e3826)
      quad(a,b,arc(k+1,.21,.55),arc(k,.21,.55),[0xad5a42,0x99452c,0x92442b,0xab5737][k%4])
      if(!low&&i<10)quad(arc(k,0,.556),arc(k+.068,0,.556),arc(k+.068,.21,.556),arc(k,.21,.556),0xb98261)
      const c=arc(k,.21,.547),e=arc(k+1,.21,.547)
      quad(c,e,[e[0],p(0,9.34)[1],e[2]],[c[0],p(0,9.34)[1],c[2]],white,brick,.83,1,k/N,(k+1)/N,0,.27)
    }
    clay(left,right,top,9.34,.091,0xaa9992)
    for(const [a,s] of [[left,1],[right,-1]]){
      const l=p(a,0,.147),b=p(a,0,.552),c=p(a,top,.552),e=p(a,top,.147)
      quad(...(s>0?[b,l,e,c]:[l,b,c,e]),0x8e7d75,brick,.6,.8,0,.11)
    }
  }
  function hall(){
    const poly=[[-29.14,-55.63],[-29.31,-34.42],[-53.36,-34.53],[-53.27,-55.86]]
    const Y=max(...poly.map(([x,z])=>ground(x,z)))
    start()
    for(let i=0;i<4;i++){
      const L=frame(poly[i],poly[(i+1)%4],Y)
      const front=i===0,north=i===1,side=front||i===2
      const count=side?4:5,begin=north?4.6:side?3.1:2.9,end=side?L-3.1:L-2.6
      const dx=(end-begin)/count,r=(dx-.57)/2
      // The north elevation is offset to leave the brick corner and oval seal.
      function pier(a,b){
        if(a>=b)return
        clay(a,b,-.54,9.34,.553)
      }
      clay(-.095,L+.095,7.46,9.41,.071,0x877268)
      pier(-.583,begin+.285)
      for(let j=0;j<count;j++){
        const u=begin+dx*(.5+j),door=(front&&j===1)||(i===2&&j===2)
        officeBay(u,r,i*5+j,door)
        pier(u+r,j+1===count?L+.583:u+dx-r)
      }
      clay(-.59,L+.59,9.34,10.61,.551)
      box(-.56,L+.56,9.3,9.425,.49,.604,0x753822)
      box(-.56,L+.56,9.42,9.48,.5,.631,0xa34b31)
      box(-.56,L+.56,10.48,10.685,.41,.57,0x733829)
      box(-.59,L+.59,10.675,10.77,-.16,.6,0x543a37,solid,true)
      const b=begin-.14,e=end+.14
      box(b,e,9.49,10.77,.53,.715,0x864531)
      clay(b,e,9.49,10.77,.726)
      box(b-.03,e+.03,10.76,10.86,-.15,.78,0x463637,solid,true)
      barrier(-.53,L+.53,0,.58)
      if(north){
        plaque(2.1,4.18,.64)
        pole(4.4,-.25,2.38,.087,.037,13.25,0xb9aca1,10)
        pole(4.4,-.25,2.38,.25,.11,.38,0x8c8472)
        globe(4.4,13.074,2.38,.132,0xd4a358)
        cable([4.46,.84,2.38],[4.44,12.98,2.38],.009,0xa8a296)
        barrier(4.16,4.64,2.13,2.6)
        for(let k=0;k<10;k++)shrub(5.93+k*1.69,-.24,1.01,.94,.7,.46)
        barrier(5.02,L-2,.54,1.48)
      }
      if(front){
        const mid=begin+dx*1.5
        for(let j=0;j<13;j++){
          const u=1.42+j*1.49
          if(Math.abs(u-mid)<2.21)continue
          shrub(u,-.22,1.05,.83,.94+.06*cos(j*2),.57)
          barrier(u-.66,u+.66,.55,1.58)
        }
        for(const a of [mid-2.02,mid+2.02]){
          pole(a,-.14,1.34,.24,.34,.51,0x555456)
          pole(a,.36,1.34,.37,.37,.07,0x444448)
          shrub(a,.412,1.34,.363,.355,.34)
          barrier(a-.34,a+.34,.99,1.69)
        }
        // A shallow amber strip is the canopy light, set back inside its fascia.
        quad(p(mid-1,2.974,.6),p(mid+1,2.974,.6),p(mid+1,2.974,1.64),p(mid-1,2.974,1.64),0xead697)
      }
      if(i===2){
        // Lattice radio mast projects above the parking-lot side of the building.
        const u=1.2,R=.413,H=17
        const v=(j,y)=>[u+R*cos(j*2*PI/3),y,1.14+R*sin(j*2*PI/3)]
        for(let j=0;j<3;j++){
          const [x,,z]=v(j,0)
          pole(x,-.4,z,.039,.03,H+.4,0x858184,6)
          for(let y=0;y<H;y+=1){
            cable(v(j,y),v(j+1,y),.02,0x757578)
            cable(v(j,y+j%2),v(j+1,y+1-j%2),.023,0x8b8a87)
          }
        }
        pole(u,16.8,1.14,.049,.021,2.59,0xbab4a8)
        barrier(.8,1.66,.56,1.63)
      }
    }
    // Low rooftop equipment at the center of the square roof.
    frame(poly[0],poly[1],Y)
    for(const u of [9.15,11.32]){
      box(u-1,u+1,10.49,11.23,-13.1,-11.32,0xaaa9a6,solid,true)
      box(u-1.07,u+1.07,11.22,11.32,-13.2,-11.19,0xd5cfc3,solid,true)
      face(u-.86,u+.86,10.65,11.08,-11.306,0x4f5260)
      for(let j=0;j<4;j++)face(u-.85,u+.85,10.68+j*.1,10.7+j*.1,-11.295,0x909392)
    }
    finish('Canton City Hall · 2 North Main',low?215:345)
  }
  // Center lines follow the seven individual roof divisions used by
  // downtown.js. Depth here starts at the *structural* face, not the curb.
  const run=hypot(.17,71.51),point=u=>[-42.18-u*.17/run,-3.11+u*71.51/run]
  function neighbors(){
    const dark=0x192028,gold=0xd3a259,ivory=0xf6ebd7,green=0x174539
    function shop(a,b){
      const mid=(a+b)*.5,[x,z]=point(mid)
      frame([x,z],point(b),ground(x,z))
    }
    // Shop signs have a raised lower ledge so that the top edge of the
    // glass reads in shallow light. Keep the main fascia behind the frame.
    function board(w,paint,edge){
      face(-w,w,2.96,3.82,.352,white,paint,1.03,1.2)
      for(const y of [2.94,3.81])box(-w-.018,w+.018,y,y+.046,.25,.408,edge)
      for(const k of [-1,1])face(k*w-.022,k*w+.022,2.96,3.81,.366,edge)
    }
    function jamb(u,paint){
      for(const k of [-1,1]){
        const x=u+.59*k
        box(x-.054,x+.054,.01,2.944,.16,.319,paint)
        face(x-.01,x+.004,.13,2.91,.325,0xa9ac9f)
      }
      for(const [y,h] of [[.075,.207],[.797,.874],[2.211,2.321],[2.826,2.899]])face(u-.565,u+.565,y,h,.235,paint)
      face(u-.51,u+.5,.868,.885,.238,0xb8aea2)
    }
    // Simple turned pots and foliage, kept entirely within the recess at
    // either end of each window. No freestanding obstacles on the sidewalk.
    function urn(u,h,r,body,evergreen=false){
      const z=.326+r
      pole(u,.011,z,r*.63,r,h,body,7)
      pole(u,h-.066,z,r+.016,r+.016,.077,body,7)
      shrub(u,h-.022,z,r*1.15,r*1.42,r*1.1)
      if(evergreen){
        pole(u,h+.042,z,r*.9,.017,r*3,0x345138,8)
        pole(u,h+.277,z,r*.7,.009,r*2.68,0x476446,8)
      }
    }
    shop(0,8.5)
    board(3.84,fuller,green)
    jamb(0,green)
    for(const side of [-1,1]){
      const center=side*2.42
      for(let i=0;i<4;i++){
        const x=center-1.735+.866*i
        face(x,x+.862,-.21,.588,.313,white,marble,.73,1.12)
      }
      box(center-1.74,center+1.74,.576,.625,.21,.362,green)
      face(center-1.733,center+1.733,.614,.626,.368,0xe1b671)
      face(center-1.73,center+1.73,2.416,2.919,.282,white,fanLight,.9,.88)
      for(let j=0;j<3;j++){
        const u=center+(j-1)*1.726
        face(u-.023,u+.023,.59,2.927,.306,green)
        face(u+.011,u+.027,.61,2.9,.31,gold)
      }
      urn(side*1.009,.395,.211,0x473d35)
    }
    // Black rubber mat with hot-stamped lines by the central door.
    const mat=(x,r)=>{
      const [a,,z]=p(x,0,r);return [a,ground(a,z)+.067,z]
    }
    quad(mat(-.78,1.46),mat(.78,1.46),mat(.78,.32),mat(-.78,.32),dark)
    for(const z of [.45,1.35])quad(mat(-.68,z+.022),mat(.68,z+.022),mat(.68,z),mat(-.68,z),0x7e704f)
    shop(8.5,15.5)
    board(3.13,chamber,0x11191d)
    const door=-2.282
    jamb(door,0x18558b)
    for(const y of [1.58,2.018])face(door-.508,door+.508,y,y+.039,.237,0x18558b)
    face(door-.02,door+.02,.88,2.215,.237,0x18558b)
    for(const k of [-1,1]){
      // The swan-neck sign lights turn downward, clear of the transom.
      const x=k*2.52
      const arc=j=>[x,3.935+.27*sin(PI*j/7),.329+.628*j/7]
      for(let i=0;i<7;i++){
        const A=arc(i),Z=arc(i+1)
        const line=(a,v)=>p(a[0]+v,a[1],a[2])
        const a=line(A,-.02),b=line(A,.02),c=line(Z,.02),d=line(Z,-.02)
        quad(a,b,c,d,dark);quad(d,c,b,a,dark)
      }
      pole(x,3.776,.947,.158,.038,.173,dark,8)
      face(x-.115,x+.115,3.756,3.791,1.008,0xffe8ae,solid,1.35,1.38)
    }
    for(const x of [-3.143,-1.285])urn(x,.621,.215,0x26272a,true)
    for(const y of [.318,.41,2.889])face(-1.591,3.179,y,y+.047,.31,dark)
    face(-1.557,3.157,2.448,2.894,.29,white,fanLight,.77,.95)
    // Georgia Rae’s and Di’s. Paired picture window LEDs, cladding seams,
    // dark stone kick plates, and small highlights on the metal reveals.
    for(const [a,b,dx,trim] of [[15.5,24.7,-.092,0x27282a],[40.65,48.85,2.132,0x893752]]){
      shop(a,b)
      const half=(b-a)/2
      jamb(dx,trim)
      for(const [x,r] of [[-half+.338,dx-.712],[dx+.712,half-.338]]){
        if(r-x<.1)continue
        box(x,r,.298,.398,.17,.336,trim)
        face(x,r,.39,.403,.338,0xddd6bf)
        face(x,r,2.798,2.851,.321,0xffe4b2,solid,1.21,1.43)
        for(let i=0,n=ceil((r-x)/1.3);i<n;i++){
          const m=x+(r-x)*i/n
          face(m,m+.015,.408,2.787,.274,0xbab9b7)
        }
      }
      if(a===15.5){
        for(let u=-half+.58;u<=half-.58;u+=.193)
          if(Math.abs(u)>2.98)face(u,u+.015,2.945,3.831,.269,0x565459)
        for(const s of [-1,1])face(s*3.012-.439,s*3.012+.439,3.425,3.447,.332,0xbcbfc1)
      }else{
        face(-2.157,-1.698,3.021,3.78,.331,white,diMark)
        for(const s of [-1,1]){
          const u=s*(half-.32)
          quad(p(u-.018,2.55,1.32),p(u+.018,2.55,1.32),p(u+.018,3.018,.222),p(u-.018,3.018,.222),ivory)
        }
      }
    }
    shop(48.85,59.8)
    board(4.682,antique,0x1a4c3c)
    jamb(0,green)
    for(const k of [-1,1]){
      const x=k*2.911
      face(x-2.157,x+2.157,2.44,2.903,.304,0xf2fff4,fanLight,.95,1)
      // Inset paneled base to the two different display windows.
      for(let j=-2;j<=2;j++){
        const u=x+j*.871
        face(u-.424,u+.424,.031,.308,.323,green)
        face(u-.364,u+.364,.064,.259,.327,0x56816d)
        face(u-.351,u+.351,.077,.247,.331,0x264a39)
      }
      box(x-2.214,x+2.214,.311,.374,.24,.36,ivory)
      for(const u of [x-2.17,x,x+2.17]){
        face(u-.037,u+.037,.36,2.908,.317,green)
        face(u-.017,u+.017,.37,2.882,.322,0x9aab92)
      }
      urn(k*4.71,.47,.235,0x9e5639,true)
    }
    shop(59.8,run)
    jamb((run-59.8)*(-.12),0x5f281c)
    const half=(run-59.8)/2
    for(const k of [-1,1]){
      const v=half*k-k*.39
      face(v-.107,v+.107,.399,2.292,.276,0x873f2b)
      for(let j=0;j<6;j++){
        const y=.419+j*.307
        face(v-.084,v+.084,y,y+.252,.28,j%2?0xdbc38c:0xac5e41)
        quad(p(v-.064,y+.125,.283),p(v,y+.044,.283),p(v+.064,y+.125,.283),p(v,y+.206,.283),j%2?0x32534e:0x87321b)
      }
    }
  }
  function majestic(){
    start()
    const base=ground(...point(37.8)),L=frame(point(24.7),point(40.65),base)
    const x=L-2.85,H=12.65-base
    // The retained roof is a merged block. The theatre is a long dark
    // storefront with the short suspended entrance canopy at its north end.
    clay(0,L,4.32,H,.103,0xffece4)
    for(let i=0;i<4;i++){
      const a=L*i/4,b=L*(i+1)/4
      face(a,b,-.4,3.28,.156,white,terrazzo,.56,1)
      face(a,b,3.28,4.48,.157,0xc9cbd1,black,.93,.96)
      face(a,b,.007,.18,.185,0x111119)
      face(a,a+.015,-.32,4.48,.161,0x121315)
    }
    for(const y of [H-.82,H-.61,H-.38,H-.26,H-.11]){
      box(0,L,y,y+.1,.106,y<H-.4?.245:.38,y<H-.4?0x8f4733:0x5a3a30)
    }
    box(-.02,L+.02,H-.03,H+.068,.03,.429,0x46342a)
    for(let i=0;i<6;i++){
      const u=1.275+i*2.676,w=.618,y=5.22,h=8.73
      box(u-w-.066,u+w+.066,y-.07,h,.1,.158,0x5b2c24)
      face(u-w,u+w,y,h,.167,white,drapes,.89,.95)
      box(u-.026,u+.026,y,h,.16,.194,0x4e241e)
      box(u-w,u+w,y+1.72,y+1.796,.163,.198,0x4d211e)
      box(u-w-.15,u+w+.15,y-.12,y,.107,.282,0x965738)
      // Shallow segmental head, with an individual voussoir over each opening.
      for(let j=0;j<12;j++){
        const arch=(k,r)=>p(u+(w+.08+r)*cos(k*PI/12),h+(.124+r)*sin(k*PI/12),.2)
        quad(arch(j,0),arch(j,.194),arch(j+1,.194),arch(j+1,0),[0x94422d,0x753b27,0x834630,0xa6523b][j%4])
        quad(p(u,h-.018,.172),arch(j,0),arch(j+1,0),null,0x52291e)
      }
    }
    // Shadow lines beneath the limestone ledge, the polished sill and
    // vertical joints where the granite cladding turns into the lobby.
    for(const [y,h,t] of [[.182,.208,0x64636a],[3.23,3.284,0x6d7073],[3.286,3.32,0x151216],[4.388,4.473,0x28272a]])
      box(0,L,y,h,.116,.212,t)
    for(let i=0;i<9;i++){
      const u=.05+i*(x-2.35)/8
      face(u,u+.016,.204,3.22,.165,0x0f1011)
      face(u+.018,u+.032,.204,3.22,.166,0x535557)
    }
    // Projecting brass edges frame a print in the same palette as the
    // production on the indoor screen. Permanent trim is distinct from art.
    for(const [u,art] of [[2.05,projector],[6.4,corn],[9.42,poster]]){
      box(u-.72,u+.72,.64,2.54,.155,.296,0x181720)
      box(u-.647,u+.647,.71,2.46,.28,.314,0x9f815c)
      face(u-.598,u+.598,.76,2.41,.328,white,art)
      for(const k of [-1,1]){
        const bar=u+.678*k
        face(bar-.029,bar+.029,.675,2.491,.36,0x756958)
        face(bar-.003,bar+.008,.682,2.484,.362,0xe8d1a0)
      }
      box(u-.77,u+.77,2.493,2.596,.147,.452,0x2c2929)
      face(u-.619,u+.619,2.471,2.496,.415,0xffdda3,solid,1.31,1.43)
      if(art===poster)face(u-.635,u+.635,.496,.694,.304,white,brassPlate,1,1.14)
    }
    // Light through the glass, double doors, transoms, frame and kick plates.
    const w=2.06
    face(x-w-.085,x+w+.085,-.18,3.11,.189,0x101014)
    face(x-w+.08,x+w-.08,.105,2.755,.211,white,lobby,.82,1)
    for(let i=-2;i<=2;i++){
      const u=x+i*.993
      box(u-.036,u+.036,-.04,2.91,.202,.305,0x151519)
    }
    box(x-w,x+w,2.16,2.246,.201,.321,0x171519)
    for(let i of [-1,1]){
      const a=x+i*.49
      box(a-.465,a+.465,-.06,.285,.21,.31,0x272425)
      box(a-.46,a+.46,.81,.893,.21,.335,0x262425)
      box(x+i*.12-.022,x+i*.12+.022,.805,1.29,.31,.399,0xac9480)
      face(x+i*.12-.008,x+i*.12+.008,.845,1.262,.404,0xffedc9)
      for(let j=0;j<3;j++){
        const y=.364+j*.753,u=x+i*.953
        face(u-.027,u+.027,y,y+.119,.337,0x837972)
      }
      face(a-.401,a+.404,.258,.27,.316,0x65645f)
    }
    face(x-.175,x+.175,2.54,2.84,.34,white,houseNo)
    // Satin curved prism. Three faces have separate texture coordinates so
    // the title follows the arc without wrapping onto the side returns.
    const top=4.56,bottom=3.03,R=2.434,depth=1.45
    const N=low?24:40
    const arc=(q,y,e=0)=>p(x+(R+e)*sin(q),y,depth+(1.05+e)*cos(q))
    for(let j=0;j<N;j++){
      const a=-PI/2+PI*j/N,b=a+PI/N
      const left=j/N,right=(j+1)/N
      if(left>=.125&&right<=.875)
        quad(arc(a,bottom),arc(b,bottom),arc(b,top),arc(a,top),white,canopy,.88,1,(left-.125)/.75,(right-.125)/.75)
      else quad(arc(a,bottom),arc(b,bottom),arc(b,top),arc(a,top),coal)
      quad(arc(a,top),arc(b,top),p(x,top,.44),null,0x38383c)
      quad(arc(b,bottom),arc(a,bottom),p(x,bottom,.44),null,0x18171d)
      for(const y of [bottom,top-.043])quad(arc(a,y,.012),arc(b,y,.012),arc(b,y+.043,.012),arc(a,y+.043,.012),0x101014)
    }
    for(const side of [-1,1]){
      const a=x+side*R,s=side<0?.16:depth,t=side<0?depth:.16
      quad(p(a,bottom,s),p(a,bottom,t),p(a,top,t),p(a,top,s),coal)
      quad(p(a,top,s),p(a,top,t),p(x,top,.44),null,0x343339)
      quad(p(a,bottom,t),p(a,bottom,s),p(x,bottom,.44),null,0x17171a)
      cable([x+side*1.43,top,2.14],[x+side*1.63,6.97,.118],.014,0xa99d90)
      box(x+side*1.63-.05,x+side*1.63+.05,6.91,7.035,.098,.214,bronze)
    }
    box(x-R,x+R,bottom,top,.1,.5,coal)
    // Recessed downlights and metal seams reveal the underside on approach.
    for(let j=-3;j<=3;j++){
      const u=x+j*.59,t=1.91-.066*j*j
      const patch=(r,y,color,bright=1)=>quad(p(u-r,y,t-r),p(u+r,y,t-r),p(u+r,y,t+r),p(u-r,y,t+r),color,solid,bright,bright)
      patch(.116,bottom-.011,0x514943)
      patch(.082,bottom-.018,0xffedca,1.5)
      if(j<3){
        const r=u+.29
        quad(p(r,bottom-.003,.24),p(r+.016,bottom-.003,.24),p(r+.016,bottom-.003,t+.24),p(r,bottom-.003,t+.24),0x4d4b48)
      }
    }
    // Three columns of black inlaid stars on a light walkway. Sample
    // elevation for each point so the artwork stays above the sloping curb.
    const tread=(u,v,t=.063)=>{
      const [a,,b]=p(u,0,v);return [a,ground(a,b)+t,b]
    }
    for(let i=-1;i<=1;i++)for(let j=0;j<4;j++){
      const u=x+i*1.16,v=.5+j*.804,a=u-.574,b=u+.574
      quad(tread(a,v+.396),tread(b,v+.396),tread(b,v-.396),tread(a,v-.396),0xb7ada3)
      const k=q=>{
        const angle=PI*2*q/10+.5*PI,r=q%2?.158:.368
        return tread(u+r*cos(angle),v+r*sin(angle),.076)
      }
      for(let n=0;n<10;n++)quad(tread(u,v,.076),k(n+1),k(n),null,0x242328)
    }
    // Four chrome stanchions, velvet rope and sidewalk display board.
    const sign=1.64
    for(let i of [-1,1]){
      for(let off of [.4,2]){
        const a=x+i*off
        pole(a,-.04,sign,.146,.142,.11,0x67686a)
        pole(a,.07,sign,.032,.026,.99,0xb7b8b8)
        globe(a,1.076,sign,.057,0xdbd8cb,low?5:8)
      }
      let last
      for(let j=0;j<=9;j++){
        const t=j/9,c=[x+i*(.4+t*1.6),1.04-1.85*t*(1-t),sign+.056*sin(t*PI)]
        if(j)cable(last,c,.024,0x75222c)
        last=c
      }
      barrier(x+(i<0?-2.05:.35),x+(i<0?-.35:2.05),sign-.09,sign+.1)
    }
    box(x-.35,x+.35,.27,1.41,sign-.045,sign+.06,0xbcc0c2,solid,true)
    face(x-.308,x+.308,.33,1.34,sign+.069,white,slate)
    box(x-.44,x+.44,.133,.17,sign-.03,sign+.025,0xb8b3a9)
    barrier(x-.415,x+.415,sign-.125,sign+.115)
    barrier(0,L,0,.221)
    neighbors()
    finish('62 North Main · Majestic Theatre',low?231:375)
  }
  hall()
  majestic()
  function blocked(x,z,r=.3){
    if(x+r< -56||x-r> -26||z+r< -57||z-r>39||(z-r> -31&&z+r<21))return false
    for(const [a,b,c,e] of zones)if(x+r>a&&x-r<c&&z+r>b&&z-r<e)return true
    return false
  }
  return {blocked,meshes:out,zones}
}
