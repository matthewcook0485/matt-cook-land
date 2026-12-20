// Jones Park furnishing studies. Original geometry and a single generated atlas.
// Metres, +z north. Angles are radians clockwise from north. On lamps, the
// heading points from the shaft to the tip of the banner arms.
const B=BABYLON
const {cos,sin,hypot,PI}=Math, TAU=2*PI
const salt=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
const regions={
  paint:[512,0,512,504], diamonds:[0,192,252,314], table:[256,192,248,314],
  flag:[0,512,248,504], street:[256,512,248,504], stone:[512,512,252,252],
  flute:[768,512,252,252], white:[512,768,120,252], leaf:[640,768,124,252], lens:[768,768,252,252]
}
for(let i=0;i<4;i++)regions['slat'+i]=[0,i*48,504,48]

function detailAtlas(scene,low){
  if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined')return null
  const size=low?512:1024
  const tex=new B.DynamicTexture('Jones Park • paint, casting and woven wire',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE
  tex.anisotropicFilteringLevel=low?2:8
  const c=tex.getContext(),rand=salt(126828)
  c.save();c.scale(size/1024,size/1024)
  function fill(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h=w,a=0){
    c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fillStyle=color;c.fill()
  }
  function curve(color,d,...v){
    c.beginPath();c.moveTo(v[0],v[1]);c.bezierCurveTo(...v.slice(2))
    c.lineWidth=d;c.strokeStyle=color;c.stroke()
  }
  function patch(key,fn){
    const [x,y,w,h]=regions[key]
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    fn(w,h);c.restore()
  }
  function grad(w,h,colors){
    const g=c.createLinearGradient(0,0,w,h)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  fill('#dddcd6',0,0,1024,1024)
  // Sun-faded enamel. Light scuffs run with each board, stopping at the cut ends.
  for(let i=0;i<4;i++)patch('slat'+i,(w,h)=>{
    fill(grad(0,h,['#426e64','#1c524a','#1c544f','#23574d','#113d36']),0,0,w,h)
    for(let j=0;j<140;j++){
      c.globalAlpha=rand()*.11
      fill(j%2?'#aec9a2':'#0c252b',rand()*w,rand()*h,rand()*109,rand()*2.1)
    }
    for(let j=0;j<42;j++){
      c.globalAlpha=rand()*.41
      fill('#bebfab',rand()*w,(j%2?41:2)+rand()*5,rand()*8,.3+rand())
    }
  })
  for(const type of ['diamonds','table'])patch(type,(w,h)=>{
    fill('#151921',0,0,w,h)
    const table=type==='table',dx=table?14:21,dy=table?14:17.45
    for(let j=0;j<=h/dy+1;j++)for(let i=-1;i<=w/dx+1;i++){
      const x=i*dx+dx/2*(j%2),y=j*dy
      if(table){
        oval('#464c4d',x,y+1.7,4.1);oval('#090d12',x,y,4.1)
      }else{
        for(let d=0;d<2;d++){
          c.beginPath();c.moveTo(x,y-7+d);c.lineTo(x+7.9,y+d);c.lineTo(x,y+7+d)
          c.lineTo(x-7.9,y+d);c.closePath()
          c.strokeStyle=d?'#24282c':'#757e85';c.lineWidth=4-d*1.4;c.stroke()
          c.fillStyle='#0d1014';c.fill()
        }
      }
    }
  })
  patch('stone',(w,h)=>{
    fill(grad(0,h,['#efe8d7','#c4bcac','#cec9bc','#a8a393']),0,0,w,h)
    for(let i=0;i<62;i++){
      c.globalAlpha=rand()*.14
      fill(i%2?'#473d31':'#dddcd7',w*rand(),h*rand()-.24*h,1+rand()*6,rand()*h)
    }
    c.globalAlpha=1
    for(let i=1;i<4;i++){
      fill('#928976',i*w/4-4,0,5,h)
      fill('#e5dcca',i*w/4+1,0,3,h)
    }
    for(let i=0;i<1600;i++){
      c.globalAlpha=rand()*.45
      fill(i%2?'#6d6156':'#fbf7ed',w*rand(),h*rand(),1+rand()*1.3,1+rand()*2)
    }
  })
  patch('flute',(w,h)=>{
    for(let j=0;j<12;j++)fill(grad(21,0,['#11171c','#344047','#232b32','#171d21']),0,0,21,h),c.translate(21,0)
  })
  patch('lens',(w,h)=>{
    fill(grad(0,h,['#8399a9','#d3e1e6','#e3e6dd','#e5dfcb','#a2b1b1','#748690']),0,0,w,h)
    for(let j=0;j<w;j+=4){
      fill('#ffffff41',j,0,1,h);fill('#28415820',j+2,0,1,h)
    }
    fill('#fffcec9a',0,103,w,9);fill('#bed7eb8c',0,114,w,3)
    for(let j=0;j<4;j++){
      const glint=c.createRadialGradient(30+j*66,88,0,30+j*66,88,29)
      glint.addColorStop(0,'#fffdf3d9');glint.addColorStop(1,'#fffdf300')
      fill(glint,j*66,22,64,124)
    }
  })
  patch('white',(w,h)=>{
    fill('#f7f7f7',0,0,w,h)
    for(let j=0;j<5000;j++)fill('#79736b30',w*rand(),h*rand(),.4+rand()*2,.5+rand()*3)
    fill('white',47,106,26,40)
  })
  patch('leaf',(w,h)=>{
    fill(grad(w,0,['#c5cdb6','#e7e8d2','#f2efd9','#d7d8c0','#b6b69c']),0,0,w,h)
    for(let t=20;t<=275;t+=24){
      curve('#615b473b',4,-6,t+9,30,t+24,43,t+8,w+2,t-20)
      curve('#ffffcf70',2,-6,t+3,30,t+22,43,t+6,w+2,t-23)
    }
    curve('#fafbdb',3,0,248,28,182,93,68,w,0)
  })
  patch('flag',(w,h)=>{
    fill('#a32727',0,0,w,h)
    for(let j=1;j<13;j+=2)fill('#f5edd8',13+17*j,16,17,h-42)
    fill('#1b2d52',13,16,119,184)
    for(let j=0;j<9;j++)for(let k=0;k<6-j%2;k++){
      const x=23+19.6*k+(j%2)*9.8,y=27+20*j
      c.beginPath()
      for(let i=0;i<10;i++){
        const t=i*PI/5,r=i%2?2.8:6.6;c.lineTo(x+sin(t)*r,y-cos(t)*r)
      }
      c.closePath();c.fillStyle='#fff7e3';c.fill()
    }
    fill('#832620',0,8,w,3);fill('#832620',0,h-14,w,3)
  })
  patch('street',(w,h)=>{
    fill(grad(0,h,['#323067','#f5f4ee','#ffffff','#2a316d']),0,0,w,h)
    fill('#333175',0,134,w,63);fill('#313873',0,284,w,99)
    c.font='bold 47px Georgia,serif';c.textAlign='center'
    c.fillStyle='#fffef0';c.fillText('CANTON',124,182,225)
    c.fillText('ILLINOIS',124,351,213)
    fill('#b69763',0,274,w,6);fill('#b69763',0,387,w,6)
    c.lineWidth=4;c.strokeStyle='#292e65'
    c.beginPath();c.arc(124,68,40,0,TAU);c.moveTo(111,46);c.lineTo(124,69);c.lineTo(151,72);c.stroke()
    for(let i=0;i<12;i++)oval('#252757',124+cos(i*PI/6)*32,68+sin(i*PI/6)*32,2.4)
  })
  // A fresh interpretation of the aquatic and woodland motifs on the
  // painted electrical enclosure. No photograph, lettering or artist work embedded.
  patch('paint',(w,h)=>{
    fill(grad(0,h,['#344b58','#374249','#324149']),0,0,w,h)
    const colors=['#b45666','#e59b55','#6da9a0','#70a2b7','#d47569','#cebe67']
    for(const [x,y,r] of [[22,88,38],[366,72,56],[432,372,39],[47,312,46],[290,425,24],[212,125,30],[326,196,20]]){
      for(let j=0;j<11;j++){
        const t=j*TAU/11,k=.62+.24*rand()
        oval(colors[(x+y)%5],x+r*cos(t)*k,y+r*sin(t)*k,r*k,r*.21,t)
      }
      oval('#e1b759',x,y,r*.38)
      for(let j=0;j<8;j++)oval('#5b5742',x+cos(j*PI/4)*r*.24,y+sin(j*PI/4)*r*.24,r*.055)
    }
    for(const [x,y,s,a] of [[249,268,1.3,-.59],[120,192,.72,.68],[126,400,.61,.4]]){
      c.save();c.translate(x,y);c.scale(s,s);c.rotate(a)
      const tint=s>1?'#df8b41':'#55a7aa'
      c.beginPath();c.moveTo(69,1);c.bezierCurveTo(53,-60,-8,-38,-68,1)
      c.bezierCurveTo(-95,-24,-96,-24,-125,-26);c.quadraticCurveTo(-90,-5,-123,33)
      c.lineTo(-67,10);c.bezierCurveTo(-9,17,15,51,69,1);c.fillStyle=tint;c.fill()
      oval('#243745',44,-8,4);oval('#f0d79e',45,-9,1.6)
      curve('#f1cf8b',2,29,-22,20,-2,19,1,29,17)
      for(let i=-3;i<=2;i++)curve('#f5d183',1.8,9*i,-14,9*i-11,-9,9*i-11,3,9*i,6)
      c.restore()
    }
    for(let j=0;j<33;j++){
      let x=rand()*w,y=rand()*h
      oval(colors[j%4],x,y,5+rand()*9,3+rand()*3,rand()*PI)
    }
    for(const [x,y,d] of [[22,455,1],[486,172,-1],[218,77,-1],[324,344,1]]){
      curve('#63aca1',8,x,y,x+43*d,y-71,x+62*d,y-14,x+51*d,y-6)
      curve('#78b9ba',4,x,y+5,x+29*d,y+43,x+67*d,y+23,x+69*d,y+11)
    }
  })
  c.restore();tex.update()
  return tex
}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const unit=p=>{const d=hypot(...p)||1;return [p[0]/d,p[1]/d,p[2]/d]}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const offset=(a,n,s)=>[a[0]+s*n[0],a[1]+s*n[1],a[2]+s*n[2]]
const white=0xffffff,iron=0x222930,edge=0x414c53,black=0x111820,steel=0xaeb1aa,cap=0xd0cfc4
const plain=[0,0,1,1]
const empty=()=>({positions:[],indices:[],normals:[],uvs:[],colors:[]})

// Bake each family just once. Geometry uses outward normals and Babylon
// left-handed winding. Rows of a turned casting share vertices at each ring.
function model(kind,low,far){
  const data=empty(),{positions,indices,normals,uvs,colors}=data
  const n=far?6:low?12:16,detail=!far,rand=salt(26481)
  function vertex(p,N,rgb,key,u,v,k=1){
    const [s,t,w,h]=regions[key||'white']
    positions.push(...p);normals.push(...N)
    colors.push((rgb>>16)/255*k,((rgb>>8)&255)/255*k,(rgb&255)/255*k,1)
    uvs.push((s+4+(w-8)*(key?u:.5))/1024,1-(t+4+(h-8)*(key?1-v:.5))/1024)
  }
  function face(a,b,c,d,rgb=white,key=null,uv=plain,k=1){
    const i=positions.length/3,N=unit(cross(sub(b,a),sub(c,a)))
    const [s,t,u,v]=uv
    vertex(a,N,rgb,key,s,t,k);vertex(b,N,rgb,key,u,t,k);vertex(c,N,rgb,key,u,v,k);vertex(d,N,rgb,key,s,v,k)
    indices.push(i,i+2,i+1,i,i+3,i+2)
  }
  function box(x,y,z,w,h,d,rgb,key){
    const a=x-w*.5,b=x+w*.5,l=y-h*.5,u=y+h*.5,r=z-d*.5,f=z+d*.5
    face([a,l,f],[b,l,f],[b,u,f],[a,u,f],rgb,key)
    face([b,l,r],[a,l,r],[a,u,r],[b,u,r],rgb,key)
    face([b,l,f],[b,l,r],[b,u,r],[b,u,f],rgb,key)
    face([a,l,r],[a,l,f],[a,u,f],[a,u,r],rgb,key)
    face([a,u,f],[b,u,f],[b,u,r],[a,u,r],rgb,key)
    face([a,l,r],[b,l,r],[b,l,f],[a,l,f],rgb,key,plain,.71)
  }
  function turned(a,b,r,R,k,count,key,repeat=1){
    const axis=sub(b,a),vertical=axis[0]===0&&axis[2]===0,L=vertical?axis[1]:hypot(...axis),e=vertical?[0,1,0]:unit(axis)
    const u=unit(cross(e,Math.abs(e[1])>.9?[0,0,1]:[0,1,0])),v=cross(u,e)
    const dr=R-r,g=hypot(dr,L)||1
    for(let j=0;j<=count;j++){
      const t=j*TAU/count,N=offset([u[0]*cos(t),u[1]*cos(t),u[2]*cos(t)],v,sin(t))
      const F=offset(N.map(x=>x*L/g),e,-dr/g),i=positions.length/3
      let s=j/count*repeat
      if(repeat>1){
        if(j&&s%1===0){
          vertex(offset(a,N,r),F,k,key,1,0);vertex(offset(b,N,R),F,k,key,1,1)
          indices.push(i-2,i,i-1,i,i+1,i-1)
          if(j<count){vertex(offset(a,N,r),F,k,key,0,0);vertex(offset(b,N,R),F,k,key,0,1)}
          continue
        }
        s%=1
      }
      vertex(offset(a,N,r),F,k,key,s,0);vertex(offset(b,N,R),F,k,key,s,1)
      if(j)indices.push(i-2,i,i-1,i,i+1,i-1)
    }
  }
  function tube(a,b,r,k,m=far?4:7){
    if(a[1]>b[1])turned(b,a,r,r,k,m)
    else turned(a,b,r,r,k,m)
  }
  function lathe(...rows){
    for(let i=1;i<rows.length;i++){
      const [a,r]=rows[i-1],[b,R,k=iron,m=n,key,reps]=rows[i]
      turned([0,a,0],[0,b,0],r,R,k,m,key,reps)
    }
  }
  function pad(x,y,z,w,d,shade=0xbab6a9){
    box(x,y-.09,z,w,.18,d,shade,'white')
  }
  function around(q){
    const a=[1,0,-1,0][q],b=[0,1,0,-1][q]
    return (x,y,z)=>[a*x+b*z,y,a*z-b*x]
  }
  if(kind==='bench'){
    // Four back boards, four seat boards, three silver bent straps and no arms.
    pad(0,.009,0,2.025,.83)
    if(far){
      face([-.919,.45,.28],[.919,.45,.28],[.919,.416,-.19],[-.919,.416,-.19],0x235348)
      face([-.919,.416,-.19],[.919,.416,-.19],[.919,.87,-.36],[-.919,.87,-.36],0x225348)
      face([.919,.416,-.19],[-.919,.416,-.19],[-.919,.87,-.36],[.919,.87,-.36],0x21483f)
    }else{
      // Rounded leading edges, a dished seat and angled backrests.
      const path=[[.469,.282],[.448,.169],[.439,.055],[.438,-.059],[.45,-.173],
                  [.53,-.242],[.631,-.279],[.732,-.316],[.836,-.355]]
      for(let j=0;j<8;j++){
        const [Y,Z]=path[j],[y,z]=path[j+1],axis=unit([0,y-Y,z-Z])
        const L=hypot(y-Y,z-Z),N=[0,-axis[2],axis[1]]
        const at=(x,t,h)=>offset(offset([x,Y,Z],axis,t),N,h)
        const w=.919,k=white,key='slat'+[1,3,0,2,1,2,3,0][j]
        const p=[[.011,0],[L-.011,0],[L-.005,-.006],[L-.005,-.035],[.005,-.035],[.005,-.006]]
        for(let l=0;l<p.length;l++){
          const u=p[l],v=p[(l+1)%p.length]
          face(at(-w,...u),at(w,...u),at(w,...v),at(-w,...v),k,key,plain,[1,1.12,.81,.69,.85,1.13][l])
        }
        for(const s of [-1,1]){
          const x=w*s,A=at(x,.005,-.004),C=at(x,L-.005,-.004),D=at(x,.005,-.035),E=at(x,L-.005,-.035)
          if(s<0)face(A,C,E,D,0x1e4f4d)
          else face(C,A,D,E,0x204b42)
        }
        for(const x of [-.71,0,.71]){
          const bolt=at(x,L*.5,.0016),r=.008
          face(offset(bolt,axis,-r).map((v,i)=>i?v:v-r),offset(bolt,axis,-r).map((v,i)=>i?v:v+r),
               offset(bolt,axis,r).map((v,i)=>i?v:v+r),offset(bolt,axis,r).map((v,i)=>i?v:v-r),cap)
        }
        if(j===7){
          face(at(-.085,.026,.002),at(.085,.026,.002),at(.085,L-.026,.002),at(-.085,L-.026,.002),0xb7b1a0)
          for(const t of [.041,.05,.059])
            face(at(-.061,t,.003),at(.061,t,.003),at(.061,t+.003,.003),at(-.061,t+.003,.003),0x645d50)
        }
      }
    }
    for(const x of [-.71,0,.71]){
      tube([x,.01,.147],[x,.412,.147],.021,steel)
      tube([x,.01,-.312],[x,.413,-.12],.021,steel)
      if(!detail)continue
      for(const z of [-.312,.147]){
        box(x,.021,z,.113,.023,.106,steel)
        for(const s of [-1,1])box(x+s*.036,.036,z,.015,.011,.016,0x616861)
      }
      const yz=[[.409,.225],[.387,-.154],[.42,-.218],[.487,-.274],[.822,-.403]]
      for(let j=1;j<yz.length;j++){
        const [y,z]=yz[j-1],[a,b]=yz[j]
        const P=(r,h,t)=>[x+r,h,t]
        const H=(r,h,t)=>[x+r,h+(b-z)*.024/hypot(a-y,b-z),t-(a-y)*.024/hypot(a-y,b-z)]
        for(const r of [-.024,.024]){
          let points=[P(r,y,z),P(r,a,b),H(r,a,b),H(r,y,z)]
          if(r<0)points.reverse()
          face(...points,steel)
        }
        face(H(.024,y,z),H(-.024,y,z),H(-.024,a,b),H(.024,a,b),cap)
      }
    }
  }else if(kind==='bin'){
    // Open mouth and rolled lip with a recessed dark liner behind the mesh.
    pad(0,.014,0,.812,.812,0xa37a68)
    if(far)lathe([.012,.32],[.884,.341,iron],[.894,.002,black])
    else{
      lathe([.013,.298],[.026,.325,black],[.063,.326,iron],[.074,.313,edge])
      lathe([.066,.317],[.813,.317,white,low?16:32,'diamonds',4])
      lathe([.798,.312],[.810,.33,black],[.833,.347,iron],[.86,.347,edge],[.878,.333,iron],
            [.886,.24,iron],[.88,.216,edge],[.86,.199,iron],[.803,.196,black],[.764,.198,black],[.76,.001,0x0d1013])
      for(let i=0;i<4;i++){
        const a=i*PI*.5
        tube([.314*cos(a),.05,.314*sin(a)],[.314*cos(a),.82,.314*sin(a)],.009,iron,5)
      }
    }
  }else if(kind==='table'){
    // Square steel picnic table. The fourth side is open for access.
    box(0,.766,0,1.2,.046,1.2,white,'table')
    if(detail){
      box(0,.736,0,1.18,.021,1.18,black)
      for(let q=0;q<4;q++){
        const P=around(q)
        face(P(-.603,.727,.603),P(.603,.727,.603),P(.603,.79,.603),P(-.603,.79,.603),iron)
      }
    }
    for(let q=0;q<4;q++){
      const P=around(q)
      if(q!==2){
        box(...P(0,.434,.868),q%2?.278:.875,.042,q%2?.875:.278,white,'table')
        for(const s of [-1,1]){
          const x=s*.31
          const leg=detail?[[.384,.738],[.384,.113],[.403,.058],[.456,.03],[.805,.03],[.851,.056],[.875,.108],[.875,.428]]:[[.384,.738],[.384,.03],[.875,.03],[.875,.428]]
          for(let i=1;i<leg.length;i++){
            const [z,y]=leg[i-1],[b,a]=leg[i]
            const A=P(x,y,z),D=P(x,a,b),T=unit(sub(D,A))
            tube(offset(A,T,-.006),offset(D,T,.006),.018,iron,low?5:7)
          }
        }
      }
    }
  }else if(kind==='station'){
    // Loop stand next to the picnic table. No speculative label.
    for(const s of [-1,1]){
      tube([s*.156,-.064,0],[s*.156,1.016,0],.025,iron)
      box(s*.156,.018,0,.125,.036,.127,edge)
    }
    const point=a=>[cos(a)*.156,1.016+sin(a)*.156,0]
    for(let i=0;i<12;i++){
      const A=point(i*PI/12),D=point((i+1)*PI/12),T=unit(sub(D,A))
      tube(offset(A,T,-.005),offset(D,T,.005),.025,iron)
    }
    box(0,.919,0,.279,.036,.036,iron)
    if(detail){
      box(0,.898,.026,.116,.111,.022,black)
      box(0,.898,.04,.091,.076,.009,0x635a48)
    }
  }
  else if(kind==='lamp'||kind==='flag'||kind==='street'){
    // Cast acorn luminaire. Base, ornamental band and pole are individually
    // turned to keep the characteristic profile against clear sky.
    if(far){
      lathe([-.08,.232],[.2,.18,iron],[.68,.069,iron],[4.092,.063,iron],
            [4.215,.115,iron],[4.468,.189,0xe4e7e4],[4.593,.014,edge])
    }else{
      lathe([-.12,.274],[.062,.274,0xb6ada1],[.062,.185,0xbbb4a9],
        [.078,.19,black],[.144,.19,iron],[.162,.183,edge],[.178,.165,iron],
        [.192,.16,edge],[.197,.169,black],[.219,.159,iron],[.224,.14,edge],
        [.264,.126,iron],[.341,.111,iron],[.604,.089,white,n,'flute'],
        [.619,.108,black],[.633,.108,edge],[.643,.117,iron],[.698,.117,iron],
        [.704,.113,edge],[.717,.108,iron],[.721,.113,black],[.738,.114,edge],
        [.748,.085,iron],[.787,.067,iron],[4.025,.055,white,n,'flute'],
        [4.04,.076,edge],[4.064,.076,iron],[4.075,.065,black],
        [4.102,.092,iron],[4.191,.123,iron],[4.2,.131,edge],[4.23,.131,black])
      // Small raised rosettes and the lower access hatch.
      for(let j=0;j<10;j++){
        const a=j*TAU/10,x=cos(a),z=sin(a)
        turned([.115*x,.671,.115*z],[.125*x,.671,.125*z],.025,.009,edge,7)
      }
      box(0,.443,.102,.067,.164,.02,iron)
      for(const y of [.386,.5])box(0,y,.114,.012,.008,.005,0x787974)
      lathe([4.222,.12],[4.449,.184,white,n,'lens'],[4.466,.193,0x7a8b92],[4.482,.193,0x46545f],
            [4.499,.173,0x8699a3],[4.556,.126,white,n,'lens'],[4.591,.058,0xb6c4c5],
            [4.597,.049,iron],[4.623,.034,edge],[4.64,.019,iron],[4.668,.027,edge],[4.704,.002,iron])
      if(!low)for(let j=0;j<8;j++){
        const a=j*TAU/8
        tube([.124*cos(a),4.234,.124*sin(a)],[.192*cos(a),4.463,.192*sin(a)],.0034,0x7e949c,4)
      }
    }
    if(kind!=='lamp'){
      const y0=2.319,y1=3.444,w=.585,left=.157
      for(const y of [y0,y1]){
        tube([0,y,0],[0,y,.842],.014,iron)
        if(detail){
          turned([0,y-.027,0],[0,y+.027,0],.074,.074,iron,10)
          turned([0,y,.828],[0,y,.864],.024,.012,edge,8)
          box(0,y,.097,.046,.056,.08,edge)
        }
      }
      if(detail){
        tube([0,2.82,0],[0,2.82,-.602],.012,iron,6)
        tube([0,2.82,-.322],[0,3.028,-.03],.011,iron,6)
        box(0,3.763,.079,.055,.131,.065,iron)
      }
      // Slight wind bow between the two fixed rods, with the fly edge free.
      const cols=far?1:5,rows=far?1:9
      const point=(u,v)=>[.034*sin(v*PI)*sin(1.4+u*2-v*5),y0+(y1-y0)*v,left+u*w+.017*sin(v*PI*2)]
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const a=i/cols,b=j/rows,c=(i+1)/cols,d=(j+1)/rows
        const p=point(a,b),q=point(c,b),r=point(c,d),s=point(a,d)
        const k=.957+.04*sin(b*11+a*3)
        face(p,q,r,s,white,kind,kind==='flag'?[a,b,c,d]:[1-a,b,1-c,d],k)
        face(q,p,s,r,white,kind,[c,b,a,d],k)
      }
    }
  }else if(kind==='cabinet'){
    // Painted switchgear on a short concrete plinth. Separate corner returns,
    // lower vents and overlapping service doors.
    pad(0,.118,0,1.082,.923,0x837f74)
    box(0,.79,0,1.1,1.355,.945,0x313f43)
    box(0,1.484,0,1.136,.052,.974,0x50616b)
    box(0,1.514,0,1.101,.02,.954,0x75858d)
    for(let q=0;q<4;q++){
      const P=around(q),x=q%2?.466:.541,z=q%2?.554:.477
      face(P(-x,.266,z),P(x,.266,z),P(x,1.449,z),P(-x,1.449,z),white,'paint',q%2?[.995,0,.005,1]:plain)
      if(!detail)continue
      const panel=(a,b,h,w,y,k)=>face(P(a,b,y),P(a+w,b,y),P(a+w,b+h,y),P(a,b+h,y),k)
      panel(-x,1.433,.013,x*2,z+.003,0x84959b)
      if(q%2===0){
        panel(-.008,.152,1.291,.016,z+.004,black)
        panel(.011,.153,1.29,.009,z+.004,0x778288)
        for(const a of [-.4,-.159,.159,.4]){
          panel(a-.085,.151,.096,.17,z+.006,black)
          for(let j=0;j<5;j++)panel(a-.082,.163+j*.017,.005,.164,z+.008,0x52636d)
        }
        panel(.061,.814,.194,.041,z+.01,black)
        panel(.069,.826,.163,.025,z+.014,0x94a3a7)
      }
      for(const s of [-1,1])for(const t of [.37,.91,1.294])
        panel(s*(x-.018)-.012,t,.072,.023,z+.009,edge)
    }
  }else if(kind==='planter'){
    for(const x of [-.334,.334])for(const z of [-.334,.334])box(x,.009,z,.096,.148,.092,0x7e7561)
    for(let j=0;j<4;j++){
      const P=around(j)
      function wall(y,w,h,v,k,key){
        face(P(-w,y,w),P(w,y,w),P(v,h,v),P(-v,h,v),k,key)
      }
      wall(.074,.398,.722,.518,white,'stone')
      wall(.722,.518,.737,.508,0xded8c5)
      wall(.737,.508,.737,.454,0xc9c2af)
      wall(.737,.454,.664,.441,0x796d56)
    }
    box(0,.647,0,.896,.036,.896,0x503f31,'white')
    // Several low clusters with individual leaves, buds and bent stems.
    // Petals face a little outwards, and the outer leaves droop over the rim.
    const greens=[0x436225,0x50682d,0x455527,0x6b803b,0x87984d,0x768e31,0x365632]
    const clusters=far?8:low?18:27
    for(let i=0;i<clusters;i++){
      const t=i*2.3999632,r=Math.sqrt((i+.4)/clusters),x=r*.461*cos(t),z=r*.461*sin(t)
      const y=.823+.158*(1-r)+.072*rand()
      const stem=x=>[x,.673,z],endcap=x=>[x,y-.026,z]
      face(stem(x-.077),stem(x+.077),endcap(x+.105),endcap(x-.105),greens[i%3])
      face(stem(x+.077),stem(x-.077),endcap(x-.105),endcap(x+.105),greens[i%3])
      for(let j=0;j<(far?4:low?5:8);j++){
        const a=t+j*2.3999632,dx=cos(a),dz=sin(a),w=(far?.12:low?.062:.044)*(.65+.62*rand())
        const h=y+.05*rand(),L=(far?.334:.236)*(.61+rand()*.58)
        const point=(f,H,U=0)=>[x+f*dx+U*dz,H,z+f*dz-U*dx]
        const end=r>.69&&cos(a-t)>.1?h-.205*rand()-.074:h+.116*rand()-.064
        const height=h-.067,mid=(height+end)*.5+.31*w
        const base=point(0,height),tip=point(L,end),right=point(.5*L,mid,-w),left=point(.5*L,mid,w)
        const k=greens[(rand()*greens.length)|0]
        face(base,right,tip,left,k,'leaf')
        if(!far)face(base,left,tip,right,greens[(i+j)%3])
      }
      if(far)continue
      const H=y+.077
      tube([x-.03,.676,z],[x,H,z],.006,greens[i%5],4)
      const p=(d,a)=>[x+d*cos(a),H+d*(.31-.47*cos(a-t)),z+d*sin(a)]
      for(let j=0;j<5;j++){
        const a=t+j*TAU/5
        face(p(.002,a),p(.035,a+.50),p(.049,a),p(.035,a-.50),[0xf7f4df,0xe5e4d6,0xebe4ed][i%3])
      }
      face([x-.011,H+.01,z+.011],[x+.011,H+.01,z+.011],[x+.011,H+.01,z-.011],[x-.011,H+.01,z-.011],0xcfae51)
    }
  }
  return data
}
// Copy into a single static buffer per distance band. No per-object render loop
// or material changes, and no reliance on hardware instancing.
function batch(kit,objects){
  let vtx=0,idx=0
  for(const o of objects){
    const src=kit.get(o.kind)
    vtx+=src.positions.length/3;idx+=src.indices.length
  }
  const positions=new Float32Array(vtx*3),normals=new Float32Array(vtx*3)
  const uvs=new Float32Array(vtx*2),colors=new Float32Array(vtx*4),indices=new Uint16Array(idx)
  let start=0,k=0
  for(const o of objects){
    const {x,y,z,s,c}=o,source=kit.get(o.kind)
    const p=source.positions,N=source.normals
    for(let i=0,j=start*3;i<p.length;i+=3,j+=3){
      positions[j]=x+c*p[i]+s*p[i+2];positions[j+1]=y+p[i+1];positions[j+2]=z+c*p[i+2]-s*p[i]
      normals[j]=c*N[i]+s*N[i+2];normals[j+1]=N[i+1];normals[j+2]=c*N[i+2]-s*N[i]
    }
    uvs.set(source.uvs,start*2)
    colors.set(source.colors,start*4)
    for(const i of source.indices)indices[k++]=start+i
    start+=p.length/3
  }
  return {positions,indices,normals,uvs,colors}
}
function shadowData(objects,ground,raise){
  const data=empty(),{positions,indices,normals,colors}=data
  function circle(o,u,v,w,h,strength){
    const start=positions.length/3
    const dot=(a,b,k)=>{
      const x=o.x+o.c*(u+a)+o.s*(v+b),z=o.z+o.c*(v+b)-o.s*(u+a)
      positions.push(x,ground(x,z)+raise+(o.kind==='bench'?.015:.007),z);colors.push(.057,.067,.095,k);normals.push(0,1,0)
    }
    dot(0,0,strength)
    for(let j=0;j<=16;j++){
      const a=j*PI/8
      dot(w*cos(a),h*sin(a),0)
      if(j)indices.push(start,start+j,start+j+1)
    }
  }
  for(const o of objects){
    if(o.kind==='bench'){
      circle(o,0,-.05,1.35,.705,.38)
      for(const s of [-1,1])circle(o,.68*s,0,.53,.64,.27)
    }else circle(o,0,0,o.w*1.94+.18,o.h*1.94+.18,o.kind==='table'?.38:.63)
  }
  return data
}
export function parkProps(scene,ground,low=false,raise=.054){
  const objects=[],meshes=[]
  let built=false
  function add(kind,x,z,heading,w,h,r=0){
    if(built)throw Error('Jones Park placement already complete')
    const y=ground(x,z)+raise
    if(![x,y,z,heading].every(Number.isFinite))throw Error('Invalid '+kind+' location')
    objects.push({kind,x,y,z,s:sin(heading),c:cos(heading),w,h,r})
  }
  function blocked(x,z,r=.34){
    for(const o of objects){
      const a=x-o.x,b=z-o.z
      if(Math.abs(a)>r+1.6||Math.abs(b)>r+1.6)continue
      if(o.r){
        if(a*a+b*b<=(r+o.r)**2)return true
      }else{
        const u=Math.max(0,Math.abs(a*o.c-b*o.s)-o.w),v=Math.max(0,Math.abs(a*o.s+b*o.c)-o.h)
        if(u*u+v*v<=r*r)return true
      }
    }
    return false
  }
  function finish(){
    if(built||!objects.length)return {meshes,blocked}
    built=true
    const mat=new B.StandardMaterial('Jones Park • pressed steel and enamel',scene)
    mat.diffuseTexture=detailAtlas(scene,low)
    mat.specularColor=new B.Color3(.116,.122,.125)
    mat.specularPower=58
    mat.backFaceCulling=true
    function upload(name,data,material,lit){
      const mesh=new B.Mesh('Jones Park • '+name,scene)
      Object.assign(new B.VertexData(),data).applyToMesh(mesh)
      mesh.material=material;mesh.receiveShadows=lit;mesh.isPickable=false
      mesh.freezeWorldMatrix();meshes.push(mesh);return mesh
    }
    // Keep within 16-bit element arrays on old WebGL devices.
    const kit=new Map(),lod=new Map()
    for(const o of objects)if(!kit.has(o.kind)){
      kit.set(o.kind,model(o.kind,low,false))
      lod.set(o.kind,model(o.kind,low,true))
    }
    const section=o=>scene.metadata?.fast?Math.floor(o.z/9)*3+Math.floor((o.x+15)/11):Math.floor(o.z/13)*2+(o.x>2?1:0)
    objects.sort((a,b)=>section(a)-section(b))
    for(let i=0;i<objects.length;){
      let end=i,count=0
      while(end<objects.length&&section(objects[i])===section(objects[end])){
        count+=kit.get(objects[end].kind).positions.length/3
        if(count>64500){
          if(end===i)throw Error('Park model exceeds 16-bit geometry capacity')
          break
        }
        end++
      }
      const group=objects.slice(i,end),detail=batch(kit,group)
      const close=upload('benches, lamps and planters',detail,mat,true)
      const mid=upload('perimeter silhouette',batch(lod,group),mat,true)
      close.metadata={caster:true}
      close.addLODLevel(scene.metadata?.fast?7.8:low?35:72,mid)
      close.addLODLevel(low?145:226,null)
      i=end
    }
    const shade=new B.StandardMaterial('Jones Park • soft contact',scene)
    shade.disableLighting=true;shade.emissiveColor=B.Color3.White();shade.backFaceCulling=false
    shade.transparencyMode=B.Material.MATERIAL_ALPHABLEND;shade.disableDepthWrite=true
    const shadow=upload('soil contact',shadowData(objects,ground,raise),shade,false)
    shadow.hasVertexAlpha=true;shadow.addLODLevel(low?71:118,null)
    return {meshes,blocked}
  }
  return {
    bench:(x,z,a=0)=>add('bench',x,z,a,.932,.364),
    lamp:(x,z,a=0,style='park')=>add(['flag','street'].includes(style)?style:'lamp',x,z,a,.257,.257,.242),
    bin:(x,z)=>add('bin',x,z,0,.34,.34,.343),
    planter:(x,z,a=0)=>add('planter',x,z,a,.51,.51),
    table:(x,z,a=0)=>add('table',x,z,a,1.01,1.01),
    cabinet:(x,z,a=0)=>add('cabinet',x,z,a,.56,.475),
    station:(x,z,a=0)=>add('station',x,z,a,.186,.048),
    finish
  }
}
