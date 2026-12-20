// Parlin Public Library, East Chestnut. Period interpretation of the main
// floor during Josephine Resor's tenure. See reference/inside-parlin.md.
const {PI,sin,cos}=Math, tau=PI*2
const W=21.1,D=9.2,H=4.9
const oak='#93562e',mahogany='#613722',ink='#2e2322',panel='#784224',brass='#c89248',gilt='#efd08a',verdigris='#23534d',paper='#ffefcc'
const vellum=['#bc8f52','#38555a','#693038','#996442','#a13b2a','#3d4c37','#8f5939','#254441','#382839','#654935','#9b6f39','#d3ab74']
export const room={
 title:'Historic Parlin Library',space:'Reading rooms · circa 1900',
 width:W,depth:D,height:H,spawn:[0,1.38,0],accent:'#e4b669',
 intro:'A period re-creation of the East Chestnut library during Josephine Resor’s years as its first director.',
 build(b){
  const {box,quad,cyl,rod,ball,sign,block,spot,light}=b
  const wood=(x,y,z,w,h,d,c=oak,a=0)=>box(x,y,z,w,h,d,c,'wood',a)
  const brasswork=(x,y,z,r,h,top=r)=>cyl(x,y,z,r,h,brass,'metal',top,10)
  const pale=(x,y,z,r,h)=>cyl(x,y,z,r,h,'#fff3c5','glow',r*.89,12)
  const line=(a,b,w=.016,c=brass)=>rod(...a,...b,w,c,'metal',6)
  const sides=[-1,1]
  let seed=18940904
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  b.shell('#c2895b','#dcc79e','#ead8b8','wood','plaster','plaster')

  // Raised skirting, dado, cove and crown. Patterned runners leave both wings accessible.
  for(const [y,h,d,c] of [[.45,.9,.055,panel],[.13,.19,.095,mahogany],[.85,.12,.105,oak],[.93,.052,.15,mahogany],[4.44,.058,.11,mahogany],[4.62,.31,.12,verdigris],[4.51,.032,.135,brass],[4.78,.13,.24,panel],[4.865,.07,.39,oak]]){
   for(const s of sides){
    wood(s*(W-d)/2,y,D/2,d,h,D,c)
    wood(s*(W+2.18)/4,y,d/2,(W-2.18)/2,h,d,c)
   }
   wood(0,y,D-d/2,W,h,d,c)
  }
  for(const s of sides){
   for(const x of [1.15,1.9,2.65,3.4,4.15,4.9,5.65,6.4,7.15,7.9,8.65,9.4,10.15])wood(x*s,.52,.063,.055,.59,.052,oak)
   for(let i=0;i<12;i++)wood((W/2-.07)*s,.51,.45+i*.76,.04,.6,.07,oak)
  }
  for(const x of [-6.91,-3.38,0,3.38,6.91]){
   wood(x,H-.095,D/2,.206,.19,D,mahogany)
   wood(x,H-.191,D/2,.092,.023,D,oak)
  }
  for(const z of [1.38,4.6,7.82]){
   wood(0,H-.088,z,W,.17,.19,panel)
   wood(0,H-.18,z,W,.015,.105,brass)
  }
  for(const s of sides){
   // Simulate two high, round-headed openings on either side of the delivery desk.
   const x=s*3.38
   for(const z of [.33,4.6,8.87]){
    wood(x,1.53,z,.295,3.06,.31,oak)
    for(const [y,h,a,c] of [[.13,.26,.5,mahogany],[.31,.1,.43,panel],[.38,.04,.45,brass],[2.55,.07,.38,brass],[2.68,.2,.44,panel],[2.83,.1,.55,oak],[2.91,.058,.52,brass]])wood(x,y,z,a,h,a,c)
    for(const u of sides)wood(x+u*.153,1.46,z,.021,2.09,.17,panel)
    block(x,z,.49,.49)
   }
   for(const z of [2.465,6.735]){
    for(let i=0;i<16;i++){
     const arc=(n,dr,dx)=>[x+dx,2.89+(1.37+dr)*sin(n*PI/16),z+(1.94+dr)*cos(n*PI/16)]
     for(const t of [-.117,.117]){
      const a=arc(i,0,t),c=arc(i+1,0,t)
      quad(a,c,[x+t,4.81,c[2]],[x+t,4.81,a[2]],panel,'wood')
      quad(arc(i,.03,t*1.03),arc(i+1,.03,t*1.03),arc(i+1,.142,t*1.03),arc(i,.142,t*1.03),oak,'wood')
      quad(arc(i,.149,t*1.07),arc(i+1,.149,t*1.07),arc(i+1,.174,t*1.07),arc(i,.174,t*1.07),brass,'metal')
     }
     quad(arc(i,0,.117),arc(i+1,0,.117),arc(i+1,0,-.117),arc(i,0,-.117),mahogany,'wood')
    }
   }
  }
  // Six high transoms on the north face, plus a much larger literary
  // panel on the south wall. The arrangement is interpretive.
  function window(x,z,w,yaw,stained){
   const T=(u,y,v)=>[x+u*cos(yaw)-v*sin(yaw),y,z-u*sin(yaw)-v*cos(yaw)]
   function strip(u,y,v,a,h,d,c=panel,m='wood'){box(...T(u,y,v),a,h,d,c,m,yaw)}
   function pane(l,r,a,h,d,c){quad(T(l,a,d),T(r,a,d),T(r,h,d),T(l,h,d),c,'glow')}
   strip(0,2.48,.09,w,3.21,.054,'#322b24')
   for(const i of sides){
    const u=i*w*.219
    for(let j=0;j<4;j++){
     const y=1.023+j*.586
     pane(u-w*.204,u+w*.204,y,y+.586,.121,['#93a992','#c3cdb1','#dce5d9','#c7e0e7'][j])
    }
    // Diffuse silhouettes through frosted sashes. These stand in for
    // foliage, without pretending to resolve the 1900 street beyond.
    const center=x+z+83+i
    const top=(k)=>1.67+.24*sin(center*3+k*.34)+.13*sin(center+k*.97)+.076*sin(k*2.81-center)
    for(let k=0;k<16;k++){
     const l=u+w*(k/16-.5)*.408,r=u+w*((k+1)/16-.5)*.408
     quad(T(l,1.022,.125),T(r,1.022,.125),T(r,top(k+1),.125),T(l,top(k),.125),k%3?'#899e7a':'#92a67f','glow')
     const shade=(j)=>top(j)*.61+.39
     quad(T(l,1.022,.129),T(r,1.022,.129),T(r,shade(k+1),.129),T(l,shade(k),.129),'#74866a','glow')
    }
    strip(w*.47*i,2.48,.13,.109,3.37,.14)
    strip(w*.42*i,2.49,.159,.046,3.2,.054,oak)
   }
   strip(0,2.19,.139,.049,2.49,.07)
   strip(0,2.3,.153,w,.062,.083,oak)
   for(const y of [1,3.36,4.05])strip(0,y,.145,w+.051,.103,.124,oak)
   strip(0,.958,.175,w+.112,.09,.25)
   strip(0,4.19,.135,w+.135,.134,.23)
   const q=w*.406
   pane(-q,q,3.42,3.985,.126,stained?'#426678':'#bddcde')
   if(!stained){
    const bottom=3.35-(.31+.16*sin(z*2.4+x))
    strip(0,(3.35+bottom)/2,.199,w*.833,3.35-bottom,.018,'#e5d7ac','fabric')
    strip(0,bottom,.202,w*.846,.03,.031,oak)
    line(T(0,bottom,.21),T(0,bottom-.292,.21),.005,gilt)
    ball(...T(0,bottom-.301,.21),.028,.038,.028,brass,'metal')
   }
   if(stained){
    for(let k=-1;k<=1;k++){
     const a=k*(q*.64)
     quad(T(a-q*.297,3.70,.134),T(a,3.955,.134),T(a+q*.297,3.70,.134),T(a,3.46,.134),k?'#eba546':'#a94334','glow')
     quad(T(a-.082,3.70,.14),T(a,3.818,.14),T(a+.082,3.70,.14),T(a,3.59,.14),k?'#8b2d34':'#ffdd7b','glow')
    }
    for(const y of [3.44,3.956])strip(0,y,.147,2*q,.034,.024,brass,'metal')
   }
  }
  for(const s of sides){
   for(let i=-1;i<=1;i++){
    window(s*6.91+i*1.93,0,1.64,PI,true)
    window(s*W/2,D/2+i*1.79,1.62,s*PI/2,false)
   }
   light(s*6.91,2.75,.39,'#d7e9ff',5.4,1.21)
   light(s*9.92,2.87,4.6,'#c6e4ff',5.3,1.12)
  }

  // Cast-iron radiators under each bank of gable windows.
  for(const s of sides){
   const x=s*(W/2-.26)
   block(x,4.6,.37,2.81)
   for(const y of [.24,.684])box(x,y,4.6,.15,.101,2.777,'#382c24','metal')
   for(let j=-11;j<=11;j++){
    box(x,.465,4.6+j*.115,.216,.597,.066,'#574439','metal')
    box(x-s*.1,.474,4.6+j*.115,.048,.429,.036,'#725b44','metal')
   }
   for(const j of sides){
    box(x,.132,4.6+1.151*j,.206,.214,.139,'#342c25','metal')
    brasswork(x,.29,4.6+1.418*j,.024,.534)
    brasswork(x,.581,4.6+1.418*j,.064,.035)
   }
  }
  // Stained glass wheel with a small, open book in the centre.
  // The brass tracery all sits in front of the dark mounting board.
  function wheel(){
   const p=(a,r,k=0)=>[r*cos(a),2.9+r*sin(a),D-.164-k]
   for(let i=0;i<32;i++){
    const a=i*tau/32,m=a+tau/64,f=(i+1)*tau/32
    function band(inner,outer,color,mat='glow',k=0){
     quad(p(a,inner,k),p(f,inner,k),p(f,outer,k),p(a,outer,k),color,mat)
    }
    const leaf=i%2?'#b55032':'#f7b44f'
    band(1.34,1.49,mahogany,'wood')
    band(1.375,1.4,brass,'metal',.006)
    band(1.23,1.34,i%2?'#80b4af':'#fdda75')
    band(1.19,1.23,ink)
    band(.69,1.19,'#2e536c')
    quad(p(a,.757,.007),p(m,1.149,.007),p(f,.757,.007),p(m,.695,.007),leaf,'glow')
    band(.66,.692,ink)
    band(.565,.66,i%2?'#f9d37e':'#e0853c')
    band(.49,.565,ink)
    band(.015,.49,'#22706e')
    if(!(i%2))quad(p(a-.013,.56,.013),p(a+.013,.56,.013),p(a+.013,1.34,.013),p(a-.013,1.34,.013),ink)
   }
   const z=D-.208
   for(const s of sides){
    quad([0,2.73,z],[s*.33,2.82,z],[s*.33,3.113,z],[0,3.03,z],paper,'glow')
    for(let k=0;k<3;k++)line([s*.075,2.826+.059*k,z-.009],[s*.254,2.874+.059*k,z-.009],.008,'#90533d')
   }
   line([0,2.724,z-.008],[0,3.048,z-.008],.011,ink)
   light(0,2.72,D-.65,'#ffd08a',3.5,1.22)
  }
  wheel()
  // Bound volumes with individual widths, deckle heights, raised spine
  // bands and gilt publisher stamps. Only the exposed spines and tops are tiled.
  function stack(x,n,title){
   const w=1.24*n,c=x-w/2
   wood(x,1.52,D-.123,w,3,.132,ink)
   for(const [y,h,d,color,end] of [[.13,.23,.51,mahogany,.2],[.29,.1,.48,oak,.14],[2.955,.23,.51,oak,.12],[3.12,.092,.56,mahogany,.22],[3.193,.052,.59,brass,.29]])wood(x,y,D-.062-d/2,w+end,h,d,color)
   for(let i=0;i<=n;i++){
    const u=c+1.24*i
    wood(u,1.57,D-.33,.077,2.58,.45,oak)
    wood(u,1.57,D-.558,.042,2.56,.024,mahogany)
   }
   for(let j=0;j<7;j++){
    const y=.352+j*.356
    wood(x,y,D-.35,w,.042,.407,panel)
    wood(x,y+.004,D-.557,w,.032,.025,oak)
    for(let i=0;i<n;i++){
     let start=c+1.24*i+.055
     const end=start+1.118
     while(start<end-.018){
      const bw=Math.min(.044+rand()*.076,end-start),h=.183+rand()*.142
      const z=D-.532+rand()*.034,top=y+.021+h,bottom=y+.021
      const tone=vellum[Math.floor(rand()*vellum.length)]
      function page(a,b,k,z0,col){
       quad([start+k,a,z0],[start+bw-k,a,z0],[start+bw-k,b,z0],[start+k,b,z0],col,'fabric')
      }
      page(bottom,top,.001,z,tone)
      quad([start,top,z],[start+bw,top,z],[start+bw,top,D-.195],[start,top,D-.195],'#b69165','plain')
      const edge=start+bw-.001
      quad([edge,bottom,z],[edge,top,z],[edge,top,D-.195],[edge,bottom,D-.195],tone,'fabric')
      if(rand()<.75)page(top-.091,top-.073,.006,z-.004,rand()<.5?brass:gilt)
      start+=bw+.004
     }
    }
   }
   block(x,D-.32,w+.18,.64)
   sign(x,2.946,D-.586,w*.62,.176,title,gilt,mahogany,0,'serif')
  }
  stack(-2.339,1,'VERSE')
  stack(2.339,1,'TRAVEL')
  stack(-6.91,4,'HISTORY    •    ILLINOIS')
  stack(6.91,4,'LETTERS    •    FICTION')
  // A pendulum schoolhouse clock facing into the hall above the entrance.
  // Its dial reads half past nine, the end of the evening lending session.
  {
   const cx=0,cy=3.79
   wood(cx,3.286,.093,.528,.712,.184,mahogany)
   box(cx,3.234,.19,.413,.412,.036,'#463733','glass')
   brasswork(0,3.248,.218,.012,.297)
   ball(0,3.157,.22,.084,.085,.017,brass,'metal')
   wood(0,2.985,.13,.582,.075,.26,oak)
   const point=(i,r,z)=>[cx-r*sin(i*tau),cy+r*cos(i*tau),z]
   function band(inner,outer,z,color,count,offset=0){
    for(let i=0;i<count;i++){
     const a=(i+offset)/count,c=a+1/count
     quad(point(a,inner,z),point(a,outer,z),point(c,outer,z),point(c,inner,z),color)
    }
   }
   band(.001,.571,.228,mahogany,8,.5)
   band(.45,.541,.234,oak,8,.5)
   band(.41,.449,.239,brass,32)
   band(.01,.409,.244,paper,32)
   for(let i=0;i<12;i++){
    const a=i/12,w=i%3?.004:.009
    quad(point(a-w,.321,.25),point(a-w,.385,.25),point(a+w,.385,.25),point(a+w,.321,.25),ink)
   }
   line(point(0,0,.268),point(9.5/12,.213,.268),.019,ink)
   line(point(0,0,.271),point(.5,.311,.271),.012,ink)
   ball(0,3.79,.289,.035,.035,.021,brass,'metal')
  }
  // Interpretive lending notices over the card files.
  for(const s of sides){
   const x=s*2.24
   wood(x,2.78,.083,1.027,1.345,.134,oak)
   wood(x,2.78,.157,.949,1.271,.051,brass)
   wood(x,2.78,.189,.908,1.228,.037,mahogany)
   sign(x,2.78,.214,.832,1.134,s>0?'LIBRARY\nHOURS\n·\n2 TO 6\n7 TO 9.30\n·\nCLOSED\nSUNDAY':'CANTON\nILLINOIS\n·  1894  ·\nPUBLIC\nLIBRARY\n·\nMUSEUM\n& GALLERY',s>0?mahogany:verdigris,paper,PI,'serif')
  }
  // Distinct borders and woven medallions in the aisle and both reading rooms.
  function runner(x,z,w,d,count){
   for(const [inset,y,c] of [[0,.005,ink],[.068,.0066,'#d2aa60'],[.102,.0088,'#854636'],[.21,.011,'#dabf7e'],[.248,.012,'#6f252a']]){
    box(x,y,z,w-2*inset,.005,d-2*inset,c,'carpet')
   }
   for(const s of sides)for(let i=0;i<count;i++){
    const m=x+s*(w/2-.155),a=z-d/2+.32+(d-.64)*i/(count-1)
    quad([m-.045,.016,a],[m,.016,a+.102],[m+.045,.016,a],[m,.016,a-.102],gilt,'carpet')
   }
   if(!x){
    // An eight-point star woven into the central runner.
    const p=(a,r,y)=>[x+r*cos(a),y,z+r*sin(a)]
    for(let i=0;i<16;i++){
     const a=i*PI/8,b=a+PI/8,r=i%2?.548:.953,q=i%2?.953:.548
     quad(p(a,.04,.016),p(a,r,.016),p(b,q,.016),p(b,.04,.016),gilt,'carpet')
     quad(p(a,.066,.017),p(a,r*.88,.017),p(b,q*.88,.017),p(b,.066,.017),verdigris,'carpet')
     quad(p(a,.08,.018),p(a,r*.65,.018),p(b,q*.65,.018),p(b,.08,.018),i%2?'#d98a54':'#e8be77','carpet')
    }
   }
   for(const s of sides){
    const a=z+s*(d/2-.44)
    for(let i=-3;i<=3;i++){
     const u=x+i*.157
     quad([u-.065,.017,a],[u,.017,a+.085],[u+.065,.017,a],[u,.017,a-.085],'#dcac63','carpet')
    }
   }
  }
  runner(0,3.53,2.47,5.92,20)
  for(const s of sides)runner(s*6.91,4.38,4.65,4.57,13)

  // Milk-glass pendants and brass suspension rods.
  function pendant(x,z,y,arms){
   const circle=(i,r)=>[x+cos(i*tau/arms)*r,z+sin(i*tau/arms)*r]
   brasswork(x,H-.241,z,.057,.115,.245)
   brasswork(x,(y+H-.3)/2,z,.025,H-y-.3)
   brasswork(x,y-.057,z,.103,.276,.15)
   ball(x,y-.282,z,.091,.137,.091,brass,'metal')
   for(let i=0;i<arms;i++){
    const [a,c]=circle(i,arms>4?.571:.397)
    line([x,y-.12,z],[a,y+.028,c],.023)
    brasswork(a,y+.096,c,.05,.118,.121)
    ball(a,y+.239,c,.136,.153,.136,'#fff3c5','glow')
   }
   light(x,y+.025,z,'#ffd293',arms>4?5.8:4.3,.91)
  }
  pendant(0,4.6,3.27,6)
  for(const s of sides)pendant(s*6.91,4.6,3.126,4)
  // A place to have the librarian enter a volume in the ledger.
  const dz=6.48
  block(0,dz,4.14,.965)
  wood(0,.5,dz,3.98,1,.824,panel)
  for(let i=-2;i<=2;i++){
   const x=i*.78
   wood(x,.51,dz-.423,.688,.746,.074,mahogany)
   wood(x,.51,dz-.463,.591,.661,.038,oak)
   wood(x,.51,dz-.484,.515,.578,.02,panel)
  }
  for(const u of [-1.94,-1.17,-.39,.39,1.17,1.94]){
   wood(u,.51,dz-.442,.073,.92,.121,oak)
   wood(u,.51,dz-.506,.022,.75,.01,brass)
  }
  for(const [y,h,w,d,c] of [[.09,.157,4.1,.979,mahogany],[.188,.064,4.135,.997,oak],[.927,.064,4.166,1.012,brass],[.995,.082,4.235,1.06,mahogany],[1.052,.058,4.29,1.093,oak]])wood(0,y,dz,w,h,d,c)
  wood(0,.682,dz-.534,1.888,.322,.045,brass)
  sign(0,.684,dz-.561,1.842,.273,'PARLIN   PUBLIC   LIBRARY',gilt,verdigris,0,'serif')
  function lamp(x,z,y){
   brasswork(x,y+.033,z,.119,.067,.077)
   brasswork(x,y+.237,z,.024,.382)
   brasswork(x,y+.426,z,.038,.117,.149)
   pale(x,y+.514,z,.112,.072)
   cyl(x,y+.599,z,.206,.152,'#80b791','glow',.082,14)
   brasswork(x,y+.521,z,.21,.02)
   brasswork(x,y+.689,z,.069,.049,.034)
   light(x,y+.412,z-.122,'#ffe0a7',1.87,1.18)
  }
  function closedBook(x,y,z,w,d,t,c,angle=0){
   box(x,y+t/2,z,w-.008,t*.83,d-.014,'#dbc298','plain',angle)
   for(const v of [.051,.95])box(x,y+t*v,z,w,t*.12,d,c,'fabric',angle)
   box(x-sin(angle)*d*.48,y+t/2,z-cos(angle)*d*.48,w,t,d*.045,c,'fabric',angle)
  }
  function folio(x,y,z,w,d){
   box(x,y+.022,z,w+.028,.045,d+.031,'#633121','fabric')
   for(const s of sides){
    const a=x+s*.008,end=x+s*w/2
    const p=(u,v,dy=0)=>[a+(end-a)*u,y+.057+.023*u+dy,z+v*d/2]
    quad(p(0,-1),p(1,-1),p(1,1),p(0,1),'#f5e2b6','plain')
    for(let k=0;k<11;k++){
     const v=.687-k*.139,t=rand()*.21
     quad(p(.12,v,.002),p(.862-t,v,.002),p(.862-t,v-.02,.002),p(.12,v-.02,.002),'#796147','plain')
    }
   }
  }
  for(const s of sides)lamp(s*1.631,6.46,1.086)
  folio(.04,1.082,6.266,.648,.454)
  closedBook(-1.064,1.086,6.352,.387,.283,.077,'#36595e',.093)
  closedBook(-1.067,1.166,6.367,.339,.258,.045,'#923c25',-.099)
  brasswork(.682,1.117,6.31,.067,.068)
  cyl(.682,1.172,6.31,.053,.068,ink,'glass',.032,8)
  line([.683,1.19,6.31],[.744,1.38,6.347],.009,ink)
  wood(1.032,1.16,6.171,.53,.148,.038,brass)
  sign(1.032,1.16,6.149,.515,.13,'J. RESOR','#392317',gilt,0,'serif')
  spot(.01,6.102,'Open ledger','Josephine Resor’s desk','When the doors opened on September 4, 1894, the new library held 2,800 books. Josephine Resor, its first director, spent the next 34 years building the collection.','pages',1.93)
  spot(0,8.996,'Study glass','Seven panels on Chestnut','Seven stained-glass panels from this library made the move to the newer building on West Chestnut. Look above the borrowing desk for this room’s interpretation of literary glass.','chime',1.68)
  // Side tables, compressed turned legs, high-backed chairs and working copies.
  function chair(x,z,t){
   block(x,z,.527,.531)
   wood(x,.456,z,.516,.079,.488,oak)
   box(x,.517,z,.445,.063,.435,'#31514d','fabric')
   for(const s of sides)for(const u of sides){
    const top=u===t?1.041:.435
    wood(x+s*.207,(top+.027)/2,z+u*.201,.049,top-.027,.049,panel)
   }
   for(let i=-2;i<=2;i++)wood(x+i*.065,.773,z+t*.204,.037,.461,.033,oak)
   wood(x,.998,z+t*.213,.532,.132,.057,panel)
   wood(x,1.076,z+t*.212,.545,.035,.083,oak)
  }
  for(const s of sides){
   const x=s*6.91,z=4.38
   wood(x,.796,z,3.315,.095,1.282,oak)
   wood(x,.691,z,3.178,.125,1.156,mahogany)
   block(x,z,3.3,1.288)
   for(const t of sides){
    for(const u of sides){
     const m=x+t*1.414,n=z+u*.439
     wood(m,.361,n,.116,.718,.116,panel)
     wood(m,.132,n,.173,.209,.173,oak)
     wood(m,.561,n,.157,.086,.157,oak)
    }
    for(const k of [-1.038,.046,1.063])chair(x+k,z+t*.926,t)
   }
   lamp(x,z,.849)
   folio(x-.933,.849,z-.155,.546,.463)
   closedBook(x+.918,.849,z+.177,.375,.289,.057,'#722723',.094)
   closedBook(x+.918,.909,z+.177,.317,.254,.052,'#2c3e41',.024)
   closedBook(x+.543,.849,z-.294,.263,.307,.042,'#465032',-.218)
   // A case-mounted card file set into the entry return.
   const m=s*2.27
   block(m,.487,1.324,.781)
   wood(m,.729,.465,1.257,1.403,.678,mahogany)
   for(const y of [.138,.53,1.49])wood(m,y,.479,1.322,.098,.772,oak)
   for(let j=0;j<5;j++)for(let i=-2;i<=2;i++){
    const u=m+.239*i,y=j*.168+.653
    wood(u,y,.824,.225,.154,.075,j%2?panel:oak)
    box(u,y+.029,.869,.127,.056,.021,brass,'metal')
    box(u,y+.027,.884,.094,.034,.012,paper)
    box(u,y-.034,.89,.099,.027,.06,brass,'metal')
   }
   sign(m,1.755,.12,1.111,.231,s>0?'AUTHORS':'SUBJECTS',gilt,mahogany,PI,'serif')
   light(m,2.294,1.027,'#ffddac',2.89,.93)
  }
  spot(-7.843,4.119,'Read notice','Who could borrow?','When the library opened, Canton residents older than eleven could borrow for free. Anyone living outside the city paid two dollars for a year.','pages',2.02)
  spot(6.887,4.315,'Check lamp','Light after supper','Readers could come back at seven in the evening and stay until half past nine. The Parlin family paid for both gas and electric lighting. The library closed on Sundays.','bell',2.05)
  spot(2.267,.879,'Pull a drawer','A gift from the plow works','William Parlin, founder of Canton’s plow works, left $8,000 toward a library if the city raised $5,000. With the land, the project eventually cost about $24,000.','keys',1.58)
 }
}
