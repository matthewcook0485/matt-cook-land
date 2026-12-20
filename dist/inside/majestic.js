// 62 N Main. Both ends of the second house are visible in the 2021 pair
// cited in reference/inside-majestic.md. Units are metres on the game grid.
const W=8.1,H=3.78,D=20.7,half=W/2,back=4.08
const brass='#c38a43',chrome='#a2a4a6',black='#151419',velvet='#71172d',ivory='#ffe5b5',ink='#10151e'
const {PI,sin,cos}=Math
export const room={
 title:'Majestic Theatre',space:'Cinema 2 and concessions',width:W,height:H,depth:D,
 projection:[0,2.125,20.415,6,2.48],spawn:[0,5.31,0],accent:'#c34446',
 visible:(spot,x,z)=>(spot.z>back)===(z>back),
 intro:'Turn around in Cinema 2 and follow the lobby sign to the popcorn counter.',
 build(b){
  const {box,rod,block,sign,light,spot,quad,cyl}=b
  b.shell('#533735','#352932','#453444','carpet','fabric','plaster')
  // The sheet floats forward of a deep black surround. Its projected
  // artwork is made for the game, independent of the films playing here.
  box(0,1.88,20.59,W-.03,3.76,.17,'#110f18','fabric')
  box(0,2.125,20.472,6.26,2.68,.096,'#080710','plain')
  b.screen(...room.projection,0)
  block(0,20.55,W,.32)
  for(const s of [-1,1]){
    for(let k=0;k<9;k++){
      box(s*(3.193+k*.095),1.94,20.475+.041*(k%2),.098,3.65,.095,k%2?'#27131c':'#45192a','fabric')
    }
    light(s*1.84,2.38,19.76,'#8abfff',5.3,1.3)
  }
  box(0,.038,20.46,7.98,.076,.14,'#1b151a','walnut')
  // Dark walk down the center. Blunt brass tacks and recessed guide
  // lights follow the two inner seat rails.
  const run=(x,w,z0,z1,c,m='carpet',h=.004)=>box(x,h*.5,(z0+z1)/2,w,h,z1-z0,c,m)
  run(0,1.41,back,20.38,'#553033')
  for(const s of [-1,1]){
   run(s*.602,.016,6.12,18.42,'#9f5b33','fabric',.006)
   run(s*.563,.011,6.12,18.42,'#b6794c','fabric',.006)
   run(s*2.31,3.31,6.15,18.44,'#312331','carpet',.007)
  }
  // An acoustic grid overhead, with two runs of recessed lights.
  for(let i=-3;i<=3;i++)box(i*1.08,H-.015,12.25,.017,.028,16.35,'#352733','metal')
  for(let i=0;i<=15;i++)box(0,H-.017,4.22+i*1.078,8.06,.023,.015,'#2a1d2b','metal')
  for(const s of [-1,1]){
   const side=(inset,y,z,w,h,d,c,m='plain')=>box(s*(half-inset),y,z,w,h,d,c,m)
   for(let i=0;i<12;i++){
     const z=4.85+i*1.335
     side(.027,1.942,z,.051,3.6,1.317,i%2?'#4f252d':'#4a232a','fabric')
     side(.042,.394,z,.067,.788,1.315,'#332529','walnut')
   }
   // Cyan light along the two walls, as photographed from the booth.
   for(const [y,d,h,c,m] of [[.085,.098,.132,black,'walnut'],[.789,.12,.069,'#6d4641','wood'],
     [2.989,.126,.102,'#211519','metal'],[3.025,.134,.023,'#59dae8','glow'],[3.36,.082,.032,'#7c3a31','wood']])
     side(d/2,y,12.34,d,h,16.45,c,m)
   for(let j=0;j<3;j++){
     const z=6.9+4.98*j
     // Faceted amber shades with a vented bronze cap, stepped collars and stem.
     side(.109,1.983,z,.099,.4,.149,'#463233','metal')
     side(.181,2.013,z,.131,.085,.083,brass,'metal')
     const x=s*(half-.246)
     cyl(x,2.08,z,.042,.42,'#855943','metal',.04,8)
     cyl(x,2.218,z,.092,.247,'#ffb049','glow',.155,8)
     cyl(x,2.166,z,.081,.198,'#fff4ae','glow',.163,8)
     cyl(x,2.338,z,.159,.024,brass,'metal',.159,8)
     cyl(x,2.089,z,.105,.052,'#8b4b27','metal',.099,8)
     for(let k=0;k<8;k+=2){
      const a=cos(k*PI/4),u=sin(k*PI/4)
      rod(x+a*.099,2.094,z+u*.099,x+a*.161,2.335,z+u*.161,.007,'#875125','metal',5)
     }
     light(s*3.58,2.21,z,'#ffad68',3.38,1.39)
     // Compact wall-mounted surround speakers sit just forward of the lamps.
     side(.148,2.597,z+1.23,.194,.36,.237,'#211e22','metal')
     side(.249,2.596,z+1.23,.017,.312,.204,'#100f15','fabric')
     side(.26,2.48,z+1.23,.011,.023,.052,'#b2a695','metal')
     const X=s*1.62
     cyl(X,H-.034,z+.085,.131,.061,black,'metal',.141,12)
     cyl(X,H-.069,z+.085,.082,.014,'#ffedda','glow',.092,12)
   }
  }
  light(0,3.49,11.96,'#f4bd91',6,.54)
  // Reverse view. Projection lights through three rectangular ports. A single
  // opening on the north side leads back toward the street and ticket counter.
  box(-.73,H/2,back,6.64,H,.182,'#3e3336','fabric')
  block(-.73,back,6.64,.262)
  box(3.32,3.053,back,1.46,1.454,.189,'#432531','walnut')
  box(-.73,.44,back+.103,6.58,.872,.034,'#382125','walnut')
  box(-.73,.88,back+.117,6.61,.064,.069,'#835044','wood')
  for(let k=0;k<3;k++){
    const x=-1.79+k*1.21,z=back+.117
    box(x,2.59,z,.697,.461,.078,'#110f17','metal')
    box(x,2.59,z+.044,.594,.349,.019,'#33485b','glass')
    box(x,2.456,z+.072,.577,.082,.067,'#0e0d11','metal')
    box(x,2.359,z+.029,.742,.049,.197,'#795a47','wood')
    if(k===1){
      box(x,2.57,z+.081,.321,.157,.111,'#212631','metal')
      box(x,2.597,z+.139,.115,.099,.017,'#d8f3fc','glow')
      box(x,2.597,z+.15,.061,.061,.018,'#ffffff','glow')
    }
  }
  for(let s of [-1,1]){
   const x=3.283+s*.655
   box(x,1.16,back,.094,2.32,.31,'#372022','walnut')
   box(x,1.16,back+.16,.027,2.32,.012,brass,'metal')
  }
  box(3.283,2.316,back,1.43,.092,.33,'#27151b','walnut')
  sign(3.283,2.596,back+.127,1.178,.265,'L O B B Y','#f9d893','#241419',PI)
  sign(3.283,2.644,back-.11,1.18,.354,'CINEMA  2',ivory,black)
  // Dark rails support two blocks of five cushioned seats. Cupholders
  // occupy the broad end of each arm. Back shells use a rolled perimeter
  // profile so the rows also read as padded upholstery from the entrance.
  function chair(x,z,row,seat){
   const tint=['#a73844','#a83242','#9d2c40','#aa3543'][(row+seat)%4]
   const profile=[[-.247,.315],[-.247,.9],[-.23,.966],[-.19,1.004],[0,1.018],[.19,1.004],[.23,.966],[.247,.9],[.247,.315]]
   const pt=(i,d)=>[x+profile[i][0],profile[i][1],z-.181+d-(profile[i][1]-.3)*.13]
   for(let k=0;k<profile.length-1;k++){
     quad(pt(k,-.055),pt(k+1,-.055),pt(k+1,.055),pt(k,.055),k===0||k===7?'#461522':'#ba424c','fabric')
   }
   for(let d of [-.055,.055]){
    // Two broad trapezoids and a crown split at the centerline.
    const fill=(a,b,c,e)=>quad(pt(a,d),pt(b,d),pt(c,d),pt(e,d),tint,'fabric')
    fill(0,1,7,8);fill(1,2,6,7)
    const join=[x,.966,z-.181+d-(.966-.3)*.13]
    quad(pt(2,d),pt(3,d),pt(4,d),join,tint,'fabric')
    quad(join,pt(4,d),pt(5,d),pt(6,d),tint,'fabric')
   }
   box(x,.424,z+.065,.499,.119,.429,'#942837','fabric')
   box(x,.32,z+.041,.41,.085,.374,'#211724','metal')
  }
  for(const s of [-1,1]){
   // A low cross aisle at the rear links the two banks to the street.
   const count=13,step=.962
   for(let row=0;row<count;row++){
     const z=6.56+row*step
     for(let j=0;j<5;j++)chair(s*(.982+.613*j),z,row,j)
     for(let j=0;j<6;j++){
       const x=s*(.675+.613*j)
       box(x,.289,z+.015,.072,.553,.273,'#341a26','metal')
       box(x,.578,z+.033,.111,.073,.454,'#311e24','fabric')
       cyl(x,.62,z+.198,.043,.013,'#15131a','metal',.044,8)
       if(j===0){
         box(x-s*.044,.225,z+.04,.019,.118,.144,'#211c26','metal')
         box(x-s*.055,.224,z+.04,.007,.033,.083,'#ec9144','glow')
         box(x-s*.054,.194,z+.04,.008,.023,.11,'#604434','metal')
       }
     }
     block(s*2.218,z,3.174,.633)
   }
  }
  // Plaque at the rear carries the earlier house name.
  box(-3.059,1.7,4.21,1.027,1.449,.067,brass,'metal')
  box(-3.059,1.7,4.253,.976,1.395,.035,ink)
  sign(-3.059,1.989,4.274,.863,.33,'GARDEN\nTHEATRE',ivory,ink,PI,'serif')
  sign(-3.059,1.352,4.274,.895,.215,'NORTH MAIN\nDECEMBER 1915','#cea574',ink,PI,'mono')
  for(let i=0;i<7;i++){
    const a=(i-3)*.353
    rod(-3.059,1.586,4.278,-3.059+.35*sin(a),1.586+.212*cos(a),4.278,.008,brass,'metal',5)
  }
  lobby(b)
  spot(-.6,4.19,'Run projector','The booth','Look up at the three ports above the rear wall. The middle lens projects First Light, an original short set in Canton.','projector',2.24)
  spot(-3.06,4.24,'Read plaque','The Garden','The Garden opened on North Main in December 1915. A trade account describes flowers and singing birds in cages hung from the beams.','pages',1.69)
  spot(0,20.37,'Inspect screen','From one screen to two','In 1984 the Garden expanded into a neighboring jewelry shop to make room for another screen. This smaller auditorium is modeled after photographs of Cinema 2.','bell',2.03)
  spot(-1.73,1.89,'Order popcorn','Back at the Majestic','After the Garden closed in 2015, the theater reopened as the Majestic in April 2018. The aroma of warm popcorn drifts out toward the square.','cups',2.09)
 }
}

// Interpretive, compact lobby. The counter faces the queue so someone
// leaving Cinema 2 can look through the popper toward the menu lights.
function lobby({box,sign,light,cyl,rod,block}){
 const red='#a52d27',cream='#fff4c7',plum='#411c22'
 box(0,.005,2.01,8.08,.01,3.99,'#d1bca6','tile')
 box(0,3.236,2,8.076,.152,4,'#d5bb9b','plaster')
 box(0,.016,.781,2.28,.016,1.072,'#281e27','carpet')
 box(0,.025,.781,2.135,.004,.914,'#6d2f37','carpet')
 for(let s of [-1,1]){
   box(s*1.163,.013,2.01,.045,.01,3.96,'#212027','marble')
   box(s*4.009,1.542,2,.066,3.081,4,'#bf7150','plaster')
   box(s*3.955,.512,2,.055,1.02,4,'#562d27','walnut')
   box(s*3.924,1.027,2,.07,.042,4,brass,'metal')
   box(s*3.893,3.089,2,.279,.119,3.97,'#5d3c2f','walnut')
   box(s*3.788,3.026,2,.054,.017,3.92,'#ffe5a1','glow')
   box(s*2.567,1.561,.03,2.89,3.09,.051,'#a66543','plaster')
   box(s*2.57,1.087,.069,2.71,.066,.055,'#5b302a','walnut')
   box(s*1.567,1.618,.068,.776,2.15,.059,'#532e26','wood')
   box(s*1.567,1.626,.104,.667,2.01,.029,'#8fbcd1','glass')
   for(const y of [.796,1.39,2.22])box(s*1.567,y,.13,.741,.04,.023,'#44221f','wood')
 }
 // Three stepped schoolhouse pendants across the lobby.
 for(const x of [-1.96,.16,2.31]){
   cyl(x,3.121,1.98,.121,.055,brass,'metal',.149)
   cyl(x,2.965,1.98,.014,.292,'#97673b','metal',.014,8)
   cyl(x,2.779,1.98,.173,.116,brass,'metal',.044)
   cyl(x,2.674,1.98,.151,.117,'#fff1c7','glow',.186)
   cyl(x,2.58,1.98,.083,.078,'#ffdda2','glow',.143)
   light(x,2.394,1.98,'#ffdb99',3.26,1.2)
 }
 // The counter has a ribbed front, rounded brass edge, foot rail and
 // a shallow open-front candy case in the end facing the auditorium.
 block(-2.81,2.024,2.15,3.276)
 box(-2.146,.489,2.05,.702,.977,3.107,plum,'walnut')
 box(-2.113,.96,2.05,.84,.094,3.244,'#ac8c67','marble')
 for(let j=0;j<29;j++)box(-1.784,.493,.553+j*.106,.031,.785,.087,j%2?red:'#8e272a','wood')
 for(const y of [.106,.846,.933])box(-1.739,y,2.05,.091,.043,3.217,brass,'metal')
 box(-1.681,.973,2.05,.038,.042,3.275,'#f1d5a2','metal')
 for(let j=0;j<4;j++){
   const z=.678+j*.894
   rod(-1.738,.178,z,-1.605,.178,z,.024,brass,'metal')
 }
 rod(-1.605,.178,.599,-1.605,.178,3.429,.021,brass,'metal')
 box(-1.731,.497,2.856,.102,.639,1.211,'#2a1421','metal')
 for(let j=0;j<3;j++){
   const y=.264+j*.174
   box(-1.676,y,2.852,.073,.032,1.157,chrome,'metal')
   for(let k=0;k<6;k++){
     const z=2.388+k*.184
     box(-1.67,y+.065,z,.051,.105,.161,['#df552f','#e9af2d','#b82428','#3d9398','#934266','#244688'][(k+2*j)%6])
     box(-1.641,y+.067,z,.009,.032,.101,cream)
   }
 }
 // Soda fountain and paper cups under a backlit menu.
 box(-3.665,.512,2.14,.597,1.024,3.036,'#391e25','walnut')
 box(-3.616,1.027,2.14,.742,.083,3.132,chrome,'metal')
 box(-3.62,1.435,2.75,.542,.763,1.319,'#141821','metal')
 box(-3.487,1.745,2.75,.54,.28,1.342,'#2e3138','metal')
 for(let k=0;k<6;k++){
   const z=2.224+k*.209
   box(-3.204,1.742,z,.021,.152,.166,['#af202c','#389675','#d67023','#55332b','#c03944','#62a5c5'][k])
   cyl(-3.289,1.553,z,.029,.12,black,'metal',.041,7)
   box(-3.311,1.375,z,.016,.211,.036,chrome,'metal')
 }
 box(-3.372,1.102,2.749,.357,.053,1.356,black,'metal')
 for(let i=0;i<3;i++){
   const z=1.52+i*.165,h=.268+.068*i
   cyl(-3.45,1.07+h/2,z,.053,h,red,'plain',.067,9)
   for(let j=0;j<4;j++)cyl(-3.45,1.07+h-j*.02,z,.07,.01,cream,'plain',.069,9)
 }
 box(-3.88,2.46,2.048,.144,.877,3.034,'#40181e','walnut')
 box(-3.795,2.46,2.048,.04,.797,2.948,brass,'metal')
 sign(-3.766,2.563,2.048,2.778,.409,'M A J E S T I C',red,cream,-PI/2,'serif')
 sign(-3.766,2.241,2.048,2.778,.215,'POPCORN    •    CANDY    •    SODA',cream,red,-PI/2)
 // Popcorn kettle, illuminated cabinet, sliding doors, enamel fascia.
 for(let s of [-1,1])for(let t of [-1,1])
   box(-2.093+s*.285,1.49,1.128+t*.432,.037,.894,.035,chrome,'metal')
 box(-2.093,1.093,1.128,.642,.171,.934,red,'metal')
 box(-2.093,1.931,1.128,.694,.154,.984,red,'metal')
 box(-2.093,1.842,1.128,.602,.017,.826,'#ffdf8d','glow')
 sign(-1.739,1.934,1.128,.877,.123,'FRESH POPCORN',cream,red,-PI/2)
 cyl(-2.103,1.616,1.13,.154,.148,chrome,'metal',.19,13)
 cyl(-2.103,1.702,1.13,.194,.035,'#cdc3ae','metal',.118,13)
 cyl(-2.103,1.772,1.13,.032,.122,chrome,'metal',.032,7)
 rod(-2.103,1.607,1.255,-2.079,1.69,1.529,.023,black,'metal',6)
 box(-2.102,1.208,1.129,.54,.084,.796,'#ffc553')
 for(let i=0;i<66;i++){
   const z=.762+(i%11)*.074,u=-2.317+Math.floor(i/11)*.088
   const y=1.237+.056*cos((i%11-5)*.31)+.025*sin(i*8.86)
   box(u,y,z,.098,.098,.089,['#f4b443','#ffdc72','#fae294','#fcf0bb'][i%4],'plain',i*.58)
 }
 light(-1.54,1.73,1.123,'#ffd16d',1.94,1.03)
 // Ticket printer, point-of-sale station, and original game ticket.
 box(-2.123,1.056,2.085,.414,.098,.491,'#272127','metal')
 box(-2.124,1.181,2.085,.111,.171,.102,black,'metal')
 box(-2.124,1.365,2.085,.092,.278,.421,black,'metal')
 sign(-2.064,1.369,2.085,.379,.164,'CINEMA 2\nADMIT ONE','#72f1c5','#122b30',-PI/2,'mono')
 box(-2.018,1.096,2.519,.242,.183,.202,'#24232b','metal')
 box(-1.951,1.194,2.519,.105,.044,.138,ivory,'plain')
 box(-1.878,1.215,2.519,.115,.011,.141,'#c6674c')
 // An implied closed house on the other side of the lobby, with
 // a projection reel in a frame and the original Garden billing.
 box(3.93,1.163,2.818,.095,2.316,1.596,'#331a24','walnut')
 for(let s of [-1,1]){
   const z=2.818+s*.356
   box(3.858,1.13,z,.059,2.24,.684,velvet,'fabric')
   box(3.815,1.051,z,.04,.063,.582,brass,'metal')
   box(3.825,.142,z,.023,.204,.64,brass,'metal')
   box(3.824,1.637,z,.024,.548,.209,brass,'metal')
   box(3.808,1.637,z,.012,.501,.165,'#2b222f','glass')
 }
 sign(3.821,2.563,2.818,1.363,.339,'CINEMA  1',ivory,black,PI/2)
 box(3.939,1.593,1.151,.111,1.544,1.121,brass,'metal')
 box(3.862,1.593,1.151,.055,1.476,1.063,'#111e29')
 sign(3.828,2.079,1.151,.954,.245,'GARDEN',ivory,'#111e29',PI/2,'serif')
 sign(3.828,1.066,1.151,.954,.197,'1915     CANTON',ivory,'#111e29',PI/2,'mono')
 const disc=(u,v,r,t,c,k)=>rod(3.824-t,1.575+u,1.151+v,3.832-t,1.575+u,1.151+v,r,c,'metal',k)
 disc(0,0,.329,0,chrome,28)
 disc(0,0,.052,.014,'#111e29',12)
 for(let i=0;i<5;i++)disc(.195*cos(i*PI*.4),.195*sin(i*PI*.4),.086,.012,'#111e29',10)
}
