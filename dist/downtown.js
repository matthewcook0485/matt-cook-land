import {makeElmFront} from './elm-front.js'
import {makeSquareDetail} from './square-detail.js'
import {makeNorthDetail} from './north-detail.js'
// Around Jones Park. Street walls follow individual edges of the footprint table.
// Bay dimensions, textures, signage, courtyards and the stage are reconstructions.
// The city photo gallery and business directory informed their appearance.
// Everything below is drawn locally. One shared texture and no network dependencies.
const B=BABYLON, {sin,cos,PI,abs,hypot,max,min}=Math;
const white=0xffffff, trim=0xe8d6b9, brass=0xf2b349, iron=0x302c2a, light=0xfff0be;
const brick=[0,0,512,512], ashlar=[0,512,512,512], panes=[[512,0,256,512],[768,0,256,512]];
const glass=[[1024,0,512,512],[1536,0,512,512]], stone=[1536,512,256,512];
const marquee=[0,1024,1024,256], gateway=[1024,1024,1024,256], mural=[512,512,312,312];
const poster=[[1024,512,160,280],[1184,512,160,280]], displays={
 pc:[1344,512,192,256],jeweler:[1344,768,192,256],gown:[1024,792,160,232],games:[1184,792,160,232]
}, solid=[1836,560,64,64];
const lobby=[0,1680,512,368],diner=[512,1680,512,368],office=[1024,1680,512,368];
const turf=[1536,1680,256,368], timber=[1792,1680,256,368];
const innSign=[1536,1568,512,96],innFlag=[1792,650,256,128],ilFlag=[1792,784,160,122];
const innGlass=[1792,912,256,112],innPavement=[1958,784,90,122];
const hex=n=>'#'+n.toString(16).padStart(6,'0');

function textures(scene,low){
 const side=min(low?1024:2048,scene.getEngine().getCaps().maxTextureSize||2048);
 const atlas=new B.DynamicTexture('Square · hand painted details',side,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
 atlas.anisotropicFilteringLevel=low?2:4;
 const g=atlas.getContext();
 let seed=25045;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function fill(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function fade(x,y,w,h,a,b){
   const c=g.createLinearGradient(x,y,x,y+h);c.addColorStop(0,a);c.addColorStop(1,b);fill(x,y,w,h,c)
 }
 function disk(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 function text(t,x,y,size,width,c,f='bold',face='sans-serif'){
   g.font=f+' '+size+'px '+face;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y,width)
 }
 function box(tile,fn){
   const [x,y,w,h]=tile;g.save();g.setTransform(side/2048,0,0,side/2048,x*side/2048,y*side/2048);
   g.beginPath();g.rect(0,0,w,h);g.clip();fn(w,h);g.restore()
 }
 fill(0,0,side,side,'#fff');
 function grain(w,h,count,amount){
   for(let i=0;i<count;i++){
     g.globalAlpha=rand()*amount;fill(rand()*w,rand()*h,rand()*5+1,rand()*3+1,i&1?'#fff':'#211717')
   }g.globalAlpha=1
 }
 for(const [tile,W,H] of [[brick,40,14],[ashlar,96,64],[stone,268,128]]){
   box(tile,(w,h)=>{
     fill(0,0,w,h,'#ada6a4');
     for(let i=0;i<h/H;i++){
       for(let k=-1;k<w/W;k++){
         const x=(k+((i%2&&W<w)?.5:0))*W,y=i*H,v=188+rand()*48;
         fill(x,y,W-1.2,H-1.5,'rgb('+v+','+(v-rand()*10)+','+(v-rand()*18)+')');
         fill(x,y,W-2,1,'#ffffff4f');fill(x,y+H-3,W-1,1.6,'#341c1629');
         if(W>60)fade(x,y,W,H,'#ffffff21','#33222215')
       }
     }
     grain(w,h,low?4500:9700,.17);
     for(let i=0;i<115;i++)fade(rand()*w,rand()*h,2+rand()*25,45+rand()*105,'#38190810','#38190800')
   })
 }
 // Upper sash windows. Uneven shades and skyline reflections.
 for(let j=0;j<2;j++)box(panes[j],(w,h)=>{
   fade(0,0,w,h,'#1e292d','#5c7479');
   for(let i=0;i<15;i++){
     const a=i*24-64,t=340+rand()*80;
     fill(a,t,51,170,'#263336');fill(a+8,t-11,21,15,'#354040')
   }
   if(j){
     for(let i=0;i<8;i++){
       const x=i*18;fill(x,0,14,512,'#b7b0a477');fill(256-x,0,13,512,'#cfcbb455')
     }
   }else{
     fade(0,0,256,185,'#bdac92','#878177');
     for(let y=4;y<181;y+=8)fill(0,y,w,3,'#3436376f')
   }
   g.save();g.transform(1,0,-.42,1,0,0);fill(185,0,66,512,'#bce2ea20');fill(259,0,16,512,'#cae2e622');g.restore();
   fill(0,229,w,15,'#c3c1ae');fill(0,245,w,7,'#1c2627');fill(124,0,8,h,'#bcb6a7');
   for(let i=0;i<4;i++){
     g.strokeStyle=i%2?'#2f3032':'#877e73';g.lineWidth=4;g.strokeRect(6+i*4,6+i*4,w-12-i*8,h-12-i*8)
   }
   fade(0,0,w,90,'#06090bb3','#06090b00');grain(w,h,700,.05)
 })
 // Shop glass is a layered painting of the display, reflected trees and skyline.
 for(let j=0;j<2;j++)box(glass[j],(w,h)=>{
   fade(0,0,w,h,'#0c171a','#544135');
   for(let x=44;x<512;x+=145){
     fill(x,0,4,97,'#16181b');disk(x,100,7,'#ffe69b');disk(x,100,20,'#eda84039');
     const halo=g.createRadialGradient(x,106,2,x,106,111);
     halo.addColorStop(0,'#ffb46189');halo.addColorStop(1,'#ffb46100');fill(x-111,-8,222,222,halo)
   }
   for(let k=0;k<3;k++){
     for(let x=14;x<497;x+=18+rand()*35){
       const rgb=['#eebf75','#955444','#b5a78a','#5a684f','#5c403c','#707875'][Math.floor(rand()*6)];
       let y=262+k*74;fill(x,y,10+rand()*20,-15-rand()*38,rgb)
     }
     fill(0,262+k*74,w,11,'#776347');fill(0,273+k*74,w,9,'#1e1b15')
   }
   if(j){
     for(let x=106;x<=438;x+=250){
       fill(x,146,4,360,'#261d1b');disk(x,147,33,'#dfc4a4');
       g.beginPath();g.moveTo(x-48,205);g.lineTo(x-8,185);g.lineTo(x+58,209);g.lineTo(x+92,384);g.lineTo(x-79,384);
       g.fillStyle=x>200?'#a2332b':'#b99464';g.fill();
     }
   }
   fade(0,0,w,h,'#56768399','#44576122');
   for(let i=0;i<57;i++)disk(rand()*w,170+rand()*77,22+rand()*65,'#243b3638');
   fill(154,180,12,220,'#1f29284a');fill(357,180,16,220,'#1f29284a');
   fill(0,416,w,96,'#abb6ac46');
   g.save();g.transform(1,0,-.46,1,0,0);
   for(const x of [80,265,318,537])fill(x,0,11+x%81,512,'#aed5e528');g.restore();
   fade(0,0,w,141,'#08090acf','#10121800');fade(0,409,w,103,'#12161600','#15161299');
   fill(0,0,12,512,'#171c22');fill(500,0,12,512,'#171c22');grain(w,h,1300,.07)
 })
 // Painted inserts for individual shop windows, seen through cool reflected glass.
 // No fictional releases or borrowed posters in the cases beside the theatre.
 for(let j=0;j<2;j++)box(poster[j],(w,h)=>{
   fade(0,0,w,h,'#151920','#703324');
   for(let i=0;i<12;i++){
     const a=i*PI/6;
     g.beginPath();g.moveTo(80,126);
     g.lineTo(80+210*cos(a),126+210*sin(a));
     g.lineTo(80+210*cos(a+.24),126+210*sin(a+.24));
     g.fillStyle='#ecbb6521';g.fill()
   }
   g.strokeStyle='#dcb574';g.lineWidth=3;g.strokeRect(10,10,140,260);
   if(j){
     disk(80,120,51,'#dbb777');disk(80,120,7,'#3b221c');
     for(let i=0;i<5;i++)disk(80+sin(i*PI*.4)*30,120+cos(i*PI*.4)*30,13,'#392222');
   }else{
     fill(45,113,70,63,'#fff4d7');
     for(let x=45;x<114;x+=14)fill(x,113,7,63,'#b43c23');
     for(let i=0;i<47;i++)disk(48+rand()*63,82+rand()*34,7,i%2?'#ffefb1':'#d8a349')
   }
   text('MAJESTIC',80,42,25,120,'#ffeec8','bold','serif');
   text('THEATRE',80,205,22,118,'#ffefc6','bold','serif');
   text('C A N T O N',80,240,15,117,'#ffe8ac')
 })
 for(const [type,tile] of Object.entries(displays))box(tile,(w,h)=>{
   fade(0,0,w,h,'#131e25','#594431');
   const cx=w/2;
   if(type==='pc'){
     for(let i=0;i<27;i++)for(let j=0;j<7;j++)fill(i*8,5+j*9,4,4,'#918274');
     fill(12,54,w-24,101,'#131416');fade(19,61,w-38,87,'#17446a','#77c6dc');
     for(let i=0;i<4;i++)fill(25,67+i*16,9,9,'#fffddca6');
     fill(cx-7,155,14,20,'#aaa9a3');fill(cx-45,173,90,4,'#aca89e');
     for(let x of [8,73,137]){
       fill(x,157,50,36,'#111012');fill(x+4,160,42,26,'#3e7582');fill(x-4,193,58,5,'#c4bdaf')
     }
     fill(0,198,w,7,'#be9874')
   }else if(type==='jeweler'){
     fill(0,203,w,21,'#44382e');fill(0,198,w,5,'#d4cfbb');
     for(const [x,y] of [[cx,84],[32,130],[159,130]]){
       fill(x-15,y,30,68,'#1d1719');disk(x,y+30,24,'#151519');
       g.beginPath();g.arc(x,y+8,19,0,PI);g.lineWidth=2;g.strokeStyle='#eac583';g.stroke();
       disk(x,y+28,4,'#fff4c9');disk(x,y+28,8,'#fff5c22c')
     }
   }else if(type==='gown'){
     for(const x of [39,114]){
       const color=x<50?'#c7ae96':'#883637';
       disk(x,48,13,'#c1a889');fill(x-5,58,10,120,'#a49077');
       g.beginPath();g.moveTo(x-21,69);g.lineTo(x,63);g.lineTo(x+21,69);g.lineTo(x+12,104);
       g.lineTo(x+33,173);g.lineTo(x-31,173);g.lineTo(x-13,105);g.fillStyle=color;g.fill();
       fill(x-13,102,26,5,'#442820')
     }
   }else{
     for(let i=0;i<5;i++){
       const x=i*34;fill(x,77,26,60,'#41241c');fill(x,77,26,6,'#bc9449');
       for(let y of [26,62,97,132]){
         fill(x+2,y,28,32,['#916336','#8d3d2e','#728081','#475669'][(i+y)%4]);fill(x+5,y+8,22,5,'#e0c681');
         disk(x+14,y+22,6,'#d8bd8580');fill(x,y+32,36,4,'#231a17')
       }
     }
   }
   fade(0,0,w,h,'#7494b15c','#22282733');
   for(let i=0;i<37;i++)disk(rand()*w,40+rand()*44,12+rand()*15,'#1c302f33');
   g.save();g.transform(1,0,-.33,1,0,0);fill(94,0,30,h,'#cadaec1c');fill(135,0,6,h,'#cadaec2b');g.restore();
   fade(0,0,w,44,'#13161999','#13161900');grain(w,h,140,.095)
 })
 box(marquee,(w,h)=>{
   fade(0,0,w,h,'#fff19d','#e0a637');
   for(let x=16;x<w;x+=44)for(let y=14;y<h;y+=44)disk(x,y,4,'#fffad4');
   for(const [c,u] of [['#552210',7],['#fdf09d',-3],['#bb3222',0]])text('MAJESTIC',512+u,141+u,225,988,c,'900');
   grain(w,h,2700,.11)
 })
 box(gateway,(w,h)=>{
   fade(0,0,w,h,'#8a4e36','#a86a4f');grain(w,h,9500,.3);
   text('OPERA HOUSE',518,143,137,962,'#58291e','bold','serif');text('OPERA HOUSE',512,136,137,962,'#f4ddbe','bold','serif');
 })
 box(mural,()=>{g.scale(312/512,312/512);
   // Monochrome architectural sketch, abstracted from the historic opera house.
   fill(0,0,512,512,'#8c867d');fill(10,10,492,492,'#c4b8a4');
   for(let y=27;y<480;y+=9){
     fill(36,y,440,2,'#918275');
     for(let x=58+(y%2)*12;x<470;x+=24)fill(x,y,1,9,'#685953')
   }
   for(let i=0;i<7;i++){
     const x=47+i*61;
     fill(x,69,6,406,'#554e4a');fill(x+5,69,3,406,'#eee4cb');
     for(let y=146;y<421;y+=110){
       if(i>1&&i<5&&y>225)continue;
       disk(x+33,y,23,'#eadcc8');disk(x+33,y,19,'#403e3b');fill(x+13,y,40,66,'#413e3a');
       fill(x+31,y-18,3,92,'#8e8579');fill(x+12,y+11,42,3,'#afa391')
     }
   }
   disk(256,354,87,'#d6c6a9');disk(256,354,74,'#373637');fill(182,354,148,139,'#48413d');
   for(let x=186;x<328;x+=27)fill(x,354,6,139,'#a39780');
   text('OPERA HOUSE',256,64,45,413,'#433b34','bold','serif');text('1891',256,242,39,103,'#413a36','bold','serif');
   for(let y=0;y<512;y+=40)fill(0,y,512,2,'#7a695c66');grain(512,512,9900,.3)
 })
 // Four original period vignettes for the 12-by-16 foot displays on
 // Chestnut. The format and historic subject are from CFC / Snowman.
 const views=[[824,512,200,150],[824,662,200,150],[824,812,200,150],[512,831,200,150]];
 for(let k=0;k<4;k++)box(views[k],(w,h)=>{
   g.scale(1/2,1/2);
   fade(0,0,400,300,['#68899e','#6093b3','#829ead','#7997aa'][k],'#ffecbd');
   for(let j=0;j<12;j++)disk(96+k*54+rand()*125,45+rand()*18,rand()*18+5,'#fff4dd5f');
   fade(0,199,400,110,'#c6af8b','#8d6f55');
   function path(color,...p){
     g.beginPath();g.moveTo(...p[0]);for(const v of p.slice(1))g.lineTo(...v);
     g.fillStyle=color;g.fill()
   }
   const van=[0,290,118,417][k];
   for(let d of [-1,1])for(let i=0;i<6;i++){
     const a=van+d*132*(1.39**i-1),b=van+d*132*(1.39**(i+1)-1);
     const f=x=>.18+Math.abs(x-van)*.00287,hh=130+((i*19+k*27)%4)*23;
     const P=(x,y)=>[x,201+y*f(x)];
     const color=['#965235','#b5724b','#c99665','#854627','#9a7048'][(k+i+(d>0?1:3))%5];
     const strip=(p,q,c)=>path(c,P(a,p),P(b,p),P(b,q),P(a,q));
     strip(-hh,39,color);strip(-hh-4,-hh+3,'#f6d9a5');strip(-hh+5,-hh+11,'#5f3e2f');
     strip(-25,30,'#334041');strip(26,40,'#ab8763');strip(39,50,'#d7bf94');
     const count=Math.ceil(Math.abs(b-a)/20);
     for(let j=0;j<count;j++){
       const x=a+((j+.23)/count)*(b-a),u=a+((j+.77)/count)*(b-a);
       for(let y=-hh+27;y<-58;y+=41){
         path('#3b3432',P(x,y),P(u,y),P(u,y+28),P(x,y+28));
         path('#f0daaf',P(x,y),P(u,y),P(u,y+4),P(x,y+4))
       }
       path('#e0caaa',P(x,-26),P(x+d*3,-26),P(x+d*3,32),P(x,32))
     }
     strip(-44,-36,'#f4e3b9');strip(-33,-19,i%2?'#496249':'#802e21')
   }
   const lampX=[337,42,350,87][k];
   fill(lampX,133,6,132,'#312d28');disk(lampX+3,129,11,'#3e3429');disk(lampX+3,129,8,'#f6dcb1');
   for(let i=0;i<4;i++){
     const x=(i*74+k*53+35)%350+29,y=225+13*(i%2),c=['#9b3726','#243948','#43513c','#e0c695'][i];
     disk(x,y-20,4,'#513426');fill(x-7,y-23,14,2,'#37281d');
     path(c,[x-4,y-16],[x+4,y-16],[x+8,y+5],[x-7,y+5]);fill(x-4,y+5,3,7,'#3d3029');fill(x+1,y+5,3,8,'#3d3029')
   }
   const car=[175,262,102,315][k];
   for(let u of [-21,21]){disk(car+u,257,10,'#352c28');disk(car+u,257,6,'#c4a96e')}
   fill(car-37,235,74,16,'#392b23');fill(car-20,218,43,20,'#3d3324');fill(car-17,222,34,11,'#b0aa8f');
   fill(car-24,215,52,4,'#241c16');fill(car-35,250,71,3,'#9e7130');
   for(let j=1;j<4;j++)fill(j*100,0,1,300,'#2a251a66');
   grain(400,300,2300,.22)
 })
 box(turf,(w,h)=>{
   fill(0,0,w,h,'#bbb98f');grain(w,h,11000,.29);
   for(let j=0;j<1800;j++)fill(rand()*w,rand()*h,1,7,j&1?'#e3efbd35':'#30492233')
 })
 box(timber,(w,h)=>{
   fill(0,0,w,h,'#baa483');
   for(let j=0;j<8;j++){
     fill(j*32,0,3,h,'#403b36');fill(j*32+3,0,3,h,'#fef0d358');
     for(let k=0;k<17;k++)fill(j*32+rand()*28,rand()*h,rand()*4,rand()*110,'#342c2315')
   }
   grain(w,h,1700,.12)
 })
 for(const t of [lobby,diner,office])box(t,(w,h)=>{
   fade(0,0,w,h,'#11171b','#425359');
   if(t===office){
     for(let y=11;y<298;y+=9){
       fill(0,y,w,6,'#827a67');fill(0,y+1,w,2,'#d7cda969')
     }
     for(let x=34;x<512;x+=150)fill(x,0,4,292,'#3a332b77')
   }else{
     for(let i=0;i<3;i++){
       const x=92+158*i,y=39+16*(i%2);
       let glow=g.createRadialGradient(x,y,3,x,y,104);glow.addColorStop(0,'#ffd193ab');glow.addColorStop(1,'#e0ae6500');
       fill(x-102,y-101,204,202,glow);fill(x-30,y,60,4,'#ffedb4')
     }
     if(t===lobby){
       fill(0,98,w,170,'#391817');
       for(let x=0;x<512;x+=25)fill(x,98,9,160,'#5e2d26');
       fill(170,88,173,107,'#251b18');text('BOX OFFICE',256,131,22,155,'#ffd286');
       fill(0,227,w,77,'#4a2a1c');fill(0,224,w,6,'#efbe74')
     }else{
       for(let i=0;i<4;i++){
         let x=21+i*135,y=161+i%2*26;
         fill(x,y,59,109,'#814834');fill(x+8,y+9,45,78,'#2b1815');
         fill(x+42,y+82,83,12,'#a6784f');fill(x+79,y+94,12,59,'#713b25');
         fill(x+76,y+52,14,29,'#d6be84');disk(x+85,y+48,16,'#626343')
       }
     }
   }
   fade(0,0,w,h,'#6a93b36b','#355f710a');
   for(let x=0;x<500;x+=73){let y=113+rand()*72;fill(x,y,94,106,'#1b2c3461');fill(x,y-6,91,7,'#28384075')}
   for(let i=0;i<60;i++)disk(rand()*w,100+rand()*33,rand()*48,'#1c352e26');
   fill(0,277,w,46,'#96a19d59');g.save();g.transform(1,0,-.39,1,0,0);
   for(let x of [76,94,259,475])fill(x,0,x%56+9,375,'#d6f3ff2e');g.restore();
   fade(0,0,w,41,'#05121ba1','#16222a00');grain(w,h,700,.08)
 })
 // Keep linework and type on the shared atlas. Five rows of five panels
 // leave the southeast corner to the Harvester Inn. Narrow glass transoms
 // sit below the panels, in the 40 px strip left above the window paintings.
 let n=0;
 function sign(name,bg,ink,style,num){
   const j=n++, tile=[390*(j%5),1280+72*Math.floor(j/5),390,72], transom=[64*j,1640,64,40];
   if(j>22)throw Error('Store lettering exceeds the downtown atlas.');
   const chalk='#fff9e8',color=hex(ink),night='#202429';
   box(transom,()=>{g.scale(.8,1);const w=80,h=40;
     fade(0,0,w,h,'#102128','#38484b');
     text(String(num),40,22,27,61,'#fffbea','bold','serif')
   });
   box(tile,()=>{g.scale(.975,.8);const w=400,h=90;
     const word=(t,x,y,s,size,c=color,font='bold',family='sans-serif')=>text(t,x,y,s,size,c,font,family);
     const rule=(a,b,c,d,size,paint)=>{
       g.lineWidth=size;g.strokeStyle=paint;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()
     };
     function ring(x,y,r,color,weight=3){
       g.lineWidth=weight;g.strokeStyle=color;g.beginPath();g.arc(x,y,r,0,2*PI);g.stroke()
     }
     fill(0,0,w,h,hex(bg));fade(0,0,w,h,'#fff1','#0f09131e');
     if(style==='theatre'){
       fade(0,0,w,h,'#fff9da','#e5dcc5');
       for(let i=0;i<h;i+=14)fill(0,i,w,1,'#89736688');
       word('M A J E S T I C   T H E A T R E',200,29,24,358,night,'bold','monospace');
       word('62 N MAIN   •   CANTON IL',200,64,22,350,night,'bold','monospace');return
     }
     if(style==='jeweler'){
       for(const a of [0,1,2,3]){
         const x=16+a*18;rule(x,35,43,68,2.6,color);
         if(a<3)rule(x,35,x+9,22,2,color)
       }
       rule(16,35,70,35,3,color);rule(25,22,61,22,3,color);rule(61,22,70,35,2,color);
       word('FULLER’S',227,35,49,280,color,'bold','serif');word('J E W E L R Y',227,70,21,235)
     }else if(style==='civic'){
       for(let i=0;i<4;i++)fill(19+i*19,40,9,27,chalk);
       rule(13,72,92,72,4,chalk);rule(13,35,92,35,4,chalk);rule(13,32,53,14,4,chalk);rule(53,14,92,32,4,chalk);
       word('C A N T O N',242,34,42,273,chalk,'bold','serif');word('AREA CHAMBER OF COMMERCE',242,68,18,278,chalk)
     }else if(style==='rae'){
       ring(52,45,33,chalk);word('gr',52,42,38,47,chalk,'italic','serif');
       word(name,233,47,51,269,'#ffffff','italic','serif')
     }else if(style==='di'){
       for(const i of [-1,1]){
         rule(200+65*i,46,200+152*i,46,2,color);ring(200+154*i,39,7,color,2);
         ring(200+124*i,51,5,color,2)
       }
       word('Di’s',200,34,52,117,color,'italic bold','serif');word('B O U T I Q U E',200,70,19,202,color,'normal','serif')
     }else if(style==='emporium'){
       word('ORENDORFF EMPORIUM',200,44,41,365,chalk,'bold','serif');
       for(let y of [11,76])fill(18,y,364,2,chalk)
     }else if(style==='camino'){
       for(let i=0;i<29;i++){
         const x=13+i*13;fill(x,10,10,6,i%2?chalk:'#f5b433');fill(x,74,10,6,i%2?'#f5b433':chalk)
       }
       word(name,201,49,45,350,night,'bold','serif');word(name,199,46,45,350,'#ffdd84','bold','serif')
     }else if(style==='pc'){
       ring(43,45,30,'#78cdee',3);fill(24,28,38,27,chalk);fill(27,31,32,21,'#137ca9');
       fill(39,55,8,5,chalk);fill(31,60,24,3,chalk);word(name,233,47,45,287,chalk,'900')
     }else if(style==='tree'){
       for(const [x,y,r] of [[33,32,15],[54,24,14],[69,40,15],[46,43,13]])disk(x,y,r,'#b0cd8d');
       rule(51,71,51,28,4,chalk);rule(51,55,33,34,3,chalk);rule(51,51,66,38,3,chalk);
       word(name,232,45,40,291,chalk,'italic','serif')
     }else if(style==='games'){
       word(name,201,49,49,369,'#673b21','italic 900');word(name,199,44,49,369,color,'italic 900')
     }else if(style==='clinic'){
       word('ADVANCED',200,32,45,290,color,'italic 900');word('REHAB & SPORTS MEDICINE',200,67,21,329,'#2a5366')
     }else if(style==='tea'){
       fill(32,30,37,41,'#dab186');fill(27,25,46,6,chalk);rule(53,25,62,9,4,chalk);
       for(let i=0;i<6;i++)disk(39+i%3*11,54+Math.floor(i/3)*10,4,night);
       word(name,236,46,49,284,chalk,'italic bold','serif')
     }else if(style==='sport'){
       for(const i of [20,30,370,380])fill(i,13,5,64,chalk);
       word(name,200,45,46,310,chalk,'900')
     }else if(style==='resale'){
       word('Odds & Ends',200,32,43,294,chalk,'italic bold','serif');word('R E S A L E',200,68,19,189)
     }else{
       g.strokeStyle=color;g.lineWidth=2.7;g.strokeRect(10,10,w-20,h-20);
       word(name,200,47,41,348,color,'bold','serif')
     }
     grain(w,h,340,.085)
   });
   return {tile,transom}
 }
 // Two tenants in the Orendorff, both marked on the glass below the shared fascia.
 const lettering=[[1170,1568,180,72],[1350,1568,180,72]];
 for(let i=0;i<2;i++)box(lettering[i],()=>{g.scale(180/164,72/83);const w=164,h=83;
   fill(0,0,w,h,i?'#182122':'#254238');
   if(i)for(let k=0;k<18;k++){
      const a=k*PI/9;g.beginPath();g.moveTo(82,41);g.lineTo(82+31*sin(a),41+31*cos(a));
      g.strokeStyle='#ecedd4';g.lineWidth=1;g.stroke();
      g.beginPath();g.arc(82,41,31,0,2*PI);g.stroke()
   }
   fill(7,19,150,46,i?'#182122':'#254238');
   text(i?'EATS':'Blessings',82,32,23,139,'#fffde9',i?'bold':'italic bold','serif');
   text(i?'ON THE STREET':'PRIMITIVES',82,54,13,133,'#fffde9')
 })
 // The hotel sign, American and state flags share the last swatches of the atlas.
 box(innSign,()=>{
   fade(0,0,512,96,'#ede0c4','#fff6e2');
   text('CANTON HARVESTER INN',257,56,47,494,'#bea688','bold','serif');
   text('CANTON HARVESTER INN',256,54,47,494,'#302623','bold','serif')
 })
 box(innFlag,(w,h)=>{
   fill(0,0,w,h,'#fff8ef');
   for(let i=0;i<13;i+=2)fill(0,h*i/13,w,h/13,'#bf2533');
   fill(0,0,w*.409,h*7/13,'#182e61');
   for(let y=0;y<9;y++)for(let x=0;x<6-(y%2);x++)disk(10+x*16.6+y%2*8,5+y*7.3,2.34,'#fff8ed');
 })
 box(ilFlag,(w,h)=>{
   fill(0,0,w,h,'#fff9eb');
   disk(95,43,18,'#c38b38');disk(73,66,22,'#566746');
   g.fillStyle='#6d4532';g.beginPath();g.moveTo(38,22);g.lineTo(79,38);g.lineTo(114,30);g.lineTo(85,68);
   g.lineTo(69,76);g.closePath();g.fill();
   fill(58,50,30,26,'#fff');for(let i=0;i<4;i++)fill(58+8*i,50,5,26,'#b32c27');
   fill(58,48,30,9,'#2a3f69');
   disk(73,36,8,'#fff');text('ILLINOIS',80,105,21,130,'#273956','bold','serif');
 })
 box(innGlass,(w,h)=>{
   fade(0,0,w,h,'#26313b','#657582');
   for(let x=0;x<91;x+=9){
     fill(x,0,9,h,x%2?'#afa68dcf':'#b7ad9aef');
     fill(w-x-9,0,9,h,x%2?'#afa68dca':'#b7ad9af5')
   }
   fill(0,0,w,33,'#867c70');fill(0,33,w,3,'#463e38');
   fade(0,0,w,h,'#68849677','#19263126');
   for(let x=0;x<256;x+=12)fill(x,73+rand()*25,25,110,'#29383a56');
   g.save();g.transform(1,0,-.4,1,0,0);fill(167,0,62,h,'#acdbef28');fill(235,0,13,h,'#bfecf732');g.restore();
   fill(0,45,w,4,'#eadcca');fill(0,49,w,2,'#1f2022');
   fade(0,0,w,53,'#100b0abe','#13141400')
 })
 box(innPavement,(w,h)=>{
   fill(0,0,w,h,'#b6b6b9');grain(w,h,3400,.16);
   for(let y=0;y<5;y++)disk(rand()*w,rand()*h,3+rand()*5,'#22161114')
 })

 return {atlas,sign,lettering,views}
}

export function makeDowntown(scene,terrain,low){
 const ground=terrain.ground, {atlas,sign,lettering,views}=textures(scene,low);
 const buffers=new Map(), blocks=[];
 const surface=new B.StandardMaterial('Square · masonry and glass',scene);
 surface.diffuseTexture=atlas;surface.specularColor=new B.Color3(.04,.037,.035);
 surface.ambientColor=new B.Color3(.2,.2,.2);surface.maxSimultaneousLights=2;
 const lamp=new B.StandardMaterial('Majestic · marquee bulbs',scene);
 lamp.diffuseTexture=atlas;lamp.emissiveTexture=atlas;lamp.emissiveColor=new B.Color3(.54,.52,.49);
 lamp.specularColor=new B.Color3(.08,.07,.065);lamp.maxSimultaneousLights=1;
 function batch(name,range,mat=surface,caster=false){
   const a={name,range,mat,caster,pos:[],idx:[],color:[],uv:[]};buffers.set(name,a);return a
 }
 const main=batch('Square · historic street walls',low?251:390),
   fine=batch('Square · joinery and cast iron',low?89:143),
   theater=batch('Majestic · ticket lobby and marquee',low?265:410,surface,true),
   bulbs=batch('Majestic · bulbs and posters',low?162:265,lamp),
   plaza=batch('Opera House Plaza · entry and stage',low?236:373,surface,true),
   paving=batch('Opera House Plaza · landscaping',low?161:263);
 let buf=main;
 function quad(a,b,c,d,rgb=white,t=solid,oc=1,top=1,left=0,right=1){
   const [x,y,w,h]=t, l=(x+3+left*(w-6))/2048, r=(x+3+right*(w-6))/2048,
       v=1-(y+h-3)/2048, u=1-(y+3)/2048, i=buf.pos.length/3;
   const R=(rgb>>16)/255,G=((rgb>>8)&255)/255,D=(rgb&255)/255;
   buf.pos.push(...a,...b,...c);buf.idx.push(i,i+1,i+2);buf.uv.push(l,v,r,v,r,u);
   buf.color.push(R*oc,G*oc,D*oc,1,R*oc,G*oc,D*oc,1,R*top,G*top,D*top,1);
   if(d){buf.pos.push(...d);buf.idx.push(i,i+2,i+3);buf.uv.push(l,u);buf.color.push(R*top,G*top,D*top,1)}
 }
 // Local X goes to the spectator's right. Depth increases toward the street.
 let pt;
 function frame(x,z,U,V,Y=ground(x,z)){
   pt=(u,y,w=0)=>[x+u*U+w*V,y+Y,z+u*V-w*U]
 }
 function face(a,b,y,h,w,rgb,t=solid,oc=1,top=1){
   quad(pt(a,y,w),pt(b,y,w),pt(b,h,w),pt(a,h,w),rgb,t,oc,top)
 }
 function block(a,b,y,h,back,front,rgb,t=solid,both=false){
   face(a,b,y,h,front,rgb,t,.84,1);
   quad(pt(a,y,back),pt(a,y,front),pt(a,h,front),pt(a,h,back),rgb,t,.68,.93);
   quad(pt(b,y,front),pt(b,y,back),pt(b,h,back),pt(b,h,front),rgb,t,.78,.96);
   quad(pt(a,h,front),pt(b,h,front),pt(b,h,back),pt(a,h,back),rgb,solid,.92,.89);
   if(both||!low)quad(pt(a,y,back),pt(b,y,back),pt(b,y,front),pt(a,y,front),rgb,solid,.56,.63);
   if(both)face(b,a,y,h,back,rgb,t,.74,.88)
 }
 function plinth(x,y,z,r,d,h,c,t=solid){block(x-r,x+r,y,y+h,z-d,z+d,c,t,true)}
 function post(x,y,z,r,h,c,w=r,N=low?6:10){
   for(let i=0;i<N;i++){
     const a=i*2*PI/N,b=(i+1)*2*PI/N;
     const p=(u,dy,R)=>pt(x+sin(u)*R,y+dy,z+cos(u)*R);
     quad(p(a,0,r),p(b,0,r),p(b,h,w),p(a,h,w),c,solid,.75,1)
   }
 }
 // Ground-following paving is split into panels to follow the relief grid.
 function mat(x,z,X,Z,c,t=solid,raise=.036){
   const p=(x,z)=>[x,ground(x,z)+raise,z];
   const m=Math.ceil((X-x)/2.5),n=Math.ceil((Z-z)/2.5);
   for(let i=0;i<m;i++)for(let j=0;j<n;j++){
     const a=x+(X-x)*i/m,b=x+(X-x)*(i+1)/m,q=z+(Z-z)*j/n,r=z+(Z-z)*(j+1)/n;
     quad(p(a,q),p(b,q),p(b,r),p(a,r),c,t,.94,1)
   }
 }
 function door(x,d=0){
   const l=x-.575,r=x+.575;
   face(l-.08,r+.08,.01,2.95,d+.19,iron);
   face(l+.06,r-.06,.2,2.23,d+.22,0xc7c6bf,glass[0],.78,1);
   face(l+.05,r-.05,2.34,2.88,d+.22,0xc1d2d4,panes[0]);
   face(l+.07,r-.07,.84,.9,d+.24,0xa09887);
   buf=fine;block(r-.20,r-.15,.81,1.27,d+.2,d+.34,brass);
   block(l-.12,r+.12,-.14,.066,d+.14,d+.58,0xccbda6);buf=main
 }
 function frontage(width,cap,seed,label,tint,bg,style,num,entry,cols,shade,crown){
   const w=width*.5, emporium=style==='emporium', randolph=style==='randolph',
     blouse=style==='di'||style==='rae',
     awningInk=style==='di'?0x8c3047:style==='games'?0xaf301e:style==='clinic'?0xa62430:0xffebb9,
     border=emporium?0xf1eee1:style==='rae'?0x292a2a:randolph?0xf1dcc1:[trim,0xd6b697,0xe5ccac][crown],
     dark=emporium?0x295343:style==='clinic'?0x595f62:0x22282a,
     art=label?sign(label,bg,awningInk,style,num):null;
   const doorX=(entry-.5)*width;
   buf=main;
   const count=Math.ceil(width/4.6),rows=Math.ceil((cap+1)/3.6);
   for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
     const a=-w+i*width/count,b=a+width/count;
     face(a,b,-.7+(cap+.7)*j/rows,-.7+(cap+.7)*(j+1)/rows,.08,
       tint,brick,j===0?.51:.99,j===rows-1?.85:.98)
   }
   block(-w,w,cap-.27,cap+.05,.02,.38,border);
   if(crown)block(-w,w,cap-.82,cap-.7,.03,.25,tint);
   if(crown===2)block(-w,w,cap-.36,cap-.23,.12,.49,border);
   block(-w,w,3.86,4.03,.005,.35,border);
   for(let k of [-1,1]){
     const x=k*(w-.16);
     block(x-.16,x+.16,-.45,cap-.18,.05,.21,randolph?border:tint,stone);
     block(x-.18,x+.18,-.34,.51,.09,.29,border)
   }
   face(-w+.28,w-.28,-.4,.44,.13,dark,stone,.38,.95);
   const food=style==='tea'||style==='camino'||style==='sport';
   const officeGlass=['office','civic','finance','clinic','tree','randolph'].includes(style);
   for(let [a,b,k] of [[-w+.33,doorX-.66,0],[doorX+.66,w-.33,1]]){
     if(b-a<.3)continue;
     const n=Math.ceil((b-a)/2.88),span=(b-a)/n;
     for(let i=0;i<n;i++){
       const x=a+span*i;
       let tex=food?diner:blouse?(i%2===0?displays.gown:glass[1]):officeGlass?office:glass[0];
       if(displays[style])tex=displays[style];
       if(emporium)tex=k===1?diner:glass[0];
       const rgb=[0xe7eff5,0xffedcc,0xffe5d7,0xdee9e1][(i+seed)%4],flip=(seed+i+k)%2;
       quad(pt(x,.33,.22),pt(x+span,.33,.22),pt(x+span,2.92,.22),pt(x,2.92,.22),rgb,tex,1,.87,flip,1-flip);
       face(x,x+span,2.34,2.42,.245,dark);face(x,x+.06,.33,2.93,.247,dark);
       if(!low){
         buf=fine;
         if(officeGlass)face(x+span*.5,x+span*.5+.045,.33,2.93,.25,dark);
         if(emporium||randolph){
           block(x,x+.104,.33,2.96,.21,.31,dark);
           for(let t=0;t<4;t++)face(x+t*span/4,x+t*span/4+.038,2.42,2.93,.252,border)
         }
         buf=main
       }
     }
     if(emporium){
       const m=(a+b)*.5;face(m-.82,m+.82,1.24,2.02,.268,white,lettering[k])
     }
     block(a,b,.24,.35,.1,.3,border);
   }
   door(doorX,-.065);
   if(art)face(doorX-.407,doorX+.407,2.37,2.78,.2,white,art.transom);
   for(const d of [-1,1]){
     const x=doorX+.645*d;
     block(x-.046,x+.046,-.18,2.96,.125,.29,dark)
   }
   const fascia=style==='games'?0x4a362c:style==='finance'?0x463831:bg;
   block(-w+.17,w-.17,2.91,3.86,.07,.26,fascia);
   if(label){
     const wide=min(w-.4,style==='di'?1.59:style==='tea'?1.93:label.length*.16+.8);
     const level=randolph?cap-.97:3.39;
     if(randolph||bg!==fascia){
       block(-wide-.061,wide+.061,level-.44,level+.44,.082,.306,bg)
     }
     face(-wide,wide,level-.396,level+.396,.325,white,art.tile)
   }
   const floors=(randolph?1:cap>10.17?2:1);
   for(let j=0;j<floors;j++){
     const y=randolph?5.18:4.57+(cap-5.17)*j/floors;
     const H=randolph?min(3.39,cap-y-2.25):min(2.45,(cap-5.17)/floors-.62);
     for(let i=0;i<cols;i++){
       const x=(width-.42)*((i+.5)/cols-.5),r=min(randolph?.815:.684,width/cols*.285);
       face(x-r-.08,x+r+.08,y-.05,y+H+.04,.112,0x302a25);
       face(x-r,x+r,y,y+H,.137,white,panes[(seed+2*i+j+i%3)%2]);
       block(x-r-.13,x+r+.13,y-.135,y,.1,.31,border);
       const rim=randolph?.29:.17;
       face(x-r-.12,x+r+.12,y+H,y+H+rim,.16,border);
       if(crown===1){
         quad(pt(x-r-.12,y+H+.17,.16),pt(x+r+.12,y+H+.17,.16),pt(x,y+H+.39,.16),null,border);
       }
       if(crown===2){
         const z=y+H+.04;
         for(let k=0;k<8;k++){
           const p=(v,ext)=>pt(x+(r+ext)*cos(v*PI/8),z+(.18+ext)*sin(v*PI/8),.197);
           quad(p(k,0),p(k,.18),p(k+1,.18),p(k+1,0),k===3||k===4?0xffe4bb:border)
         }
       }
       if(!low){
         buf=fine;
         for(let t of [-1,1])block(x+r*t-.038,x+r*t+.038,y,y+H,.12,.22,border);
         if(!crown)block(x-r-.15,x+r+.15,y+H+.06,y+H+.18,.13,.29,border);
         face(x-r-.1,x+r+.1,y-.38,y-.14,.115,randolph?0xc69f74:0x684635,solid,1,.54);
         buf=main
       }
     }
   }
   if(shade){
     const a=-w+.29,b=w-.29,run=style==='tea'?1.64:1.28;
     const awning=(l,r,c,f)=>{
       quad(pt(l,2.55,run+f),pt(r,2.55,run+f),pt(r,3.01,.22+f),pt(l,3.01,.22+f),c,solid,.93,1);
       face(l,r,2.32,2.55,run+f,c)
     };
     awning(a,b,shade,0);
     face(a,b,2.31,2.35,run+.022,trim);
     for(let k of [-1,1]){
       const x=k*(w-.29);
       quad(pt(x,2.55,k>0?run:.22),pt(x,2.55,k>0?.22:run),pt(x,3.01,.22),null,shade)
     }
     if(style==='di')for(let x=a+.18;x<b-.2;x+=.56)awning(x,x+.14,trim,.017)
   }
   buf=fine;
   if(!low&&crown)for(let x=-w+.22;x<w-.2;x+=.59)block(x-.075,x+.075,cap-.55,cap-.26,.08,.3,border);
   if(!low&&art){
     for(const k of [-1,1]){
       const x=k*min(w-.62,2.52);
       block(x-.023,x+.023,3.92,3.976,.31,.82,dark);
       block(x-.102,x+.102,3.793,3.922,.74,.947,dark);
       face(x-.083,x+.083,3.786,3.832,.96,0xffdd96)
     }
   }
   buf=main
 }
 // Art Deco front. Reference is the city's photograph of the reopened Majestic.
 const film=sign('',0,0,'theatre',62).tile;
 function majestic(width,cap){
   buf=theater;
   const w=width*.5,clay=0x8a4934,cream=0xead0a3,honey=0xe9ad54;
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     const a=-w+i*width/3,b=a+width/3;
     face(a,b,-.45+(cap+.45)*j/3,-.45+(cap+.45)*(j+1)/3,.091,clay,brick,j===0?.5:.98,.95)
   }
   for(let k=0;k<2;k++){
     face(-4.95,4.95,4+k*(cap-4)/2,4+(k+1)*(cap-4)/2,.15,0xf3dcb6,ashlar);
   }
   for(let i=-4;i<=4;i++)block(i-.05,i+.05,4.9,cap-.17,.09,.25,cream);
   block(-w,w,cap-.2,cap+.13,0,.34,cream);
   for(let side of [-1,1]){
     for(let i=0;i<3;i++){
       const x=side*(4.03+.38*i),height=cap+.74-i*.5;
       block(x-.21,x+.21,2.76,height,.14,1.13-i*.18,cream,stone);
       block(x-.19,x+.19,5.32,height-.28,1.13-i*.18,1.21-i*.18,honey);
       block(x-.053,x+.053,5.58,height-.56,1.21-i*.18,1.25-i*.18,0xbf743a)
     }
     const u=side*(w+5)*.5;
     for(let y of [5.18,8.36]){
       face(u-.72,u+.72,y,y+2.11,.156,white,panes[0]);
       block(u-.84,u+.84,y-.17,y,.13,.36,cream)
     }
     const x=side*5.69;
     block(x-.75,x+.75,.38,2.64,.15,.36,0x312923);
     block(x-.67,x+.67,.49,2.55,.37,.393,brass);
     buf=bulbs;face(x-.61,x+.61,.54,2.49,.42,white,poster[side>0?1:0]);buf=theater;
     face(u-.65,u+.65,.36,2.69,.125,white,glass[1]);
     block(side*4.58-.24,side*4.58+.24,-.53,3.15,.02,.76,0xa05039,brick)
   }
   block(-4.37,4.37,-.3,3.03,.12,.23,iron);
   for(let i=-3;i<=3;i++){
     const x=i*1.16;
     face(x-.525,x+.525,.17,2.24,.27,0xfcddc5,lobby);
     block(x-.59,x-.54,.03,2.74,.22,.31,0xa68155);
     face(x-.53,x+.53,.82,.91,.297,brass);
     face(x-.53,x+.53,2.36,2.71,.27,0xf7d7a9,office)
   }
   block(-4.31,4.31,2.72,3.01,.21,2.37,0x753525);
   const span=3.65, radius=1.17, z=2.15;
   // Continuous curved ribbon with side returns and enameled courses.
   const path=[[-span-radius,.14]];
   for(let k=0;k<=7;k++)path.push([-span-radius*cos(k*PI/14),z+radius*sin(k*PI/14)]);
   for(let k=0;k<=7;k++)path.push([span+radius*sin(k*PI/14),z+radius*cos(k*PI/14)]);
   path.push([span+radius,.14]);
   for(let i=0;i<path.length-1;i++){
     const [a,d]=path[i],[b,e]=path[i+1],front=i===8;
     function ribbon(y,h,c,t=solid){
       quad(pt(a,y,d),pt(b,y,e),pt(b,h,e),pt(a,h,d),c,t)
     }
     buf=theater;
     ribbon(2.8,2.92,0x781e16);ribbon(2.92,3.05,brass);ribbon(4.08,4.19,0x872318);
     ribbon(4.19,4.31,brass);ribbon(5.59,5.7,0x853321);ribbon(5.7,5.9,brass);
     buf=bulbs;
     ribbon(3.05,4.08,front?white:light,front?film:solid);
     ribbon(4.31,5.59,front?white:honey,front?marquee:solid);
     buf=theater;
     quad(pt(a,5.9,d),pt(b,5.9,e),pt(0,5.9,.17),null,0x8f5632);
     quad(pt(b,2.8,e),pt(a,2.8,d),pt(0,2.8,.17),null,0x713f2d)
   }
   buf=bulbs;
   for(let i=0;i<36;i++){
     const u=-3.57+i*.204;
     for(let h of [2.98,4.23,5.8])face(u-.047,u+.047,h-.044,h+.044,3.337,light)
   }
   buf=theater;
   for(let i=-2;i<=2;i++)block(-1.75+i*.13,1.75-i*.13,5.88+(i+2)*.16,6.05+(i+2)*.16,.16,2.1-i*.27,i%2?brass:cream);
   buf=main
 }
 // The positions along each eave follow the individual roof seams in
 // Canton NAIP. Successive shops share one massing polygon on each block.
 // A row entry holds its endpoint, lettering, masonry, fascia, address,
 // door fraction, upper bays, fabric shade and cornice profile.
 function row(x,z,X,Z,top,stores){
   const len=hypot(X-x,Z-z),U=(X-x)/len,V=(Z-z)/len;
   let a=0;
   stores.forEach(([end,style,label,tint,bg,num,entry,cols,shade,crown],i)=>{
     const b=end||len,u=(a+b)/2,px=x+u*U,pz=z+u*V,y=ground(px,pz);
     frame(px,pz,U,V,y);
     const cap=top-y+.08+(i%3)*.22;
     if(style==='theatre'){a=b;return}
     else frontage(b-a,cap,i+Math.round(abs(x+z)),label,tint,bg,style,num,entry,cols,shade,crown);
     a=b
   })
 }
 // 1979 • North Main. 74 houses the Emporium's two businesses.
 row(-42.18,-3.11,-42.35,68.4,12.48,[
   [8.5,'jeweler','FULLER’S JEWELRY',0xab5840,0x163f36,46,.5,3,0,2],
   [15.5,'civic','CANTON AREA CHAMBER',0xab644b,0x17273b,48,.174,2,0,1],
   [24.7,'rae','Georgia Rae’s',0x39373a,0x16171a,54,.49,3,0,0],
   [40.65,'theatre'],
   [48.85,'di','Di’s Boutique',0xc6977a,0xefe6d7,70,.76,3,0x802b45,2],
   [59.8,'emporium','ORENDORFF EMPORIUM',0xe0decd,0x145441,74,.5,4,0,1],
   [0,'camino','CAMINO REAL',0xb35a3f,0x83271a,82,.38,4,0x9c3324,0]
 ]);
 // 3537 • East Side Square, from Opera House Plaza south toward Elm.

 // 1613 • The north shoulder of Opera House Plaza.

 // 3179, 6557 and 2678 • South edge of Elm, east to west within each polygon.


 makeElmFront({ground,low,atlas,sign,frame,face,block,quad,pt:(...a)=>pt(...a),fine:v=>{buf=v?fine:main},brick,solid,glass,panes});
 buf=main;
 // Opera House Plaza, 45 East Side Square. Local south points toward positive u.
 const Z=10.5, sandstone=0xb46c50, capstone=0xd38a62, oxblood=0x8b4838, steel=0x292827;
 function barrier(x,z,w,d){blocks.push([x-w,z-d,x+w,z+d])}
 function arch(x,z,y,R,r,d,w,color,N=20,masonry=false){
   const A=(angle,s,dist)=>pt(x+cos(angle)*s,y+sin(angle)*s,z+dist);
   for(let k=0;k<N;k++){
     const a=k*PI/N,b=(k+1)*PI/N;
     let t=masonry?stone:solid,c=masonry?[color,0xb77356,0xad6248,0xc17659][k%4]:color;
     quad(A(a,r,w),A(a,R,w),A(b,R,w),A(b,r,w),c,t,.9,1);
     quad(A(a,R,-d),A(a,r,-d),A(b,r,-d),A(b,R,-d),c,t,.83,.95);
     quad(A(a,r,-d),A(a,r,w),A(b,r,w),A(b,r,-d),color,solid,.48,.66);
     quad(A(a,R,w),A(a,R,-d),A(b,R,-d),A(b,R,w),color);
     if(masonry){
       quad(A(a,r,w+.008),A(a,R,w+.008),A(a+.007,R,w+.008),A(a+.007,r,w+.008),oxblood)
     }
   }
 }
 function column(x,z,half,H,middle){
   const th=half*.92;
   plinth(x,-.32,z,half+.075,th+.085,.83,oxblood,stone);
   plinth(x,.48,z,half+.033,th+.119,.16,capstone);
   plinth(x,.64,z,half,th,H-.7,sandstone,stone);
   for(let h=1.1;h<H-.3;h+=.53)plinth(x,h,z,half+.01,th+.017,.032,oxblood);
   plinth(x,H-.22,z,half+.045,th+.045,.14,oxblood);
   plinth(x,H-.08,z,half+.1,th+.1,.165,capstone);
   if(!middle){
     plinth(x,H+.085,z,half+.064,th+.064,.11,oxblood);
     const p=pt(x,H+.69,z),a=half+.084,b=th+.084;
     const v=[[x-a,z+b],[x+a,z+b],[x+a,z-b],[x-a,z-b]].map(([u,v])=>pt(u,H+.195,v));
     for(let k=0;k<4;k++)quad(v[k],v[(k+1)%4],p,null,capstone)
   }
   barrier(38-z,Z-x,th+.06,half+.06)
 }
 buf=plaza;
 frame(38,Z,0,-1);
 for(let s of [-1,1]){
   column(s*2.39,0,.56,3.29,true);
   column(s*8.59,-.43,.54,3.36,false);
   const x=s*1.895;
   post(x,.47,.36,.2,2.53,capstone,.185,12);
   for(let y of [.51,.69,2.84,2.97,3.16])plinth(x,y,.36,.236,.245,.105,capstone);
   // Red sandstone seat wall, with individual cap courses.
   for(let i=0;i<5;i++){
     const u=s*(3.5+i*1.007);
     plinth(u,-.28,-.38,.504,.29,.71,oxblood,brick);
     plinth(u,.43,-.38,.498,.337,.098,capstone)
   }
   barrier(38.38,Z-5.5*s,.315,2.55)
 }
 // Solid spandrels outside the curved opening, with the voussoirs proud of the wall.
 for(let i=0;i<24;i++){
   const a=i*PI/24,b=(i+1)*PI/24;
   const u=2.78*cos(a),v=2.78*cos(b),h=3.26+2.56*sin(a),j=3.26+2.56*sin(b);
   for(const d of [-.445,.445]){
     const p=pt(v,j,d),q=pt(u,h,d),r=pt(u,6.05,d),s=pt(v,6.05,d);
     if(d>0)quad(p,q,r,s,0xa96649,stone);
     else quad(q,p,s,r,0x95563d,stone);
   }
 }
 arch(0,0,3.26,2.78,1.81,.5,.55,sandstone,25,true);
 arch(0,0,3.26,2.13,1.87,.54,.67,capstone,26);
 arch(0,0,3.26,2.66,2.56,.54,.648,oxblood,24);
 arch(0,0,3.26,2.83,2.72,.54,.67,capstone,24);
 for(let s of [-1,1]){
   const u=s*2.57;
   plinth(u,3.3,0,.26,.53,2.75,sandstone,stone);
   plinth(u,3.45,0,.18,.58,.5,oxblood,stone);
   plinth(u,3.59,0,.116,.61,.226,capstone,stone);
   plinth(u,5.07,0,.37,.55,.94,sandstone,stone);
   plinth(s*1.69,5.58,0,.8,.55,.49,sandstone,stone);
 }
 plinth(0,5.98,0,2.83,.55,.81,sandstone,stone);
 plinth(0,5.95,0,2.99,.64,.16,capstone);
 plinth(0,6.78,0,2.96,.62,.11,oxblood);
 plinth(0,6.89,0,3.05,.705,.13,capstone);
 face(-2.46,2.46,6.09,6.79,.589,white,gateway);
 face(2.46,-2.46,6.09,6.79,-.589,white,gateway);
 plinth(0,5.32,0,.185,.714,.64,capstone,stone);
 plinth(0,5.73,0,.245,.74,.18,capstone);
 // Shaded walk to the theater. Repeating iron ribs behind the sandstone entry.
 for(let i=0;i<5;i++){
   const x=41+i*3.54;
   frame(x,Z,0,-1);
   for(let s of [-1,1]){
     plinth(s*2.1,-.24,0,.17,.17,.63,0x96877a);
     plinth(s*2.1,.34,0,.097,.097,2.66,steel);
     barrier(x,Z-2.1*s,.13,.13)
   }
   arch(0,0,2.99,2.2,2,.081,.081,steel,14);
   if(!low){
     for(let s of [-1,1])plinth(s*2.1,2.87,0,.165,.172,.15,steel);
     arch(0,0,2.99,1.96,1.925,.035,.035,steel,14)
   }
 }
 frame(48.1,Z,0,-1);
 for(let u of [-2.1,2.1,0])plinth(u,u===0?5.06:2.91,0,.055,7.22,.092,steel);
 // Raised amphitheater and twin-slope roof. Side wings, pilasters and trim.
 frame(78.2,Z,0,-1);
 barrier(83.9,Z,6.18,10.25);
 plinth(0,-.52,-5.9,10.25,6.2,1.24,oxblood,brick);
 plinth(0,.72,-5.9,10.4,6.36,.18,0xbba994,ashlar);
 for(let i=-3;i<=3;i++){
   quad(pt(i*2.0-1,.911,.29),pt(i*2.0+1,.911,.29),pt(i*2.0+1,.911,-9.26),pt(i*2.0-1,.911,-9.26),0xc69c73,timber,.86,.46);
 }
 plinth(0,.9,-10.72,10.25,1.34,4.67,0x844030,brick);
 plinth(0,.9,-9.25,6.14,.16,4.99,0x693627,brick);
 quad(pt(-7.37,5.5,-9.69),pt(7.37,5.5,-9.69),pt(0,8.56,-9.69),null,0x643524,brick);
 for(let i=-3;i<=3;i++){
   plinth(i*1.7,4.34,-9.02,.12,.14,.39,steel);
   face(i*1.7-.084,i*1.7+.084,4.41,4.68,-8.87,0xcda563)
 }
 for(let s of [-1,1]){
   plinth(s*8.66,.89,-4.68,1.59,4.91,4.1,0xa15238,brick);
   plinth(s*8.66,4.99,-4.73,1.7,5.06,.17,trim);
   plinth(s*8.56,1.32,.28,.94,.075,2.54,0x3d342f,stone);
   plinth(s*8.56,1.39,.38,.79,.07,2.36,0x59362e);
   for(let d of [-8.9,-.13]){
     plinth(s*6.43,.89,d,.36,.37,4.94,0xb15e3e,brick);
     plinth(s*6.43,5.57,d,.44,.45,.27,trim)
   }
   for(let i=0;i<5;i++){
     const x=s*(4.98+i*.065);
     plinth(x,-.24,.61+i*.31,1.1,.17,1.03-i*.164,0xcbbfae)
   }
   barrier(76.75,Z-s*5.12,1.02,1.2);
 }
 for(const s of [-1,1]){
   const p=(u,d)=>pt(u*s,8.54-u*.37,d);
   const left=s>0?0:7.82,right=s>0?7.82:0;
   quad(p(left,1.38),p(right,1.38),p(right,-12.35),p(left,-12.35),0x4d4a45);
   quad(p(right,1.38),p(left,1.38),p(left,-12.35),p(right,-12.35),0x574435);
   const a=p(left,1.38),b=p(right,1.38),q=v=>[v[0],v[1]-.27,v[2]];
   quad(q(a),q(b),b,a,0x322d26);
   if(!low)for(let k=0;k<10;k++){
     const y=8.54-(k+.32)*.27,u=(k+.32)*.735*s;
     plinth(u,y,-5.43,.042,6.81,.06,0x68615b)
   }
 }
 quad(pt(-7.26,5.64,.67),pt(7.26,5.64,.67),pt(0,8.36,.67),null,0x79462e,brick);
 plinth(0,5.56,.73,7.63,.19,.28,steel);
 for(let i=-5;i<=5;i++){
   plinth(i,5.13,.38,.16,.21,.24,steel);
   plinth(i,5.37,.38,.043,.071,.27,steel);
   face(i-.095,i+.095,5.18,5.31,.61,0xe5c69a)
 }
 for(let i=0;i<4;i++)plinth(0,5.73,-1-i*2.47,6.7,.085,.17,steel);
 // Mural on the masonry side wall. Retain a broad open path through the site.
 frame(58.9,25.14,1,0);
 plinth(0,-.46,0,20.2,.21,8.84,0xb8b4a4,ashlar);barrier(58.9,25.14,20.2,.21);
 plinth(0,8.34,0,20.3,.29,.195,0x8f867a);
 face(-4.72,4.72,.45,8.09,.26,white,mural);
 buf=paving;
 mat(38.8,-3.12,77.9,24.91,0xd8cbbc,ashlar,.032);
 mat(38.8,8.79,76.74,12.21,0xe0d5c6,ashlar,.047);
 for(let s of [-1,1]){
   const a=Z+s*7.5,b=Z+s*10.08;
   mat(40.28,a-4.51,72.24,a+4.51,0x92b763,turf,.061);
   for(let i=0;i<6;i++){
     const x=43.8+i*5.1;
     frame(x,b,0,-1);
     for(let d of [-.22,.22])plinth(d,-.18,0,.074,1.17,.6,0x793d30);
     plinth(0,.4,0,.37,1.25,.115,0xd69a6d);
     barrier(x,b,1.25,.37)
   }
   for(let i=0;i<3;i++){
     const x=43.5+i*11.29,z=Z+5.6*s;
     frame(x,z,0,-1);barrier(x,z,.17,.17);
     post(0,-.12,0,.18,.65,steel,.145);post(0,.5,0,.091,2.69,steel,.063);
     post(0,3.16,0,.06,.28,steel,.23);post(0,3.44,0,.215,.55,light,.24);
     post(0,3.99,0,.29,.27,steel,.01);
     for(let u of [-.189,.188])plinth(u,3.4,.13,.024,.024,.61,steel)
   }
 }

 // 150 N Main. The hotel is four stories. Its address faces east, but the
 // drive-through portico and flags face north. 2025 NAIP shows that the
 // northernmost 11 m of the roof detection belongs to this open canopy.
 // The city photographs and the hotel's own entrance photo guide the bays.
 const inn=batch('Canton Harvester Inn · brick and limestone',low?340:492,surface,true);
 const detail=batch('Canton Harvester Inn · cornices, flags and lights',low?110:176);
 const forecourt=batch('Canton Harvester Inn · north drive',low?186:286);
 const innObstacles=[],addInn=(x,z,X,Z)=>innObstacles.push([x,z,X,Z]);
 function hotel(){
   const Y=ground(-55,169),cream=0xfff2d9,shale=0x72695a,wheat=0xefd39a,line=0xf6e9cd,brown=0x635848;
   const H=14.92,roof=0x969693;
   const view=(x,z,dx,dz)=>frame(x,z,dx,dz,Y);
   const west=-71.96,east=-40.56,south=139.31,north=162.24;
   const X=-55.22;
   buf=inn;
   // Flat roof, parapets and the raised skylight over the central atrium.
   const mass=(x,z,a,b)=>{
     addInn(x,z,a,b);
     quad([x,Y+H,z],[a,Y+H,z],[a,Y+H,b],[x,Y+H,b],roof,stone)
   }
   mass(west,south,east,north);mass(-73.46,148.7,west,north);mass(-65,north,-50.3,169);
   view(-56.3,150.9,1,0);
   plinth(0,H,0,2.12,2.91,.3,0x7b7972);
   plinth(0,H+.26,0,1.98,2.83,.32,0xb6c1be);
   for(let i=-3;i<=3;i++)plinth(0,H+.58,i*.78,1.98,.044,.036,0x5c6768);
   // Limestone nameboard and balustrade wrap all three exposed canopy faces.
   const deck=169;
   view(X,deck,-1,0);
   plinth(0,3.87,5.58,5,5.64,.64,cream);
   plinth(0,4.50,5.56,4.92,5.61,.084,roof);
   for(let s of [-1,1])for(let w of [1.29,10.36]){
     const x=s*4.31;
     block(x-.415,x+.415,-1.1,3.94,w-.418,w+.418,wheat,brick,true);
     for(let [h,r,d,col] of [[-.99,.502,.97,0xb9a991],[-.049,.514,.335,cream],[.32,.47,.109,line],[3.26,.456,.22,line],[3.46,.53,.31,cream],[3.76,.567,.134,shale]]){
       plinth(x,h,w,r,r,d,col)
     }
     addInn(X-x-.49,deck+w-.49,X-x+.49,deck+w+.49)
   }
   for(let s of [-1,1]){
     const x=s*3.13;
     post(x,-.12,1.68,.285,.62,0x433531,.403);
     post(x,.49,1.68,.47,.33,0x374725,.39);
     post(x,.82,1.68,.39,.34,0x556438,.06);
     addInn(X-x-.36,170.3,X-x+.36,171.05);
   }
   for(let d of [2.47,5.26,8.36])for(let x of [-2.1,2.1])plinth(x,3.786,d,.318,.293,.089,light);
   function rail(len){
     block(-len,len,3.72,3.919,-.23,.197,line,solid,true);
     block(-len,len,3.905,4.87,-.14,.158,cream,solid,true);
     block(-len-.057,len+.057,4.862,5.039,-.236,.239,line,solid,true);
     block(-len,len,5.78,5.916,-.151,.177,cream,solid,true);
     for(let k of [-1,0,1]){
       const q=(len-.197)*k;
       plinth(q,5.03,0,.177,.17,.862,line);plinth(q,5.89,0,.238,.23,.16,line)
     }
     buf=detail;
     const n=Math.round(2*len/(low?.362:.229));
     for(let i=1;i<n;i++){
       const p=len*(2*i/n-1);
       face(p-.048,p+.048,5,5.83,.056,line);
       face(p+.048,p-.048,5,5.83,-.005,line);
       if(!low){
         face(p-.066,p+.066,5.093,5.22,.069,cream);
         face(p-.066,p+.066,5.62,5.74,.069,cream)
       }
     }
     buf=inn;
     face(-3.73,3.73,3.998,4.788,.184,white,innSign)
   }
   view(X,180.13,-1,0);rail(5.045);
   view(X+4.9,174.56,0,1);rail(5.53);
   view(X-4.9,174.56,0,-1);rail(5.53);
   // Two tapered flagpoles flanking the entrance. A folded ribbon supplies
   // the small amount of wind visible in the inn's 2023 entrance photograph.
   for(let k=0;k<2;k++){
     const xx=X+(k===0?4.28:-4.28);
     frame(xx,181.15,-1,0);
     post(0,-.074,0,.144,.597,0xb8ad9d,.087);
     post(0,.51,0,.071,10.32,0xd1cebb,.042);
     post(0,10.82,0,.079,.14,brass,.016);
     addInn(xx-.09,181.05,xx+.09,181.24);
     const at=(u,h)=>pt(-u*2.42,10.57-.68*u-.34*u*u+h*(1-.15*u)+.085*sin(u*9.1),.246*sin(8.2*u)+.132*sin(16.8*u));
     for(let i=0;i<14;i++){
       const a=i/14,b=(i+1)/14,t=k===0?innFlag:ilFlag;
       quad(at(b,-1.41),at(a,-1.41),at(a,0),at(b,0),white,t,.87,1,k?1-b:b,k?1-a:a);
       quad(at(a,-1.41),at(b,-1.41),at(b,0),at(a,0),white,t,.87,1,k?1-a:a,k?1-b:b)
     }
   }

   // The parking court lies north and west. Follow the local relief instead
   // of levelling the roughly two-metre fall from Main toward Market Court.
   buf=forecourt;
   const road=0x71737c, paint=0xf4e7c5;
   mat(-85,171,-36.15,194.21,road,innPavement,.043);
   mat(-85,148,-73.54,171,road,innPavement,.043);
   mat(-85,137.35,-72.04,148,0xbeb39f,ashlar,.042);
   mat(-73.47,162.24,-40.41,171,0xd4c5ad,ashlar,.043);
   mat(-40.51,138.93,-30.88,170.98,0xc6b9a2,ashlar,.045);
   mat(-36.15,171,-31.43,175.04,0xc6b9a2,ashlar,.045);
   mat(-40.54,151.27,-37.54,164.56,0x879755,turf,.071);
   mat(-60.41,168.95,-50.06,180.78,0x9e9489,ashlar,.066);
   mat(-87.94,165.69,-85,172.88,road,innPavement,.043);
   mat(-36.16,175.06,-32.45,181.47,road,innPavement,.043);
   mat(-81.1,194.19,-41,196.19,0x748b55,turf,.044);
   for(let i=0;i<=13;i++){
     const a=-77.9+i*2.8;
     mat(a-.053,188.96,a+.053,194.04,paint,solid,.065)
   }
   for(let i=0;i<=5;i++){
     const a=-77.9+i*2.8;
     mat(a-.053,176.61,a+.053,181.76,paint,solid,.065)
   }
   for(let i=0;i<6;i++){
     for(let z of [148,174.96]){
       const a=z+i*2.8;
       mat(-84.89,a-.062,-79.97,a+.062,paint,solid,.065)
     }
   }
   mat(-77.9,193.94,-41.45,194.06,paint,solid,.067);
   mat(-77.9,176.56,-63.86,176.68,paint,solid,.067);
   mat(-63.88,176.68,-62.54,181.82,0x34518d,solid,.064);
   for(let k=0;k<8;k++)mat(-63.83,176.8+k*.66,-62.62,176.9+k*.66,paint,solid,.07);
   // The narrow planted verge on Main seen in the 2025 image.
   for(let i=0;i<11;i++){
     const x=-39.54+.2*cos(3.5*i),z=152.08+1.13*i;
     frame(x,z,0,1);
     const c=[0x53642b,0x454f28,0x63763e][i%3];
     post(0,.026,0,.46,.26,c,.675,7);
     post(0,.286,0,.675,.46+sin(i)*.12,c,.012,7);
     if(!low)for(let j=0;j<6;j++)post(.41*cos(j),.44,.4*sin(j),.114,.115,j%2?0xc05832:0xe5b154,.012,4)
   }
   // Wall lanterns beside the portico.
   view(X,deck,-1,0);
   for(let i of [-4.29,4.29]){
     block(i-.136,i+.136,2.12,2.72,10.79,10.93,0x3a3328);
     plinth(i,2.29,11.13,.125,.131,.504,light);plinth(i,2.23,11.13,.14,.19,.065,iron);
     plinth(i,2.79,11.13,.19,.19,.084,iron);
     for(let d of [-.103,.103])face(i+d-.021,i+d+.021,2.29,2.79,11.27,iron)
   }
   // Low relief curb, wheel stops and cast-iron parking lights.
   for(let i=0;i<13;i++){
     const x=-76.5+2.8*i;
     frame(x,193.16,1,0);plinth(0,-.028,0,.85,.095,.193,0xbeb4a4)
   }
   for(let x of [-79.6,-42.63]){
     frame(x,195.12,-1,0);
     post(0,-.07,0,.17,.64,shale,.112);post(0,.53,0,.088,4.47,0x443c32,.053);
     plinth(0,5,0,.122,.165,.36,light);
     plinth(0,5.34,0,.195,.187,.156,iron);
     addInn(x-.175,194.96,x+.175,195.28)
   }
 }
 hotel();
 makeSquareDetail({ground,low,atlas,sign,frame,face,block,quad,pt:(...a)=>pt(...a),fine:v=>{buf=v?fine:main}});
 makeNorthDetail(scene,terrain,low,surface,views);
 const swan=[21.56,65.84,23.20,66.80]

 atlas.update(true);
 for(const {name,range,mat,caster,pos,idx,color,uv} of buffers.values()){
   if(!pos.length)continue
   const mesh=new B.Mesh(name,scene),v=new B.VertexData();
   v.positions=pos;v.indices=idx;v.colors=color;v.uvs=uv;v.normals=[];
   B.VertexData.ComputeNormals(pos,idx,v.normals);v.applyToMesh(mesh);
   mesh.material=mat; mesh.isPickable=false; mesh.metadata={caster};
   mesh.receiveShadows=true;mesh.addLODLevel(range,null);mesh.freezeWorldMatrix()
 }
 function blocked(x,z,r=.3){
   if(x+r>swan[0]&&x-r<swan[2]&&z+r>swan[1]&&z-r<swan[3])return true
   if(x+r>=-86&&x-r<=-32&&z+r>138&&z-r<197){
     for(const [a,b,c,d] of innObstacles)if(x+r>a&&x-r<c&&z+r>b&&z-r<d)return true;
   }
   if(x+r<36.5||x-r>91||z+r< -3||z-r>26)return false;
   for(const [a,b,c,d] of blocks)if(x+r>a&&x-r<c&&z+r>b&&z-r<d)return true;
   return false
 }
 return {blocked,zones:[...blocks,...innObstacles,swan]}
}
