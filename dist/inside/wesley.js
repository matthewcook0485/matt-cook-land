// 120 N Avenue A. A sanctuary interpretation based on the surviving shell,
// the original 1895 corner, the documented 1929 chime and worship notes.
// See reference/inside-wesley.md for evidence and reconstruction limits.
export const room={
 title:'Wesley United Methodist',space:'Sanctuary',accent:'#f0c886',
 width:24,depth:25.8,height:14.65,doorX:10,spawn:[9.45,1.9,-.48],
 intro:'An interpretation of the 1895 sanctuary at Avenue A and West Chestnut, set for traditional worship.',
 build(b){
  const {box,cyl,rod,quad,sign,block,light,spot}=b
  const {PI,sin,cos,abs}=Math,H=PI/2
  const walnut='#59311f',oak='#99542f',edge='#bc8048',wenge='#3d251d',plaster='#f7ead4',
    wine='#933341',velvet='#813041',gold='#e4b353',bright='#ffde89',brass='#bb873d',paper='#fff0cf',
    lead='#302833',steel='#acb7bc',teal='#405962'
  b.shell('#b68a5d',plaster,'#ebd9bf','wood','plaster','plaster')
  function rail(x,y,z,w,h,d,t=oak){box(x,y,z,w,h,d,t,'wood')}
  // Offset tower stair to the east. The south entrance is provided by
  // the shared shell with the same offset as in the street model.
  box(11.915,1.215,3.4,.105,2.43,2.18,wenge,'walnut')
  for(const s of [-1,1]){
    const z=3.4+s*.495
    box(11.851,1.167,z,.054,2.32,.954,oak,'wood')
    box(11.81,.58,z,.042,.799,.77,walnut,'walnut')
    box(11.812,1.65,z,.031,1.02,.751,'#9ea9a9','glass')
    box(11.777,1.627,z,.047,.066,.768,wenge,'wood')
    box(11.744,1.02,3.4+s*.102,.059,.375,.054,gold,'metal')
  }
  sign(11.783,2.616,3.4,1.45,.211,'N  AVENUE  A',paper,teal,H,'serif')
  // Fluted dado and rails below the lancets.
  for(const s of [-1,1]){
    const front=s>0?4.5:0
    rail(s*11.95,.622,(25.8+front)/2,.088,1.245,25.8-front,oak)
    for(const y of [.085,1.142,1.257])rail(s*11.87,y,(25.8+front)/2,.147,.091,25.8-front,y>1.2?edge:walnut)
    for(let z=front+.21;z<25.75;z+=.84)rail(s*11.891,.638,z,.069,.929,.048,walnut)
  }
  for(const [a,c] of [[-12,8.93],[11.074,12]]){
    rail((a+c)/2,.615,.049,c-a,1.23,.09)
    for(const y of [.081,1.181])rail((a+c)/2,y,.101,c-a,.124,.072,walnut)
    for(let x=a+.12;x<c;x+=.84)rail(x,.628,.103,.046,.935,.071,walnut)
  }
  // Two large fanlights correspond to the south and east gables.
  // Glazing motifs are made from separate lead borders and colored panes.
  const jewel=['#545bab','#86b7ce','#72c3bb','#f3c478','#be4963','#ffdd96','#7366b5','#4185a5']
  const atWall=(side,z)=>(u,y,t)=>side===0?[z+u,y,t]:[side*(12-t),y,z+u]
  function window(side,z,r,rise,sill,n,seed){
    const p=atWall(side,z),top=sill+rise,wide=n>3
    const patch=(a,b,y,t,d,c,m='plain')=>quad(p(a,y,d),p(b,y,d),p(b,t,d),p(a,t,d),c,m)
    const ring=(a,b,lo,hi,depth,col,finish)=>quad(
      p(lo*cos(a),top+lo*sin(a),depth),p(hi*cos(a),top+hi*sin(a),depth),
      p(hi*cos(b),top+hi*sin(b),depth),p(lo*cos(b),top+lo*sin(b),depth),col,finish)
    patch(-r-.165,r+.165,sill-.114,top,.127,walnut,'walnut')
    for(const s of [-1,1]){
      const u=s*(r+.109)
      patch(u-.028,u+.028,sill,top,.147,edge,'wood')
      patch(u-.136,u+.136,top-.102,top+.012,.166,brass,'metal')
    }
    const strips=wide?24:12
    for(let j=0;j<strips;j++){
      const a=j*PI/strips,c=a+PI/strips
      ring(a,c,.001,r+.163,.131,walnut,'wood')
      ring(a,c,r+.072,r+.121,.142,edge,'wood')
      ring(a+.007,c-.007,r*.719,r*.981,.153,jewel[(seed+j)%8],'glow')
      ring(a+.009,c-.009,r*.404,r*.703,.155,j%2?'#f4b665':'#80b6cc','glow')
      ring(a+.009,c-.009,r*.06,r*.378,.156,j%2?'#ffc76a':'#fff2b1','glow')
    }
    for(let i=0;i<n;i++){
      const a=-r+i*2*r/n,c=a+2*r/n,u=(a+c)/2,w=(c-a)*.447
      patch(a+.042,c-.042,sill+.061,top-.033,.155,lead)
      for(let j=0;j<5;j++){
        const t=sill+(j+.5)*rise/5,f=rise*.092
        patch(u-w,u+w,t-f,t+f,.165,jewel[(i+seed+Math.abs(j-2)*3)%8],'glow')
        if(wide||j===2)quad(p(u,t-f*.85,.176),p(u+w*.81,t,.176),p(u,t+f*.85,.176),p(u-w*.81,t,.176),
         j%2?'#ffda82':j===2?'#8ccfc4':'#bc617e','glow')
      }
    }
    if(side===0)rail(z,sill-.056,.18,r*2+.519,.124,.355,edge)
    else rail(side*11.82,sill-.056,z,.356,.124,r*2+.52,edge)
  }
  window(0,-.48,3.04,3.62,1.94,6,3)
  for(const x of [-7.57,6.66])window(0,x,.82,3.55,1.725,2,3)
  window(1,17.35,3.03,3.62,1.94,6,1)
  for(const z of [9.74,24.16])window(1,z,.858,3.54,1.725,2,4)
  for(let j=0;j<9;j++)window(-1,5.36+2.102*j,.566,3.65,1.502,2,j)
  // Pitched timber vault. A low beam over each outer aisle receives the
  // diagonal hammer braces and narrow brass straps.
  for(const s of [-1,1]){
    quad([s*12,9.03,.01],[s*12,9.03,25.79],[0,14.52,25.79],[0,14.52,.01],'#b98558','wood')
    for(let j=1;j<10;j++)rail(s*j*1.2,14.46-j*.549,12.9,.102,.117,25.75,walnut)
    rail(s*11.732,8.91,12.89,.486,.30,25.75,walnut)
    for(const z of [1.07,6.35,12.716,23.313,25.14]){
      rail(s*11.744,4.993,z,.46,7.91,.428,walnut)
      block(s*11.75,z,.516,.438)
      for(const y of [1.36,8.61,8.99])rail(s*11.699,y,z,.57,.205,.577,edge)
      rod(s*11.811,8.841,z,s*.018,14.28,z,.237,walnut,'walnut',8)
      rod(s*11.61,6.816,z,s*7.21,10.944,z,.166,walnut,'wood',8)
      rod(s*11.52,8.572,z,s*8.171,8.572,z,.173,walnut,'wood',8)
      rod(s*8.31,8.572,z,s*8.31,10.455,z,.128,edge,'wood',8)
      rod(s*11.13,9.158,z,s*10.912,9.264,z,.248,brass,'metal',8)
    }
  }
  rail(0,14.248,12.9,.476,.57,25.69,walnut)
  // Rich central runner, inset borders and a clear central crossing.
  box(0,.014,10.51,3.09,.024,20.99,wine,'carpet')
  box(0,.008,2.18,22.32,.014,2.31,velvet,'carpet')
  for(const s of [-1,1]){
    for(const u of [1.372,1.484])box(s*u,.028,10.521,.026,.004,20.99,gold,'fabric')
    box(s*9.215,.011,12.379,2.216,.019,18.038,'#7d3540','carpet')
  }
  box(0,.027,18.06,22.3,.014,3.75,wine,'carpet')
  // A center aisle plus a transverse aisle in the middle of the pew banks.
  for(const s of [-1,1])for(let j=0;j<12;j++){
    const x=4.632*s,z=4.13+j*.929+(j>=6?1.484:0),L=6.18
    const c=j%3===0?'#95552e':'#8c4b2c'
    rail(x,.427,z,L,.078,.492,c)
    box(x,.485,z+.018,L-.14,.064,.416,velvet,'fabric')
    rail(x,.713,z-.233,L,.512,.072,c)
    rail(x,.962,z-.231,L+.032,.061,.115,edge)
    rail(x,.556,z-.341,L-.43,.053,.133,walnut)
    for(const a of [-1,1]){
      const v=x+a*(L/2-.05)
      rail(v,.448,z,.127,.89,.576,oak)
      rail(v,.88,z,.162,.069,.639,edge)
      rail(v,.927,z-.211,.168,.177,.216,oak)
      rail(v,.314,z+.27,.139,.467,.087,walnut)
      box(x+a*1.33,.699,z-.303,.248,.241,.046,j%2?teal:velvet,'fabric')
      box(x+a*1.33,.818,z-.301,.231,.016,.041,paper)
      box(x+a*1.33,.717,z-.332,.091,.012,.011,gold)
    }
    block(x,z-.038,L+.057,.697)
  }
  // The cross aisle holds a small lectern with open, ruled pages.
  rail(-1.89,.077,9.932,.75,.12,.614,walnut)
  rail(-1.89,.55,9.932,.232,.89,.237)
  rail(-1.89,1.026,9.932,.881,.087,.641,walnut)
  rail(-1.89,1.071,9.932,.83,.014,.58,edge)
  box(-1.89,1.096,9.932,.642,.035,.423,teal,'fabric')
  for(const side of [-1,1]){
    const u=-1.89+side*.152
    box(u,1.131,9.932,.296,.047,.398,paper)
    for(let j=0;j<4;j++)for(let k=0;k<5;k++){
      box(u,1.155,9.808+j*.081+k*.007,.234,.001,.002,lead)
    }
  }
  box(-1.881,1.163,9.876,.016,.003,.42,wine,'fabric')
  block(-1.89,9.932,.89,.644)
  // Warm pendant lights over the two banks. Tapered milk glass, brass
  // end caps and suspension rods at the eaves.
  for(const x of [-4.98,4.98])for(const z of [4.418,10.061,15.689]){
    rod(x,5.659,z,x,12.23,z,.029,brass,'metal',7)
    cyl(x,5.413,z,.287,.699,'#ffe2a0','glow',.384,8)
    cyl(x,5.879,z,.428,.232,brass,'metal',.111,8)
    cyl(x,5.031,z,.125,.202,brass,'metal',.33,8)
    cyl(x,4.901,z,.059,.087,gold,'metal',.101,8)
    for(let i=0;i<8;i++){
      const u=cos(i*PI/4),v=sin(i*PI/4)
      rod(x+.293*u,5.057,z+.293*v,x+.387*u,5.765,z+.387*v,.017,brass,'metal',5)
    }
    light(x,4.97,z,'#ffda9a',9.4,1.9)
  }
  // Church chancel and stepped choir stalls. The front steps are solid.
  for(let i=0;i<4;i++){
    const z=19.92+i*.343,h=.163*(i+1),w=15.62-i*.314
    rail(0,h/2,(z+25.771)/2,w,h,25.771-z,walnut)
    box(0,h+.012,(z+25.77)/2,w-.084,.024,25.77-z,wine,'carpet')
    rail(0,h-.016,z,w,.061,.048,edge)
  }
  block(0,22.85,15.66,5.89)
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const y=1.006+.255*j,z=22.97+j*.793
      rail(4.782*s,y,z,3.75,.17,.456)
      rail(4.782*s,y+.258,z+.193,3.75,.568,.066)
      rail(4.782*s,y+.545,z+.193,3.83,.06,.101,edge)
      for(const d of [-1,1])rail(4.782*s+d*1.78,y-.146,z,.113,y-.52,.383,walnut)
    }
    rail(4.648*s,1.06,21.977,4.52,.863,.159)
    rail(4.648*s,1.502,21.977,4.63,.1,.205,edge)
    for(let j=-4;j<=4;j++)rail(4.648*s+j*.469,1.044,21.88,.056,.731,.057,walnut)
    // Curved profile of a rank of flue pipes. These pipes are an artistic
    // interpretation, separate from the 18 Deagan bells up in the tower.
    const x=5.168*s
    rail(x,2.868,25.309,5.361,4.477,.886,walnut)
    rail(x,2.336,24.496,5.439,.264,1.243,edge)
    rail(x,2.562,24.524,5.521,.184,1.316,walnut)
    for(let k=-7;k<=7;k++){
      const u=x+s*k*.324,h=2.473+1.967*((k/7)**2)+.21*cos(1.801*k),r=.131+abs(k)*.0031
      cyl(u,2.65+h*.5,24.327,r,h,steel,'metal',r,10)
      cyl(u,2.797,24.327,r+.006,.049,gold,'metal',r+.006,10)
      cyl(u,2.642+h,24.327,r+.006,.083,'#d7b979','metal',r+.006,10)
      box(u,3.231,24.318-r,.116,.142,.023,lead)
      box(u,3.313,24.314-r,.131,.026,.025,'#f7daa0','metal')
    }
    for(const a of [-1,1]){
      rail(x+a*2.583,4.116,24.561,.26,6.894,.562)
      rail(x+a*2.583,7.424,24.56,.398,.27,.728,edge)
    }
  }
  // Wooden reredos, arch and gilt cross.
  rail(0,3.823,25.395,5.18,6.36,.677,oak)
  box(0,3.895,25.035,4.51,6.22,.11,teal,'fabric')
  const arc=(r,t)=>[r*cos(t),7.005+r*sin(t),24.916]
  for(let i=0;i<22;i++){
    const a=i*PI/22,c=(i+1)*PI/22
    quad(arc(.001,a),arc(2.16,a),arc(2.16,c),arc(.001,c),teal,'fabric')
    quad(arc(2.16,a),arc(2.383,a),arc(2.383,c),arc(2.16,c),edge,'wood')
    quad(arc(2.383,a),arc(2.624,a),arc(2.624,c),arc(2.383,c),walnut,'walnut')
  }
  for(const s of [-1,1]){
    rail(2.391*s,3.858,24.979,.473,6.307,.307,walnut)
    rail(2.198*s,4.098,24.793,.096,5.834,.132,edge)
    rail(2.401*s,6.977,24.881,.68,.191,.462,edge)
  }
  for(const [w,h,y] of [[.327,4.777,5.135],[2.774,.35,6.061]]){
    box(0,y,24.638,w+.122,h+.118,.199,wenge,'walnut')
    box(0,y,24.507,w,h,.103,gold,'metal')
    box(0,y,24.448,w-.096,h-.088,.026,'#ffe2a1','glow')
  }
  // Altar, paraments and tapers.
  rail(0,1.561,21.701,3.126,.168,1.081,oak)
  for(const x of [-1.336,1.336])rail(x,1.063,21.701,.252,.824,.801)
  box(0,1.669,21.68,3.162,.047,1.093,paper,'fabric')
  box(0,1.326,21.117,1.068,.727,.04,teal,'fabric')
  box(0,1.024,21.088,1.068,.037,.038,gold)
  box(0,1.388,21.086,.043,.392,.036,gold)
  box(0,1.46,21.08,.211,.042,.036,gold)
  for(const x of [-1.25,1.25]){
    cyl(x,1.74,21.643,.142,.081,brass,'metal',.056,8)
    cyl(x,1.876,21.643,.036,.25,gold,'metal',.043,8)
    cyl(x,2.004,21.643,.073,.058,gold,'metal',.081,8)
    cyl(x,2.216,21.643,.033,.368,paper,'plain',.033,8)
    cyl(x,2.449,21.643,.023,.094,'#ffeab0','glow',.001,7)
  }
  // Organ console, two manuals and wooden pedal board.
  const X=-9.419,Z=20.54
  rail(X,.651,Z,2.449,1.301,.821,walnut)
  rail(X,1.316,Z,2.558,.081,.929,edge)
  for(let i=0;i<2;i++){
    const y=.759+i*.123,z=Z-.618+i*.127
    rail(X,y-.071,z,2.276,.121,.296,wenge)
    for(let j=0;j<36;j++){
      const x=X+(j-17.5)*.047
      box(x,y,z,.044,.032,.181,paper)
      if(j<35&&![2,6].includes(j%7))box(x+.023,y+.026,z+.04,.024,.035,.106,lead)
    }
    for(const s of [-1,1]){
      rail(X+s*1.051,y+.026,z,.263,.07,.262,oak)
      for(const u of [-1,0,1])box(X+s*1.051+u*.069,y+.091,z,.046,.087,.052,paper)
    }
  }
  for(let i=-8;i<=8;i++)rail(X+i*.079,.076,Z-.632,.062,.092,.481,edge)
  rail(X,.511,Z-1.219,1.311,.098,.431)
  for(const q of [-1,1])rail(X+q*.545,.229,Z-1.219,.077,.471,.317)
  block(X,Z-.333,2.547,1.514)
  block(X,Z-1.226,1.344,.453)
  sign(X,1.14,Z-.424,1.054,.148,'W E S L E Y',bright,walnut,0,'serif')
  // Bell choir table. Handbells are portable and distinct from the chime.
  rail(9.48,.787,20.858,3.22,.131,.924)
  box(9.48,.871,20.858,3.23,.082,.944,teal,'fabric')
  for(const s of [-1,1])rail(9.48+s*1.414,.381,20.858,.122,.755,.671)
  for(let j=0;j<9;j++){
    const x=8.08+j*.349,r=.134-j*.007,h=r*1.356
    cyl(x,.912+h*.5,20.721,r,h,brass,'metal',r*.359,9)
    cyl(x,.922,20.721,r*1.074,.023,gold,'metal',r*1.074,9)
    cyl(x,.982+h,20.721,.024,.147,lead,'plain',.026,7)
  }
  block(9.48,20.858,3.23,.945)
  // Local history panel next to the tower lobby.
  rail(4.228,1.778,.161,2.104,.898,.083,walnut)
  sign(4.228,1.778,.211,1.996,.782,'WESLEY   ·   CANTON\n1824   /   1895   /   1975',bright,teal,PI,'serif')
  light(0,5.9,22.38,'#fff2cb',9,3)
  light(0,2.92,19.641,'#ffd896',7.358,1.64)
  light(9.713,4.362,17.374,'#95baff',8.234,2.594)
  light(-9.154,3.873,19.208,'#f0baae',7.12,1.582)
  light(-9.428,3.767,9.914,'#96cced',7.312,1.227)
  light(0,4.61,1.899,'#e4caff',9.123,2.682)
  light(9.614,3.814,3.112,'#ffe6c3',6.23,1.932)
  light(0,9.26,12.67,'#ffdda7',13.4,2.271)
  spot(4.228,.24,'Read the dates','Three dates on Chestnut','Wesley traces its beginnings to 1824, a year before Canton was founded. The congregation built this church in 1895 and completed its education and fellowship building in 1975.','pages',2.41)
  spot(-1.89,9.932,'Read the hymnal','Music at 120 North Avenue A','Wesley describes the traditional service here as a gathering with hymns and vocal and bell choirs. The separate ministry building stands farther south on Avenue A.','pages',1.712)
  spot(-9.419,19.876,'Play the organ','From the keys to the tower','A 1929 installation connected the organ keyboard to eighteen Deagan tubular bells in Wesley’s tower. The game synthesizes the tone you hear.','organ',2.667)
  spot(9.42,20.37,'Ring a handbell','The bell choir','These handbells represent the bell choir that plays here. The tower chime uses a separate set of long tubes above the corner entrance.','bell',2.117)
  spot(0,20.08,'Read the history','A new home in 1895','Membership reached about 700 by the time the congregation built at this corner. The land and church together cost $35,500.','chime',2.388)
 }
}
