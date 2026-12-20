// Chestnut, Main and the Harvester. X east, Z north, Y above the local height datum.
// The street pictures occupy existing slots in the shared downtown atlas.
// They are original interpretations of the historic Canton viewpoints.
const B=BABYLON, W=0xffffff, limestone=0xf7efdd, metal=0x293136, green=0x27544d;
function paint(scene,low){
 const n=Math.min(low?1024:2048,scene.getEngine().getCaps().maxTextureSize||2048),atlas=new B.DynamicTexture('Chestnut • split face, sash and fascia',n,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE), c=atlas.getContext();
 c.scale(n/2048,n/2048);
 let seed=41983;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function grad(x,y,w,h,...colors){const f=c.createLinearGradient(x,y,x,y+h);colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));fill(x,y,w,h,f)}
 function tile(x,y,w,h,draw){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore();
   return [x,y,w,h]
 }
 function text(s,x,y,w,size,color,font='Arial'){
   c.font='bold '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y,w)
 }
 fill(0,0,2048,2048,'white');
 const t={flat:[2010,2000,30,30]};
 function polygon(color,...xy){
   c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1])
   for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
   c.closePath();c.fill()
 }
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
 function stone(x,y,brick=false){
   return tile(x,y,brick?768:1024,brick?768:1024,()=>{
     if(brick)c.scale(.75,.75)
     const rows=brick?44:24,h=1024/rows,w=brick?64:1024/12;
     fill(0,0,1024,1024,brick?'#ebe3d4':'#baa894');
     for(let i=0;i<rows;i++)for(let j=-1;j<1024/w;j++){
       let x=(j+i%2*.5)*w,y=i*h,b=brick?2:1;
       let tone=brick?['#e3b778','#dfad68','#e7b778','#e8ba7a','#daad69','#ecc182']:['#fff0e0','#f5eada','#f8edde','#f3e9dc'];
       fill(x,y,w-b,h-b,tone[(rnd()*tone.length)|0]);
       if(!brick){
         fill(x,y,w,2.4,'#77553c77')
         fill(x,y,2.4,h,'#89603e63')
         fill(x+w-3,y,2,h,'#fff6d4ac')
         fill(x,y+3,w,1.7,'#fff8eb97')
       }
       fill(x,y,w-b,1.7,'#ffffff60');fill(x,y+h-b-1,w-b,1.5,'#48241034');
     }
     // One deterministic grain layer for all split-face concrete colours.
     for(let i=0;i<(brick?16000:65500);i++){
       const x=rnd()*1024,y=rnd()*1024,k=(brick?2:5)*rnd()+1;
       fill(x,y,k,k*.65,rnd()<.36?'#3b261c36':'#fffdf393');
       if(!brick)fill(x+1,y+k*.6,k*.8,k*.37,'#36190421');
     }
   })
 }
 t.brick=stone(0,0,true);t.block=stone(1024,0);
 // North Main's masonry opening. Keep the closed collision edge, with
 // converging seams on the soffit and a sunlit court seen behind the vault.
 t.vault=tile(0+768,0,256,362,()=>{
   grad(0,0,256,362,'#181817','#574e43','#7e7462')
   polygon('#38332b',0,86,256,86,154,166,102,166)
   polygon('#a59c8e',0,362,104,218,152,218,256,362)
   for(let i=0;i<6;i++){
     const s=.78**i,y=170-70*s
     fill(128-51*s,y,102*s,3*s,'#171b19')
     fill(128-22*s,y+3*s,44*s,8*s,'#ffe9bc')
     fill(128-22*s,y+4*s,44*s,3*s,'#fffcef')
     const a=206+143*s,w=(a-180)*.78
     fill(128-w,a,w*2,1.4,'#49443c')
     for(let j of [-1,1])fill(128+j*(104*s+8),150-75*s,2,66+124*s,'#15150f8f')
   }
   grad(100,165,56,55,'#c1dce6','#fffcd5','#ddd2a4')
   fill(100,191,56,20,'#b97c60');fill(100,187,56,5,'#3e6256')
   for(let a of [104,126,146])fill(a,195,8,15,'#304655')
   fill(131,195,3,22,'#553b20')
   for(let j=0;j<45;j++)dot(132+27*rnd()-13,175+23*rnd(),4+rnd()*4,j%2?'#626632':'#9daa54')
   for(let x of [98,155])fill(x,162,3,60,'#282f23')
   for(let i=0;i<1800;i++)fill(256*rnd(),362*rnd(),1.6,2.1,i%2?'#10100f15':'#ffefd914')
 })
 t.court=tile(768,363,256,274,()=>{
   grad(0,0,256,274,'#426458','#284a3a','#1a3028')
   fill(6,7,244,4,'#caa876');fill(6,263,244,4,'#caa876')
   text('FULTON',127,37,220,43,'#f8e7ba','serif')
   text('S Q U A R E',127,72,224,29,'#fff9cc','serif')
   fill(16,97,224,2,'#caa876')
   for(const [i,name] of ['Goodwill','Bard Optical','H&R Block','Taco Bell'].entries()){
     fill(14,107+i*38,229,32,'#fff6d5')
     text(name,128,126+i*38,194,24,'#234145','sans-serif')
   }
 })
 t.sticker=tile(768,639,256,127,()=>{
   fill(0,0,256,127,'#f4f2df')
   fill(5,5,246,48,'#215592')
   text('goodwill',128,29,218,44,'#fafdf6','sans-serif')
   text('C A N T O N',127,76,219,26,'#162b45','sans-serif')
   text('S T O R E   •   1 0 9',127,104,206,17,'#263349','sans-serif')
 })
 t.crown=tile(912,1916,588,127,()=>{
   grad(0,0,588,127,'#243e38','#284c40','#132923')
   for(let y of [7,118])fill(10,y,568,2,'#c4a573')
   text('F U L T O N   S Q U A R E',296,47,525,53,'#080e0d','serif')
   text('F U L T O N   S Q U A R E',294,44,525,53,'#ffeac1','serif')
   text('D O W N T O W N   C A N T O N',294,91,385,24,'#e6dabd','serif')
 })

 for(let i=0;i<6;i++) t[i]=tile(i*200,1024,200,352,()=>{
   fill(0,0,200,352,'#665d50');fill(5,5,190,342,'#f7f2e5');
   grad(13,13,174,326,'#122a34','#7fa5b9','#697b85','#303b40','#1f2c32');
   const q=[44,146,229,173,299,69][i];
   grad(14,13,172,q,'#687783','#ccc6b5');for(let y=15;y<q+10;y+=6)fill(13,y,175,2,'#2c405445');
   for(let j=0;j<9;j++)fill(j*20+13,178+rnd()*74,20,170,'#0f201b53');
   grad(14,13,172,49,'#17121197','#131e2b00');
   c.save();c.transform(1,0,-.26,1,0,0);fill(120,11,34,327,'#ffffff10');fill(155,11,4,327,'#ffffff23');c.restore();
   for(let j=1;j<3;j++)fill(12+j*58,11,3,i===5?327:164,'#e7e2d9');
   for(let j=1;j<(i===5?8:4);j++)fill(12,11+j*41,175,3,'#ecece3');
   fill(10,170,180,12,'#f1eee4');fill(10,182,180,3,'#31251f');
 });
 t.grille=tile(1200,1024,300,118,()=>{
   fill(0,0,300,118,'#ada79b');for(let i=9;i<115;i+=7){fill(7,i,286,4,'#353a3a');fill(7,i,286,1,'#161b1d')}
   for(let j=0;j<3;j++)fill(75+j*75,7,3,106,'#747772')
 });
 t.glass=tile(1500,1024,548,512,()=>{
   grad(0,0,548,512,'#172129','#37434b','#221f1e','#363e36','#717269');
   for(let j=0;j<3;j++)fill(j*173+12,54,96,3,'#eae4ca6b');
   for(let i=0;i<42;i++){
     let h=rnd()*65,x=13*i,y=213-h;
     fill(x,y,14,141+h,['#5a4746','#344655','#727267','#343339','#7c543d'][i%5]);fill(x+3,y,2,100,'#ffffff19');
   }
   for(let i=0;i<20;i++)fill(rnd()*548,374+rnd()*27,62,5,'#b9bec026');
   fill(0,355,548,6,'#1f1e1e');fill(0,0,548,512,'#18415922');
   c.save();c.transform(1,0,-.45,1,0,0);fill(286,0,76,512,'#c7e6fd15');fill(376,0,8,512,'#dbf5ff20');c.restore();
 });
 t.entry=tile(0,1376,512,672,()=>{
   fill(0,0,512,672,'#c2b29e');fill(7,7,498,658,'#f9f5e9');
   for(let k=0;k<2;k++){
     let l=28+k*240;
     grad(l,29,216,96,'#30271e','#6e6254');grad(l,166,216,452,'#35251b','#48382f','#282528');
     for(let u=1;u<3;u++){
       fill(l+72*u-3,29,6,96,'#e5dbcb');fill(l+72*u-3,166,6,452,'#ded6c6')
     }
     for(let j=1;j<7;j++)fill(l,166+j*64,216,6,'#f1ebdd');
     fill(8+246*k,145,6,512,'#554e44')
   }
 });
 t.slat=tile(512,1376,400,400,()=>{
   grad(0,0,400,400,'#2c2c29','#524d45','#3d3934');
   for(let x=0;x<400;x+=8){fill(x,5,3,400,'#160f0f');fill(x+3,5,2,400,'#7c786d')}
 });
 function logo(x,y,w,h,name,bg,fg,size){return tile(x,y,w,h,()=>{
   fill(0,0,w,h,bg);text(name,w*.5+2,h*.52+4,w*.94,size,'#17171b');text(name,w*.5,h*.52,w*.94,size,fg)
 })}
 // The tenant's name is typeset here rather than using a photograph.
 t.good=tile(912,1376,588,142,()=>{
   grad(0,0,588,142,'#384846','#252e31','#141c1e')
   fill(4,10,580,3,'#63746c')
   for(let i=0;i<1400;i++)fill(rnd()*588,rnd()*142,1.9,.8,'#eee9e019')
   for(let i=0;i<3;i++)text('Goodwill',297-i*1.6,78-i*2.6,530,121,['#090b0e','#767d81','#fffdf2'][i],'sans-serif')
   for(let x of [12,576])for(let y of [15,125])dot(x,y,2.7,'#adb7ad')
 })
 // Interpretive civic sign. The oblique aerial resolves a blue rectangle,
 // not the exact lettering or art. Keep the four period murals separate.
 t.town=tile(514,1780,394,262,()=>{
   grad(0,0,394,262,'#234c73','#4383aa','#c5d9d0','#f7e3b7')
   for(let i=0;i<3;i++){
     const x=17+i*103,y=89+i*24
     for(let j=0;j<9;j++)fill(x+13*j,y+Math.cos(j)*5,30,4,'#fff9dd22')
   }
   text('CANTON',198,66,350,78,'#173654','serif')
   text('CANTON',195,61,350,78,'#fff9e4','serif')
   text('I L L I N O I S',196,108,225,25,'#fffbd7','sans-serif')
   fill(39,107,49,2,'#f0d1a6');fill(306,107,49,2,'#f0d1a6')
   for(let i=0;i<14;i++){
     let x=i*29,h=29+(i*23%55)
     fill(x,233-h,27,h,['#774f3d','#955736','#614539','#e1bd89'][i%4])
     fill(x-1,231-h,30,4,'#dfb27a')
     for(let j=0;j<3;j++)fill(x+j*8+4,243-h,4,9,'#162938')
     fill(x+4,215,18,18,'#283841')
   }
   fill(0,231,394,31,'#17334a');text('E S T.   1 8 2 5',197,246,214,18,'#fae4ad')
 })
 t.sod=tile(1820,1850,224,143,()=>{
   fill(0,0,224,143,'#6b823e')
   for(let i=0;i<7500;i++){
     let x=rnd()*224,y=rnd()*143
     fill(x,y,1+rnd()*4,1+rnd()*4,i%2?'#30422247':'#c9c87046')
   }
 })
 t.swan=tile(1818,1537,224,310,()=>{
   fill(0,0,224,310,'#58534f')
   fill(6,6,212,298,'#e1d5bf')
   fill(10,10,204,290,'#a9a49b')
   for(let j=0;j<2100;j++)fill(rnd()*224,rnd()*310,1+rnd()*3,2,j%3?'#f6e6c751':'#201b1a6e')
   for(const [word,y,size] of [['ISAAC SWAN',60,27],['SOLDIER AND PIONEER',108,17],['FOUNDER OF CANTON',136,17],['1825',172,29],['CANTON',226,18],['1925',254,24]]){
     text(word,113,y+1,193,size,'#efeadb','serif')
     text(word,112,y,193,size,'#2c2927','serif')
   }
 })
 // A single elevation-wide shop display, visible between the divisions.
 // Foreground reflections of Jones Park overlay the racks and fluorescent strips.
 t.panes=tile(0,768,1024,256,()=>{
   grad(0,0,1024,256,'#2b302c','#514f45','#625646','#282925','#262628')
   for(let i=0;i<8;i++){
     let x=i*141-20
     for(let k=0;k<5;k++){
       const q=.72**k,a=69+(x-69)*(.84+q*.16),h=8.2*q,y=77-57*q
       fill(a,y,82*q,h,'#c6cbaf81');fill(a+2,y+1,81*q,h*.6,'#f9f8ddc6')
     }
   }
   for(let i=0;i<9;i++){
     const x=-18+i*122,y=96+12*Math.sin(i*5)
     fill(x,y-5,111,4,'#23282c')
     fill(x,y-5,111,1,'#dbcda9')
     for(const p of [x,x+108])fill(p,y-4,3,114,'#161911')
     for(let k=0;k<17;k++){
       let a=x+1+k*6.2,h=43+45*rnd()
       fill(a+3,y-6,1,14,'#c3b18c')
       polygon(['#774b3b','#222625','#424d68','#8c5d51','#907866','#696245','#848886'][Math.floor(rnd()*7)],a+3,y,a+10,y+6,a+11,y+h,a-2,y+h-1,a-1,y+9)
       fill(a+2,y+12,1,h-16,'#1215144c')
     }
     fill(x,211,111,3,'#b9ac915c')
     for(let y=206;y<239;y+=13)fill(x+2,y,103,1,'#9995804b')
   }
   grad(0,0,1024,256,'#122736bb','#6184aa7f','#a2bbca30','#1f414757','#4248355f')
   for(let i=0;i<33;i++){
     let x=i*34,h=21+rnd()*31
     fill(x,152-h,35,h,i%3?'#272e3096':'#502e238b')
     fill(x-1,150-h,37,2,'#ffdda570')
     for(let j=0;j<3;j++)fill(x+4+j*9,158-h,5,9,'#ebd9bd41')
   }
   for(let x of [46,137,180,392,475,715,829,886,931]){
     let y=rnd()*32+58
     fill(x,64,4,124,'#171e16aa')
     for(let j=0;j<107;j++)dot(x+rnd()*97-49,y+62*rnd()-34,3+11*rnd(),j%3?'#22312b66':'#47592d52')
   }
   // Cupola, dark eaves and underslung band appear reflected near the center.
   const cx=621
   polygon('#1b2825ad',cx-88,116,cx-21,91,cx-7,75,cx+7,75,cx+21,91,cx+88,116,cx+66,120,cx-70,120)
   fill(cx-7,70,14,10,'#384442cd')
   polygon('#162728bc',cx-13,70,cx,57,cx+13,70)
   for(let x of [-67,-39,36,65])fill(cx+x,114,4,44,'#182924a9')
   fill(cx-73,157,144,6,'#14251db3')
   for(let x=10;x<1090;x+=133){fill(x,186,104,1,'#b7d1ce47');fill(x+21,205,74,2,'#bdcbb633')}
   grad(0,0,1024,93,'#0d1218b2','#070f1010')
   c.transform(1,0,-.34,1,0,0)
   for(let x=26;x<1120;x+=127){fill(x,0,28,260,'#c9ecff10');fill(x+32,0,3,260,'#d7e8fa21')}
 })
 t.sites=tile(1201,1144,295,229,()=>{
   grad(0,0,295,229,'#22423e','#354f48','#1a3931')
   text('FULTON',149,45,264,49,'#f7eabd','serif')
   text('S Q U A R E',148,84,247,32,'#f7eabd','serif')
   fill(12,109,272,3,'#cbbc8d')
   for(let i=0;i<4;i++)text(['Goodwill','Bard Optical','H&R Block','Taco Bell'][i],148,131+i*25,236,20,'#faf4de','sans-serif')
 })
 t.taco=logo(912,1518,588,132,'TACO BELL','#4d4650','#ffffff',102);
 t.tax=logo(912,1650,588,132,'H&R BLOCK','#27544d','#ffffff',92);
 t.eye=logo(912,1782,588,132,'BARD OPTICAL','#27544d','#ffefdc',80);
 t.door=tile(1500,1536,316,500,()=>{
   fill(0,0,316,500,'#242323');grad(12,16,292,480,'#383534','#4b4642','#363433');
   fill(105,63,106,48,'#cecab9');fill(116,70,85,7,'#252325');fill(128,87,61,5,'#79726c');
   for(let y of [39,230,437])fill(9,y,8,27,'#9d9890');
   fill(268,230,15,42,'#9c968c');fill(238,255,41,7,'#e1dace')
 });
 atlas.update(true);atlas.anisotropicFilteringLevel=low?2:4;
 const mat=new B.StandardMaterial('Fulton and Harvester • mineral finishes',scene);
 mat.diffuseTexture=atlas;mat.specularColor=new B.Color3(.038,.036,.03);mat.ambientColor=new B.Color3(.2,.2,.2);mat.maxSimultaneousLights=2;
 return {t,mat};
}

// These little street pictures use their own perspective, architectural
// details and figures. The historic viewpoints come from the local record.
function postcards(atlas,slots){
 if(!atlas?.getContext||slots.length!==4)return
 const c=atlas.getContext(),scale=c.canvas.width/2048
 const titles=['SOUTH ON MAIN','EAST ON CHESTNUT','NORTHEAST ON ELM','WEST ON CHESTNUT']
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function disc(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
 function poly(col,...xy){
   c.fillStyle=col;c.beginPath();c.moveTo(xy[0],xy[1])
   for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1])
   c.closePath();c.fill()
 }
 const dark='#34282b',brass='#dcb56a',ivory='#ffedc3',ink='#3b3937'
 const clay=['#954834','#c99061','#803932','#d6a456','#9a5750','#a5714a','#af6952']
 let seed=1830
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const [k,slot] of slots.entries()){
   const [X,Y,w,h]=slot
   c.save();c.setTransform(w*scale/400,0,0,h*scale/300,X*scale,Y*scale)
   c.beginPath();c.rect(0,0,400,300);c.clip()
   const sky=c.createLinearGradient(0,0,0,300)
   sky.addColorStop(0,['#6c96bb','#548ca7','#7294b3','#7ba2ba'][k]);sky.addColorStop(.61,'#fae5bf')
   sky.addColorStop(.625,'#b89972');sky.addColorStop(.93,'#daaf77');sky.addColorStop(1,'#896741')
   rect(0,0,400,300,sky)
   for(let n=0;n<6;n++){
     let x=rnd()*400,y=rnd()*79+44
     for(let j=0;j<8;j++)disc(x+rnd()*81,y+rnd()*10,5+14*rnd(),'#fff5d22d')
   }
   const v=[276,124,98,159][k],fh=179
   for(const s of [-1,1]){
     const line=col=>poly(col,v,fh,v+s*158,300,v+s*321,300,v+s*19,fh)
     line('#997656')
     for(let j=0;j<2;j++)poly('#6d4e3966',v,fh,v+s*(149+j*34),300,v+s*(153+j*34),300)
     poly('#e0cba6',v,fh,v+s*317,300,v+s*451,300)
     for(let j=0;j<7;j++){
       const d=15*1.58**j,a=v+s*d,b=v+s*d*1.58
       const h=.39+.06*((k+j+(s>0?2:3))%5)
       const strip=(r,q,col,x=a,X=b)=>{
         poly(col,x,fh+Math.abs(x-v)*r,X,fh+Math.abs(X-v)*r,X,fh+Math.abs(X-v)*q,x,fh+Math.abs(x-v)*q)
       }
       strip(-h,.245,clay[(j+k+(s>0?3:0))%7]);strip(-h-.024,-h,ivory)
       strip(-h+.01,-h+.034,'#5a3a2b');strip(-.03,.21,'#343937')
       strip(.213,.245,brass)
       const repeat=3+((j+1)%3)
       for(let i=0;i<repeat;i++){
         const x=a+(b-a)*((i+.15)/repeat),X=a+(b-a)*((i+.72)/repeat)
         strip(-h+.084,-.168,'#2b3238',x,X)
         strip(-h+.063,-h+.09,ivory,x-.01*d,X+.01*d)
         strip(-.176,-.16,'#ebc686',x,X)
         strip(-.02,.228,'#dcb988',x,x+s*d*.018)
       }
       strip(-.108,-.078,'#f0d4a1')
       strip(-.07,-.027,j%2?'#595336':'#993838')
       for(let m=0;m<6;m++){
         let x=a+(b-a)*m/6;strip(-.068,-.032,'#ffe2b6',x,x+(b-a)/13)
       }
     }
   }
   if(k===0||k===1){
     // Tree canopy and bandstand on the park edge.
     c.save();c.translate(k===0?363:49,163)
     for(let i=0;i<6;i++){
       const u=rnd()*130-65
       rect(u,-41,6,79,'#5d432b')
       for(let j=0;j<18;j++)disc(u-23+rnd()*48,-86+62*rnd(),11+15*rnd(),['#454a30','#677039','#818645','#5e6f47'][j%4])
     }
     rect(-50,27,100,12,'#845a34')
     for(let i=-2;i<3;i++)rect(i*21-2,-13,4,42,ivory)
     poly('#852c29',-57,-13,-20,-27,0,-49,20,-27,57,-13)
     rect(-53,-13,106,4,ivory);rect(-6,-57,12,16,ivory)
     poly('#683534',-10,-57,0,-72,10,-57);c.restore()
   }
   if(k===2){
     // Stepped brown cornice and round crest at the Elm Street corner.
     rect(228,79,172,147,'#9e4931')
     disc(300,73,31,'#69392a');disc(300,73,25,'#aa6a43')
     rect(224,72,176,16,'#6b3c2d');rect(224,68,176,5,brass)
     for(let j=0;j<8;j++){
       let x=236+j*21
       rect(x,107,12,38,ink);rect(x,144,13,4,ivory)
       poly(ivory,x-3,106,x+6,96,x+15,106)
       rect(x,180,18,44,'#283745');rect(x-3,179,3,48,brass)
     }
     rect(228,165,172,16,'#722431');rect(224,162,176,4,ivory)
     c.fillStyle=ivory;c.font='bold 14px serif';c.textAlign='center';c.fillText('1883',300,70)
   }
   if(k===3){
     // Corner turret, with a steep slate cap and radiating window heads.
     rect(284,81,116,144,'#b27948')
     for(let j=0;j<3;j++){
       const x=256+j*25
       rect(x,73,25,140,['#bc8356','#d29a5e','#9e643f'][j])
       for(let y of [91,132,179]){
         rect(x+5,y,14,30,ink);disc(x+12,y,7,ink)
         rect(x+3,y+30,18,4,ivory);rect(x+11,y,2,30,brass)
       }
     }
     poly('#37464a',244,74,279,40,292,14,306,40,341,74)
     poly('#65747a',279,74,292,14,306,74)
     rect(249,72,90,6,ivory);rect(291,4,3,15,dark)
   }
   // Period lamps, distant figures and an early automobile.
   for(let j=0;j<7;j++){
     let x=14+rnd()*374,y=193+Math.abs(x-v)*.25
     disc(x,y-21,4,dark);rect(x-6,y-23,12,2,dark)
     poly(j%2?dark:'#773d33',x-4,y-18,x+4,y-18,x+7,y+1,x-6,y+1)
   }
   const x=[201,141,93,189][k]
   for(const dx of [-22,22]){disc(x+dx,243,10,dark);disc(x+dx,243,6,brass);disc(x+dx,243,2,dark)}
   rect(x-32,224,66,14,dark);rect(x-21,205,38,20,dark);rect(x-17,208,29,14,'#81979a');rect(x-5,206,3,18,ink)
   rect(x-26,201,48,6,dark);rect(x-36,228,6,6,ivory)
   for(let i=0;i<1800;i++)rect(400*rnd(),300*rnd(),1+5*rnd(),1+rnd()*1.4,i%2?'#371d162e':'#fff7d538')
   rect(0,263,400,37,'#ecdbb8');rect(0,262,400,3,dark)
   c.fillStyle=dark;c.textAlign='center';c.font='bold 18px serif';c.fillText(titles[k]+'  ·  CANTON, ILL.',200,285,368)
   c.restore()
 }
}

export function makeNorthDetail(scene,terrain,low,surface,views){
 postcards(surface.diffuseTexture,views)
 const ground=terrain.ground,{t,mat}=paint(scene,low), groups=[];
 function group(name,range,caster=false,material=mat){
   let mesh={name,range,caster,material,p:[],v:[],uv:[],i:[]};groups.push(mesh);return mesh
 }
 const walls=group('Fulton Square • split stone and shutters',low?285:445,true),shop=group('Goodwill • arcade and doors',low?145:245),
   art=group('Snowman Studios wall • historical scenes',low?240:380,false,surface),lamps=group('Fulton Square • 16 goosenecks',low?120:188),
   inn=group('Harvester Inn • ashlar corners and blonde brick',low?345:504,true),near=group('Harvester Inn • limestone carving and lights',low?118:184);
 let target=walls,P;
 function axis(x,z,dx,dz,Y=0){P=(u,h,d=0)=>[x+dx*u+dz*d,h+Y,z+dz*u-dx*d]}
 function edge(x,z,X,Z){const len=Math.hypot(X-x,Z-z);axis(x,z,(X-x)/len,(Z-z)/len);return len}
 function q(a,b,c,d,col=W,tile=t.flat,ao=.94,to=1){
   const {p,v,uv,i}=target,j=p.length/3,[x,y,w,h]=tile,l=(x+3)/2048,r=(x+w-3)/2048,f=1-(y+h-3)/2048,g=1-(y+3)/2048;
   const R=(col>>16)/255,G=((col>>8)&255)/255,D=(col&255)/255;
   p.push(...a,...b,...c,...d);v.push(R*ao,G*ao,D*ao,1,R*ao,G*ao,D*ao,1,R*to,G*to,D*to,1,R*to,G*to,D*to,1);
   uv.push(l,f,r,f,r,g,l,g);i.push(j,j+1,j+2)
   if(c[0]!==d[0]||c[1]!==d[1]||c[2]!==d[2])i.push(j,j+2,j+3)
 }
 function face(a,b,y,h,z,col=W,tex=t.flat,ao=.95,to=1){q(P(a,y,z),P(b,y,z),P(b,h,z),P(a,h,z),col,tex,ao,to)}
 function block(a,b,y,h,z,d,col,both=false){
   face(a,b,y,h,d,col);
   q(P(a,y,z),P(a,y,d),P(a,h,d),P(a,h,z),col,t.flat,.73,.94);
   q(P(b,y,d),P(b,y,z),P(b,h,z),P(b,h,d),col,t.flat,.72,.93);
   q(P(a,h,d),P(b,h,d),P(b,h,z),P(a,h,z),col);
   if(!low||both)q(P(a,y,z),P(b,y,z),P(b,y,d),P(a,y,d),col,t.flat,.65,.66);
   if(both)face(b,a,y,h,z,col)
 }
 function post(x,y,z,r,H,col,R=r,N=low?5:8){
   const point=(i,h,a)=>P(x+Math.cos(i*6.283185/N)*a,h,z+Math.sin(i*6.283185/N)*a);
   for(let i=0;i<N;i++)q(point(i+1,y,r),point(i,y,r),point(i,y+H,R),point(i+1,y+H,R),col)
 }
 function masonry(L,b,h,depth,tint,tex,sx,sy){
   const nx=Math.ceil(L/sx-.2),ny=Math.ceil((h-b)/sy-.19);
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)
    face(i*L/nx,(i+1)*L/nx,b+(h-b)*j/ny,b+(h-b)*(j+1)/ny,depth,tint,tex,j?.998:.69,j===ny-1?.89:1)
 }
 function cladding(x,z,X,Z,y,h,tint){
   target=walls;const L=edge(x,z,X,Z);
   const hero=z<79&&X>x&&Math.abs(Z-z)<1
   if(!hero)masonry(L,y,h,.044,tint,t.block,5.10,4.91)
   else{
     // The two long elevations had a level seam spanning their entire
     // middles. Preserve true ~20cm courses while varying the block faces.
     const panels=Math.round(L/4.85)
     for(let k=0;k<panels;k++){
       const a=L*k/panels,b=L*(k+1)/panels
       const light=.98+.019*Math.sin(k*29)
       // Preserve the mortar spacing below the windows. Long streaks from
       // joints and low darker splash marks give the sill a grounded edge.
       face(a,b,y,h,.044,tint,t.block,.84,light)
       for(let j=0;j<6;j+=(low?3:2)){
         const u=a+(b-a)*(.092+j*.157),v=.054+.067*Math.abs(Math.sin(19*k+23*j)),g=.76+.17*Math.sin(2*k+j)
         const shade=tint===salmon?0xc88175:0xd6a669
         face(u,u+v,h-.15-.151*(1+Math.cos(j+k)),h-.145,.048,shade,t.flat,1,.88)
         face(u+.18,u+.22,g,g+.131,.047,shade,t.flat,.88,1)
       }
       face(a,b,h-.24,h-.145,.049,0x806045,t.flat,.98,.6)
       if(k&&k%2===0){
         face(a-.022,a+.022,y,h-.157,.055,0x75503d)
         face(a+.019,a+.044,y,h-.195,.054,0xf9d2ad)
       }
       for(let j=0;j<2;j++)face(a+.5*j*(b-a),a+.5*j*(b-a)+.045,h-.16,h+.045,.151,0x123a33)
     }
     block(-.035,L+.035,h-.051,h+.07,-.073,.157,0x43766a)
     face(.01,L-.01,.73,.946,.071,0x957862,t.flat,.56,.95)
   }
   block(-.04,L+.04,h-.156,h+.048,-.08,.14,green);
   return L
 }
 const salmon=0xe89a91,cream=0xefc17e,gold=0xe7ba60,storeH=6.159,hallH=6.189;
 // 5413. The west wall is visible along the pedestrian approach off Chestnut.
 cladding(17.87,118.6,17.79,75.84,-1.16,hallH,cream);
 cladding(17.79,75.84,94.86,75.84,-.08,hallH,cream);
 for(let j=0;j<2;j++){const x=2.1+.79*j;block(x-.32,x+.32,1.22,1.87,.045,.102,limestone);face(x-.28,x+.28,1.29,1.80,.114,W,t.grille)}
 // Four boards 12 x 16 feet in four sections, each under four green bell lights.
 function lamp(x,h){
   const dark=0x203c39;
   block(x-.077,x+.077,h-.08,h+.08,.06,.18,dark);
   const nodes=[[0,.15],[.013,.65],[.07,.73],[.225,.82],[.29,.90],[.29,.97],[.245,1.025],[.08,1.045]];
   for(let i=0;i<nodes.length-1;i++){
     const [y,z]=nodes[i],[Y,Z]=nodes[i+1];
     const p=(u,j)=>P(x+u,h+y+j,z),r=(u,j)=>P(x+u,h+Y+j,Z);
     q(p(-.017,-.015),p(-.017,.015),r(-.017,.015),r(-.017,-.015),dark);
     q(p(.017,.015),p(.017,-.015),r(.017,-.015),r(.017,.015),dark);
     q(p(-.017,.015),p(.017,.015),r(.017,.015),r(-.017,.015),dark);
     q(p(.017,-.015),p(-.017,-.015),r(-.017,-.015),r(.017,-.015),dark);
   }
   post(x,h-.045,1.045,.074,.15,dark,.036);post(x,h-.173,1.045,.194,.135,green,.081);
   post(x,h-.194,1.045,.208,.023,dark);post(x,h-.248,1.045,.042,.061,0xffedc8,.158);
 }
 for(let k=0;k<4;k++){
   const x=29.72+k*13.30,y=1.69,half=2.4384;
   target=walls;block(x-half-.054,x+half+.054,y-.052,y+3.71,.042,.144,0x533527);
   // Narrow green-edged cap and bronze returns cast a lip shadow.
   block(x-half-.077,x+half+.077,y+3.695,y+3.757,.081,.238,0x394941,true)
   face(x-half-.032,x+half+.032,y-.077,y-.028,.114,0x6c4c3b)
   target=art;face(x-half,x+half,y,y+3.6576,.153,W,views[k]);
   target=lamps;
   for(let j=-1;j<=1;j++){const a=x+j*1.2192;face(a-.006,a+.006,y,y+3.6576,.168,0x624b3a)}
   for(let j=0;j<4;j++)lamp(x+(j-1.5)*1.2192,5.806)
 }
 // 4032. South entrance, a narrow west service lane and the east shops.
 function windows(a,b,bottom,top,count,doors=[]){
   const span=(b-a)/count;
   for(let i=0;i<count;i++){
     const x=a+i*span,r=x+span,door=doors.includes(i);
     face(x,r,bottom,top,.123,0xc6c6bd,t.glass,.81,.62);
     block(x-.029,x+.029,bottom,top,.108,.179,0xb8b8b1);
     if(door){
       block(x,r,bottom+2.22,bottom+2.29,.121,.188,0xc2c1b7);
       block(x,r,bottom,bottom+.153,.123,.192,0xc2c1b7);
       block(x+.13,x+.176,bottom+.86,bottom+1.34,.17,.236,0xe6dfce);
     }else face(x,r,bottom+.57,bottom+.609,.166,0xa6abae)
   }
   block(b-.03,b+.03,bottom,top,.108,.179,0xb8b8b1);
 }
 cladding(-15.92,57.30,11.69,56.97,.07,storeH,salmon);
 // 109 N Main, viewed from the north edge of Jones Park. The entrance
 // is to the left of the passage. Standing seams sit behind a steel hood.
 block(6.09,18.62,.54,5.64,.04,.14,green)
 face(6.30,18.37,.70,5.43,.151,0x968d83,t.slat)
 target=shop
 for(const x of [6.21,18.51]){
   block(x-.136,x+.136,.56,5.57,.14,.392,green)
   face(x-.09,x-.057,.56,5.53,.397,0x647d70)
 }
 block(6.12,18.59,5.40,5.62,.139,.404,green)
 face(6.37,18.34,3.35,5.41,.168,0xf0e9dc,t.slat,.81,.93)
 for(let i=0;i<16;i++){
   const x=6.41+i*.779
   block(x,x+.039,3.35,5.396,.173,.237,0x5a534c)
   face(x,x+.013,3.35,5.396,.239,0xa29a8b)
 }
 // A continuous reflected streetscape stays aligned across the mullions.
 face(6.39,18.32,.771,3.41,.205,0xd1e0e6,t.panes,.91,.81)
 face(6.4,18.31,3.14,3.39,.226,0x393c39)
 block(6.29,18.37,.70,.851,.151,.321,0x7e7a6e)
 const dividers=[6.39,7.46,8.54,9.63,10.63,11.63,12.65,13.77,14.93,16.06,17.18,18.33]
 for(let i=0;i<dividers.length;i++){
   const x=dividers[i]
   block(x-.033,x+.033,.77,3.39,.204,.279,0xbcb8ad)
   face(x-.026,x-.006,.89,3.39,.283,0xe7e1d4)
   if(i===dividers.length-1)continue
   const b=dividers[i+1]
   block(x,b,2.975,3.031,.2,.275,0x9c9e99)
   if(i===3||i===4){
     face(x+.05,b-.05,.851,2.97,.228,W,t.glass)
     block(x+.01,b-.01,.797,.952,.24,.29,0xd3d0bf)
     block(x+.016,b-.016,1.76,1.828,.238,.293,0xafaeaa)
     const a=i===3?b-.13:x+.12
     block(a-.024,a+.024,1.63,2.014,.245,.337,0xf5efd9)
     face(x+.232,b-.232,2.068,2.344,.244,W,t.sticker)
     face(x+.17,b-.17,1.23,1.324,.244,0x396799)
     for(const y of [1.64,1.989])block(a-.027,a+.027,y,y+.025,.248,.346,0x665343)
     for(const u of [x+.073,b-.104])face(u,u+.033,.98,2.95,.251,0xd2d2cb)
   }else block(x,b,1.33,1.372,.21,.263,0xd6c9b8)
 }
 // Folded green fascia and tubular supports. The printed tenant strip is
 // narrower than the projecting canopy. Its center aligns to the paired doors.
 block(8.12,13.17,3.215,3.844,.111,1.465,0x232e2c,true)
 block(8.03,13.26,3.822,3.917,.08,1.58,green,true)
 face(8.67,12.66,3.234,3.843,1.51,W,t.good)
 face(8.08,13.21,3.209,3.24,1.494,0xadc0b4)
 // Standing seams and a recessed underside with warm light strips.
 for(const a of [8.23,8.39,8.55,12.77,12.93,13.09])block(a-.016,a+.016,3.237,3.807,1.466,1.502,0x425854)
 block(8.087,13.201,3.811,3.848,1.546,1.603,0x467061,true)
 for(let x of [9.34,11.84]){
   block(x-.456,x+.456,3.142,3.216,.687,.963,0x575249,true)
   block(x-.406,x+.406,3.125,3.143,.712,.937,0xe8dfc9,true)
 }
 for(let x of [6.48,17.69]){
   block(x,x+.521,1.65,2.044,.267,.311,0xefe5ce)
   face(x+.023,x+.494,1.722,1.977,.32,W,t.sticker)
 }
 for(const a of [8.29,13.01]){
   block(a-.055,a+.055,.741,3.234,1.173,1.283,metal,true)
   block(a-.091,a+.091,.755,.892,1.132,1.327,0x434848,true)
 }
 // Narrow service lights, vertical conduits and understated wall shadow.
 for(const x of [5.25,19.52]){
   face(x-.19,x+.26,3.191,3.616,.052,0xbb7163)
   block(x-.143,x+.143,3.408,3.691,.061,.235,0x3e4140)
   face(x-.105,x+.105,3.437,3.564,.24,0xdad0b7)
 }
 for(const x of [1.18,26.16]){
   block(x-.055,x+.055,.755,6.026,.051,.134,0xa76053)
   face(x-.039,x-.017,.91,5.91,.136,0xe9a493)
   for(let y=1.52;y<6;y+=1.4)face(x-.084,x+.084,y,y+.047,.14,0x85483b)
 }
 for(const [a,b] of [[.10,5.93],[19.03,27.38]]){
   block(a,b,.79,.891,.33,2.115,0x664a37)
   block(a,b,.79,.98,2.097,2.238,0xa5947d,true)
   block(a-.017,b+.017,.98,1.011,2.077,2.269,0xcdbc9c,true)
   face(a,b,.956,.979,2.242,0x695f52)
   for(let k=0;k<16;k++){
     const u=a+k*(b-a)/16
     face(u,u+.014,.973,1.012,2.272,0x80735e)
   }
   for(const u of [a,b])block(u-.044,u+.044,.764,.98,.198,2.213,0xb29d88,true)
   for(let i=0;i<8;i++)face(a+i*(b-a)/8,a+i*(b-a)/8+.012,.796,.975,2.245,0x65584a)
 }
 function plant(x,z,r,h,s){
   axis(x,z,1,0,ground(x,z));const green=[0x506836,0x657946,0x394e2d,0x728551,0x38492f];
   if(z<81){
     // Low, uneven leaf clusters beside the approach to Fulton Square.
     const n=low?6:10
     const leaf=(i,j)=>{
       const a=(i%n)*Math.PI*2/n+.12*s
       const shade=Math.sin(4*a+s*51.47)
       const w=[.43,.956,.819,.073][j]*r*(1+.105*shade+.041*Math.cos(13*a+2*j))
       return P(w*Math.cos(a),h*([-.07,.366,.802,1.024][j]+.085*shade+.043*Math.cos(3*a+s+j)),w*.929*Math.sin(a))
     }
     for(let i=0;i<n;i++)for(let k=0;k<3;k++)q(
       leaf(i+1,k),leaf(i,k),leaf(i,k+1),leaf(i+1,k+1),
       [0x91a783,0xb5b98d,0xacc780,0xbcd094][(i*7+s)%4],t.sod,[.41,.67,.83][k],[.69,.88,.931][k])
     return
   }
   post(0,-.075,0,r*.42,h*.58,green[s%5],r*.89,7);
   post(0,h*.5,0,r*.92,h*.55,green[(s+1)%5],.018,7);
   if(!low)for(let i=0;i<5;i++){
     const a=i*1.2566+s,xx=r*.62*Math.cos(a),d=r*.62*Math.sin(a),b=h*(.29+.1*Math.sin(13*i+s));
     post(xx,b,d,r*.34,.55*h,green[(s+i)%5],.04,5)
   }
 }
 function service(x,y,L=1){
   const h=y+2.27;
   for(let i=0;i<L;i++)face(x-.59+(i-(L-1)*.5)*1.23,x+.59+(i-(L-1)*.5)*1.23,y,h,.096,W,t.door);
   const r=L*.68+.2;
   block(x-r,x+r,h,h+.11,.06,1.06,metal,true);
   for(let u of [x-r+.09,x+r-.09]){
     block(u-.063,u+.063,h+.86,h+.99,.056,.158,metal);
     for(let dx of [-.019,.019])q(P(u+dx,h+.924,.133),P(u+dx,h+.88,.133),P(u-dx,h+.04,.984),P(u-dx,h+.09,.984),metal)
   }
 }
 const side=cladding(11.69,56.97,12.2,100.27,-.52,storeH,salmon);
 target=shop;block(4.29,9.53,3.66,4.66,.03,.188,metal);face(4.44,9.39,3.74,4.59,.209,W,t.good);
 service(33.95,-.1);
 // The green standing-seam pedestrian cover at the back of the passage.
 block(26.81,31.12,3.12,3.27,.01,5.83,0xd4d3c7,true);
 block(26.74,26.9,3.12,4.28,.01,5.88,green,true);
 for(let j=0;j<=11;j++)block(26.68,26.74,3.11,4.31,.5*j,.5*j+.035,0x1b3938,true);
 for(let x of [26.84,30.85])block(x-.063,x+.063,-.19,3.14,4.9,5.02,metal,true);
 for(let x=0;x<4;x++)for(let j=0;j<3;j++)block(27+x,27.42+x,3.07,3.12,1+j*1.5,1.34+j*1.5,0xfff5d3,true);
 // Three exposures of the east-facing stores. Deep turquoise standing seams
 // follow the original roof offsets, set back from the entrance towers.
 function arcade(x,z,X,Z,shops){
   const L=cladding(x,z,X,Z,-2.17,storeH,gold);target=shop;
   for(const [a,b,sign] of shops){
     const [px,,pz]=P((a+b)/2,0),floor=ground(px,pz);
     const n=Math.max(4,Math.ceil((b-a-.17)/1.37));
     windows(a+.08,b-.08,floor-.27,floor+2.84,n,[1]);
     block(a,b,floor+2.78,floor+4.26,.042,1.34,green,true);
     for(let i=0;i<=(b-a)/.57;i++)face(a+i*.57,a+i*.57+.045,floor+2.78,floor+4.25,1.362,0x17413e);
     if(sign){
       const m=(a+b)*.5,r=Math.min(3.28,(b-a)*.44);
       block(m-r,m+r,floor+3.08,floor+3.99,1.34,1.39,metal);
       face(m-r,m+r,floor+3.08,floor+3.99,1.412,W,sign)
     }
   }
   return L
 }
 arcade(10.84,100.27,11.18,130.15,[[.18,9.58],[10.27,19.09],[19.24,29.62]]);
 cladding(12.2,100.27,10.84,100.27,-1,storeH,gold);
 cladding(11.18,130.15,17.79,130.03,-1.76,storeH,gold);
 arcade(17.79,130.03,18.29,167.12,[[.4,8.15],[8.46,17.47,t.tax],[17.53,26.5,t.eye],[27.17,36.78,t.taco]]);
 cladding(18.29,167.12,-14.57,167.57,-2.41,storeH,0xe2bf92);
 // Opposite the inn the return wall has a restaurant blade, three service
 // awnings, a masonry archway, mustard and then pink utility doors.
 const L=edge(-14.57,167.57,-15.92,57.3),back=P;
 for(const [a,b,tone] of [[0,9.32,0xe4be87],[9.32,48.1,0xe0b792],[48.1,73.5,gold],[73.5,L,salmon]]){
   target=walls;P=(x,y,z)=>back(x+a,y,z);masonry(b-a,-2.47,storeH,.044,tone,t.block,5.07,4.92)
 }
 P=back;block(0,L,storeH-.157,storeH+.05,-.16,.152,green);
 target=shop;
 for(let k=0;k<10;k++)block(.16,7.83,1.5+k*.147,1.61+k*.147,.08,.315,0x544a4e);
 face(.46,7.51,1.66,2.86,.335,W,t.taco);
 for(let x of [11.34,26.47,41.1,58.09,68.28,85.3,97.5]){
   const [px,,pz]=P(x,0);service(x,ground(px,pz)-.015,x===11.34||x===41.1?2:1);
   if(x<45){
     block(x-2.3,x+2.33,1.19,4.18,.057,.093,0xc9a886);
     for(let i=0;i<8;i++)face(x-2.26+i*.61,x-2.24+i*.61,1.21,4.18,.11,0x83624d)
   }
 }
 for(let x of [8.4,25.2,38.4,62.8,79.3,93.4]){block(x-.046,x+.046,-2.14,storeH-.19,.06,.19,0x5a534b);block(x-.116,x+.116,storeH-.38,storeH-.18,.04,.234,0x4d473e)}
 const u=49.8,b=ground(-15.2,117.8);
 // The N Main portal has a brick arch, directory, and a lit covered
 // walk. The covered walk here is a shallow scenic recess.
 block(u-2.57,u+2.57,b-.18,b+5.14,.06,.215,0x79513d)
 face(u-2.564,u+2.564,b-.15,b+5.137,.222,0xd39880,t.brick,.67,.94)
 face(u-1.282,u+1.282,b+.017,b+3.598,.246,W,t.vault)
 const arc=(k,r,deep)=>P(u+r*Math.cos(k*Math.PI/24),b+2.249+r*Math.sin(k*Math.PI/24),deep)
 for(let j=0;j<24;j++){
   const h=j+.018,k=j+.983
   // Mask the spandrels of the perspective inset back to brick.
   const a=arc(j,1.277,.251),e=arc(j+1,1.277,.251)
   const left=1.277*Math.cos(j*Math.PI/24),right=1.277*Math.cos((j+1)*Math.PI/24)
   q(e,a,P(u+left,b+3.635,.251),P(u+right,b+3.635,.251),0x9f664c)
   q(arc(h,1.219,.372),arc(k,1.219,.372),arc(k,1.219,.254),arc(h,1.219,.254),0x533725)
   q(arc(h,1.223,.374),arc(h,1.486,.374),arc(k,1.486,.374),arc(k,1.223,.374),[0xc38262,0xb06a4d,0xa7644b,0xb77256][j%4])
   q(arc(h,1.487,.377),arc(h,1.53,.377),arc(k,1.53,.377),arc(k,1.487,.377),0xdeb18b)
 }
 for(const s of [-1,1]){
   const x=u+s*1.378
   block(x-.16,x+.16,b+.014,b+2.278,.246,.374,0x9c6046)
   face(x-.118,x+.118,b+.03,b+2.22,.38,0xbd775a)
   block(x-.196,x+.196,b+2.179,b+2.275,.245,.417,0xd4a481)
   block(x-.205,x+.205,b+.024,b+.241,.219,.413,0xbd9a77)
   for(let k=0;k<22;k++)face(x-.157,x+.157,b+.256+k*.087,b+.264+k*.087,.386,0x62483a)
 }
 block(u-2.649,u+2.649,b+5.069,b+5.16,.057,.396,green,true)
 block(u-2.331,u+2.331,b+3.876,b+4.954,.222,.308,0x503420)
 face(u-2.291,u+2.291,b+3.926,b+4.902,.322,W,t.crown)
 block(u+2.82,u+4.297,b+1.128,b+2.698,.045,.173,0x343530)
 face(u+2.887,u+4.232,b+1.18,b+2.644,.182,W,t.court)
 for(const x of [u-1.994,u+1.994]){
   block(x-.105,x+.105,b+2.29,b+2.763,.211,.361,0x383632)
   block(x-.133,x+.133,b+2.588,b+2.753,.297,.55,0x344a3b,true)
   face(x-.111,x+.111,b+2.49,b+2.589,.512,0xffecc1)
 }
 for(let x of [2.4,2.57,2.74,3.54,3.73]){block(x-.027,x+.027,-1.78,1.55,.045,.148,0xa78b6c);block(x-.109,x+.105,-.85,-.55,.1,.261,0x7a7060)}
 // Wall west of the original historical panels. A blue display is visible
 // in the recent oblique view. Use an original civic illustration for it.
 target=shop
 axis(17.79,75.84,1,0)
 block(6.33,13.48,1.768,5.297,.067,.133,0x534130)
 face(6.40,13.41,1.841,5.23,.202,W,t.town)
 for(const u of [6.32,13.48])block(u-.038,u+.038,1.768,5.299,.19,.235,0x483f32)
 block(6.26,13.56,5.205,5.323,.166,.302,0x3d514a)
 target=walls
 // Sloped column caps and narrow shadow reveals flank the passage.
 for(const a of [.39,21.37,39.28,48.27,61.27,75.86]){
   block(a-.126,a+.13,.26,6.025,.052,.175,0xc18d5b)
   face(a-.091,a+.109,.38,6.028,.178,0xeab472,t.block,.74,.967)
   block(a-.211,a+.209,5.872,6.012,.082,.227,green)
   block(a-.214,a+.212,.576,1.106,.059,.235,0xb18d67)
 }
 target=shop
 axis(17.82,76.46,0,-1)
 block(-5.43,-.18,1.97,3.808,.024,.148,0x312e27)
 face(-5.32,-.29,2.041,3.746,.157,W,t.sites)
 // CFC records two glass storefronts opening onto the skylit walkway.
 axis(17.82,91.88,0,-1)
 windows(1.26,7.9,-.093,2.83,6,[2])
 axis(12.03,83.3,0,1)
 windows(.52,6.22,.209,2.992,6,[2])
 axis(11.92,83.92,1,0)
 block(-.05,5.75,2.92,3.95,-7.06,-4.11,green,true)
 face(.06,5.617,3.017,3.873,-4.084,W,t.sites)
 for(const u of [.22,5.51])block(u-.066,u+.066,-.111,3.955,-4.321,-4.188,green,true)
 for(let i=0;i<6;i++){
    const z=-3.96+i*.872
    block(-.04,5.79,3.12,3.29,z,z+.084,0x275451,true)
 }
 target=walls
 // Low planter bowls with foliage and summer color under the four panels.
 for(let i=0;i<9;i++){
   const x=32.54+i*6.68,z=74.926,Y=ground(x,z)
   axis(x,z,1,0,Y)
   post(0,0,0,.33,.11,0x846347,.38,8)
   post(0,.11,0,.337,.512,0x98674b,.546,9)
   post(0,.599,0,.575,.108,0xc89267,.566,9)
   post(0,.69,0,.56,.493,0x44602d,.145,9)
   post(0,.572,0,.555,.034,0x82513e,.566,9)
   post(0,.676,0,.577,.033,0xe2b17c,.577,9)
   for(let j=0;j<7;j++){
     const a=6.283*j/7+i,b=.47*Math.cos(a),d=.47*Math.sin(a)
     const height=.79+.11*Math.sin(3*j+i)
     const col=[0xbb4656,0xffe097,0xce5772,0xa22c3b][(j+i)%4]
     post(b,.66,d,.138,height-.454,0x506d30,.078,5)
     for(let m=0;m<(low?2:4);m++){
       const t=j+4.18*m,r=.046+.008*(j%3),x=b+.09*Math.cos(t),z=d+.095*Math.sin(t),y=height+.154+.071*Math.sin(2*m+j)
       q(P(x-r,y,z),P(x,y-r,z+.03),P(x+r,y,z),P(x,y+r,z-.03),col)
       q(P(x,y,z+r),P(x,y-r,z),P(x,y,z-r),P(x,y+r,z),col)
     }
   }
 }
 target=shop
 // The founder's marker stands in the grass east of Goodwill. Retain
 // a clear exit from the sloping passage on the western edge.
 function sod(x,z,dx,dz,last){
   const p=(a,b)=>[a,ground(a,b)+.045,b]
   const X=x+dx,Z=z+dz
   q(p(x,z),p(last?x+.024:X,z),p(X,Z),p(x,Z),0xe3e5de,t.sod,.76,.787)
 }
 for(let j=0;j<12;j++)for(let k=0;k<=j;k++)sod(18.01+k*1.1,58.58+j*1.175,1.101,1.176,k===j)
 const sx=22.38,sz=66.32
 axis(sx,sz,.977,-.213,ground(sx,sz))
 block(-1.021,1.021,-.057,.119,-.643,.643,0xc5b491,true)
 block(-.917,.917,.111,.172,-.483,.483,0xaf9f83,true)
 block(-.728,.729,.163,.271,-.309,.326,0xa19b90,true)
 block(-.631,.642,.258,.358,-.255,.268,0xb5aba0,true)
 const profile=[[-.56,.345],[-.62,.576],[-.556,1.14],[-.534,1.414],[-.456,1.577],[-.328,1.634],[-.213,1.75],[-.029,1.728],[.195,1.769],[.356,1.687],[.518,1.539],[.577,1.343],[.542,.828],[.609,.522],[.569,.341]]
 const pt=(k,d)=>P(profile[k][0],profile[k][1],d)
 for(let k=0;k<profile.length;k++){
   const j=(k+1)%profile.length
   q(pt(j,.19),pt(k,.19),P(0,1.04,.22),P(0,1.04,.22),0xbab1a0,t.block,.926,.89)
   q(pt(k,-.169),pt(j,-.169),P(0,1.03,-.209),P(0,1.03,-.209),0xa49b8e,t.block)
   q(pt(k,.19),pt(j,.19),pt(j,-.169),pt(k,-.169),0x968a7e,t.block)
 }
 block(-.316,.316,.69,1.465,.194,.226,0x615c54)
 face(-.298,.298,.712,1.44,.229,W,t.swan)
 for(let i=0;i<9;i++){
   const x=(i-4)*.111
   face(x-.029,x+.029,.426,.497,.256,0xbeb8ae)
   block(x-.021,x+.021,.419,.459,.19,.261,0x938677)
 }
 for(const h of [.562,1.54]){
   for(let k=-2;k<=2;k++){
     const u=.115*k,b=h+.023*(k%2)
     q(P(u-.121,b,.216),P(u,b-.062,.239),P(u+.124,b,.22),P(u,b+.064,.243),0x877e72)
     q(P(u-.103,b+.008,.224),P(u,b-.025,.253),P(u+.092,b+.007,.228),P(u,b+.063,.256),0xccbfaa)
   }
 }
 // Ground-level landscaping follows the sloping pedestrian passage.
 function paving(x,z,X,Z,col,y=.07,step=2.08){
   const n=Math.ceil((X-x)/step),m=Math.ceil((Z-z)/step),dx=(X-x)/n,dz=(Z-z)/m;
   const pt=(a,b)=>[a,ground(a,b)+y,b];
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const a=x+i*dx,b=z+j*dz;
     const x1=a+dx-(y===.07?.026:0),z1=b+dz-(y===.07?.026:0);q(pt(a,b),pt(x1,b),pt(x1,z1),pt(a,z1),col,t.flat,.961,.989)
     if(y===.07){
       const X=a+dx-.026,Z=b+dz-.026
       q(pt(X,b),pt(a+dx,b),pt(a+dx,b+dz),pt(X,b+dz),0x8e816e)
       q(pt(a,Z),pt(X,Z),pt(X,b+dz),pt(a,b+dz),0x8e816e)
     }
   }
 }
 paving(-16.05,53.5,11.79,57.29,0xa89982);paving(11.72,53.54,17.91,98.45,0xb0a290);
 paving(11.84,54.18,17.79,55.63,0x978675,.1);
 for(let x of [12.94,16.72]){
   axis(x,70.3,0,1);
   for(let i=0;i<=9;i++){
     const z=i*1.77,h=ground(x,70.3+z);
     block(z-.028,z+.028,h-.01,h+1.08,-.035,.035,green,true);
     if(i<9)for(const y of [.23,1.06]){
       const Y=ground(x,72.07+z);
       for(let d of [-.03,.03])q(P(z,h+y,d),P(z+1.78,Y+y,d),P(z+1.78,Y+y+.047,-d),P(z,h+y+.047,-d),green);
       q(P(z,h+y+.047,.03),P(z+1.78,Y+y+.047,.03),P(z+1.78,Y+y+.047,-.03),P(z,h+y+.047,-.03),green)
     }
   }
 }
 for(const [a,count] of [[-15.27,5],[3.76,6]])for(let j=0;j<count;j++)
   plant(a+j*1.27,55.84,.63+.21*Math.sin(j*1.12)**2,.643+.379*Math.cos(j*1.5)**2,j);
 for(let j=0;j<6;j++)plant(18.97+j*.06,63.55+j*1.61,.76,.85,j+1);
 axis(24.31,74.2,1,0,ground(24.31,74.2));
 for(let x of [-.75,.75])block(x-.038,x+.038,-.11,.52,.018,.49,metal,true);
 for(let i=0;i<5;i++){
  block(-.96,.96,.49,.54,i*.11,i*.11+.087,0x654736,true);
  block(-.96,.96,.64+.095*i,.71+.095*i,-.064,-.02,0x654736,true)
 }
 // Harvester Inn, 150 N Main. Coordinate cuts shared with roof and collision in downtown.js.
 // Separate band heights and staggered quoins match the 2023 entrance and CFC winter views.
 const Y=ground(-55,169),H=14.92,X=-55.22;
 function rail(L){
   target=inn;
   block(-.04,L+.04,H-.08,H+.03,-.14,.138,limestone,true);
   block(-.04,L+.04,H+.51,H+.606,-.164,.109,limestone,true);
   const n=Math.max(1,Math.round(L/3.08));
   for(let i=0;i<=n;i++){
     let x=i*L/n;
     block(x-.119,x+.119,H+.02,H+.65,-.184,.124,limestone,true);
     block(x-.154,x+.154,H+.63,H+.703,-.215,.15,0xfff9ee,true)
   }
   const count=Math.round(L/(low?.294:.222));
   for(let i=0;i<count;i++){
     const x=(i+.5)*L/count;
     face(x-.048,x+.048,H+.014,H+.519,.016,limestone);
     face(x+.048,x-.048,H+.014,H+.519,-.086,limestone);
     if(!low){
       q(P(x,H+.014,.017),P(x,H+.014,-.09),P(x,H+.52,-.09),P(x,H+.52,.017),limestone);
       q(P(x,H+.014,-.09),P(x,H+.014,.017),P(x,H+.52,.017),P(x,H+.52,-.09),limestone);
       face(x-.074,x+.074,H+.092,H+.211,.027,limestone);
       face(x-.071,x+.071,H+.395,H+.461,.027,limestone);
     }
   }
 }
 function trim(a,b,y,h,d=.072){
   target=inn;block(a,b,y,h,.012,d,limestone)
 }
 let seq=4;
 function sash(x,y,vent,dbl=false,stone=true){
   target=inn;
   let half=dbl?1.185:.59;
   const head=y+1.793;
   face(x-half-.058,x+half+.058,y-.042,head+.042,.011,0x745840);
   face(x-half-.026,x+half+.026,y-.013,head+.016,.021,0x483e32);
   if(dbl){
     face(x-half,x,y,head,.034,W,t[1]);face(x,x+half,y,head,.034,W,t[1])
   }else face(x-half,x+half,y,head,.034,W,t[vent?((seq++*19)%5):5]);
   trim(x-half-.102,x+half+.102,y-.09,y+.02,.152);
   trim(x-half-.121,x+half+.121,head-.012,head+.138,.106);
   if(vent){
     face(x-.52,x+.52,y-.659,y-.174,.016,0x9f886f);
     face(x-.492,x+.492,y-.62,y-.21,.036,W,t.grille)
   }
   target=near;
   for(const p of [x-half,x+half])block(p-.032,p+.032,y+.021,head-.012,.017,.079,0xfff6eb);
   if(dbl)block(x-.064,x+.064,y+.02,head,.027,.095,limestone);
   block(x-half,x+half,y+.835,y+.876,.032,.097,limestone);
   block(x-half-.093,x+half+.093,y-.126,y-.089,.018,.106,0xb6a28c);
   block(x-.117,x+.117,head+.064,head+.212,.087,.149,0xfff5e6);
   if(stone){
     for(let u of [x-half-.126,x+half+.015])face(u,u+.107,head-.209,head+.052,.054,0xf8ebd9);
     q(P(x-.086,head-.032,.154),P(x+.086,head-.032,.154),P(x+.14,head+.187,.154),P(x-.14,head+.187,.154),limestone);
   }
 }
 function quoin(x,sign){
   target=inn;
   const n=24;
   for(let i=0;i<n;i++){
     const y=1.082+i*(H-1.09)/n,h=y+(H-1.09)/n-.014;
     const w=(i%2===0?.618:.347),a=sign>0?x-.043:x-w,b=sign>0?x+w:x+.043;
     face(a,b,y,h,.062,i%3?0xf6efe3:0xefe8db);
     if(!low){
       const p=sign>0?b:a;
       q(P(p,y,.061),P(p,y,.001),P(p,h,.001),P(p,h,.061),0xe6d3bb);
       q(P(a,h,.062),P(b,h,.062),P(b,h,.004),P(a,h,.004),limestone)
     }
   }
 }
 function spout(x){
   target=near;
   block(x-.048,x+.048,1.063,H-.125,.027,.174,0xfaf7ed);
   block(x-.156,x+.156,H-.36,H+.011,.013,.221,limestone);
   for(let y of [1.62,4.414,7.723,10.846,13.96])block(x-.061,x+.061,y,y+.052,.036,.191,0xccc4b6)
 }
 function elevation(x,z,dx,dz,L,windows,opt={}){
   axis(x,z,dx,dz,Y);target=inn;
   masonry(L,-1.23,H,.0,W,t.brick,4.48,3.655);
   face(0,L,-1.643,1.087,.038,0xe4d7c4,t.flat,.53,.94);
   trim(-.04,L+.04,1.032,1.159,.152);
   trim(-.03,L+.03,.067,.196,.127);
   const n=Math.round(L/1.48);
   for(let i=1;i<n;i++)face(i*L/n-.006,i*L/n+.006,.196,1.032,.045,0xb6aa94);
   for(let y of [3.88,7.21,10.526,13.84])face(0,L,y,y+.036,.025,0xaa895c);
   if(!opt.noL)quoin(0,1);
   if(!opt.noR)quoin(L,-1);
   if(opt.pipe)spout(opt.pipe);
   rail(L);
   for(let i=0;i<windows.length;i++){
     const p=windows[i],vent=!opt.quiet?.includes(i);
     for(const h of [4.717,8.044,11.363])sash(p,h,vent);
     sash(p,.872,false)
   }
   if(opt.center){
     const F=P;
     P=(u,y,d=0)=>F(u,y,d+.234);
     target=inn;
     // Rectangular crown directly over the drive-through canopy.
     const m=4.92,R=9.92;
     masonry(R,-.7,H,.0,W,t.brick,4.48,3.655);
     face(0,R,-.73,1.088,.035,0xe7dccb);
     trim(0,R,1.03,1.16,.143);trim(0,R,.063,.192,.096);
     for(let y of [3.88,7.21,10.526,13.84])face(0,R,y,y+.036,.022,0xb29768);
     for(let u of [0,R])block(u-.033,u+.034,-.22,H,-.256,.01,limestone,true);
     block(-.08,R+.04,H-.082,H+.026,-.25,.161,limestone);
     quoin(0,1);quoin(R,-1);
     for(let h of [4.717,8.044,11.363])sash(m,h,false,true);
     target=inn;
     block(m-1.223,m+1.223,-.161,3.167,.014,.134,0xbfb19b);
     face(m-1.15,m+1.15,-.028,3.097,.147,W,t.entry,.76,.85);
     target=near;
     block(m-1.243,m+1.243,3.118,3.27,.062,.224,limestone);
     block(m-1.156,m+1.156,-.099,.018,.137,.463,0xddcfb6);
     for(let sign of [-1,1]){
       const x=m+.124*sign;
       block(x-.019,x+.019,.886,1.328,.173,.225,0xb09a69);
       for(let h of [.88,1.31])block(x-.023,x+.023,h,h+.041,.144,.217,0x685339);
       const j=m+sign*2.456;
       // Polished bronze and glass fixtures flanking the transom.
       block(j-.096,j+.096,2.12,2.69,.034,.154,0x342821);
       block(j-.035,j+.035,2.586,2.65,.13,.489,0x241e1d,true);
       post(j,2.11,.405,.047,.141,metal,.119);
       post(j,2.239,.405,.114,.332,0xffedbd,.149);
       post(j,2.566,.405,.181,.127,metal,.022);
       for(let k=0;k<4;k++)post(j+Math.cos(k*1.57)*.108,2.198,.405+.108*Math.sin(k*1.57),.017,.414,metal,.017,4);
       post(j,2.695,.405,.022,.101,metal,.013,5)
     }
     P=F;
   }
 }
 elevation(-40.56,139.31,0,1,22.93,[1.875,6.38,10.86,15.45,20.16],{pipe:12.6});
 elevation(-40.56,162.24,-1,0,9.74,[4.83],{pipe:9.43});
 elevation(-50.3,162.24,0,1,6.76,[3.34],{noL:true});
 elevation(-50.3,169,-1,0,14.70,[12.59],{center:true,noL:true,quiet:[0]});
 elevation(-65,169,0,-1,6.76,[2.24,5.51],{quiet:[0,1],pipe:6.47,noR:true});
 elevation(-65,162.24,-1,0,8.46,[4.794],{quiet:[0,1],noL:true});
 elevation(-73.46,162.24,0,-1,13.54,[2.165,6.424,10.82],{pipe:5.05});
 elevation(-73.46,148.7,1,0,1.50,[],{noR:true});
 elevation(-71.96,148.7,0,-1,9.39,[2.38,6.875],{noL:true});
 elevation(-71.96,139.31,1,0,31.4,[2.018,6.515,11.01,15.51,20.0,24.49,29.02],{pipe:13.4});
 // A coffered ceiling, double dentil run and full-height stone pier bases.
 axis(X,169,-1,0,Y);
 target=near;
 for(let i=-3;i<=3;i++)block(i*1.29-.067,i*1.29+.067,3.716,3.868,.38,10.829,0xe1d4bf,true);
 for(let i=0;i<=9;i++)block(-4.047,4.047,3.729,3.858,.44+1.14*i,.544+1.14*i,0xdfccb5,true);
 for(let x of [-4.31,4.31])for(let z of [1.29,10.36]){
   block(x-.49,x+.49,.26,1.149,z-.484,z+.484,0xe3d8c9,true);
   block(x-.528,x+.528,1.131,1.251,z-.526,z+.526,limestone,true);
 }
 for(const [x,z,dx,dz,a] of [[X,180.13,-1,0,5.04],[X+4.9,174.56,0,1,5.46],[X-4.9,174.56,0,-1,5.46]]){
   axis(x,z,dx,dz,Y);
   block(-a,a,3.789,3.851,.191,.295,0xb4997a);
   block(-a,a,3.939,3.995,.128,.245,limestone);
   const count=Math.ceil(a*9);
   for(let i=0;i<count;i++){const s=-a+2*a*i/count;block(s,s+.084,3.831,3.953,.182,.271,limestone)}
 }
 // Low evergreen hedges running along both sides of the projecting entrance.
 for(let i=0;i<7;i++)plant(-72.44+i*.942,163.32,.654,.81+.119*Math.sin(i),i);
 for(let i=0;i<6;i++)plant(-48.81+i*1.16,163.46,.73,.78+.22*Math.sin(i),i);
 for(const {name,range,caster,material,p,v,uv,i} of groups){
   const m=new B.Mesh(name,scene),d=new B.VertexData();
   d.positions=p;d.colors=v;d.uvs=uv;d.indices=i;d.normals=[];
   B.VertexData.ComputeNormals(p,i,d.normals);d.applyToMesh(m);
   m.material=material;m.isPickable=false;m.metadata={caster};m.receiveShadows=true;
   m.addLODLevel(range,null);m.freezeWorldMatrix()
 }
}
