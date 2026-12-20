// First Light. Original cut-paper-style film projected in Cinema 2.
export function showReel(scene){
 const B=BABYLON,texture=new B.DynamicTexture('First Light • Canton',{width:1024,height:424},scene,false,B.Texture.BILINEAR_SAMPLINGMODE),c=texture.getContext()
 const {PI,cos,sin,min,max}=Math
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function disk(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
 function shape(col,...p){
   c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
   c.closePath();c.fill()
 }
 const type=(s,y,size,col,font='Georgia,serif')=>{
   c.fillStyle=col;c.textAlign='center';c.font='bold '+size+'px '+font;c.fillText(s,512,y)
 }
 function gazebo(x,y,size){
   c.save();c.translate(x,y);c.scale(size,size)
   const ink='#122839',stone='#e2a770'
   rect(-144,-8,288,21,ink);rect(-150,12,300,10,ink)
   for(let j=0;j<5;j++)rect(-43-j*3,8+4*j,86+6*j,3,stone)
   for(const i of [-127,-106,-50,50,106,127]){
     rect(i-4,-121,8,118,ink);rect(i-6,-112,12,16,ink)
     shape(ink,i-4,-121,i-34,-121,i-6,-91)
     shape(ink,i+4,-121,i+34,-121,i+6,-91)
     rect(i+2,-92,1.8,71,stone)
   }
   for(const u of [-130,49]){
     rect(u,-48,81,5,ink)
     for(let i=6;i<80;i+=6)rect(u+i,-44,2,38,ink)
   }
   shape(ink,-158,-118,-120,-131,-45,-167,-20,-192,20,-192,45,-167,120,-131,158,-118,133,-111,-133,-111)
   shape('#994936',-118,-127,-41,-167,-18,-189,-5,-189,-34,-163,-63,-127)
   rect(-18,-216,36,26,ink);rect(-8,-213,3,18,stone);rect(5,-213,3,18,stone)
   shape(ink,-25,-216,0,-243,25,-216)
   rect(-1,-256,2,20,ink);c.restore()
 }
 function train(x){
   c.save();c.translate(x,0)
   const ink='#132633',rust='#793d31'
   for(let i=0;i<5;i++){
     const u=-188-i*211
     rect(u,274,200,69,ink);rect(u+9,278,182,58,rust)
     for(let j=0;j<9;j++)rect(u+15+19*j,287,14,24,'#ffce82')
     rect(u-9,331,22,7,ink)
     for(const j of [24,45,149,170])disk(u+j,345,10,ink)
   }
   rect(23,252,65,81,ink);rect(14,246,79,8,ink);rect(35,262,25,28,'#ffcc74')
   rect(64,284,127,48,ink);rect(21,324,181,14,ink);rect(144,248,16,44,ink)
   shape(ink,144,257,138,240,166,240,160,257)
   disk(103,285,10,ink);disk(188,290,6,'#fff2be')
   shape(ink,196,325,214,346,195,346)
   for(const u of [48,81,114,151,178]){
     const r=u>120?11:17
     disk(u,354-r,r,ink);disk(u,354-r,r-5,rust)
     disk(u+cos(x/r)*6,354-r+sin(x/r)*6,2,'#dfb679')
   }
   for(let j=0;j<15;j++){
     const u=(j+((x*.046)%1+1)%1)
     c.globalAlpha=.76-.045*u;disk(153-13*u,231-4*u-8*Math.sqrt(u),8+2*u,'#f1d7a9')
   }
   c.restore()
 }
 let playing=false,t=0,prev=-1
 function draw(upload=true){
   const a=t%26,sunrise=min(a/16,1)
   const sky=c.createLinearGradient(0,0,0,360)
   sky.addColorStop(0,'#19394f');sky.addColorStop(.51,'#b26756');sky.addColorStop(1,'#ffc676')
   rect(0,0,1024,424,sky);disk(721,257-125*sunrise,75,'#ffe0a2')
   for(let j=0;j<15;j++){
     const x=((j*197+a*(j%3+2))%1260)-120
     rect(x,75+j*9,45+24*(j%4),j%2+1,'#d59272')
   }
   for(let i=0;i<78;i++){
     const x=i*14,h=25+18*sin(i*.41)+9*cos(i*25)
     rect(x,285-h,15,94,'#544954')
     if(i%8===0)shape('#544954',x-9,285-h,x+6,255-h,x+21,285-h)
   }
   for(let i=0;i<7;i++){
     const x=935-i*76
     rect(x,221+sin(i)*21,66,110,'#383947')
     for(let j=0;j<4;j++)rect(x+7+15*j,262,7,14,'#e8a562')
   }
   rect(0,311,1024,113,'#172c39')
   gazebo(173,301,.87)
   for(let i=0;i<7;i++){
     const x=990-46*a+22*i,y=74+17*sin(i)+6*sin(a+i),flap=7*cos(i+4*a)
     shape('#242e3c',x-8,y-flap,x,y,x+8,y-flap,x,y+3)
   }
   if(a>5&&a<23){
     rect(0,354,1024,3,'#e3a961');train(-228+(a-5)*135)
     for(let j=0;j<43;j++)rect(j*25,364,18,4,'#845740')
   }
   c.globalAlpha=1-min(1,max(0,(a-3)/2))+min(1,max(0,(a-23)/2))
   rect(0,0,1024,424,'rgba(8,19,30,.29)')
   type('F I R S T   L I G H T',194,54,'#fff1c6')
   rect(379,217,266,2,'#ecc98d')
   type('C A N T O N    /    I L L I N O I S',255,17,'#ffe2ab','Arial,sans-serif')
   c.globalAlpha=1
   for(let y=1;y<424;y+=4)rect(0,y,1024,1,'rgba(9,15,18,.065)')
   if(upload)texture.update(true)
 }
 draw()
 return {texture,canvas:c.canvas,get playing(){return playing},toggle(){playing=!playing;return playing},animate(dt,upload=true){if(!playing)return;t+=dt;const k=Math.floor(t*16);if(k!==prev){draw(upload);prev=k;return true}}}
}
