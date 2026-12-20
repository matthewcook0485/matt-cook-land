// East Elm south sidewalk, outline 2678. Local right is west.
// All artwork is painted into the shared downtown atlas during the bake.
// See reference/elm-front.md for evidence and estimated dimensions.
export function makeElmFront({ground,low,atlas,sign,frame,face,block,quad,pt,fine,brick,solid,glass,panes}){
 const white=0xffffff, iron=0x212529, aluminum=0xc6c5be, stone=[1536,512,256,512];
 const L=Math.hypot(51.32,.45),U=-51.32/L,V=-.45/L;
 const ctx=atlas.getContext(),scale=atlas.getSize().width/2048;
 function art(num,draw){
   const a=sign('',0x202226,white,'local',num),[x,y,w,h]=a.tile;
   ctx.save();ctx.setTransform(scale,0,0,scale,x*scale,y*scale);
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();draw();ctx.restore();return a
 }
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 function disk(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()}
 function poly(c,...p){
   ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fillStyle=c;ctx.fill()
 }
 function fade(y,h,c,d){
   const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,c);g.addColorStop(1,d);rect(0,y,390,h,g)
 }
 function word(text,x,y,font,color,w,edge,line){
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font;
   if(edge){ctx.strokeStyle=edge;ctx.lineWidth=line;ctx.lineJoin='round';ctx.strokeText(text,x,y,w)}
   ctx.fillStyle=color;ctx.fillText(text,x,y,w)
 }
 const tea=art(52,()=>{
   fade(0,72,'#151419','#272628');
   ctx.save();ctx.translate(174,36);ctx.scale(1.16,1);ctx.transform(1,-.035,-.16,1,0,0);
   word('Cup of Canton',0,2,'italic bold 44px serif','#20262a',260,'#77cfdf',5);
   word('Cup of Canton',0,0,'italic bold 44px serif','#fff7d3',260,'#254247',2);
   ctx.restore();
   // A painted milk tea, with a slanting straw and pearls at its base.
   poly('#fbd992',341,23,348,24,359,6,352,6);
   poly('#fbebc5',325,21,365,21,358,65,331,65);
   poly('#ce8a41',328,29,362,29,356,62,333,62);
   rect(322,19,46,5,'#fff0bd');rect(328,25,35,4,'#efad5d');
   for(const [a,b] of [[342,43],[352,47],[336,50],[345,52],[339,59],[351,58]])disk(a,b,3.4,'#221b1d');
 });
 const timeout=art(68,()=>{
   fade(0,72,'#242327','#121316');
   // A restrained interpretation of the arched emblem on the venue.
   for(const x of [8,300]){
     rect(x,32,82,4,'#b35439');rect(x+14,41,54,2,'#deb877')
   }
   word('O F F I C I A L',195,16,'bold 19px sans-serif','#ead2a7',164);
   word('TIME-OUT',195,47,'bold 42px serif','#fff6de',250,'#9c4634',3);
 });
 // One panorama covers three panes. Use the real counter's pale relief, dark
 // stools and menu screens as a preview of the independently playable room.
 const counter=art(52,()=>{
   fade(0,72,'#674531','#b29b77');rect(0,49,390,23,'#8a7158');
   for(let i=0;i<4;i++){
     const x=83+42*i;
     rect(x,13,40,16,'#24272a');rect(x+1,14,38,14,'#efebd5');
     rect(x+1,14,38,4,'#87509b');rect(x+26,18,13,10,'#cf9ed6');
     for(let j=0;j<3;j++)rect(x+3,19+j*3,19,1,'#7b6382')
   }
   for(const a of [0,258,330]){
     rect(a,16,52,31,'#312b20');
     for(let j=0;j<3;j++)for(let k=0;k<9;k++){
       const t=(j*5+k*3+a)%7;
       rect(a+2+k*5.6,22+j*9,4,3+t*.5,['#ca7950','#eac47c','#9a5c36','#dd5147','#78a76c','#d9c19b','#b04f3f'][t])
     }
   }
   rect(38,37,247,21,'#cac1b5');
   for(let x=38;x<282;x+=13){
     poly('#f5e6d7',x,38,x+13,38,x+7,47);
     poly('#a39688',x,38,x+7,47,x,56);
     poly('#dfd3bf',x+13,38,x+13,56,x+7,47)
   }
   rect(36,35,252,3,'#352721');rect(55,24,38,12,'#8ea4a4');rect(55,30,38,1,'#f7e5c6');
   for(let x=60;x<92;x+=6)disk(x,33,2,'#a6723a');
   for(const x of [27,105,182,246,326,370]){
     rect(x,0,1,22,'#29231d');disk(x,22,8,'#ffc76530');disk(x,22,4,'#ffc76570');disk(x,22,2.2,'#fff3b6')
   }
   for(const x of [16,75,189,296,352]){
     rect(x,48,28,3,'#e0b983');rect(x+13,51,3,21,'#302520');
     for(const p of [x-6,x+20]){
       rect(p,43,14,7,'#1e1b19');rect(p,56,14,3,'#1e1b19');
       rect(p,43,2,29,'#1e1b19');rect(p+12,43,2,29,'#1e1b19')
     }
   }
   // Reflected tree canopy, trunks and street crossing the display.
   fade(0,59,'#1b425faa','#45535a47');
   for(let i=1;i<52;i++)disk(i*7.7,29+7*Math.sin(i/3),3+i%12,'#172d2c37');
   for(const x of [18,87,255,309])rect(x,30,3,28,'#202c304f');
   rect(0,58,390,9,'#aab8b056');
   for(let x=28;x<440;x+=89)poly('#d4f2fb27',x,0,x+18,0,x-17,72,x-35,72);
   fade(0,17,'#091016bc','#09101600');fade(54,18,'#090e1500','#090e15ad')
 }).tile;

 // Stations along the surveyed 51.32 m edge. The break at 12.4 m follows
 // the roof step. The intermediate lot divisions are estimates.
 function bay(a,b,cap,tint,trim,cols,kind,doorAt,art){
   fine(false);
   const mid=(a+b)/2,X=96.89+mid*U,Z=-80.17+mid*V;
   frame(X,Z,U,V,ground(X,Z));
   const w=(b-a)/2, l=-w+.31,r=w-.31,teaShop=kind===3,bar=kind===1;
   const painted=kind===3||kind===4, door=doorAt-mid;
   const metal=teaShop?aluminum:[0x363537,0x393b3a,0x433e35,0,0x38453e][kind];
   const width=b-a,n=Math.ceil(width/3.6);
   for(let k=0;k<n;k++)for(let j=0;j<3;j++){
     const L=-w+width*k/n,R=-w+width*(k+1)/n;
     face(L,R,-.7+(cap+.7)*j/3,-.7+(cap+.7)*(j+1)/3,.065,tint,brick,j===0?.41:1,j===2?.86:1)
   }
   // A backed return and metal coping keep the raised parapets solid from
   // above, even where the underlying roof is one metre lower than the wall.
   block(-w,w,7.95,cap-.10,-.31,.01,tint,brick,true);
   block(-w,w,cap-.13,cap,-.35,.31,trim);
   block(-w,w,cap-.64,cap-.46,.05,.24,painted?tint:trim);
   face(-w,w,cap-.82,cap-.65,.08,tint,brick,.93,.53);
   for(const s of [-1,1]){
     const x=s*(w-.145);
     block(x-.145,x+.145,-.5,cap-.14,.025,.205,tint,brick);
     block(x-.145,x+.145,-.48,.45,.05,.29,trim,stone)
   }
   // Distinct sash rhythms for each building, including paired end bays.
   for(let i=0;i<cols;i++){
     let x=(width-1.06)*((i+.5)/cols-.5);
     if(kind===0)x+=(i%2?-.31:.31);
     const radius=kind===0?.57:kind===4?.50:.67;
     const y=teaShop?5.26:4.84,h=Math.min(cap-1.71,y+(kind===4?2.22:2.66));
     const A=x-radius,B=x+radius;
     face(A-.092,B+.092,y-.07,h+.08,.106,iron);
     face(A,B,y,h,.13,white,panes[(i+kind+(i===2?1:0))%2]);
     block(A-.15,B+.15,y-.15,y,.08,.29,trim);
     if(kind===1||kind===2){
       // Low segmental voussoirs. Trapezoid joints meet at the same points.
       for(let j=0;j<7;j++){
         const p=(k,t)=>{const u=k/3.5-1;return pt(x+u*(radius+.1+t*.09),h+.09+.16*(1-u*u)+t*.22,.151)};
         quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),j===3?trim:(j%2?0xbc805e:0xcb8b6d));
       }
     }else face(A-.13,B+.13,h+.06,h+.24,.168,trim);
     if(!low){
       fine(true);
       for(const p of [A,B])face(p-.033,p+.033,y,h,.166,trim);
       face(A-.13,B+.13,y-.41,y-.16,.095,tint,brick,1,.58);
       fine(false)
     }
   }
   // Shopfront. Leave the walking threshold at station 34.44 for Cup.
   const head=teaShop?3.06:2.99,base=bar?.77:kind===2?.55:.29;
   block(l,r,-.44,base,.08,.25,bar?0x252426:trim,stone);
   face(l,r,base,head,.145,iron);
   for(const [A,B] of [[l,door-.68],[door+.68,r]]){
     if(B-A<.13)continue;
     const count=Math.ceil((B-A)/(kind===4?1.46:2.6));
     for(let i=0;i<count;i++){
       const a=A+(B-A)*i/count,b=A+(B-A)*(i+1)/count;
       const tex=teaShop&&A>door?counter:bar?[512,1680,512,368]:kind===2?[1024,1680,512,368]:glass[0];
       const mirrored=(i+kind)%2;
       quad(pt(a,base,.185),pt(b,base,.185),pt(b,head,.185),pt(a,head,.185),
         bar?0xccb59d:white,tex,1,.83,tex===counter?i/count:mirrored,tex===counter?(i+1)/count:1-mirrored);
       face(a,a+.06,base,head,.22,metal);
       if(kind===4||kind===2||bar)face(a,b,2.32,2.41,.22,metal);
       if(!low){
         fine(true);face(a+.06,a+.081,base,head,.212,iron);fine(false)
       }
     }
     block(A,B,base-.06,base+.033,.12,.29,metal);
   }
   const q=door;
   face(q-.68,q+.68,-.4,head,.265,iron);
   face(q-.53,q+.53,.19,2.24,.279,0xc5dbdf,glass[0],.85,.94);
   face(q-.53,q+.53,2.34,head-.07,.278,white,panes[1]);
   if(art)face(q-.35,q+.35,2.42,2.84,.298,white,art.transom);
   for(const x of [q-.62,q+.62])block(x-.057,x+.057,-.15,head,.145,.334,metal);
   face(q-.535,q+.535,.058,.22,.297,metal);
   face(q-.535,q+.535,.91,.963,.297,metal);
   fine(true);block(q+.39,q+.44,.84,1.36,.29,.425,aluminum);
   block(q-.68,q+.68,-.16,.068,.28,.50,0xc9bfae);fine(false);
   const color=teaShop?0x1c1d21:bar?0x252528:kind===2?0x57463b:kind===4?0x43574e:0x383e40;
   const H=teaShop?4.62:bar?4.31:3.96;
   block(l,r,head,H,.04,.355,color);
   block(l-.07,r+.07,H,H+.095,.06,.42,painted?trim:color);
   if(art){
     const t=teaShop?3.26:2.62;
     face(-t,t,head+.072,H-.033,.38,white,art.tile);
   }else{
     // Joinery on the unlettered fronts. No guessed present-day tenants.
     for(let i=0;i<cols;i++){
       const x=l+(r-l)*i/cols;
       face(x+.085,x+(r-l)/cols-.085,3.12,3.79,.37,color,solid,1.31,.76)
     }
   }
   if(teaShop||bar){
     const end=teaShop?1.76:1.13,Y=teaShop?2.62:2.70,T=head+.06,cloth=teaShop?0x202333:0x292829;
     const slope=(a,b,f,c)=>quad(pt(a,Y,end+f),pt(b,Y,end+f),pt(b,T,.33+f),pt(a,T,.33+f),c,solid,.76,1);
     slope(l,r,0,cloth);face(l,r,Y-.21,Y,end,cloth);
     quad(pt(l,Y,.23),pt(r,Y,.23),pt(r,Y,end),pt(l,Y,end),0x16171a);
     quad(pt(l,Y,.23),pt(l,Y,end),pt(l,T,.33),null,cloth);
     quad(pt(r,Y,end),pt(r,Y,.23),pt(r,T,.33),null,cloth);
     fine(true);face(l,r,Y-.224,Y-.19,end+.014,0x55555b);
     if(!low)for(let x=l+.52;x<r-.08;x+=.52)slope(x,x+.025,.016,0x41424b);
     fine(false)
   }
   if(teaShop){
     // A narrow red and yellow pennant beside the entry, clear of the door.
     const x=door-1.24;
     fine(true);block(x-.027,x+.027,.04,2.38,.61,.665,0x39393d);
     face(x+.03,x+.43,.64,2.25,.655,0xbd3a27);
     for(const y of [.85,1.31,1.77]){
       face(x+.10,x+.34,y,y+.30,.67,0xffd379);
       face(x+.08,x+.36,y+.27,y+.31,.684,0xfff1d3);
       face(x+.2,x+.24,y+.30,y+.38,.684,0xffe2b3)
     }
     fine(false)
   }
 }
 bay(0,12.4,10.62,0xb36447,0xe3cbae,4,0,3.12);
 bay(12.4,21.2,9.92,0x9b5d45,0xd1b799,3,1,18.15,timeout);
 bay(21.2,31.5,9.78,0xb2644b,0xe7cfaf,4,2,26.44);
 bay(31.5,42,9.83,0xd1c7b8,0xe6dcc7,3,3,34.44,tea);
 bay(42,L,9.71,0xebe0c8,0xc5b89e,4,4,48.9)
}
