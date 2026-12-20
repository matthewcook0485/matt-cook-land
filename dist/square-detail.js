// Street-facing elevations built into the two existing downtown batches.
// Local x increases from the viewer's left. Positive depth points to the park.
// For the photographic survey, addresses and inferred measurements see square-detail-notes.md.
export function makeSquareDetail({ground,low,atlas,sign,frame,face,block,quad,pt,fine}){
  const {PI,sin,cos,hypot}=Math
  const white=0xffffff,cream=0xeee7d7,ivory=0xf7f5ed,aluminum=0xc5c8c8,iron=0x303333,ink=0x251f22,
    brick=[0,0,512,512],stone=[1536,512,256,512],plain=[1836,560,64,64],panes=[[512,0,256,512],[768,0,256,512]],
    glass=[1024,0,512,512],office=[1024,1680,512,368],pc=[1344,512,192,256],tabletop=[1184,792,160,232],vestibule=[0,1680,164,368],drapes=[1536,0,512,512]
  const ctx=atlas.getContext(),scale=atlas.getSize().width/2048
  // Allocate a panel on the host atlas so these signs share its mip chain.
  function art(number,paint){
    const {tile,transom}=sign('',0x4f4a45,white,'local',number),[x,y,w,h]=tile
    ctx.save()
    ctx.setTransform(scale,0,0,scale,x*scale,y*scale)
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
    const text=(label,x,y,width,size,color,font='bold',family='sans-serif')=>{
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color
      ctx.font=font+' '+size+'px '+family;ctx.fillText(label,x,y,width)
    }
    paint(box,text)
    ctx.restore()
    return {tile,transom}
  }
  function wash(box,x,y,w,h,...colors){
    const grad=ctx.createLinearGradient(x,y,x,y+h)
    colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
    box(x,y,w,h,grad)
  }
  const ck=art(29,(box,text)=>{
    box(0,0,390,72,'#20233c');wash(box,5,4,380,42,'#802330','#bc2a37','#871835')
    text('CK  COMPUTERS',196,25,348,37,'#fff9eb','italic 900')
    text('SALES  /  SERVICE  /  REPAIR',195,56,344,17,'#ffe9b8')
  })
  const church=art(21,(box,text)=>{
    wash(box,0,0,390,72,'#10141b','#252a34','#10161d');text('Saint Peter’s Church',195,37,360,44,'#fbf8ee','bold','serif')
  })
  const style=art(25,(box,text)=>{
    box(0,0,390,72,'#a55741')
    for(let y=0;y<72;y+=10)for(let x=(y%20?-20:0);x<390;x+=42){
      box(x,y,40,9,['#9a503b','#ac5842','#8a4936'][Math.abs(x*y+x+y)%3])
    }
    text('N',33,35,49,62,'#efeadd','italic bold','serif')
    text('STYLE  STUDIO',217,38,307,47,'#412725','bold')
    text('STYLE  STUDIO',216,36,307,47,'#f5f3ea','bold')
  })
  const tree=art(17,(box,text)=>{
    wash(box,0,0,390,72,'#272b28','#48514a','#252b29')
    for(const y of [8,62])box(14,y,362,1.6,'#a89e82')
    text('THE  BREATHING  TREE',195,36,353,33,'#e4dcc3','normal','serif')
  })
  // Archived shop colors from the Chamber Courier. Hand-placed type
  // and an original faceted gaming die keep the panel clear at street scale.
  const games=art(15,(box,text)=>{
    box(0,0,390,72,'#7d291b')
    wash(box,6,6,378,60,'#ee8924','#ffcf55','#efa339')
    for(let i=0;i<38;i++)box(10+i*10,61,5,2,'#98331c88')
    const pts=[[34,10],[56,24],[54,50],[34,62],[13,49],[12,24],[34,44]]
    ctx.lineWidth=2.6;ctx.lineJoin='round';ctx.strokeStyle='#773025'
    for(const face of [[0,1,2,3,4,5],[0,1,6,5],[3,6,2]]){
      ctx.beginPath()
      face.forEach((i,j)=>j?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]))
      ctx.closePath();ctx.stroke()
    }
    text('20',34,27,17,15,'#6c2522')
    for(const [x,y,c] of [[1.7,2.5,'#5c2218'],[-1,-1,'#fff396'],[0,0,'#c53321']]){
      text('KOBOLDS & KABINETS',219+x,36+y,311,41,c,'italic 900')
    }
  })
  const plaque=art(3,(box,text)=>{
    // The atlas slot is wider than the actual cast inscription. Compensate
    // for the UV stretch so the letterforms follow a true radius.
    wash(box,0,0,390,72,'#ab9571','#f7ebce','#e3d8bc','#baaa89')
    for(const y of [6,65])box(12,y,366,1.1,'#9a8665')
    ctx.save();ctx.translate(195,31);ctx.scale(2.88,1)
    for(let i=0;i<8;i++){
      const a=(i-3.5)*.185
      ctx.save();ctx.translate(81*sin(a),65-78*cos(a));ctx.rotate(a*.92)
      text('RANDOLPH'[i],.32,1,13,14,'#fff6d5','bold','serif')
      text('RANDOLPH'[i],0,0,13,14,'#493931','bold','serif');ctx.restore()
    }
    ctx.restore()
    text('1883',195,37,146,15,'#6e4834','bold','serif')
    text('B L O C K',195,55,259,16,'#443532','bold','serif')
  })
  const fitness=art(1,(box,text)=>{
    box(0,0,390,72,'#982457')
    wash(box,6,6,378,60,'#595862','#a2a5ad','#787884','#494853')
    for(let i=1;i<48;i++){
      box(i*8,6,2,60,'#f5f1ee2d');box(i*8+2,6,1,60,'#27193042')
    }
    for(const x of [10,378])for(const y of [9,61])box(x,y,3,3,'#312e35')
    text('MTZ',73,41,117,57,'#201e28','italic 900')
    text('MTZ',72,36,117,57,'#e877ae','italic 900')
    text('FITNESS',218,40,158,40,'#2b2937','900')
    text('FITNESS',217,37,158,40,'#ecebf2','900')
    text('OPEN',342,25,72,22,'#ffbad6','italic 900')
    text('24/7',342,49,67,23,'#261e29','900')
  })
  const clinic=art(61,(box,text)=>{
    wash(box,0,0,390,72,'#113d75','#1b609f','#104982')
    text('ADVANCED',197,31,331,45,'#153150','italic 900')
    text('ADVANCED',195,29,331,45,'#fafcfc','italic 900')
    text('REHAB & SPORTS MEDICINE',195,56,314,19,'#fff9e9')
  })
  const odds=sign('Odds & Ends',0x144535,cream,'resale',10)
  const officeSign=art(24,(box,text)=>{
    box(0,0,390,72,'#9e2537')
    text('Thrivent',195,38,302,64,'#f5f3ed','bold','serif')
  })
  // Five views share a small strip. Equipment types follow the gym's tour.
  // These are painted views through glass, not a mapped floor plan.
  const displayArt=art(35,(box)=>{
    const stroke=(a,b,c,d,w,col)=>{
      ctx.lineWidth=w;ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
    }
    const circle=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=c;ctx.fill()}
    for(let i=0;i<5;i++){
      ctx.save();ctx.translate(i*78,0);ctx.beginPath();ctx.rect(0,0,78,72);ctx.clip()
      const wash=ctx.createLinearGradient(0,0,0,72)
      wash.addColorStop(0,'#192021');wash.addColorStop(.59,'#6e6156');wash.addColorStop(1,'#383435')
      box(0,0,78,72,wash)
      box(0,51,78,21,'#3a4145');box(6,11,26,2,'#b3aa92');box(51,13,26,2,'#d1c4a2')
      for(let j=0;j<4;j++)box(6+18*j,23,14,18,j%2?'#584341':'#292a2f')
      if(i===0||i===2)for(const x of [8,42]){
        // Treadmill decks, tilted controls and handles.
        stroke(x+6,56,x+23,55,5,'#242328')
        stroke(x+12,55,x+17,33,3,'#a19e97')
        stroke(x+11,44,x+27,42,2,'#191e23')
        box(x+8,29,17,10,'#161d27');box(x+11,31,11,5,'#445462');box(x+13,36,7,1,'#c98762')
      }
      if(i===1){
        for(const x of [15,59])box(x,18,3,42,'#a9a39a')
        box(15,18,46,3,'#76746b');box(9,34,59,2,'#b8b4b2')
        for(const x of [12,62,32,43])circle(x,36,6,'#252329')
        stroke(29,57,39,45,3,'#8b8986');box(25,43,28,5,'#302f32')
      }
      if(i===3){
        for(const t of [36,48]){
          box(5,t+3,66,3,'#9b9591')
          for(let j=0;j<6;j++){
            circle(11+11*j,t,5,'#1e1f21');circle(11+11*j,t,1.4,'#77777a')
          }
        }
      }
      if(i===4){
        box(0,0,78,72,'#8ab6ba66')
        for(let j=0;j<12;j++)box(j*7,0,4,72,'#cee4df30')
        box(12,39,12,20,'#7e5639')
        for(let j=0;j<6;j++){
          stroke(18,42,18+sin(j)*9,23+j,1,'#274933')
          circle(18+sin(j)*9,23+j,5,'#49604b')
        }
      }
      box(0,0,78,72,'#6386994a')
      for(let j=0;j<10;j++)circle(j*9,26+3*sin(i+j),7,'#1b3b3333')
      stroke(i*11+12,0,i*11-11,72,5,'#aedaf425')
      stroke(i*11+19,0,i*11-4,72,2,'#aedaf428')
      box(0,59,78,13,'#c3cabc38')
      ctx.restore()
    }
  })
  const display=displayArt.tile
  const glazed=i=>[display[0]+78*i,display[1],78,72]
  const line=(x,y,u,v,z,w,c)=>{
    const D=hypot(v-y,u-x),a=(v-y)*w/(2*D),b=(u-x)*w/(2*D)
    quad(pt(x+a,y-b,z),pt(u+a,v-b,z),pt(u-a,v+b,z),pt(x-a,y+b,z),c)
  }
  function disk(x,y,r,z,c,n=low?8:12){
    for(let j=0;j<n;j++){
      const a=2*PI*j/n,b=2*PI*(j+1)/n
      quad(pt(x,y,z),pt(x+cos(a)*r,y+sin(a)*r,z),pt(x+cos(b)*r,y+sin(b)*r,z),null,c)
    }
  }
  function arch(x,y,r,w,z,c,fill=null,sweep=PI,n=low?9:14){
    const start=(PI-sweep)/2
    for(let i=0;i<n;i++){
      const a=start+sweep*i/n,b=start+sweep*(i+1)/n
      const p=(t,R)=>pt(x+cos(t)*R,y+sin(t)*R,z)
      quad(p(a,r),p(a,r+w),p(b,r+w),p(b,r),c,plain,.8,1)
      if(fill!==null)quad(pt(x,y,z),p(a,r),p(b,r),null,fill)
    }
  }
  function row(x,z,X,Z,top,fn){
    const len=hypot(X-x,Z-z),U=(X-x)/len,V=(Z-z)/len
    let l=0
    const bay=(end,c,build,cap=0)=>{
      const r=end||len,w=r-l,u=x+(l+w/2)*U,v=z+(l+w/2)*V,y=ground(u,v)
      const H=top-y+.105+cap
      frame(x+l*U,z+l*V,U,V,y)
      fine(false)
      // The atlas contains 12.8 bricks across and 36.6 courses high.
      // Use approximately 21 x 7.4 cm brickwork instead of oversized courses.
      const nx=Math.round(w/2.69),ny=Math.round((H+.63)/2.71)
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
        face(w*i/nx,w*(i+1)/nx,-.63+(H+.63)*j/ny,-.63+(H+.63)*(j+1)/ny,.078,
          c,brick,j===0?.58:1,j===ny-1?.79:1)
      }
      build(w,H)
      l=r
    }
    fn(bay)
  }
  function edge(a,b,y,c,d=.32){
    block(a,b,y-.124,y,.068,d,c)
    face(a,b,y-.243,y-.13,.089,0x534940,plain,1,.54)
  }
  function peak(x,y,r,c,z=.283,up=.376){
    quad(pt(x-r,y,z),pt(x+r,y,z),pt(x,y+up,z),null,c)
    line(x-r-.038,y,x,y+up,z+.031,.103,c)
    line(x,y+up,x+r+.038,y,z+.031,.103,c)
  }
  function light(x,y,w,h,c,mode='square',variant=0){
    const a=x-w/2,b=x+w/2,t=y+h
    face(a-.085,b+.085,y-.11,t+.084,.093,ink)
    face(a,b,y,t,.116,variant%3===1?0xc8e1ed:0xebeef0,panes[variant%2],.78,.82)
    edge(a-.091,b+.091,y,c,.293)
    if(mode==='round'){
      arch(x,t,w/2,.123,.24,c,0x25303a)
      arch(x,t,w/2+.123,.052,.252,0x65605d)
      face(a-.12,b+.12,t-.059,t+.04,.253,c)
    }else if(mode==='point'||mode==='roundel'){
      const r=w*.5+.173
      block(x-r,x+r,t-.025,t+.166,.097,.254,c)
      for(const s of [-1,1])block(x+s*(r-.075)-.08,x+s*(r-.075)+.08,t-.47,t+.126,.096,.253,c)
      if(mode==='point')peak(x,t+.166,r,c,.258,.403)
      else arch(x,t+.129,.271,.092,.264,c,c)
      disk(x,t+.225,.109,.316,cream)
    }else if(mode==='lintel')edge(a-.1,b+.1,t+.141,c,.279)
    fine(true)
    for(const u of [a,b])block(u-.041,u+.041,y,t,.107,.186,c)
    face(a,b,y+h*.49,y+h*.49+.045,.172,c)
    if(!low){
      // Recessed sashes, dark jambs, horizontal meeting rail and drip edge.
      for(const sign of [-1,1]){
        const j=x+sign*(w/2-.042)
        const k=j-sign*.02
        face(k-.012,k+.012,y,t,.168,0x382f29,plain,.9,.52)
        face(j-.009,j+.009,y,t,.191,ivory,plain,.71,.96)
      }
      face(a+.041,b-.042,y+h*.49-.029,y+h*.49,.183,0x24272a)
      face(a-.083,b+.084,y-.039,y-.009,.296,cream)
      face(a+.011,b-.012,t-.158,t-.024,.139,0x2e3336,plain,1,.55)
      if(mode==='point'||mode==='roundel')for(const s of [-1,1])disk(x+s*(w/2+.098),t-.392,.054,.287,cream,7)
    }
    fine(false)
  }
  function pane(a,b,tint,tex=office,base=.387,height=2.96,n=1,grid=0,depth=.181){
    const w=(b-a)/n,top=height-.073
    // A continuous reflection over each opening. The mullions separate the
    // view, so books, plants and workout machines no longer repeat in pairs.
    const color=tex===office?0xc3d4da:tex===vestibule?0xadc6cf:0xe4eef0
    const reversed=sin(a*9+b*7)<0&&tex!==pc
    const at=i=>reversed?1-i/n:i/n
    for(let j=0;j<n;j++){
      const l=a+w*j,x=l+w
      quad(pt(l,base,depth),pt(x,base,depth),pt(x,height,depth),pt(l,height,depth),color,tex,.98,.63,at(j),at(j+1))
      if(grid){
        fine(true)
        for(let k=1;k<grid;k++)face(l+k*w/grid-.015,l+k*w/grid+.015,base,height,depth+.054,tint)
        for(let k=1;k<6;k++)face(l,x,base+(height-base)*k/6-.014,base+(height-base)*k/6+.014,depth+.054,tint)
        fine(false)
      }
    }
    for(let j=0;j<=n;j++){
      const u=a+w*j
      face(u-.038,u+.038,base,height,depth+.056,tint,plain,.89,.7)
      if(!low){
        fine(true)
        face(u-.026,u-.013,base,top,depth+.062,0xe1e6df,plain,.86,.52)
        // Deep dark glazing bead on both sides, visible around the corner.
        for(const sign of [-1,1]){
          const k=u+sign*.038
          const p=sign===1?depth+.057:depth,q=sign===1?depth:depth+.057
          quad(pt(k,base,p),pt(k,base,q),pt(k,top,q),pt(k,top,p),0x324044,plain,.76,.42)
        }
        fine(false)
      }
    }
    face(a,b,top,height,depth+.033,tint,plain,.69,.84)
    face(a,b,top-.035,top,depth+.02,0x1f2a2c)
    edge(a-.055,b+.055,base,tint,depth+.082)
  }
  function entrance(x,c,tag=null,pair=false,z=.111,grid=0){
    const d=pair?1.06:.576
    block(x-d-.08,x+d+.08,-.16,3.04,.081,z,c)
    const view=tag===games?tabletop:tag===tree?glazed(4):tag===displayArt||tag===clinic?office:
      tag===plaque?glazed(1):tag===fitness?glazed(3):vestibule
    for(const u of pair?[x-.52,x+.52]:[x]){
      pane(u-.461,u+.461,c,view,.186,2.32,1,grid,z+.033)
      face(u-.451,u+.451,.986,1.043,z+.1,c)
      const k=u+(u>x?-.34:.34)
      fine(true)
      block(k-.028,k+.028,.877,1.365,z+.068,z+.184,0xbfc2b8)
      if(!low){
        for(const h of [.914,1.298])face(k-.051,k+.051,h,h+.059,z+.132,0x4b514b)
        face(k-.016,k-.004,.894,1.348,z+.19,ivory)
      }
      block(u-.214,u+.214,.048,.131,z+.012,z+.04,0xa7a6a3)
      fine(false)
    }
    face(x-d+.065,x+d-.065,2.376,2.94,z+.027,0x8ca5af,panes[0])
    if(tag){
      face(x-.367,x+.367,2.411,2.845,z+.042,0x857d68)
      face(x-.345,x+.345,2.432,2.827,z+.054,white,tag.transom)
    }
    block(x-d-.061,x+d+.061,-.162,.045,.075,z+.424,aluminum)
    fine(true)
    // Angle returns from the glass line into each doorway, and a tread.
    for(const sign of [-1,1]){
      const u=x+sign*(d+.08)
      const a=pt(u,0,z),b=pt(u+sign*.053,0,.278)
      const hi=p=>[p[0],p[1]+2.947,p[2]]
      if(sign===1)quad(a,b,hi(b),hi(a),c,plain,.59,.45)
      else quad(b,a,hi(a),hi(b),c,plain,.65,.49)
    }
    quad(pt(x-d,.051,z+.407),pt(x+d,.051,z+.407),pt(x+d,.051,z+.158),pt(x-d,.051,z+.158),0x595452)
    fine(false)
  }
  function shade(l,r,y,h,depth,c,label=null,mark=2,valance=.286){
    const back=.229,top=y+h
    quad(pt(l,y,depth),pt(r,y,depth),pt(r,top,back),pt(l,top,back),c,plain,.85,1)
    quad(pt(l,top,back),pt(r,top,back),pt(r,y,depth),pt(l,y,depth),c,plain,.46,.6)
    for(const x of [l,r]){
      quad(pt(x,y,x===r?depth:back),pt(x,y,x===r?back:depth),pt(x,top,back),null,c)
    }
    face(l,r,y-valance,y,depth,c,plain,.59,.9)
    face(r,l,y-valance,y,depth-.011,c,plain,.46,.56)
    face(l,r,y-valance,y-valance+.025,depth+.01,iron)
    if(label){
      const x=(l+r)/2
      face(x-mark,x+mark,y-valance+.012,y-.013,depth+.022,white,label.tile)
    }
    fine(true)
    if(!low)for(let x=l+.49;x<r-.25;x+=.592){
      quad(pt(x,y,depth+.011),pt(x+.017,y,depth+.011),pt(x+.017,top,back+.011),pt(x,top,back+.011),c,plain,.55,.83)
    }
    // Rolled valance lip and diagonal steel cantilevers beneath the fabric.
    face(l,r,y-.035,y-.009,depth+.009,c,plain,.94,1.25)
    for(const x of [l+.085,r-.085]){
      block(x-.026,x+.026,y-.05,y+.026,.178,depth-.011,iron)
      if(!low){
        const a=pt(x,y-.25,.243),b=pt(x,y-.045,depth-.16)
        const hi=p=>[p[0],p[1]+.048,p[2]]
        quad(a,b,hi(b),hi(a),0x2b3031)
        quad(b,a,hi(a),hi(b),0x454445)
        disk(x,y-valance+.082,.029,depth+.018,0xab957e,6)
      }
    }
    fine(false)
  }
  function bracket(x,y,c,d=.491){
    block(x-.095,x+.095,y-.66,y,.111,d,c)
    block(x-.132,x+.132,y-.168,y-.051,.15,d+.08,c)
    block(x-.112,x+.112,y-.72,y-.637,.118,d-.051,c)
    quad(pt(x-.103,y-.717,d-.066),pt(x,y-.862,d-.066),pt(x+.103,y-.717,d-.066),null,c)
  }
  function pinnacle(x,y,size,c){
    const p=(u,t,r)=>pt(x+sin(u)*r*size,y+t*size,.322+cos(u)*r*size)
    for(const [t,h,r,R] of [[0,.29,.126,.078],[.29,.5,.073,.176],[.5,.682,.176,.059],[.682,.81,.067,.106],[.81,1.17,.106,.008]]){
      for(let i=0;i<8;i++){
        const a=i*PI/4,b=(i+1)*PI/4
        quad(p(a,t,r),p(b,t,r),p(b,h,R),p(a,h,R),c,plain,.65,1)
      }
    }
  }
  // 3537. The Cardosi storefront abuts Opera House Plaza. The two narrow
  // addresses to its south share one ribbed metal facing and one shingle run.
  row(38.45,-4.22,37.94,-61.85,13.05,bay=>{
    bay(8.05,0xb78360,(w,H)=>{
      const bronze=0x797366
      for(const x of [.1,w-.19])block(x-.097,x+.097,-.29,H,.067,.201,bronze)
      block(.29,w-.3,3.21,6.72,.064,.156,0xa2a4a1)
      block(0,w,3.001,3.28,.136,1.09,0xa4a8a3)
      block(.28,w-.28,6.55,6.79,.061,.36,bronze)
      // Flush panels on the empty Cardosi signboard. The entry is set
      // back from the leading edge of its broad metal canopy.
      fine(true)
      for(let j=0;j<=6;j++){
        const a=.361+j*(w-.722)/6
        face(a-.015,a+.015,3.281,6.55,.17,0x6e6a62)
        face(a+.015,a+.03,3.281,6.55,.174,0xbfbfb7)
      }
      face(.011,w-.013,3.17,3.261,1.103,0xc6c6be)
      face(.013,w-.014,3.009,3.061,1.107,0x514f4c)
      for(const u of [.536,w-.57]){
        const a=pt(u,3.288,1.039),b=pt(u,4.437,.162),hi=p=>[p[0],p[1]+.046,p[2]]
        quad(a,b,hi(b),hi(a),0x5a564e);quad(b,a,hi(a),hi(b),0x68655c)
      }
      fine(false)
      for(let i=0;i<3;i++)light(1.611+i*2.346,6.938,1.197,2.59,0xd1c3a8,'lintel',i)
      edge(.018,w-.018,H,bronze)
      edge(.122,w-.122,H-.456,bronze)
      for(const x of [.44,2.23,4,5.77,7.61])bracket(x,H-.039,bronze,.391)
      peak(w*.5,H-.012,1.58,bronze,.277,.677)
      disk(w*.5,H+.183,.144,.318,0xd6c6ad)
      pane(.494,2.209,aluminum,office,.083,2.969)
      entrance(3.401,aluminum,displayArt,true)
      pane(4.651,w-.344,aluminum,office,.552,2.964,2)
      face(4.611,w-.31,-.345,.417,.16,0xb2afa3)
    },.188)
    bay(21.82,0xb4bcc3,(w,H)=>{
      // Two pairs of horizontal windows above the one continuous black awning.
      const cladding=0xd7dada
      block(.02,w-.01,3.59,H,.08,.141,cladding)
      for(let x=.079;x<w-.038;x+=low?.356:.229){
        face(x,x+.038,4.17,H-.12,.15,0xa3a9ad)
        face(x+.038,x+.059,4.17,H-.12,.153,0xeee8de)
      }
      edge(0,w,H,aluminum)
      for(const x of [1.644,4.741,8.778,11.86]){
        pane(x-.859,x+.859,aluminum,panes[0],6.426,8.114,2,0,.228)
        block(x-.944,x+.944,8.103,8.181,.153,.311,aluminum)
      }
      for(const [a,b,glassTex] of [[.24,2.12,pc],[4.53,6.51,pc],[6.949,8.578,office],[11.01,12.14,office]]){
        pane(a,b,0x373d44,glassTex,.533,2.918)
        face(a-.09,b+.09,-.089,.425,.143,0xe0dfda)
      }
      entrance(3.326,0x262c34,ck,true)
      entrance(9.775,0x273339,style,true)
      block(12.377,13.521,-.09,2.589,.096,.253,ivory)
      arch(12.946,1.877,.362,.053,.266,aluminum,0x374048)
      for(const x of [12.611,13.054])block(x,x+.263,.096,1.52,.237,.284,0xe5e6dd)
      for(const k of [-1,0,1])line(12.946,1.877,12.946+.36*sin(k*.75),1.877+.36*cos(k*.75),.281,.035,ivory)
      shade(.025,w-.03,3.519,1.306,1.118,0x283242,null,0,.549)
      block(.027,w-.026,2.857,3.511,1.093,1.152,0xe0e6ea)
      face(2.049,4.665,2.9,3.473,1.179,white,ck.tile)
    },.038)
    // The inherited salon letters remain on the brick above the church canopy.
    bay(28.27,0xb5644b,(w,H)=>{
      const linen=0xf8f4e8
      const center=w/2
      edge(0,w,H,0x805a48)
      for(const x of [w*.259,w*.741]){
        light(x,5.671,1.776,2.594,linen,'square',1)
        face(x-.055,x+.055,5.673,8.368,.186,linen)
      }
      face(.711,w-.711,9.112,10.198,.205,white,style.tile)
      pane(.35,center-.886,linen,office,.646,2.757,1,4)
      pane(center+.886,w-.35,linen,office,.646,2.757,1,4)
      for(const [l,r] of [[.199,center-.78],[center+.78,w-.199]]){
        face(l,r,-.233,.536,.13,0x9a846c,stone)
        face(l,r,2.762,3.004,.198,0x977e67)
      }
      entrance(center,0x827664,church,false,.128,3)
      shade(.046,w-.032,3.142,1.157,1.579,0x181f28,church,1.784,.525)
    },.093)
    bay(34.63,0xe8e9dc,(w,H)=>{
      // The Breathing Tree. Recessed pale wall and three narrow round heads.
      face(.071,w-.071,3.161,H-.22,.081,0xe3e4dc)
      for(const x of [.141,w-.141])block(x-.114,x+.114,3.224,H,.071,.315,0xddded9)
      block(.153,w-.153,H-.686,H-.477,.08,.22,0xe2dfd3)
      edge(0,w,H,0x44535b)
      for(let i=0;i<3;i++)light(1.276+i*1.918,5.132,.881,3.158,0xb7b2a2,'round',i)
      block(.067,w-.089,3.36,4.042,.093,.223,0x5d5959)
      const x=w*.5,z=.282,y=3.697
      disk(x,y,.876,z,0xe6e4da,22)
      arch(x,y,.789,.061,z+.01,0x333839,null,2*PI,24)
      // Open branchwork and roots inside the roundel.
      line(x,y-.541,x,y+.288,z+.026,.079,iron)
      disk(x,y+.506,.148,z+.033,0x404d42,11)
      for(const s of [-1,1]){
        line(x,y-.211,x+s*.341,y+.089,z+.027,.059,iron)
        for(let j=0;j<3;j++){
          const u=x+s*(.116+.138*j)
          const v=y+.331-.118*j
          line(x,y-.455,u,y-.639+.048*j,z+.029,.036,iron)
          line(x+s*.122,y-.262,u,v-.06,z+.03,.031,iron)
          disk(u,v,.17,z+.032,[0x38443e,0x455446,0x39493b][j],10)
          disk(u+s*.083,v+.156,.077,z+.041,0x64705b,8)
        }
      }
      pane(.306,4.566,aluminum,glazed(4),.63,2.827,3)
      face(.196,w-.223,-.087,.56,.129,0x72685d)
      entrance(5.443,iron,tree,false,.11)
      face(.413,4.448,2.842,3.15,.206,white,tree.tile)
    })
    bay(41.7,0xb84c36,(w,H)=>{
      edge(.014,w-.014,H,ivory)
      block(0,w,H-.941,H-.162,.071,.301,0xdad7cd)
      edge(0,w,H-.796,aluminum,.492)
      for(let i=0;i<3;i++){
        const x=1.408+i*2.123
        bracket(x,H,ivory,.581)
        light(x,5.103,1.065,3.27,0xe7e0d3,'point',i)
      }
      edge(.006,w-.008,4.036,cream)
      block(0,w,3.114,3.912,.071,.186,0xe6ded0)
      pane(.241,1.497,aluminum,tabletop,.514,3.12)
      entrance(2.897,ivory,games,true)
      pane(4.321,5.642,aluminum,tabletop,.532,3.12)
      entrance(6.331,aluminum)
      block(1.079,w-1.068,3.153,3.911,.178,.262,0x624137)
      face(1.146,w-1.134,3.188,3.872,.276,white,games.tile)
    },.133)
    bay(0,0xe1d5ae,(w,H)=>{
      // The Randolph Block. Eight vertical lights correspond to two large,
      // separately accessed glazed bays. The two central hoods are rounded.
      const bronze=0x503d38,flax=0xefe4cc,x=w/2
      for(let i=0;i<8;i++){
        const u=.361+(w-.722)*(i+.5)/8
        light(u,5.164,1.022,3.344,bronze,i===3||i===4?'roundel':'point',i+1)
        face(u-.517,u+.517,5.174,8.498,.161,i%3?0x829bad:0x526470,panes[i%2],.69,1)
        face(u-.552,u+.552,6.822,6.887,.214,cream)
      }
      for(const signum of [-1,1]){
        const l=signum<0?.011:x+1.756,r=signum<0?x-1.756:w-.011
        block(l,r,H-.926,H-.17,.07,.206,bronze)
        block(l,r,H-.949,H-.874,.12,.502,0x493933)
        block(l,r,H-.148,H,.077,.61,0x53453e)
        block(l,r,H,H+.071,.077,.681,0x76604d)
        for(let i=0;i<5;i++){
          const u=l+.15+(r-l-.3)*i/5
          bracket(u,H-.149,0x59483d,.55)
          const center=u+(r-l-.3)*.1
          face(center-.366,center+.366,H-.759,H-.361,.249,cream)
          face(center-.303,center+.303,H-.686,H-.432,.253,0x332a29)
        }
        const p=x+signum*1.776
        bracket(p,H+.205,bronze,.661)
        block(p-.143,p+.143,H-.762,H+.194,.174,.592,bronze)
        pinnacle(p,H+.211,.929,bronze)
      }
      // Raised crest, circular cap, stepped keystone and three turned finials.
      const yc=H-.473
      arch(x,yc,1.501,.231,.419,bronze,0xe5d7b8,PI,24)
      arch(x,yc,1.741,.078,.428,0x7d6c5d,null,PI,24)
      for(let k=0;k<16;k++){
        const a=PI*k/16,b=PI*(k+1)/16
        const p=(u,z)=>pt(x+cos(u)*1.806,yc+sin(u)*1.806,z)
        quad(p(a,.433),p(a,-.361),p(b,-.361),p(b,.433),bronze)
        quad(pt(x,yc,-.358),p(b,-.358),p(a,-.358),null,bronze)
      }
      block(x-.255,x+.255,H+.933,H+1.487,-.108,.529,0x614e47)
      block(x-.297,x+.297,H+1.396,H+1.566,-.209,.588,bronze)
      pinnacle(x,H+1.568,1.262,bronze)
      block(x-1.087,x+1.087,H-1.04,H+.238,.098,.448,0xd9cda8)
      face(x-1.041,x+1.041,H-.973,H+.214,.469,white,plaque.tile)
      // Highlight beads, corbels and deep cast frame around the crest.
      arch(x,yc,1.46,.045,.453,0x99714c,null,PI,24)
      for(const a of [-1,1]){
        const u=x+a*1.11
        block(u-.066,u+.066,H-1.035,H+.223,.17,.466,bronze)
        block(u-.115,u+.115,H+.18,H+.298,.17,.502,0x876b56)
      }
      block(x-1.177,x+1.177,H-1.122,H-1.039,.114,.481,bronze)
      block(x-1.191,x+1.191,H-1.037,H-.981,.114,.508,0x937856)
      fine(true)
      for(let i=0;i<8;i++){
        const u=.361+(w-.722)*(i+.5)/8
        for(const a of [-1,1]){
          const point=i!==3&&i!==4
          if(point)line(u+a*.668,8.671,u,9.072,.325,.028,0xa58368)
          face(u+a*.623-.011,u+a*.623+.011,8.17,8.579,.269,0x907259)
        }
        if(i===3||i===4)arch(u,8.637,.32,.025,.327,0xaf8d6f)
        face(u-.599,u+.599,5.104,5.129,.302,0xb69a76)
      }
      fine(false)
      edge(.01,w-.01,4.898,flax,.331)
      block(.03,w-.031,3.686,4.737,.136,.267,0xe0d9c6)
      block(x-3.153,x+3.153,3.651,4.818,.204,.355,bronze)
      face(x-3.103,x+3.103,3.704,4.762,.371,white,fitness.tile)
      // Folded metal rails on the gym panel.
      for(const v of [3.659,4.775])block(x-3.162,x+3.162,v,v+.037,.261,.391,0x4a3f43)
      for(const offset of [0,x]){
        const m=offset+x/2
        entrance(m,aluminum,offset?fitness:plaque,true)
        pane(offset+.344,m-1.189,aluminum,glazed(offset?1:0),.27,3.098,2)
        pane(m+1.188,offset+x-.345,aluminum,glazed(offset?3:2),.27,3.098,2)
        shade(offset+.241,offset+x-.238,2.641,1.041,1.433,0x90353f,null,0,.312)
      }
      for(const u of [.168,x,w-.168]){
        block(u-.121,u+.121,-.186,3.684,.093,.356,0xe3ddce)
        for(const h of [.205,3.486])block(u-.175,u+.175,h,h+.116,.114,.418,flax)
        fine(true)
        for(const k of [-1,0,1])face(u+k*.064-.01,u+k*.064+.01,.372,3.417,.373,0xb5a995)
        fine(false)
      }
    },.271)
  })

  // 1613. Advanced Rehab occupies the end closest to Opera House Plaza.
  row(38.96,50.19,38.88,30.09,12.7,bay=>{
    bay(7.38,0x9d5e4f,(w,H)=>{
      edge(0,w,H,0x9b7766)
      for(let i=0;i<3;i++)light(1.392+i*2.285,5.245,1.058,2.951,0xd3b294,'point',i)
      edge(0,w,4.784,0x654137)
      block(.033,w-.033,3.127,4.63,.076,.159,0x825949,brick)
      for(const [l,r] of [[.278,1.996],[2.211,4.054],[4.247,5.702]]){
        block(l,r,.167,3.073,.081,.153,0xc59d75,stone)
        face(l+.056,r-.052,.224,3.017,.166,0xcca779)
      }
      entrance(6.488,0x4e3e33)
    },.63)
    bay(0,0x995441,(w,H)=>{
      edge(.01,w-.01,H,cream)
      for(let i=0;i<5;i++)light(1.285+i*2.533,4.988,1.09,2.82,cream,'lintel',i)
      const m=w/2
      pane(.256,3.438,aluminum,office,.266,2.983,2)
      entrance(4.789,aluminum,clinic,true)
      pane(6.045,w-.247,aluminum,office,.263,2.986,4)
      shade(.051,w-.04,2.769,1.253,1.733,0x175a9f,null,0,.334)
      quad(pt(m-2.838,2.909,1.604),pt(m+2.838,2.909,1.604),pt(m+2.838,3.798,.536),pt(m-2.838,3.798,.536),white,clinic.tile)
      block(m-2.559,m+2.559,8.638,9.654,.08,.291,0xf0e7d6)
      face(m-2.498,m+2.498,8.688,9.608,.306,white,clinic.tile)
    })
  })
  // Opera House Plaza, 45 East Side Square. Keep the exact pier centers,
  // path extents and the five arch frames from downtown.js. The metalwork
  // sits over the existing seat walls, leaving the full opening unobstructed.
  function plazaDetails(){
    const Z=10.5,metal=0x292e2d,patina=0x4c504a,russet=0x824330,buff=0xe4aa80
    frame(38,Z,0,-1)
    for(const sign of [-1,1]){
      const mid=5.515*sign
      const a=mid-2.545,b=mid+2.545
      block(a,b,.52,.58,-.61,-.526,metal,plain,true)
      block(a,b,1.369,1.415,-.61,-.526,metal,plain,true)
      block(a,b,1.706,1.77,-.621,-.515,metal,plain,true)
      for(let i=0;i<17;i++){
        const x=a+i*(b-a)/16
        face(x-.024,x+.024,.569,1.71,-.553,metal,plain,.75,1)
        face(x+.024,x-.024,.569,1.71,-.582,metal)
        if(!low){
          fine(true)
          for(const side of [-1,1]){
            const j=x+side*.024,p=side===1?-.553:-.582,q=side===1?-.582:-.553
            quad(pt(j,.57,p),pt(j,.57,q),pt(j,1.71,q),pt(j,1.71,p),patina)
          }
          // Circular ornaments visible from both the sidewalk and the plaza.
          if(i<16){
            const u=x+(b-a)/32
            arch(u,1.558,.119,.024,-.544,metal,null,2*PI,10)
            arch(u,1.558,.119,.024,-.591,metal,null,-2*PI,10)
          }
          fine(false)
        }
      }
      // Carved rings and stepped courses on the two upper shoulders.
      const u=2.34*sign
      disk(u,5.494,.339,.56,russet,18)
      arch(u,5.494,.244,.073,.578,buff,null,2*PI,18)
      disk(u,5.494,.204,.594,0xb26a4c,14)
      disk(u,5.494,.081,.607,buff,10)
      face(u-.548,u+.548,5.874,5.934,.567,russet)
      const x=sign*2.39
      for(const y of [.671,2.971]){
        face(x-.539,x+.54,y,y+.054,.532,russet)
        face(x-.539,x+.54,y+.054,y+.075,.532,buff)
      }
    }
    fine(true)
    for(let i=0;i<5;i++){
      const x=41+i*3.54
      frame(x,Z,0,-1)
      for(const s of [-1,1]){
        const u=s*2.1
        block(u-.152,u+.152,.394,.448,-.154,.154,patina,plain,true)
        if(!low)for(const v of [-.096,.096])disk(u+v,.42,.018,.157,0xb3ac95,6)
      }
      // Narrow lattice stringers span between the arch ribs. Compensate
      // for any ground elevation change to meet the next rib exactly.
      if(i===4)break
      const rise=ground(x+3.54,Z)-ground(x,Z)
      for(const k of [3,5,9,11]){
        const angle=PI*k/14,y=2.99+2.087*sin(angle),u=2.087*cos(angle)
        const p=(a,b,d)=>pt(u+a,y+b+(d<0?rise:0),d)
        const v=[[-.029,-.028],[.029,-.028],[.029,.028],[-.029,.028]]
        for(let j=0;j<4;j++){
          const a=v[j],b=v[(j+1)%4]
          quad(p(...a,0),p(...a,-3.54),p(...b,-3.54),p(...b,0),j===2?patina:metal)
        }
      }
    }
    fine(false)
    // Brick-colored walk with a soldier course edge on each side. Follow
    // the existing terrain panels, including the turn into the plaza.
    const point=(x,z,offset=.073)=>[x,ground(x,z)+offset,z]
    for(let j=0;j<10;j++){
      const l=38.8+j*2.5,r=l+2.5
      for(const [a,b,c] of [[-1.71,-1.45,0x985b44],[-1.45,1.45,0xc68361],[1.45,1.71,0x985b44]]){
        const tile=b-a>1?brick:[0,0,512,56]
        quad(point(l,Z+a),point(r,Z+a),point(r,Z+b),point(l,Z+b),c,tile,.89,1)
      }
    }
    // Recessed ground-light lenses along the inner walk.
    fine(true)
    for(let j=0;j<5;j++)for(const side of [-1,1]){
      const x=41+3.54*j,z=Z+1.578*side
      for(const [w,y,c] of [[.088,.083,0x514e47],[.059,.09,0xffeac2]]){
        quad(point(x-w,z-w,y),point(x+w,z-w,y),point(x+w,z+w,y),point(x-w,z+w,y),c)
      }
    }
    fine(false)
  }
  plazaDetails()

  // 3179. From the gazebo, the eastern half of this block is pale with
  // inset red panels. The corner beyond it has two groups of tall arches.
  row(5.84,-80.95,-22.11,-81.17,12.66,bay=>{
    bay(14.013,0xcebfa4,(w,H)=>{
      const green=0x164638,rose=0x8d2937,stoneColor=0xe6d6b8
      for(let i=0;i<4;i++){
        const x=1.888+i*3.399
        for(const v of [-.534,.534])light(x+v,5.328,.874,2.708,0x473c35,'square',i+1)
        block(x-1.19,x+1.19,8.656,9.71,.095,.266,stoneColor,stone)
        face(x-1.064,x+1.064,8.771,9.576,.298,rose)
        face(x-1.016,x+1.016,8.837,9.514,.31,0x962939,plain,1,.71)
        edge(x-1.174,x+1.174,8.212,stoneColor,.282)
      }
      for(const x of [.19,w-.19]){
        block(x-.179,x+.179,-.31,H,.083,.317,0x985444,brick)
        edge(x-.2,x+.2,H-.323,0xe4cda2)
      }
      edge(0,w,H,green)
      edge(.156,w-.156,H-.36,stoneColor)
      block(.281,w-.281,3.309,4.204,.08,.185,stoneColor)
      entrance(2.39,0x3c3e37)
      entrance(w-.989,0x3c3e37,odds)
      pane(.366,1.636,green,glass,.321,3.029)
      pane(3.133,6.005,green,glass,.279,3.029,2)
      pane(6.245,w-1.743,green,drapes,.279,3.029,3)
      shade(.363,w-.357,3.057,.973,1.581,green,odds,2.411,.613)
      for(const x of [.279,6.106,w-.279]){
        block(x-.087,x+.087,-.183,3.971,.081,.392,0x473b2f)
        for(const y of [.205,2.993])block(x-.13,x+.13,y,y+.137,.104,.414,0x89704e)
      }
    })
    bay(0,0xc05e43,(w,H)=>{
      const bronze=0x603e31,terra=0xa34938
      edge(0,w,H,bronze,.461)
      block(.045,w-.045,H-.817,H-.203,.074,.28,terra,brick)
      for(let i=0;i<2;i++){
        const m=(i+.5)*w*.5
        for(let j=-1;j<=1;j++){
          const x=m+j*1.575
          light(x,5.279,1.067,2.823,0xa1604d,'round',i+j+2)
          arch(x,8.102,.69,.113,.321,0x8e4534)
          block(x-.085,x+.085,8.717,9.016,.105,.311,0xd8966b)
          fine(true)
          if(!low)for(let k=0;k<=10;k++){
            const a=k*PI/10
            line(x+.669*cos(a),8.106+.669*sin(a),x+.841*cos(a),8.106+.841*sin(a),.334,.017,0xe19e73)
          }
          fine(false)
        }
        for(let j=0;j<4;j++)bracket(m-2.44+1.615*j,H-.09,0xa34d39,.366)
        block(m-2.745,m+2.745,9.331,9.806,.064,.127,0xab4c37)
        face(m-2.627,m+2.627,9.41,9.722,.149,0x964733)
      }
      for(const x of [.256,w*.5,w-.256]){
        block(x-.182,x+.182,4.632,H-.114,.101,.224,terra,brick)
        block(x-.264,x+.264,H-.282,H+.117,.099,.491,bronze)
        block(x-.199,x+.199,4.038,4.656,.087,.352,0xd6b197)
      }
      block(.038,w-.038,3.166,4.23,.088,.213,0x777572)
      edge(.026,w-.026,4.351,cream,.415)
      block(.181,w-.181,2.987,3.171,.111,.647,0x433c35)
      for(const [l,r] of [[.281,2.706],[4.141,w*.5-.422],[w*.5+.395,w-4.113],[w-2.613,w-.271]])pane(l,r,0x655544,office,.482,2.963,2)
      entrance(3.419,bronze)
      entrance(w-3.366,bronze)
      for(const x of [.181,w*.5,w-.181]){
        block(x-.167,x+.167,-.397,3.111,.097,.346,0x6c6150)
        block(x-.227,x+.227,.194,.369,.11,.464,0xd6c9b7)
      }
      fine(true)
      for(let i=0;i<32;i++){
        const x=.413+i*.415
        block(x-.036,x+.036,4.399,4.594,.083,.312,0xc69373)
      }
      fine(false)
    },.247)
  })
  // 6557. The lower east wing beyond the break in the Elm Street roofline.
  row(31,-82.28,7.62,-82.28,9.66,bay=>{
    bay(11.411,0xb99276,(w,H)=>{
      edge(0,w,H,0x5a493b)
      block(.027,w-.045,4.12,H-.178,.099,.192,0xd0c5af,stone)
      for(const x of [.193,w-.193])block(x-.156,x+.156,-.485,H,.082,.287,0xac7350,brick)
      block(.176,w-.179,3.078,4.201,.079,.271,0x73343a)
      face(w*.5-2.43,w*.5+2.43,3.219,4.071,.292,white,officeSign.tile)
      pane(.544,3.148,aluminum,office,.486,2.934,2)
      entrance(4.482,aluminum,officeSign,true)
      pane(5.728,w-.536,aluminum,office,.485,2.934,3)
      edge(.244,w-.257,4.32,cream)
      for(let i=0;i<3;i++){
        const x=1.921+3.766*i
        block(x-1.445,x+1.445,4.743,H-.743,.174,.212,0xc7b7a0,stone)
        edge(x-1.45,x+1.45,H-.776,0xe1ceb6,.266)
      }
    })
    bay(0,0xc9b691,(w,H)=>{
      block(.099,w-.091,3.967,H-.145,.091,.136,0xe7dccc,stone)
      edge(0,w,H,0x5d594c)
      for(const x of [.151,w-.151]){
        block(x-.141,x+.141,-.344,H,.105,.253,0x9c6750,brick)
        block(x-.147,x+.147,3.596,3.848,.137,.441,cream)
      }
      pane(.353,4.035,iron,office,.507,2.959,2)
      pane(4.267,6.973,iron,vestibule,.51,2.962,2)
      pane(9.646,w-.327,iron,vestibule,.51,2.947)
      entrance(8.311,iron,null,true)
      shade(.274,w-.272,2.876,.958,1.416,0x31514a,null,0,.387)
      for(const p of [1.228,10.826]){
        for(const v of [-.163,.163])face(p+v-.04,p+v+.04,2.519,2.873,1.438,cream)
      }
    })
  })
  fine(false)
}
