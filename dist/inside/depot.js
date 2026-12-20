// From the paired lamps on the brick drive, local +Z is east toward the
// former track. Local X is the drop from z=6.725 in east-corridor.js.
// See reference/inside-depot.md for historic details and city photographs.
const H=4.115,depth=10.8,north=-15.65,south=11.27,wing=2.58
const oak='#9f572c',cherry='#733b21',amber='#ba7339',trim='#65311e',gold='#dbaf63',brass='#ad743b'
const sage='#abcbc1',cream='#fff1cd',ivory='#faf1d8',wainscot='#fff1cf',cap='#f3ead0'
const base='#a07353',ink='#21272a',seat='#33483b',red='#ac4e3b',pine='#37614e'
const {PI,sin,cos}=Math
export const room={
 title:'Historic Depot',space:'Ticket hall & council chamber',width:31.3,depth,height:H,spawn:[0,1.28,0],accent:'#237870',
 intro:'The 1914 depot’s original ticket window faces the brick drive, with today’s council chamber to the left and gathering room to the right.',
 build({shell,box,cyl,rod,ball,sign,quad,light,block,spot}){
 shell(red,sage,ivory,'hex','plaster','plaster')
 // Frames use positive v toward the viewer. Local +u runs to the right
 // when facing the surface. Distances in metres.
 function frame(x,z,a=0){
   const c=cos(a),s=sin(a),X=(u,v)=>x+c*u-s*v,Z=(u,v)=>z-s*u-c*v
   const B=(u,y,v,w,h,d,k,m='wood')=>box(X(u,v),y,Z(u,v),w,h,d,k,m,a)
   const S=(u,y,v,w,h,t,k,b,m='serif')=>sign(X(u,v),y,Z(u,v),w,h,t,k,b,a,m)
   const Q=(u,y,v,U,Y,V,r,k,m='metal',n=6)=>rod(X(u,v),y,Z(u,v),X(U,V),Y,Z(U,V),r,k,m,n)
   return {X,Z,B,S,Q}
 }
 // A red field within two white bands and a green keyline in each room.
 function border(x,z,w,d){
   for(const [offset,size,col] of [[.22,.158,'#fff1cf'],[.38,.161,pine],[.54,.158,'#f6e7cd']]){
     let W=w-2*offset,D=d-2*offset
     for(const i of [-1,1]){
       box(x,.006,z+i*D/2,W+size,.011,size,col,'hex')
       box(x+i*W/2,.006,z,size,.011,D-size,col,'hex')
     }
   }
 }
 border((north-wing)/2,6.125,-north-wing,9.35)
 border((south+wing)/2,6.125,south-wing,9.35)
 border(0,2.59,5.16,5.18)
 // The waiting wings start 1.45 m back from the vestibule facade.
 // Close the unmodeled service core, baggage room and shoulder cavities.
 block(0,8,5.18,5.6)
 block(0,4.991,1.84,.61)
 block(13.46,5.4,4.38,10.8)
 box(south+.07,2.05,6.12,.14,4.1,9.36,sage,'plaster')
 box(0,2.05,5.26,5.16,4.1,.12,sage,'plaster')
 for(const i of [-1,1]){
   let x=i<0?(north-wing)/2:(south+wing)/2,w=i<0?-north-wing:south-wing
   box(x,2.05,1.35,w,4.1,.2,sage,'plaster')
   block(x,.725,w,1.45)
   box(i*2.50,2.05,.74,.16,4.1,1.48,sage,'plaster')
   block(i*2.50,.74,.16,1.48)
   box(i*2.5,2.05,8,.16,4.1,5.6,sage,'plaster')
 }
 // Glazed tile dado, oak chair rail, plaster lightshelf and coved cornice.
 function dado(f,w){
   const {B}=f
   B(0,.72,.023,w,1.03,.044,wainscot,'glazed')
   B(0,.126,.033,w,.252,.065,base,'tile')
   B(0,.233,.062,w,.044,.04,'#916648')
   B(0,1.255,.042,w,.115,.083,cherry)
   B(0,1.314,.06,w,.022,.12,amber)
 }
 function cornice(f,w){
   const {B,X,Z}=f
   B(0,3.51,.037,w,.08,.074,cap,'plaster')
   B(0,3.575,.055,w,.05,.11,ivory,'plaster')
   let last=[.093,3.6]
   for(const [v,h] of [[.13,3.8],[.245,3.926],[.412,4.006]]){
     const [V,Y]=last
     quad([X(-w/2,V),Y,Z(-w/2,V)],[X(w/2,V),Y,Z(w/2,V)],[X(w/2,v),h,Z(w/2,v)],[X(-w/2,v),h,Z(-w/2,v)],cap,'plaster')
     last=[v,h]
   }
   B(0,4.049,.256,w,.1,.51,ivory,'plaster')
   B(0,4.084,.29,w,.055,.58,cap,'plaster')
 }
 for(const wall of [
   [0,5.2,0,5.16],[0,0,PI,4.88],[north,6.125,-PI/2,9.35],[south,6.125,PI/2,9.35],
   [-2.58,8,PI/2,5.6],[2.58,8,-PI/2,5.6],
   [-2.42,.73,-PI/2,1.46],[2.42,.73,PI/2,1.46]
 ]){
   const [x,z,a,w]=wall,f=frame(x,z,a)
   dado(f,w);cornice(f,w)
 }
 for(const i of [-1,1]){
   const x=i<0?(north-wing)/2:(south+wing)/2,w=i<0?-north-wing:south-wing
   for(const [z,a] of [[1.45,PI],[depth,0]]){
     const f=frame(x,z,a)
     dado(f,w);cornice(f,w)
   }
   // Wide walk-through openings, paired pilasters and projecting capitals.
   box(i*2.5,3.713,3.325,.33,.8,3.78,sage,'plaster')
   box(i*2.5,3.296,3.325,.43,.073,3.78,cream,'plaster')
   for(const z of [1.61,5.05]){
     const x=i*2.5
     block(x,z,.395,.398)
     for(const [y,w,h,k,m] of [[.128,.437,.256,base,'tile'],[.73,.36,.95,wainscot,'glazed'],[1.255,.46,.114,cherry,'wood'],[2.24,.342,1.89,'#bed4c7','plaster'],[3.12,.4,.107,cap,'plaster'],[3.21,.48,.08,ivory,'plaster'],[3.26,.54,.059,cap,'plaster']]){
       box(x,y,z,w,h,w,k,m)
     }
   }
 }
 // Oak one-over-one sashes. Painted green roller shades leave a cool
 // opening to the old boarding platform or brick drive.
 function sash(f,w=1.1,drop=.81,radiator=false){
   const {B}=f
   B(0,1.891,.082,w+.25,2.435,.104,cherry)
   B(0,1.9,.145,w+.04,2.19,.035,trim)
   B(0,1.38,.172,w-.07,.955,.027,'#b2cecd','glass')
   B(0,2.415,.172,w-.07,.965,.027,'#c5e2e1','glass')
   for(const i of [-1,1]){
     B(i*w/2,1.91,.164,.063,2.18,.053,oak)
     B(i*(w/2+.1),1.9,.147,.034,2.307,.041,amber)
   }
   B(0,1.875,.19,w,.062,.05,cherry)
   B(0,.76,.154,w+.345,.079,.232,oak)
   B(0,.711,.12,w+.244,.051,.152,trim)
   B(0,3.04,.14,w+.358,.067,.159,oak)
   B(0,3.091,.142,w+.4,.039,.19,amber)
   B(0,2.932-drop/2,.203,w-.023,drop,.029,'#476d51','fabric')
   B(0,2.93-drop,.207,w,.03,.041,'#293f35')
   B(0,2.872-drop,.208,.013,.1,.014,cherry)
   B(0,2.818-drop,.21,.047,.029,.028,brass,'metal')
   if(radiator){
     B(0,.35,.187,w,.433,.158,'#6f614c','metal')
     for(let k=-5;k<=5;k++)B(k*w*.0875,.358,.228,w*.052,.485,.176,'#ab9271','metal')
     for(const i of [-1,1])B(i*.36,.089,.222,.093,.178,.138,'#967d5d','metal')
     block(f.X(0,.175),f.Z(0,.175),w,.35)
   }
 }
 function door(f,w=1.11,glass=false,plate=''){
   const {B,S}=f
   B(0,1.54,.103,w+.26,3.08,.104,cherry)
   B(0,3.066,.161,w+.39,.087,.149,amber)
   B(0,2.685,.172,w-.04,.49,.042,glass?'#aac7c7':'#5c5442','glass')
   B(0,1.19,.166,w,2.38,.069,oak)
   B(0,1.61,.208,w-.19,1.22,.04,trim)
   B(0,1.61,.23,w-.25,1.15,.023,glass?'#acc9c4':'#513f2f','glass')
   for(const i of [-1,1]){
     B(i*w*.203,.518,.204,w*.353,.686,.04,trim)
     B(i*w*.203,.52,.228,w*.305,.627,.012,cherry)
   }
   B(w*.435,1.081,.23,.071,.29,.044,gold,'metal')
   B(w*.405,1.137,.272,.148,.03,.064,brass,'metal')
   if(plate)S(0,1.709,.25,w-.28,.177,plate,cream,'#282925','sans')
 }
 for(let j=0;j<4;j++){
   const x=6.725-[12.12,15.1,18.08,21.06][j]
   sash(frame(x,1.45,PI),1.11,[.77,1.1,.82,.98][j],j===1)
   if(j)sash(frame(x,depth),1.11,[.67,.65,.92,.65][j],j===2)
   else door(frame(x,depth),1.15,true)
 }
 for(let j=0;j<3;j++){
   const x=6.725-[1.97,-.77,-3.51][j]
   sash(frame(x,1.45,PI),1.11,[.63,.84,.71][j],j===2)
   if(j)sash(frame(x,depth),1.11,j===1?.57:.84,j===1)
   else door(frame(x,depth),1.15,true)
 }
 for(const i of [-1,1]){
   sash(frame(i*2.085,0,PI),.52,.72)
   sash(frame(north,6.1+i*2.75,-PI/2),1.11,1.02)
 }
 door(frame(north,6.1,-PI/2),1.14,true)
 door(frame(south,8.77,PI/2),1.09,false,'BAGGAGE')
 door(frame(2.58,6.62,-PI/2),.98,false)
 door(frame(-2.58,6.62,PI/2),.98,false)

 // Original ticket wicket, reconstructed from the City's foyer detail
 // and the 1993 photograph. Cap blocks, intricate brass bars and cash slot.
 const counter=frame(0,5.2)
 {
   const {B,S}=counter
   B(0,1.925,.09,1.51,1.966,.109,cherry)
   B(0,1.907,.157,1.227,1.798,.066,trim)
   B(0,1.925,.198,1.11,1.726,.029,'#3b4137','glass')
   for(const i of [-1,1]){
     B(i*.67,1.948,.176,.105,1.849,.082,oak)
     B(i*.594,1.915,.207,.038,1.757,.034,amber)
     B(i*.723,1.942,.177,.025,1.886,.063,amber)
     B(i*.677,2.818,.216,.167,.162,.081,oak)
     B(i*.677,2.818,.261,.105,.105,.012,cherry)
   }
   B(0,2.915,.143,1.68,.092,.203,oak)
   B(0,2.978,.147,1.75,.035,.232,amber)
   B(0,2.736,.184,1.205,.097,.075,amber)
   S(0,2.37,.221,1.086,.243,'TICKETS','#fde19a','#30362c')
   B(0,1.016,.283,1.787,.121,.616,cherry)
   B(0,1.087,.28,1.866,.039,.66,amber)
   B(0,1.045,.593,1.775,.023,.019,oak)
   B(0,1.109,.384,1.236,.012,.329,'#bc8655')
   B(0,1.122,.308,.292,.013,.142,'#795833','metal')
   for(const i of [-1,1]){
     B(i*.611,.72,.167,.102,.477,.238,cherry)
     B(i*.611,.904,.277,.121,.135,.446,oak)
     B(i*.611,.827,.234,.114,.113,.325,cherry)
     B(i*.611,.706,.193,.104,.156,.201,oak)
   }
   for(let j=-8;j<=8;j++)B(j*.066,1.636,.259,.013,.9,.025,gold,'metal')
   for(const y of [1.186,1.937,2.088])B(0,y,.264,1.115,.019,.031,brass,'metal')
   for(let j=-4;j<=4;j++)B(j*.132,2.012,.28,.046,.058,.017,gold,'metal')
   for(const i of [-1,1]){
     const x=i*1.53
     B(x,1.966,.074,.81,.987,.078,cherry)
     B(x,1.966,.117,.73,.904,.024,amber)
     B(x,1.966,.134,.696,.874,.017,'#ddc499','plaster')
     S(x,2.248,.148,.623,.169,i<0?'CANTON':'C.B. & Q.','#f9e7aa','#294036')
     S(x,1.901,.148,.61,.458,i<0?'1914\nPASSENGER DEPOT\n20  SEPTEMBER':'TRAIN TIMES\n6.30    10.33\n3.00    12.00    2.17','#433426','#f1deac','serif')
     B(x,2.838,.083,.116,.261,.171,oak)
     B(x,2.74,.191,.095,.052,.231,brass,'metal')
     cyl(x,2.817,4.902,.046,.133,brass,'metal',.101,10)
     ball(x,2.992,4.902,.113,.145,.113,'#ffdf97','glow')
   }
 }
 // Municipal north wing. The desk's opening points toward the audience.
 // A dark panel above the end door stands in for the chamber's AV display.
 function station(x,z,a,w){
   const {B,Q}=frame(x,z,a)
   B(0,.445,0,w,.852,.654,oak)
   B(0,.076,0,w+.04,.15,.701,trim)
   B(0,.897,0,w+.07,.091,.813,amber)
   B(0,.849,.35,w,.05,.05,cherry)
   B(0,.47,.329,w-.162,.54,.012,'#874320')
   for(const i of [-1,1])B(i*(w/2-.058),.454,.354,.115,.75,.065,amber)
   const n=Math.round(w/.16)
   for(let j=1;j<n;j++)B(-w/2+j*w/n,.478,.347,.032,.539,.037,oak)
   B(0,.951,.057,.39,.018,.201,seat,'fabric')
   B(0,.96,.255,.383,.039,.095,trim)
   B(0,.998,.276,.313,.065,.031,gold,'metal')
   B(.228,.956,.036,.114,.042,.118,ink,'metal')
   Q(.228,.97,.036,.228,1.143,.01,.012,ink)
   Q(.228,1.143,.01,.226,1.19,-.137,.016,ink)
   // Craftsman oak chair set behind each station.
   B(0,.425,-.781,.548,.105,.502,trim)
   B(0,.493,-.781,.517,.081,.483,ink,'fabric')
   B(0,.822,-1.01,.564,.707,.085,oak)
   B(0,.852,-.956,.443,.544,.052,seat,'fabric')
   for(const k of [-1,1]){
     B(k*.23,.217,-.959,.067,.43,.062,cherry)
     B(k*.23,.217,-.598,.067,.43,.062,cherry)
     B(k*.28,.674,-.847,.065,.059,.459,amber)
   }
   block(x-.325*sin(a),z-.325*cos(a),w,1.48,a)
 }
 for(let k=-1;k<=1;k++){
   station(-13.33,6.13+k*1.55,-PI/2,1.543)
   for(const i of [-1,1])station(-11.045+1.248*k,6.13+i*2.588,i===1?0:PI,1.24)
 }
 for(const i of [-1,1]){
   box(-13.33,.449,6.13+2.59*i,.748,.892,.54,oak,'wood')
   box(-13.33,.904,6.13+2.59*i,.773,.073,.584,amber,'wood')
   block(-13.33,6.13+2.59*i,.748,.568)
 }
 {
   const {B,S}=frame(north,6.1,-PI/2)
   B(0,3.193,.254,1.899,.932,.098,ink,'metal')
   S(0,3.192,.307,1.783,.836,'CANTON\nCITY COUNCIL','#e8d5a2','#1a3537')
   // A lectern with a raked writing top and gooseneck microphone.
   const x=-8.306,z=6.13
   box(x,.061,z,.671,.121,.807,trim,'wood')
   box(x,.549,z,.533,.967,.735,oak,'wood')
   for(const i of [-1,1])box(x+.266,.569,z+i*.308,.062,.877,.072,amber,'wood')
   box(x,1.056,z,.654,.105,.822,cherry,'wood')
   quad([x-.304,1.172,z-.408],[x+.309,1.109,z-.408],[x+.309,1.109,z+.408],[x-.304,1.172,z+.408],amber,'wood')
   box(x-.296,1.142,z,.038,.088,.832,oak,'wood')
   sign(x+.27,.688,z,.458,.242,'CITY OF\nCANTON',cream,'#794626',-PI/2,'serif')
   rod(x-.22,1.17,z+.305,x-.03,1.449,z+.18,.011,ink,'metal',6)
   rod(x-.03,1.449,z+.18,x+.082,1.45,z+.12,.026,ink,'metal',6)
   block(x,z,.661,.839)
 }
 // Standing flag seen behind the desks in the City chamber photograph.
 // The folds and printed star points are drawn as triangles in the room.
 {
   const x=-15.23,z=7.517
   cyl(x,.047,z,.185,.087,brass,'metal',.133,14)
   cyl(x,1.437,z,.018,2.826,gold,'metal',.018,8)
   cyl(x,2.938,z,.051,.192,gold,'metal',.002,9)
   block(x,z,.332,.332)
   function cloth(u,v,r=0){
     return [x+.066*sin(u*16-v*1.2)+.052*u+r,2.798-.673*v-.451*u*u,z+u*(.935-.296*v)]
   }
   for(let j=0;j<13;j++)for(let k=0;k<10;k++){
     const color=j<7&&k<4?'#203754':j%2?'#f6e9ce':'#ac2524'
     const u=k/10,U=u+.1,v=j/13,V=v+1/13
     quad(cloth(u,v),cloth(U,v),cloth(U,V),cloth(u,V),color,'fabric')
   }
   for(let j=0;j<9;j++)for(let k=0;k<(j%2?5:6);k++){
     const u=.033+k/15+(j%2)/30,v=.031+j*.058
     quad(cloth(u-.009,v,.004),cloth(u,v-.012,.004),cloth(u+.009,v,.004),cloth(u,v+.012,.004),ivory)
   }
   // One open agenda on the centre station, visible on approach.
   box(-13.15,.949,6.09,.225,.009,.282,'#ede5c8','plain',.041)
   for(let j=0;j<6;j++)box(-13.209+.025*j,.955,6.073,j===0?.008:.004,.002,j===0?.108:.174,'#766253','plain',.041)
 }
 // Three rows of folding chairs in two blocks, facing toward the north.
 for(let row=0;row<3;row++)for(const i of [-1,1]){
   let x=-6.52+row*.998
   for(let j=0;j<4;j++){
     let z=6.13+i*(.934+j*.558)
     box(x,.453,z,.459,.077,.498,seat,'fabric')
     box(x+.22,.792,z,.061,.282,.467,'#3b5045','fabric')
     for(const k of [-1,1]){
       box(x+.216,.481,z+k*.244,.032,.873,.03,'#53544c','metal')
       box(x-.181,.233,z+k*.236,.035,.45,.032,'#615d4f','metal')
     }
   }
   block(x,6.13+i*1.771,.502,2.176)
 }
 // South room. Blue cloth, framed railway mementos and a freestanding
 // oak display case. The exhibit contents are illustrative.
 function exhibit(x,z,w,heading,caption){
   const {B,S}=frame(x,z,PI/2)
   B(0,.996,.096,w,.886,.192,trim)
   B(0,1.009,.208,w-.132,.709,.036,'#775332')
   B(0,1.353,.23,w-.168,.051,.345,oak)
   B(0,.729,.237,w-.164,.057,.353,oak)
   B(0,1.655,.202,w-.199,.466,.078,'#d0b484')
   B(0,1.931,.177,w+.06,.083,.378,amber)
   for(const i of [-1,1])B(i*(w/2-.04),1.303,.212,.084,1.272,.361,cherry)
   S(0,1.688,.253,w-.25,.326,heading,ivory,'#28463d','serif')
   S(0,1.027,.242,w-.42,.463,caption,'#43271c','#efdbac','mono')
   B(0,.353,.246,w,.692,.435,oak)
   B(0,.084,.257,w+.078,.164,.512,cherry)
   for(const i of [-1,1]){
     B(w*i*.24,.409,.469,w*.425,.406,.045,cherry)
     B(w*i*.24,.414,.497,w*.39,.331,.035,oak)
     B(w*i*.068,.49,.526,.039,.038,.038,gold,'metal')
   }
   block(x-.27,z,.56,w+.076)
 }
 exhibit(11.24,3.261,1.76,'CANTON  •  1914','C.B. & Q.\nSEPTEMBER 20\nOPENING DAY')
 exhibit(11.24,6.04,1.76,'THE BRICK DRIVE','CHESTNUT ST\nFOURTH AVE\nELM ST')
 // Event tables and two interpretable, historic passenger objects.
 function table(x,z,w){
   box(x,.386,z,.796,.752,w,'#233966','fabric')
   for(let i=0;i<14;i++){
     const at=z+w*(i/14-.464)
     box(x-.39,.377,at,.061,.737,.027,i%2?'#243f76':'#324c79','fabric',-.361)
   }
   box(x,.768,z,.85,.04,w+.09,'#345183','fabric')
   block(x,z,.856,w+.09)
 }
 table(8.762,5.65,3.267)
 table(6.98,1.994,1.44)
 function trunk(x,z,y,w,h,d){
   box(x,y+h/2,z,w,h,d,'#884423','fabric')
   box(x,y+h*.765,z,w+.007,.026,d+.008,trim,'walnut')
   for(const i of [-1,1]){
     box(x,y+h/2,z+i*d*.311,w+.022,h+.019,.044,'#492d22','fabric')
     box(x-w/2-.023,y+h*.738,z+i*d*.311,.031,.085,.062,gold,'metal')
     box(x-w*.519,y+h*.655,z+i*.068,.074,.028,.026,trim,'metal')
   }
   box(x-w/2-.069,y+h*.655,z,.041,.034,.159,'#3a2820','fabric')
 }
 trunk(8.771,6.578,.799,.47,.351,.679)
 trunk(8.785,6.578,1.17,.35,.203,.531)
 // A model steam locomotive. Display sandboxes and rods rotate with the
 // model's base, which runs along local Z toward the east wall.
 {
   const x=8.754,z=4.946
   box(x,.832,z,.441,.081,1.215,cherry,'wood')
   for(const i of [-1,1])box(x+.103*i,.893,z,.015,.048,1.115,'#b3a588','metal')
   box(x,.988,z,.233,.076,1.009,ink,'metal')
   box(x,1.121,z-.312,.258,.275,.264,pine,'metal')
   box(x,1.281,z-.312,.316,.047,.324,ink,'metal')
   rod(x,1.121,z-.196,x,1.121,z+.443,.109,ink,'metal',12)
   for(const d of [.067,.159,.376])rod(x,1.121,z+d,x,1.121,z+d+.015,.111,brass,'metal',12)
   cyl(x,1.272,z+.315,.045,.165,ink,'metal',.064,9)
   cyl(x,1.244,z-.016,.054,.102,brass,'metal',.042,8)
   for(const i of [-1,1]){
     box(x+.13*i,1.192,z-.312,.021,.097,.166,'#b5d4cf','glass')
     for(let k=0;k<5;k++){
       const dz=z-.352+k*.177
       rod(x+.091*i,.985,dz,x+.127*i,.985,dz,.069,'#363c3a','metal',9)
       rod(x+.127*i,.985,dz,x+.134*i,.985,dz,.036,brass,'metal',7)
     }
     rod(x+.136*i,.964,z-.343,x+.136*i,.964,z+.365,.009,gold,'metal',5)
   }
 }
 sign(8.323,.655,5.651,.922,.194,'BURLINGTON ROUTE',cream,'#8e352c',PI/2,'serif')
 // Low oak bench near the south wall, a reminder of the original seating.
 {
   const x=10.76,z=10.046
   for(let k=0;k<5;k++)box(x-.244+k*.108,.462,z,.098,.047,1.264,amber,'wood')
   for(const side of [-1,1]){
     box(x,.402,z+.541*side,.566,.092,.088,cherry,'walnut')
     box(x+.201,.531,z+.571*side,.087,1.047,.081,oak,'wood')
     box(x-.205,.325,z+.571*side,.066,.643,.071,oak,'wood')
     box(x,.663,z+.564*side,.598,.079,.093,amber,'wood')
   }
   for(let k=-4;k<=4;k++)box(x+.185,.734,z+k*.117,.05,.533,.058,oak,'wood')
   box(x+.176,1.017,z,.096,.119,1.342,amber,'wood')
   block(x,z,.621,1.34)
 }
 // A station clock at 10:33, one of the times the WWI agent recalled.
 {
   const x=6.16,y=2.327,z=10.553
   rod(x,y,z+.14,x,y,z,.364,cherry,'wood',40)
   rod(x,y,z,x,y,z-.033,.318,cream,'plain',40)
   for(let i=0;i<12;i++){
     const a=i*PI/6,r=.257
     rod(x+r*sin(a),y+r*cos(a),z-.036,x+.288*sin(a),y+.288*cos(a),z-.036,.009,ink,'metal',4)
   }
   for(const [v,r,w] of [[33/60,.234,.011],[10.55/12,.163,.017]]){
     const a=v*PI*2
     rod(x,y,z-.048,x+sin(a)*r,y+cos(a)*r,z-.048,w,ink,'metal',6)
   }
   rod(x,y,z-.052,x,y,z-.074,.022,gold,'metal',8)
 }
 // Railway lantern with arched handle.
 {
   const x=6.976,z=2.005
   cyl(x,.845,z,.112,.101,'#522c19','metal',.098)
   cyl(x,1.005,z,.082,.238,'#ee7246','glow',.078)
   for(const i of [-1,1])rod(x,.872,z+.101*i,x,1.139,z+.101*i,.012,ink,'metal',6)
   cyl(x,1.144,z,.114,.074,ink,'metal',.067)
   let p=[x,1.122,z+.129]
   for(let i=1;i<=7;i++){
     const a=PI*i/7,v=[x,1.122+.232*sin(a),z+.129*cos(a)]
     rod(...p,...v,.009,brass,'metal',5)
     p=v
   }
 }
 function globe(x,z,drop){
   const y=H-drop
   cyl(x,H-.047,z,.094,.086,trim,'metal',.172,10)
   cyl(x,H-drop*.5,z,.019,drop,'#4d4035','metal',.019,6)
   cyl(x,y,z,.136,.117,'#75502c','metal',.06,10)
   ball(x,y-.18,z,.189,.207,.189,'#fff2c4','glow')
   light(x,y-.373,z,'#ffdb9d',4.66,.83)
 }
 globe(0,3.018,.601)
 for(const x of [-11.966,-5.989,4.838,9.06]){
   globe(x,3.835,.609)
   globe(x,8.29,.621)
 }
 light(0,2.38,4.119,'#ffeab6',2.87,.87)
 light(-9,2.023,1.828,'#c8e9ff',5.71,.82)
 light(-9.9,1.95,10.24,'#c6e7ff',5.26,.88)
 light(7.85,2.12,10.28,'#bde5ff',4.57,.88)
 light(7.664,1.88,1.989,'#ffedce',4.4,.68)
 spot(0,4.655,'Inspect wicket','Through the brass grille','Edith Quick worked this ticket window during World War I. A three-inch gap under the brass bars let passengers pass money and tickets across the oak counter.','bell',1.91)
 spot(-8.25,6.13,'Tap microphone','From waiting room to council chamber','The north room once served women waiting for trains. The City Council moved into the restored depot in 2000 and added Craftsman oak furniture in 2025.','keys',1.93)
 spot(-13.16,6.12,'Read agenda','A second life for the depot','The city bought the depot in 1989 for one dollar. The building reopened on September 20, 2000, exactly 86 years after its original opening.','pages',2.22)
 spot(8.574,4.963,'Sound whistle','The crowd at the station','About a thousand people came to see the new depot open in September 1914. E. M. Reynolds, a Canton furniture merchant, was the first passenger to step off a train here.','whistle',1.86)
 spot(6.15,10.33,'Check clock','The 10:33 train','Ticket agent Edith Quick remembered five trains stopping here each day, including one at 10:33 in the morning. The last two passenger trains left the schedule in 1961.','clock',1.94)
 }
}
