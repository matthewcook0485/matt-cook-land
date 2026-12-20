// Public lobby interpretation at 150 N Main. The axis points south. Roof
// and portico datums come from downtown.js and north-detail.js. See
// reference/inside-harvester.md for the limits of the reconstruction.
export const room={
 title:'Canton Harvester Inn',space:'Lobby and atrium',width:12.8,depth:23.72,height:14.52,
 spawn:[.38,1.49,-.413],accent:'#dcb76d',
 intro:'Step past the maple reception desk and follow the gallery to the four-story atrium.',
 build(b){
  const {shell,box,cyl,quad,rod,ball,sign,block,light,spot}=b
  const {sin,cos,PI}=Math
  const maple='#ce9154',wood='#9a5631',dark='#593020',trim='#74401f',green='#345246',ivory='#ffeacf',wall='#ead6ad',brass='#dfb46b',ink='#211e18',cream='#fff5db',iron='#3f3b32'
  const W='wood',B='walnut',M='metal',G='glow',P='plaster'
  const H=14.52,D=23.72
  shell('#dfc79f',wall,ivory,'tile',P,P)
  // Frames make every wall-relative face readable from the visitor side.
  function frame(x,z,yaw=0){
   const c=cos(yaw),s=sin(yaw)
   const pt=(u,v)=>[x+u*c+v*s,z+v*c-u*s]
   return {
    part(u,y,v,w,h,d,col,mat='plain',tilt=0){
     const [X,Z]=pt(u,v);box(X,y,Z,w,h,d,col,mat,yaw+tilt)
    },
    label(u,y,v,w,h,text,col,bg,style='serif'){
     const [X,Z]=pt(u,v);sign(X,y,Z,w,h,text,col,bg,yaw,style)
    },
    tri(coords,col){
     const p=coords.map(([u,y,v])=>{const [X,Z]=pt(u,v);return [X,y,Z]})
     quad(...p,col)
    },pt
   }
  }
  // Projecting north entry pavilion, then the wider lounge and light well.
  for(const s of [-1,1]){
   box(s*5.66,1.86,3.44,1.48,3.72,6.88,wall,P)
   block(s*5.66,3.44,1.48,6.88)
  }
  const walls=[[0,D,0,12.8],[-3.08,0,PI,3.68],[3.08,0,PI,3.68]]
  for(const s of [-1,1])walls.push([s*4.92,3.44,s*PI/2,6.88],[s*6.4,15.3,s*PI/2,16.84],[s*5.66,6.88,PI,1.48])
  for(const [x,z,a,width] of walls){
   const {part}=frame(x,z,a)
   part(0,.494,-.031,width,.988,.062,wood,W)
   part(0,.098,-.073,width,.19,.069,dark,B)
   part(0,.978,-.089,width,.09,.1,maple,W)
   part(0,1.044,-.08,width,.035,.08,trim,B)
   part(0,3.417,-.087,width,.185,.177,maple,W)
   part(0,3.31,-.119,width,.046,.097,trim,B)
   const n=Math.round(width/1.04),w=width/n
   for(let i=0;i<n;i++){
    const k=-width/2+(i+.5)*w
    part(k,.56,-.072,w-.102,.65,.024,maple,W)
    part(k,.56,-.092,w-.164,.594,.021,'#ac6838',W)
   }
  }
  // Carpet runners, border stripes and repeating diamonds in the weave.
  function carpet(x,z,w,d,n,col){
   box(x,.007,z,w,.014,d,dark,'carpet')
   box(x,.017,z,w-.082,.009,d,'#b58a50','carpet')
   box(x,.025,z,w-.18,.008,d-.072,col,'carpet')
   box(x,.032,z,w-.43,.007,d-.355,'#a95534','carpet')
   box(x,.039,z,w-.495,.009,d-.427,col,'carpet')
   for(let i=0;i<n;i++)for(const s of [-1,1]){
    const p=z+(i-(n-1)/2)*(d-.68)/n
    box(x+s*(w/2-.15),.042,p,.08,.006,.08,ivory,'carpet',PI/4)
   }
  }
  carpet(0,7.08,2.18,12.58,20,'#525838')
  carpet(3.17,3.62,2.97,4.32,7,'#9f5a38')
  carpet(-3.87,11.1,4.16,5.66,7,'#6b6845')
  for(const s of [-1,1])for(const dx of [0,.12]){
   box(s*(1.268+dx),.005,6.98,.062,.008,13.94,wood,'stone')
  }
  // Level edge under the upper rooms. Gallery and skylight share a center
  // with the exterior roof monitor at world -56.3, 150.9.
  const ax=1.08,az=18.48,aw=2.56,ad=3.52
  const floor=(x0,x1,z0,z1,y)=>box((x0+x1)*.5,y-.19,(z0+z1)*.5,x1-x0,.38,z1-z0,ivory,P)
  for(const [floorNo,y] of [3.91,7.23,10.55].entries()){
   floor(-6.4,6.4,0,az-ad,y)
   floor(-6.4,6.4,az+ad,D,y)
   floor(-6.4,ax-aw,az-ad,az+ad,y)
   floor(ax+aw,6.4,az-ad,az+ad,y)
   // Project interior corridor walls in from the solid shell.
   const ht=floorNo===2?3.97:2.94
   box(ax-aw-2.86,y+ht/2,az,.17,ht,ad*2+3.58,'#cbb389',P)
   box(ax,y+ht/2,az-ad-2.7,11.02,ht,.18,'#d6c5a5',P)
   for(const [x,z,a,r,gap] of [[ax,az+ad,0,aw,1.72],[ax,az-ad,PI,aw,2.61],[ax-aw,az,-PI/2,ad,2.77],[ax+aw,az,PI/2,ad,2.76]]){
    const {part}=frame(x,z,a)
    part(0,y-.21,0,r*2,.32,.089,wood,W)
    part(0,y-.351,0,r*2,.08,.154,dark,B)
    part(0,y-.04,0,r*2,.08,.13,maple,W)
    part(0,y+.083,.042,r*2,.065,.09,iron,M)
    part(0,y+.992,.042,r*2,.072,.13,trim,W)
    part(0,y+.935,.042,r*2,.029,.086,brass,M)
    const n=Math.ceil(r*2/.174)
    for(let i=0;i<n;i++){
     const u=(i/n-.5)*r*2
     const width=i%6===0?.064:.023
     part(u,y+.51,.042,width,.848,width,iron,M)
    }
    for(const u of [-r*.52,r*.52]){
     part(u,y+1.12,gap-.032,1.16,2.24,.061,dark,B)
     part(u,y+1.085,gap-.09,.981,2.17,.068,wood,W)
     part(u,y+1.521,gap-.13,.74,.861,.024,'#bd8149',W)
     part(u+.321,y+.948,gap-.144,.099,.26,.05,brass,M)
    }
    part(0,y+2.2,gap-.157,.19,.399,.192,'#fff1cd',G)
   }
   light(ax,y+1.95,az,'#ffe9b5',7.4,.87)
  }
  box(ax,H-.058,az,4.47,.105,6.2,trim,W)
  box(ax,H-.126,az,3.96,.05,5.66,'#d7f1ff',G)
  for(let i=-3;i<=3;i++)box(ax,H-.192,az+i*.78,4.11,.089,.044,iron,M)
  for(const x of [-2,0,2])box(ax+x,H-.22,az,.054,.083,5.76,iron,M)
  light(ax,13.9,az,'#d1eeff',10,1.4)
  // A pendant lantern hangs down inside the railing, keeping a clear view up.
  cyl(ax,9.31,az,.022,9.94,iron,M)
  cyl(ax,4.46,az,.122,.46,brass,M)
  for(const i of [-1,1])cyl(ax,4.02+i*.258,az,.603,.059,brass,M,.603,20)
  cyl(ax,4.02,az,.542,.498,'#fff0bd',G,.542,20)
  cyl(ax,3.745,az,.246,.128,iron,M,.57,20)
  for(let i=0;i<10;i++){
   const a=i*PI/5
   box(ax+.558*cos(a),4.024,az+.558*sin(a),.026,.54,.027,iron,M)
  }
  light(ax,3.22,az,'#ffefca',6,1.13)
  // Repeated coffers and shallow opal lights in the lower entrance ceiling.
  for(const z of [.36,3.1,6.81,10.5,14.51]){
   const w=z<6.89?9.84:12.8
   box(0,3.393,z,w,.242,.229,maple,W)
   box(0,3.27,z,w,.044,.268,trim,W)
   box(0,3.238,z,w,.031,.222,wood,W)
  }
  for(const x of [-1.595,1.595]){
   box(x,3.425,7.466,.112,.188,14.932,wood,W)
   box(x,3.322,7.466,.16,.046,14.932,trim,W)
  }
  for(const z of [1.85,4.97,8.68,12.6]){
   for(const x of [-3.463,0,3.463]){
    cyl(x,3.49,z,.243,.083,brass,M)
    cyl(x,3.404,z,.148,.095,'#fff2cf',G,.21)
    cyl(x,3.342,z,.035,.05,brass,M)
   }
   if(z!==1.85)light(0,2.92,z-.42,'#ffe4b9',5.86,1.11)
  }
  // Full-height check-in alcove, carved maple panels and dark stone counter.
  const rx=-3.09
  box(rx,1.76,6.38,3.655,3.52,.253,'#98623e',W)
  block(rx,5.42,3.62,2.174)
  for(const x of [-4.744,-1.436]){
   box(x,1.62,6.127,.215,3.22,.263,maple,W)
   for(const h of [1.04,2.86,3.09])box(x,h,6.126,.303,.09,.341,trim,W)
  }
  box(rx,1.936,6.209,3.11,1.778,.137,green,'fabric')
  for(const w of [3,2.91]){
   for(const h of [-1,1])box(rx,1.992+h*(w-.96)/3.2,6.117,w,.021,.024,brass,M)
   for(const s of [-1,1])box(rx+s*w/2,1.992,6.117,.021,(w-.96)/1.6,.024,brass,M)
  }
  sign(rx,2.11,6.093,2.58,.388,'HARVESTER INN','#ffe7a6',green,0,'serif')
  sign(rx,1.74,6.092,1.45,.171,'CANTON   ·   ILLINOIS',ivory,green,0,'serif')
  box(rx,3.062,6.013,3.63,.134,.443,trim,W)
  box(rx,2.966,6.013,3.55,.057,.4,maple,W)
  box(rx,.553,4.747,3.516,1.044,.722,maple,W)
  box(rx,.118,4.747,3.532,.159,.808,trim,B)
  for(let k=-2;k<=2;k++){
   const x=rx+k*.676
   box(x,.56,4.372,.583,.679,.049,trim,W)
   box(x,.56,4.341,.54,.625,.023,wood,W)
   box(x,.56,4.323,.445,.53,.017,maple,W)
  }
  box(rx,.999,4.742,3.625,.082,.84,trim,W)
  box(rx,1.083,4.742,3.64,.085,.948,'#443c32','marble')
  box(rx,1.024,4.303,3.63,.02,.042,brass,M)
  box(-1.386,.51,5.65,.197,1.02,1.22,wood,W)
  box(-1.38,1.046,5.663,.27,.074,1.246,'#443c32','marble')
  for(let j=0;j<6;j++)box(-1.278,.53,5.19+j*.184,.031,.77,.103,maple,W)
  // Bell, pen well and open guest book on the counter.
  cyl(-2.48,1.141,4.519,.099,.031,ink,M)
  cyl(-2.48,1.178,4.519,.08,.044,brass,M,.067)
  cyl(-2.48,1.209,4.519,.067,.02,brass,M,.023)
  cyl(-2.48,1.238,4.519,.013,.039,brass,M)
  cyl(-2.48,1.26,4.519,.028,.01,brass,M)
  box(-2.013,1.14,4.538,.407,.022,.279,dark,B,.1)
  for(const x of [-2.109,-1.917]){
   box(x,1.161,4.538,.183,.02,.248,'#fff0d2',P,.1)
   for(let j=0;j<7;j++)box(x,1.174,4.46+j*.025,.135,.003,.0024,'#886f51','plain',.1)
  }
  cyl(-2.265,1.149,4.817,.036,.045,brass,M)
  rod(-2.265,1.17,4.817,-2.21,1.313,4.858,.0075,ink,M)
  box(-3.34,1.153,4.787,.29,.044,.19,ink)
  box(-3.34,1.271,4.79,.058,.193,.067,iron,M)
  box(-3.34,1.437,4.775,.548,.345,.049,iron,M)
  box(-3.34,1.437,4.741,.511,.294,.042,'#272929')
  box(-3.34,1.442,4.707,.08,.041,.022,'#4c4842')
  // The Chamber listing mentions a cookie at check-in.
  cyl(-3.984,1.142,4.578,.188,.028,cream,'glazed',.202,20)
  for(let i=0;i<5;i++){
   const x=-3.984+.113*cos(i*1.25664),z=4.578+.113*sin(i*1.25664)
   cyl(x,1.171,z,.062,.025,'#c47e39',P,.055,10)
   for(let j=0;j<4;j++)cyl(x+.031*cos(i+1.57*j),1.184,z+.029*sin(i+1.57*j),.006,.005,dark,'plain',.005,6)
  }
  sign(-4.002,1.209,4.359,.373,.099,'WELCOME',cream,green,0,'serif')
  box(-4.002,1.209,4.371,.38,.106,.016,brass,M)
  box(-4.002,1.144,4.378,.391,.036,.069,brass,M)
  light(rx,2.65,5.46,'#ffe4ac',3.65,1.1)
  spot(-2.48,4.4,'Ring desk bell','Built for North Main','A cookie waits beside the register. The 32-room inn opened in 2011, with a limestone and brick exterior inspired by the 1880s.','bell',1.88)
  // Tub chairs, upholstered rolled arms, maple feet and loose seat cushions.
  function seat(x,z,a,cloth,width=.918){
   const {part}=frame(x,z,a),m=width*.5
   block(x,z,width,.884,a)
   for(const i of [-1,1])for(const k of [-1,1]){
    part(i*(m-.111),.14,k*.296,.076,.226,.083,dark,B)
    part(i*(m-.111),.063,k*.296,.083,.05,.089,brass,M)
   }
   part(0,.249,0,width-.041,.225,.807,cloth,'fabric')
   part(0,.317,-.426,width-.078,.031,.029,maple,W)
   part(0,.432,-.075,width-.247,.161,.671,cloth,'fabric')
   part(0,.628,.312,width-.017,.726,.172,cloth,'fabric')
   part(0,.97,.299,width,.088,.194,cloth,'fabric')
   part(0,.728,.171,width-.245,.441,.12,cloth,'fabric')
   for(const s of [-1,1]){
    part((m-.073)*s,.483,-.082,.132,.377,.678,cloth,'fabric')
    part((m-.073)*s,.683,-.082,.154,.058,.714,wood,W)
    for(let i=0;i<5;i++)part((m-.075)*s,.395+i*.058,-.428,.018,.018,.014,brass,M)
   }
  }
  function sideTable(x,z,lamp){
   block(x,z,.638,.638)
   cyl(x,.089,z,.234,.1,dark,W,.182)
   cyl(x,.337,z,.083,.432,maple,W,.063)
   cyl(x,.574,z,.282,.079,wood,W,.327,20)
   cyl(x,.63,z,.333,.046,'#dcc096','marble',.333,20)
   if(!lamp)return
   cyl(x,.673,z,.117,.044,brass,M)
   cyl(x,.892,z,.024,.407,brass,M)
   cyl(x,.838,z,.071,.202,green,'glazed',.04)
   cyl(x,1.197,z,.211,.274,'#ffebbc',G,.127)
   cyl(x,1.062,z,.215,.016,brass,M)
   cyl(x,1.334,z,.132,.018,brass,M)
  }
  const olive='#617044',red='#934d34'
  seat(3.831,4.997,.49,olive)
  seat(3.808,2.351,2.49,olive)
  sideTable(4.356,3.704,true)
  seat(-5.578,11.28,-PI/2,green,2.046)
  seat(-3.408,9.043,-2.666,red)
  seat(-3.408,13.16,-.49,red)
  sideTable(-5.592,9.669,true)
  sideTable(-5.592,12.94,true)
  light(-4.04,2.06,11.21,'#ffe1a8',4.2,.96)
  light(3.6,1.54,3.687,'#ffdd9b',3.39,1.01)
  box(-3.836,.49,11.214,.837,.076,1.501,wood,W)
  block(-3.836,11.214,.837,1.501)
  for(const s of [-1,1])for(const q of [-1,1])box(-3.836+s*.34,.235,11.214+q*.662,.07,.47,.07,trim,W)
  for(let i=0;i<4;i++){
   box(-3.815,.543+.032*i,11.524,.242,.029,.327,["#c69157",green,'#843a20',maple][i],W,.18*i)
  }
  box(-3.801,.661,11.524,.142,.007,.2,'#ffe5b4',P,.54)
  box(-3.812,.54,10.932,.41,.024,.274,green,'fabric',-.127)
  for(let i=0;i<2;i++)box(-3.909+i*.202,.559,10.932,.184,.021,.244,cream,P,-.127)
  // A porter's cart parked beside the reception desk.
  const cart=-4.181
  box(cart,.219,1.606,1.033,.065,.684,brass,M)
  box(cart,.267,1.606,1.011,.044,.672,'#783b31','carpet')
  block(cart,1.606,1.047,.731)
  for(const s of [-1,1])for(const t of [-1,1]){
   const X=cart+s*.454,Z=1.606+t*.271
   rod(X,.095,Z-.036,X,.095,Z+.036,.086,ink,M)
   cyl(X,.161,Z,.023,.095,iron,M)
   cyl(X,.781,Z,.019,1.071,brass,M)
   rod(X,1.316,Z,cart+s*.283,1.646,1.606+t*.085,.02,brass,M)
   rod(cart+s*.283,1.646,1.606+t*.085,cart+s*.124,1.691,1.606,.021,brass,M)
  }
  rod(cart-.211,1.691,1.606,cart+.211,1.691,1.606,.022,brass,M)
  cyl(cart,1.711,1.606,.039,.131,brass,M,.028)
  box(cart-.142,.521,1.606,.515,.462,.353,red,'fabric')
  for(const s of [-1,1])box(cart-.142+s*.144,.521,1.606,.028,.471,.36,dark,W)
  box(cart-.142,.794,1.606,.127,.039,.043,ink)
  for(const s of [-1,1])box(cart-.142+s*.05,.77,1.606,.019,.063,.028,brass,M)
  // Light admitted through the side windows of the projecting pavilion.
  // Architectural palms at the change in room width.
  function palm(x,z){
   block(x,z,.537,.537)
   cyl(x,.28,z,.189,.536,'#70452f','glazed',.259)
   cyl(x,.549,z,.277,.067,'#be9452',M,.277)
   cyl(x,.584,z,.252,.019,'#413123',B)
   for(let i=0;i<17;i++){
    const a=2.4*i,r=.385+.112*cos(3.2*i),h=1.605-.038*i
    const u=cos(a),v=sin(a),t=.078
    const p=[x+.047*u,.595,z+.047*v],q=[x+.57*r*u,h,z+.57*r*v]
    const L=[q[0]-t*v,h-.068,q[2]+t*u],R=[q[0]+t*v,h-.068,q[2]-t*u]
    const tip=[x+r*u,h-.114-.007*i,z+r*v]
    quad(p,L,tip,q,['#6f873d','#446029','#375431'][i%3],'plain')
    quad(p,q,tip,R,['#476327','#55713b','#36562a'][i%3],'plain')
   }
  }
  palm(4.168,6.274)
  palm(-5.735,7.468)
  palm(4.851,22.749)
  const win=frame(-4.92,3.8,-PI/2)
  win.part(0,1.729,-.06,1.428,1.934,.096,dark,W)
  win.part(0,1.729,-.126,1.307,1.814,.044,'#e9f7ff',G)
  for(const u of [-.34,.0,.34])win.part(u,1.729,-.166,.031,1.811,.055,ivory,W)
  for(const y of [1.495,2.262])win.part(0,y,-.17,1.366,.04,.071,ivory,W)
  win.part(0,.831,-.161,1.553,.081,.285,maple,W)
  win.part(0,2.655,-.125,1.8,.205,.202,olive,'fabric')
  light(-4.67,1.83,3.757,'#c9e9ff',3.36,1.1)
  // A lower promenade of framed, original sepia reliefs. No image files.
  function picture(x,z,yaw,type){
   const {part,label,tri}=frame(x,z,yaw)
   part(0,2.014,-.047,2.56,1.6,.094,dark,B)
   part(0,2.014,-.103,2.474,1.514,.028,brass,M)
   part(0,2.014,-.126,2.414,1.454,.023,cream,P)
   part(0,2.09,-.143,2.236,1.113,.019,'#d7c199',P)
   part(0,1.679,-.157,2.228,.256,.012,'#918364',P)
   const shade='#675543',shadow='#433b32',hi='#f6dcab'
   if(type===0){
    // The Canton Works skyline. Repeated sawtooth bays, smokestacks and clerestories.
    for(let i=0;i<3;i++){
     const u=-.862+.235*i,h=.867-i*.077
     part(u,1.72+h/2,-.169,.071,h,.016,shade)
     part(u,1.72+h,-.169,.093,.036,.021,shadow)
    }
    for(let i=0;i<6;i++){
     const u=-.895+.35*i
     part(u,1.885,-.189,.351,.317,.024,shade)
     tri([[u-.175,2.043,-.201],[u+.153,2.203,-.201],[u+.172,2.203,-.201],[u+.172,2.043,-.201]],shadow)
     for(let j=-1;j<=1;j++)part(u+.09*j,1.906,-.206,.061,.134,.018,hi)
    }
    part(0,1.698,-.212,2.172,.075,.015,shadow)
   }else{
    // Jones Park bandstand, tower lantern and a cut-paper Main Street.
    for(let i=0;i<8;i++){
     const u=-.917+i*.258,h=.352+sin(i*11.24)*.112
     part(u,1.77+h*.5,-.169,.251,h,.023,'#988162',P)
     part(u,1.77+h,-.192,.259,.036,.015,shade)
     for(const s of [-1,1])part(u+s*.058,1.714+h,-.186,.034,.065,.017,hi)
    }
    part(0,1.741,-.198,1.198,.099,.015,shadow)
    for(let i=-2;i<=2;i++)part(i*.24,1.975,-.208,.038,.377,.021,shadow)
    for(let i=-8;i<=8;i++)part(i*.061,1.832,-.228,.013,.115,.015,shade)
    part(0,1.896,-.24,.99,.022,.013,shadow)
    part(0,2.373,-.215,.147,.191,.022,shade)
    part(0,2.493,-.225,.017,.112,.026,shadow)
    tri([[-.641,2.14,-.236],[-.072,2.372,-.236],[.072,2.372,-.236],[.641,2.14,-.236]],shadow)
   }
   label(0,1.391,-.147,1.688,.113,type?'JONES PARK    ·    CANTON':'CANTON WORKS    ·    ILLINOIS',shade,cream)
   part(0,2.895,-.15,1.104,.064,.116,brass,M)
   part(0,2.859,-.166,1.065,.021,.088,'#fff6ce',G)
   for(const s of [-1,1])part(.282*s,2.896,-.074,.026,.042,.157,trim,M)
  }
  picture(6.4,9.279,PI/2,0)
  picture(6.4,12.842,PI/2,1)
  picture(-6.4,11.22,-PI/2,1)
  picture(0,D,0,0)
  light(5.67,2.431,10.997,'#ffe5af',4.34,1.08)
  spot(6.072,9.25,'Study the skyline','Canton Works','International Harvester bought Parlin & Orendorff in 1919. The Canton Works plant closed on October 31, 1983. Its name lives on here at the inn.','pages',2.05)
  spot(-3.782,10.956,'Read the album','A hometown investment','William Cook grew up in Canton. His projects here included the Harvester Inn, the Randolph Building and the old International Harvester site.','pages',1.72)
  // The breakfast sideboard is on the ground floor, west of the light well.
  const bar=frame(6.4,18.521,PI/2)
  bar.part(0,.46,-.45,4.014,.92,.879,wood,W)
  bar.part(0,.097,-.467,4.05,.145,.911,trim,B)
  bar.part(0,.964,-.482,4.121,.095,.934,'#4f4432','marble')
  bar.part(0,1.647,-.087,4.079,1.276,.117,'#a19c63','tile')
  for(let i=0;i<5;i++){
   const u=-1.594+i*.797
   bar.part(u,.511,-.90,.745,.646,.036,maple,W)
   bar.part(u,.504,-.926,.647,.547,.023,wood,W)
   bar.part(u,.731,-.965,.146,.021,.059,brass,M)
  }
  bar.part(0,2.361,-.19,4.176,.162,.376,trim,W)
  bar.part(0,2.251,-.261,3.96,.055,.111,'#fff2ce',G)
  bar.label(.943,1.728,-.163,1.471,.274,'BREAKFAST',cream,green)
  for(const t of [-1.558,-.927]){
   const [x,z]=bar.pt(t,-.514)
   cyl(x,1.06,z,.174,.079,ink,M)
   cyl(x,1.345,z,.172,.508,'#aeaea5',M)
   cyl(x,1.618,z,.187,.052,ink,M,.156)
   cyl(x,1.68,z,.036,.075,dark,M)
   box(x-.185,1.185,z,.111,.045,.046,iron,M)
   box(x-.23,1.166,z,.041,.092,.043,ink)
  }
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
   const [x,z]=bar.pt(.091+i*.155,-.62-j*.168)
   cyl(x,1.067,z,.047,.111,cream,'glazed',.054,10)
   cyl(x,1.123,z,.042,.005,'#937155','plain',.042,10)
  }
  for(let i=0;i<5;i++)cyl(5.812,1.023+i*.022,17.485,.131,.019,cream,'glazed',.135)
  bar.part(1.556,1.031,-.57,.532,.038,.375,brass,M)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const [x,z]=bar.pt(1.392+i*.158,-.502-j*.139)
   ball(x,1.102,z,.068,.052,.071,'#d08939',P)
  }
  block(5.918,18.521,.981,4.126)
  light(5.27,2.181,18.487,'#ffdfa0',4,.97)
  spot(5.54,19.512,'Pour coffee','Before the drive','Breakfast is included at the inn. Pick up a cup and trace the Spoon River Scenic Drive through Fulton County.','cups',1.89)
  // Elevator and a brass wayfinding plate opposite the breakfast counter.
  const lift=frame(-6.4,18.48,-PI/2)
  lift.part(0,1.301,-.079,2.09,2.602,.153,trim,B)
  lift.part(0,1.177,-.162,1.824,2.354,.045,ink,M)
  for(const s of [-1,1]){
   lift.part(.444*s,1.167,-.202,.881,2.311,.043,'#bda47e',M)
   lift.part(.878*s,1.178,-.242,.026,2.338,.023,'#ebb978',M)
  }
  lift.label(0,2.465,-.17,.428,.149,'1','#ffd26d',ink,'mono')
  lift.part(1.25,1.142,-.118,.182,.44,.112,brass,M)
  lift.part(1.25,1.142,-.191,.077,.077,.033,'#fff1c5',G)
  block(-6.257,18.48,.289,2.134)
  carpet(ax,az,4.883,6.404,11,'#636943')
  for(const s of [-1,1]){
   seat(ax+s*1.713,az+2.214,s*.578,olive)
   sideTable(ax+s*1.966,az+.973,false)
  }
  spot(ax,az,'Look for the skylight','Four floors of daylight','Look up through the rails. The guest rooms open toward the heart of the hotel, where daylight filters down through the atrium.','chime',1.7)
 }
}
