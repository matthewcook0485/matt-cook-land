// Cup of Canton in its 2022 opening season. See reference/inside-cup.md.
// +X west along the Elm Street frontage, +Z south from the storefront.
// Only the customer area and its backdrop are reconstructed.
export const room={
 title:'Cup of Canton',space:'Elm Street tea shop',
 width:10.1,depth:12.6,height:3.68,doorX:-2.25,spawn:[-2.25,1.42,.29],accent:'#e5b4ff',
 intro:'The 2022 shop at 52 East Elm brought bubble tea, coffee and Asian snacks to the south side of the square.',
 build(b){
  const {box,cyl,rod,quad,block,sign,light,spot}=b
  const P=Math.PI,H=P/2
  const ink='#292331',iron='#35363d',coal='#181923',silver='#c3ccd3',paper='#fff7e6',porcelain='#f0f2f2',
    oak='#bd8863',cream='#fcf0df',gold='#ffc56e',violet='#694f85',grape='#563455',tea='#402935'
  const D=12.6,W=5.05,Y=3.68
  b.shell('#aca399','#e7e6e1','#f8f5f0','wood','plaster','plaster')
  // A suspended ceiling grid, recessed lights and register above the counter.
  for(let i=-4;i<=4;i++)box(1.12*i,Y-.014,D/2,.023,.021,D-.02,'#aaa9ac','metal')
  for(let i=1;i<=13;i++)box(0,Y-.015,i*.9,10.08,.022,.022,'#b9b7b4','metal')
  for(const x of [-3.36,-1.12,1.12,3.36])for(const z of [1.81,4.52,7.19,10.78]){
    cyl(x,Y-.034,z,.099,.034,silver,'metal',.103,10)
    cyl(x,Y-.054,z,.073,.009,'#fffce7','glow',.073,10)
  }
  for(const x of [-1.68,2.8]){
    box(x,Y-.018,5.85,.79,.045,.41,'#696b74','metal')
    for(let n=0;n<9;n++)box(x,Y-.049,5.675+n*.044,.78,.018,.025,'#b4bbc2','metal')
  }
  for(const s of [-1,1]){
    box(s*5.012,.575,D/2,.067,1.15,D,'#f2ede6','stone')
    box(s*4.984,.07,D/2,.118,.14,D,'#4d433e','wood')
    box(s*4.99,1.167,D/2,.106,.053,D,paper,'wood')
    box(s*4.978,3.548,D/2,.14,.19,D,'#e0dfd9','plaster')
    box(s*4.94,3.44,D/2,.058,.044,D,'#fffdf7','wood')
  }
  // Storefront windows under the dark awning. Reflections and warm spill
  // are a design treatment, not a second render of the outside street.
  for(const [a,c,n] of [[-4.93,-3.36,1],[-1.14,4.93,3]]){
    const w=c-a,m=(a+c)/2
    box(m,.286,.045,w,.57,.084,'#cfc6b9','stone')
    box(m,1.69,.054,w,2.22,.088,'#98b6c5','glass')
    box(m,2.657,.109,w,.264,.018,'#f6f2de','glow')
    box(m,.81,.105,w,.45,.016,'#899a96','glass')
    for(let k=0;k<n;k++){
      const x=a+w*k/n,t=w/n
      quad([x+.14,.65,.129],[x+.35,.65,.129],[x+t-.32,2.52,.129],[x+t-.55,2.52,.129],'#c2d9df','glass')
      quad([x+.4,.65,.13],[x+.46,.65,.13],[x+t-.2,2.52,.13],[x+t-.25,2.52,.13],'#c2d9df','glass')
    }
    for(let k=0;k<=n;k++)box(a+w*k/n,1.685,.153,.066,2.27,.087,iron,'metal')
    for(const y of [.575,1.024,2.51,2.815])box(m,y,.145,w,.066,.12,iron,'metal')
    box(m,.54,.19,w+.045,.065,.35,'#ded5c3','marble')
  }
  box(-2.25,.009,.805,2.22,.014,1.32,'#40394a','carpet')
  for(let k=0;k<6;k++)box(-2.25,.018,.3+k*.18,2.16,.006,.012,'#66576b','fabric')
  box(.03,3.17,.078,9.94,.128,.134,'#c3bcb0','wood')
  // White relief along the customer-facing island and right wall.
  function relief(x,z,w,h,y,side=false){
    const a=.234,c=.188
    const at=(u,v,d)=>side?[x-d,y+v,z+u]:[x+u,y+v,z-d]
    for(let j=0;j<Math.floor(h/c);j++)for(let i=0;i<Math.floor(w/a);i++){
      const u=(i+.5-Math.floor(w/a)/2)*a,v=(j+.5-Math.floor(h/c)/2)*c
      const p=at(u-.115,v-.093,.002),q=at(u+.115,v-.093,.002)
      const r=at(u+.115,v+.093,.002),s=at(u-.115,v+.093,.002)
      const k=u+(i%2===0?.035:-.035)
      const A=at(k-.012,v+.016,.034),B=at(k+.012,v+.016,.034),C=at(k+.012,v+.034,.034),E=at(k-.012,v+.034,.034)
      quad(p,q,B,A,'#cccac5');quad(q,r,C,B,'#e9e4da')
      quad(r,s,E,C,'#fffcf0');quad(s,p,A,E,'#ded9d6');quad(A,B,C,E,'#f0ece3')
    }
  }
  // Café tables with high slatted seats and low dining chairs.
  function drink(x,z,y,tint,tilt=1){
    cyl(x,y+.098,z,.045,.196,tint,'plain',.063,12)
    cyl(x,y+.025,z,.047,.044,'#492a31','plain',.05,10)
    for(let j=0;j<7;j++){
      const a=j*2*P/7
      cyl(x+.043*Math.cos(a),y+.054+(j%3)*.01,z+.043*Math.sin(a),.009,.015,'#382831','plain',.01,5)
    }
    cyl(x,y+.199,z,.067,.014,paper,'plain',.065,12)
    rod(x,y+.20,z,x+.039*tilt,y+.31,z-.007,.008,tea,'plain',7)
    cyl(x,y+.132,z,.057,.019,paper,'plain',.058,12)
  }
  function chair(x,z,a,high){
    const h=high?.695:.458,c=Math.cos(a),s=Math.sin(a)
    const part=(u,y,v,w,k,d,t=iron,m='metal')=>box(x+u*c+v*s,y,z+v*c-u*s,w,k,d,t,m,a)
    for(const i of [-.17,.17])for(const j of [-.17,.17]){
      const r=h+(j>0?.423:0)
      part(i,r/2,j,.031,r,.031)
    }
    part(0,h,.003,.407,.066,.42,'#383238','fabric')
    part(0,h+.405,.17,.405,.063,.044)
    for(const i of [-.103,-.035,.035,.103])part(i,h+.21,.17,.029,.334,.036)
    for(const q of [-.17,.17])part(q,.2,0,.024,.034,.348)
    part(0,.20,-.174,.34,.03,.024)
  }
  function table(x,z,high,count){
    const y=high?1.013:.754,w=count===2?.796:1.08,d=.76
    box(x,y-.055,z,w+.024,.061,d+.024,ink,'metal')
    box(x,y-.016,z,w,.032,d,high?'#caa67e':'#b58158','wood')
    box(x,.028,z,.54,.039,.48,iron,'metal')
    box(x,y*.5,z,.112,y-.05,.112,iron,'metal')
    box(x+.225,y+.072,z+.148,.118,.141,.086,iron,'metal')
    box(x+.225,y+.145,z+.148,.094,.033,.063,paper)
    for(const t of [-1,1]){
      if(count===2)chair(x+t*.598,z,t*H,high)
      else for(const n of [-1,1])chair(x+n*.283,z+t*.628,t<0?P:0,high)
    }
    block(x,z,count===2?1.62:1.104,count===2?.79:1.707)
  }
  for(const x of [.214,3.423])for(const z of [2.34,5.02])table(x,z,false,4)
  for(const z of [2.36,4.48])table(-3.98,z,true,2)
  drink(-4.105,2.33,1.013,'#f7b043')
  drink(-3.88,2.181,1.013,'#d790ab',-1)
  drink(.447,2.13,.754,'#c79569')
  drink(.06,2.371,.754,'#96b774',-1)
  drink(3.42,4.91,.754,'#bb92d0')
  box(.248,.768,4.961,.31,.028,.207,'#e3c9ac','plain',.21)
  box(.244,.787,4.958,.30,.012,.20,'#645278','plain',.21)
  // Hanging shades in warm orange on the counter line.
  function pendant(x,z,y){
    cyl(x,Y-.04,z,.105,.062,ink,'metal',.104,10)
    rod(x,Y-.062,z,x,y+.34,z,.009,iron,'plain',6)
    cyl(x,y+.345,z,.042,.135,silver,'metal',.037,10)
    cyl(x,y+.155,z,.153,.295,'#ed7b28','plain',.061,14)
    cyl(x,y+.012,z,.155,.038,'#ffb34e','glow',.157,14)
    cyl(x,y-.019,z,.072,.058,'#fff1bd','glow',.09,10)
  }
  for(const x of [-1.83,-.33,1.17,2.67,4.17])pendant(x,8.03,2.33)
  for(const z of [2.35,4.46])pendant(-3.98,z,2.282)
  // Counter, millwork and stone-pattern kick face.
  box(1.095,.487,8.77,7.82,.97,.923,'#dfdcd6','stone')
  box(1.095,.081,8.273,7.82,.157,.067,iron,'metal')
  box(1.095,.974,8.725,7.85,.058,1.076,ink,'metal')
  box(1.095,1.014,8.725,7.855,.056,1.088,'#eae3d8','marble')
  for(const x of [-2.76,-.32,1.25,3.31,4.926])box(x,.542,8.281,.039,.817,.069,'#f5f2e9','metal')
  relief(.445,8.308,1.45,.773,.552)
  relief(2.29,8.308,1.938,.773,.552)
  relief(4.105,8.308,1.407,.773,.552)
  block(1.095,10.37,7.85,4.38)
  // Lit pastry cabinet with separate buns on two plated shelves.
  box(-1.565,.263,8.121,2.27,.523,.91,'#332e32','metal')
  box(-1.565,.889,8.214,2.16,.839,.028,'#524744','metal')
  for(const x of [-2.672,-1.575,-.462])for(const z of [7.709,8.212])box(x,.876,z,.041,.876,.049,silver,'metal')
  for(const y of [.537,.911,1.327]){
    box(-1.565,y,7.963,2.221,.037,.593,silver,'metal')
    box(-1.565,y-.02,7.681,2.233,.051,.052,iron,'metal')
    box(-1.565,y-.051,7.771,2.17,.012,.017,'#fff7ce','glow')
  }
  for(let n=0;n<2;n++)for(let i=0;i<4;i++){
    const x=-2.397+.548*i,y=.56+.374*n
    box(x,y+.014,7.97,.437,.026,.386,paper,'plain')
    for(const t of [-1,1])for(const v of [-1,1]){
      const X=x+t*.095,Z=7.968+v*.082
      if(!n){
        cyl(X,y+.057,Z,.062,.049,'#c98239','plain',.077,9)
        cyl(X,y+.086,Z,.057,.013,'#ffd761','plain',.064,9)
      }else{
        cyl(X,y+.058,Z,.066,.065,['#e0b4ba','#b6cf93','#f2e5c1','#c89bcd'][i],'plain',.061,9)
        cyl(X,y+.098,Z,.061,.024,['#fbc9cd','#d0e6a8','#fff6eb','#ead4ee'][i],'plain',.043,9)
      }
    }
  }
  for(const x of [-2.145,-1.027]){
    quad([x-.321,.587,7.687],[x-.283,.587,7.687],[x+.21,1.29,7.687],[x+.153,1.29,7.687],'#bdced4','glass')
  }
  sign(-1.565,.326,7.647,1.463,.168,'PASTRIES   ·   MOCHI',paper,'#352d36')
  block(-1.565,7.98,2.287,.65)
  // Register and takeaway order.
  box(.469,1.073,8.627,.428,.058,.315,ink,'metal')
  box(.469,1.237,8.627,.082,.32,.093,silver,'metal')
  box(.469,1.382,8.599,.526,.322,.084,iron,'metal')
  sign(.469,1.381,8.554,.467,.267,'Cup of Canton\n52 E ELM',paper,grape,0,'serif')
  box(.994,1.094,8.435,.196,.102,.226,iron,'metal')
  box(.994,1.148,8.435,.141,.01,.134,'#88bdc2','glow')
  drink(1.479,8.36,1.042,'#ee944b')
  drink(1.677,8.39,1.042,'#ca9ddb',-1)
  sign(2.283,.581,8.254,1.423,.29,'PICK UP',paper,grape)
  // Espresso machine. Twin group heads, pressure dial, portafilters and metal drip tray.
  box(3.71,1.109,8.688,1.02,.119,.645,iron,'metal')
  box(3.71,1.181,8.563,.949,.039,.325,silver,'metal')
  box(3.71,1.413,8.849,.996,.577,.334,silver,'metal')
  box(3.71,1.612,8.654,1.046,.21,.609,tea,'metal')
  box(3.71,1.694,8.646,1.062,.037,.625,silver,'metal')
  for(const x of [3.466,3.944]){
    cyl(x,1.462,8.519,.094,.097,silver,'metal',.109,10)
    rod(x,1.46,8.519,x+.09,1.44,8.296,.024,ink,'plain')
    cyl(x,1.265,8.519,.069,.127,paper,'plain',.085,10)
    for(const n of [-1,0,1])box(x+.055*n,1.594,8.341,.028,.027,.019,n===1?'#95cc9e':silver,'glow')
  }
  rod(3.706,1.599,8.351,3.706,1.599,8.321,.056,'#fffbed','plain',12)
  rod(3.707,1.599,8.318,3.736,1.62,8.318,.005,tea,'plain',5)
  for(const x of [3.36,3.532,3.704,3.876,4.048])cyl(x,1.767,8.575,.064,.102,paper,'plain',.054,10)
  for(const x of [2.597,2.746,2.895]){
    cyl(x,1.211,8.69,.061,.336,paper,'plain',.076,10)
    for(let i=0;i<5;i++)cyl(x,1.213+.037*i,8.69,.077,.009,'#e8e0ce','plain',.077,9)
  }
  // White soffit and five menu monitors in the June 2022 color scheme.
  box(1.035,3.284,10.512,7.99,.784,3.96,cream,'plaster')
  box(1.035,2.904,10.499,8.024,.045,4.043,'#e2d7c8','wood')
  const menus=[
    ['COFFEE','Espresso    Latte\nIced coffee','#c4a07d'],
    ['BUBBLE TEA','Brown sugar\nTaro    Milk tea','#e5abf2'],
    ['FRUIT TEA','Mango green tea\nBlack tea','#ffbc62'],
    ['SMOOTHIES','Fresh fruit\nBlended ice','#ff999d'],
    ['SWEETS','Shaved ice\nBaked goods','#b9dbb2']
  ]
  for(let i=0;i<menus.length;i++){
    const x=-2.053+1.529*i,[label,desc,tint]=menus[i]
    box(x,2.595,9.307,.073,.918,.065,iron,'metal')
    box(x,2.339,9.221,1.489,.871,.098,coal,'metal')
    box(x,2.34,9.164,1.411,.787,.019,'#fdf7ff','glow')
    sign(x,2.61,9.148,1.399,.216,label,'#fff6fa',violet)
    sign(x-.17,2.242,9.148,.986,.375,desc,grape,'#fff6fa')
    const c=x+.493
    quad([c-.088,2.014,9.145],[c+.088,2.014,9.145],[c+.132,2.391,9.145],[c-.132,2.391,9.145],tint,'glow')
    box(c,2.391,9.141,.283,.03,.014,grape)
    box(c+.041,2.446,9.137,.027,.109,.012,grape)
    for(const n of [-1,0,1])box(c+n*.048,2.054+(n===0?.019:0),9.135,.034,.035,.013,grape)
  }
  // Recessed prep cabinetry and colored flavor bottles.
  box(1.083,.46,12.125,7.816,.92,.906,'#786457','wood')
  box(1.083,.964,12.101,7.816,.087,.953,paper,'marble')
  box(1.083,1.52,12.538,7.816,1.044,.073,'#ddd8ce','tile')
  for(let j=0;j<28;j++){
    const x=-2.529+j*.259,c=['#8f5a40','#8eb582','#e3b85c','#cd897b','#bf99c7'][j%5]
    box(x,1.202,11.902,.148,.392,.158,c,'glass')
    box(x,1.245,11.816,.131,.095,.019,paper)
    box(x,1.431,11.908,.069,.085,.069,silver,'metal')
    box(x,1.482,11.884,.038,.021,.118,iron)
  }
  // Packaged snacks and bottled drinks on the left wall.
  for(let k=0;k<3;k++){
    const z=6.489+1.493*k
    box(-4.902,1.077,z,.173,2.038,1.453,iron,'metal')
    for(const q of [-.701,.701])box(-4.688,1.061,z+q,.509,2.003,.038,iron,'metal')
    for(let j=0;j<5;j++){
      const h=.164+j*.36
      box(-4.682,h,z,.568,.055,1.454,paper,'metal')
      box(-4.387,h,z,.035,.063,1.459,ink,'metal')
      for(let t=-3;t<=3;t++){
        const c=['#eaac4d','#db7374','#82c3b9','#bb80c1','#c84337','#fbdf90','#99b573'][(3*j+5*k+t+7)%7],v=z+t*.188
        if(j<2){
          cyl(-4.532,h+.146,v,.058,.233,c,'plain',.062,7)
          cyl(-4.532,h+.217,v,.062,.066,paper,'plain',.063,7)
          cyl(-4.532,h+.268,v,.048,.018,silver,'metal',.048,7)
        }else{
          box(-4.564,h+.149,v,.102,.245,.151,c)
          box(-4.506,h+.162,v,.018,.067,.118,paper)
          box(-4.565,h+.282,v,.073,.026,.164,gold)
        }
      }
    }
    box(-4.687,2.003,z,.569,.226,1.437,grape)
    sign(-4.394,2.003,z,1.346,.196,['COLD DRINKS','ASIAN SNACKS','SWEET TREATS'][k],paper,grape,-H)
  }
  block(-4.68,7.98,.624,4.508)
  box(-3.965,1.102,11.593,2.069,2.205,.11,'#9a795f','wood')
  box(-3.97,1.06,11.522,1.038,2.121,.093,ink,'metal')
  box(-3.97,1.062,11.46,.968,2.098,.038,'#635351','wood')
  box(-4.355,.985,11.423,.058,.236,.054,silver,'metal')
  box(-3.966,1.681,11.418,.544,.384,.026,'#73848b','glass')
  block(-3.94,11.979,2.205,1.186)
  // Decorative café panel with a separate hand-built cup silhouette.
  box(4.971,2.028,4.53,.143,1.618,4.522,'#fff4df','plaster')
  for(const y of [1.262,2.801])box(4.866,y,4.53,.076,.052,4.568,oak,'wood')
  for(const z of [2.29,6.77])box(4.866,2.02,z,.076,1.56,.052,oak,'wood')
  sign(4.887,2.205,4.007,3.069,.62,'Cup of Canton',tea,'#fff4df',H,'serif')
  sign(4.885,1.656,3.974,2.601,.226,'52  E.  ELM   ·   ILLINOIS',violet,'#fff4df',H,'mono')
  quad([4.877,1.47,5.881],[4.877,1.47,6.357],[4.877,2.287,6.447],[4.877,2.287,5.791],'#cb97d0','plain')
  box(4.85,2.314,6.12,.029,.061,.737,tea)
  rod(4.856,2.325,6.113,4.856,2.633,5.984,.031,tea,'plain')
  for(let j=0;j<7;j++)rod(4.86,1.57+.125*(j%2),5.947+j*.056,4.836,1.57+.125*(j%2),5.947+j*.056,.041,tea,'plain',8)
  relief(4.95,4.57,4.36,.91,.65,true)
  // Distributed warm pools over the queue and neutral window wash.
  for(const x of [-1.83,1.17,4.17])light(x,2.261,7.998,'#ffd095',3.51,.9)
  for(const x of [-3.75,.2,3.59])light(x,2.062,.603,'#d7edff',4.85,.96)
  light(-3.539,2.46,4.446,'#ffcd8e',3.61,.92)
  light(-3.532,2.489,8.34,'#f6e8d4',3.322,.81)
  light(1.66,2.827,4.626,'#fff0da',4.8,.95)
  light(4.272,2.544,4.538,'#ffd6b4',2.61,.65)
  light(1.577,2.044,10.399,'#ffe5d3',4.25,.94)
  spot(-3.78,2.34,'Read the story','A place to meet on Elm','After 26 years serving Canton at China Inn Buffet, the family behind this shop began remodeling 52 East Elm in December 2021. They wanted a place where friends could sit and visit.','pages',1.46)
  spot(-4.391,7.91,'Browse snacks','Along the snack shelves','The family planned an introduction to Asian snack foods alongside the drinks. Their opening menu paired pastries with canned and bottled drinks from Asia.','keys',1.65)
  spot(-1.562,7.695,'Look in the case','Something with your tea','The local Chamber photographed a pastry display by the register in 2022. This tray imagines a pairing of egg tarts and soft mochi.','bell',1.34)
  spot(1.54,8.228,'Pick up tea','Mango green tea','The amber drink is mango green tea with tapioca pearls. Brown sugar tea is another favorite at this East Elm shop.','cups',1.55)
  spot(3.77,8.215,'Try the espresso','A trip to Champaign','The family went to Columbia Street Roastery in Champaign to pick out their espresso machine and coffee beans before opening here in 2022.','cups',1.57)
 }
}
