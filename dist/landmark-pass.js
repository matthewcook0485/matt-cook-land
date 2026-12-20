// Reconstructed Chestnut Street silhouettes. See reference/landmark-pass.md.
// Ground shadows and hit polygons are shared with the existing building index.
// A separate, distance-culled batch per site reuses the district material atlas.
export const chestnutHeights={2201:12.8,1642:8.9,4775:7.2}
export const chestnutRecords={
 2201:{label:'Wesley United Methodist Church · 120 N Ave A',street:'N Ave A',edge:3,target:[-177.1,103.3],photo:true,
  source:'https://cantonwesley.org/our-story',
  note:'The congregation’s street photograph shows crossing gables, great divided arches, a corner bell tower, polygonal roof, light trim and projecting stair. Roof levels follow the 2022 scan. Tower height, window tracery and fellowship wing finishes are estimates.'},
 1642:{label:'Historic Parlin Library · 210 E Chestnut St',street:'E Chestnut St',edge:6,target:[271.5,54.1],photo:true,
  source:'https://commons.wikimedia.org/wiki/File:Parlin_Library,_Canton,_Illinois.JPG',
  note:'The north entrance has a Romanesque arch, light stone steps, a sign band, a narrow central tower and a short spire. The west end and rear wing are distinct. Finial, glazing, masonry and roof dimensions are estimated from imagery and laser elevations.'},
 4775:{label:'Trinity Lutheran Church · 301 E Chestnut St',street:'E Chestnut St',edge:6,target:[425.94,89.88],photo:false,
  source:'https://www.mytrinitylutheran.org/contact.html',
  note:'Aerial and elevation data show an east–west gable, a tall projection near the southeast corner of the nave, two low wings and an open court. Door design, wall materials, window divisions and trim are interpretations.'}
}
export const chestnutPlaces=[
 ['Wesley United Methodist',2201,-156.6,78.06,-.79,-.359],
 ['Historic Parlin Library',1642,268.55,75.16,3.018,-.217],
 ['Trinity Lutheran',4775,404.48,76.76,.51,-.174]
].map(([name,ring,x,z,angle,pitch])=>({id:'D-chestnut-'+ring,name,x,z,angle,pitch,action:'Chime',response:chestnutRecords[ring].label}))

const {PI,cos,sin,ceil,max,abs}=Math
const red=0xffeee1,lightBrick=0xfff8e9,slate=0x50535e,iron=0x35363c,limestone=0xd9cbb2,base=0xb0a090,
      ivory=0xfff3d8,shadow=0x332f32,glass=0x34485a,bronze=0x765943,wood=0x623428
export function makeChestnut({frame,finish,panel,g,houses,low}){
 // Frames use positive local depth toward the viewer. Ground reference stays
 // level through each complex even where the sidewalk pitches downhill.
 let datum=0
 function start(id,x,z){
   if(!houses[id])throw Error('Missing landmark outline '+id)
   datum=g(x,z)
 }
 function wall(x,z,angle=0){return frame(x,z,angle,datum)}
 function wing(x,z,w,d,h,col=red,trim=limestone,offset=0){
   const f=wall(x,z,offset)
   const sides=[[0,d/2,0,w],[w/2,0,PI/2,d],[0,-d/2,PI,w],[-w/2,0,-PI/2,d]].map(([u,v,a,L])=>{
     const [X,,Z]=f.P(u,0,v),q=wall(X,Z,a+offset),n=ceil(L/3.3),m=ceil(h/3.15)
     for(let i=0;i<n;i++)for(let j=0;j<m;j++){
       q.face(L*((i+.5)/n-.5),h*j/m-.02,.002,L/n+.002,h/m+.02,col,'brick',.88)
     }
     for(let i=0;i<n;i++)q.face(L*((i+.5)/n-.5),-1.84,.025,L/n+.001,.65+1.84,base,'stone')
     q.face(0,.63,.039,L,.135,trim)
     q.face(0,h-.28,.041,L,.14,0x765145)
     q.box(0,h-.145,0,L+.29,.18,.29,trim)
     return q
   })
   f.solid(0,0,w-.15,d-.15)
   panel(f.P(-w/2,h,d/2),f.P(w/2,h,d/2),f.P(w/2,h,-d/2),f.P(-w/2,h,-d/2),0x878074)
   return sides
 }
 // Gabled when bevel is zero, hipped when positive. A bevel of d/2
 // produces an apex. Triangles are emitted explicitly for that last case.
 function cap(x,z,w,d,eaves,peak,bevel=0,angle=0,tint=slate,brick=red){
   const f=wall(x,z,angle),W=w/2,D=d/2,H=max(0,D-bevel)
   const a=f.P(-W,eaves,D),b=f.P(W,eaves,D),c=f.P(W,eaves,-D),k=f.P(-W,eaves,-D),p=f.P(0,peak,H),q=f.P(0,peak,-H)
   panel(a,b,p,null,bevel?tint:brick,bevel?'solid':'brick',.87)
   panel(c,k,q,null,bevel?tint:brick,bevel?'solid':'brick',.84)
   panel(b,c,q,H?p:null,tint,'solid',.88)
   panel(k,a,p,H?q:null,tint,'solid',.86)
   if(H)f.beam([0,peak,H],[0,peak,-H],.085,iron)
   for(const s of [-1,1])for(const t of [-1,1]){
     f.beam([s*W,eaves,t*D],[0,peak,t*H],bevel?.075:.132,bevel?iron:limestone)
   }
 }
 function sash(q,u,y,w,h,trim=limestone,v=.075){
   q.face(u,y,v,w,h,trim)
   q.face(u,y+.09,v+.023,w-.18,h-.18,0xd7d2ca,'glass1')
   q.face(u,y+.57*h,v+.038,w-.08,.063,trim)
   q.face(u,y+.06,v+.041,.061,h-.12,trim)
   if(!low)q.box(u,y-.085,v+.032,w+.19,.117,.23,trim)
 }
 function windows(q,L,n,y,h,w=1.3){
   for(let i=0;i<n;i++)sash(q,L*((i+.5)/n-.5),y,w,h)
 }
 // Semicircular glazing with individually shaded wedge voussoirs, jambs
 // and fanlight subdivisions. Shape and radius belong to the wall plane.
 function arch(q,u,y,width,straight,rise,band,col=limestone,fill=glass,v=.084,div=3){
   const r=width/2,Y=y+straight,n=low?10:16
   const at=(i,rim=0,w=v)=>q.P(u-(r+rim)*cos(i*PI/n),Y+(rise+rim)*sin(i*PI/n),w)
   q.face(u,y,v,width,straight,fill)
   q.face(u,y-.1,v+.033,width+2*band,.15,col)
   for(const s of [-1,1]){
     q.face(u+s*(r+band/2),y,v+.027,band,straight,col)
     q.box(u+s*(r+band*.52),Y-.069,v+.03,band+.115,.125,.13,col)
   }
   for(let i=0;i<n;i++){
     panel(q.P(u,Y,v),at(i),at(i+1),null,fill,'solid',.96)
     panel(at(i,0,v+.033),at(i,band,v+.033),at(i+1,band,v+.033),at(i+1,0,v+.033),col,'solid',i%2?.88:.96)
     if(!low)panel(at(i),at(i,0,v+.033),at(i+1,0,v+.033),at(i+1),shadow)
   }
   if(!div)return
   q.face(u,Y-.045,v+.051,width,.089,col)
   for(let i=1;i<div;i++){
     const dx=width*(i/div-.5),head=rise*Math.sqrt(1-(dx/r)**2)
     q.face(u+dx,y,v+.054,max(.047,width*.021),straight+head,col)
   }
   if(straight>2.6)for(let i=1;i<4;i++)q.face(u,y+i*straight/4,v+.046,width,.051,bronze)
   if(div>3)for(let i=1;i<6;i++)q.beam([u,Y,v+.068],[u-r*cos(i*PI/6),Y+rise*sin(i*PI/6),v+.068],.031,col)
 }
 function portal(q,u,landing,width,door=wood,trim=ivory){
   q.face(u,landing,.167,width+.29,2.32,trim)
   q.face(u,landing,.191,width+.11,2.25,shadow)
   for(const s of [-1,1]){
     const m=u+s*width*.25
     q.face(m,landing,.21,width/2-.038,2.19,door)
     q.face(m,landing+.96,.238,width*.38,1.06,trim)
     q.face(m,landing+1.028,.253,width*.315,.93,0xffe8c1,'glass0')
     q.face(m,landing+.063,.23,width*.39,.74,0x48271e)
     q.face(u+s*.109,landing+.88,.27,.047,.28,0xd8b17c)
   }
   const steps=max(2,ceil((landing-q.rise(u,1.5))/.168)),end=1.04+(steps-1)*.315
   for(let i=0;i<steps;i++){
     const h=landing-i*.159,d=i?.32:1.04,v=i?1.04+.315*(i-.5):.52
     q.box(u,-1.18,v,width+.98,h+1.18,d,0xbfb4a1)
     q.face(u,h-.04,v+d/2+.009,width+1,.04,ivory)
   }
   for(const s of [-1,1]){
     const a=u+s*(width/2+.43),bottom=landing-(steps-1)*.159
     q.beam([a,landing+.89,.1],[a,landing+.89,.91],.035,iron)
     q.beam([a,landing+.89,.91],[a,bottom+.89,end-.08],.035,iron)
     for(const [v,h] of [[.91,landing],[end-.08,bottom]])q.beam([a,h,v],[a,h+.89,v],.036,iron)
   }
   q.solid(u,end/2,width+.89,end-.04)
   return end
 }
 function cross(x,z,h,size=1.4){
   const q=wall(x,z)
   q.box(0,h,0,.104,size,.105,ivory)
   q.box(0,h+.65*size,0,size*.55,.105,.104,ivory)
 }
 function louver(q,u,y,width,height){
   q.face(u,y,.115,width+.19,height+.19,limestone)
   q.face(u,y+.08,.138,width,height,iron,'louver')
   q.face(u,y+.1,.156,.073,height,limestone)
 }
 function tracery(q,u,y,r){
   const point=(i,w,v)=>q.P(u+w*cos(i*PI/10),y+w*sin(i*PI/10),v)
   for(let i=0;i<20;i++){
     panel(point(i,r,.16),point(i,r+.17,.16),point(i+1,r+.17,.16),point(i+1,r,.16),limestone)
     panel(q.P(u,y,.14),point(i,r,.14),point(i+1,r,.14),null,[0x67678a,0x615461,0x476982,0x937958][i%4])
     if((i&1)===0)q.beam([u,y,.17],[u+r*cos(i*PI/10),y+r*sin(i*PI/10),.17],.024,ivory)
   }
 }
 // 120 North Avenue A. The two roof crests join near (-187, 113);
 // a lower 1975 educational block runs north to the large parking area.
 {
   start(2201,-184,107)
   const hall=wing(-188.22,138.45,27.1,26.5,6.01,lightBrick,base)
   cap(-188.22,138.45,27.42,26.82,6.0,9.18,12.94,0,0x626774)
   const wingDoor=hall[1]
   for(const side of [hall[2],hall[3]]){
     windows(side,25.75,8,.92,1.83,1.72)
     windows(side,25.75,8,3.58,1.79,1.72)
   }
   for(let i=-4;i<=4;i++){
     if(abs(i)>1)sash(wingDoor,i*2.85,.9,1.56,1.78)
     sash(wingDoor,i*2.85,3.61,1.74,1.84)
   }
   portal(wingDoor,0,.36,2.64,iron)
   wingDoor.box(0,2.85,.94,5.81,.25,2.03,0x554637,'solid',true)
   wingDoor.line([0,.15],[0,8.1],3,0xc8c3b7)
   const main=wing(-187.48,112.8,26.91,24.45,8.66,red,limestone)
   cap(-187.48,113.03,24.52,27.21,8.65,21.22,12.28,PI/2,0x575964)
   wing(-187.07,105.55,18.33,24.91,8.72)
   cap(-187.07,105.55,18.75,25.22,8.71,21.14,9.1,0,0x565761)
   const south=wing(-187.07,95.375,9.95,7.05,9.06,lightBrick)[0]
   cap(-187.07,95.375,10.08,7.22,9.09,15.29,0,0,slate,red)
   const east=wing(-177.18,111.94,6.49,9.14,9.04,lightBrick)[1]
   cap(-177.18,111.94,9.4,6.68,9.08,15.04,0,PI/2,slate,red)
   for(const side of [east,south]){
     side.face(0,.98,.111,8.93,1.36,0xc3af94,'stone')
     for(let j=-2;j<=2;j++)sash(side,j*1.21,1.2,.94,.83,ivory,.145)
     arch(side,0,3.35,6.07,3.62,3.16,.26,limestone,0x454254,.104,6)
     for(const s of [-1,1]){
       side.box(s*3.79,.25,.077,.64,8.77,.57,red,'brick')
       for(const y of [1.08,2.82,6.73,8.61])side.box(s*3.79,y,.096,.71,.19,.63,limestone)
       side.beam([s*4.25,9.06,.13],[s*.03,14.49,.13],.096,limestone)
     }
     tracery(side,0,11.88,.61)
     side.box(0,2.82,.17,8.97,.19,.32,limestone)
     side.box(0,.65,.17,9.07,.16,.32,limestone)
   }
   // Pair of recessed lancets at each side of the great windows.
   for(const s of [-1,1]){
     const q=wall(-187.07,93.095)
     arch(q,s*7.15,2.99,1.64,3.53,.98,.181,limestone,glass,.14,2)
     sash(q,s*7.15,.99,1.36,1.15)
     q.box(s*7.15,2.82,.119,3.2,.164,.254,limestone)
     q.box(s*7.15,7.91,.099,3.02,.13,.23,base)
     const r=wall(-174.025,112.8,PI/2)
     arch(r,s*7.61-.7,2.99,1.77,3.53,1.04,.184,limestone,glass,.122,2)
     sash(r,s*7.61-.7,.99,1.37,1.15)
     r.box(s*7.61-.7,2.81,.119,3.18,.174,.254,limestone)
   }
   for(let x of [-8.15,-6.04,-3.93,-1.82,.29,2.4,4.51,6.62,8.73]){
     arch(main[3],x,2.45,1.12,3.63,.88,.16,base,glass,.12,2)
     sash(main[3],x,.4,1.08,1.18)
   }
   for(const k of [0,1]){
     const x=k?-179.87:-197.77,z=k?122.9:96.06,w=k?5.11:6.14
     const minor=wing(x,z,w,w,9.43)
     cap(x,z,w+.36,w+.36,9.5,k?15.07:14.19,w/2+.19,0,0x5b6069)
     for(const face of k?[minor[1],minor[2]]:[minor[0],minor[3]]){
       arch(face,0,3,2.17,3.18,1.33,.17,limestone,glass,.08,3)
       sash(face,0,.94,1.95,.95)
       face.box(0,8.91,.07,w,.19,.21,limestone)
     }
   }
   // Tower sits ahead of the east arm and projects past the old outline.
   const tx=-176.59,tz=97.99,tw=6.83
   const tower=wing(tx,tz,tw,tw,18.96,red,ivory),center=wall(tx,tz)
   for(const face of tower){
     for(const y of [3.14,6.84,11.82,14.28,18.26])face.box(0,y,.12,tw+.26,.17,.31,limestone)
     for(const u of [-1.57,0,1.57]){
       arch(face,u,14.79,1.09,2.16,.68,.14,ivory,iron,.12,0)
       face.face(u,14.83,.147,1.04,2.04,ivory,'louver')
       arch(face,u,8.2,.78,2.55,.53,.14,limestone,glass,.1,2)
     }
     for(const s of [-1,1]){
       face.box(s*3,.48,.125,.53,18.45,.34,red,'brick')
       for(const y of [3.15,11.81,14.28,18.22])face.box(s*3,y,.17,.64,.23,.45,limestone)
     }
   }
   for(const face of [tower[0],tower[1]]){
     arch(face,0,1.36,3.67,2.88,1.98,.44,limestone,shadow,.11,0)
     portal(face,0,1.36,2.67,bronze)
     face.line([0,0],[0,7.65],3.05,0xc8c3b7)
     face.box(0,3.77,.179,2.87,.18,.16,ivory)
   }
   center.box(0,18.92,0,7.39,.38,7.39,ivory)
   cap(tx,tz,7.44,7.44,19.29,20.54,3.73,0,slate)
   // Octagonal cap and four small pinnacles above the square belfry.
   center.roundPost(0,19.46,0,3.38,2.28,2.46,0x555a65,8)
   center.roundPost(0,21.9,0,2.25,.086,5.27,slate,8)
   for(const a of [-2.91,2.91])for(const b of [-2.91,2.91]){
     center.box(a,19.18,b,.85,1.11,.85,red,'brick')
     center.roundPost(a,20.29,b,.69,.044,1.77,slate,4)
   }
   cross(tx,tz,27.13,1.64)
   finish('West Chestnut · Wesley United Methodist Church',210)
 }
 // 210 East Chestnut. The former Parlin Library faces north, distinct
 // from today's public library on WEST Chestnut, 600 m across the grid.
 {
   start(1642,271.5,48)
   const cx=271.48
   const body=wing(cx,46.03,22.21,9.84,6.42,red,limestone)
   cap(cx,46.03,10.19,22.54,6.45,10.78,0,PI/2,0x70675e)
   const south=wing(cx,39.19,13.31,10.64,10.71,lightBrick,limestone)
   cap(cx,39.19,13.46,10.75,10.73,11.32,5.38,0,0xa6a49b)
   const rear=wing(cx,30.32,10.64,7.83,6.17,lightBrick)
   windows(rear[0],9.54,4,1.74,3.1)
   for(const i of [1,3]){
     windows(rear[i],6.79,3,1.52,2.83,1.22)
     windows(south[i],7.82,3,6.81,2.31,1.28)
     windows(south[i],7.82,3,2.07,2.73,1.28)
   }
   for(const face of [body[1],body[3]]){
     face.face(0,.45,.077,9.81,1.33,base,'stone')
     for(let i=-1;i<=1;i++)sash(face,i*1.79,2.08,1.73,3.33,ivory,.099)
     face.box(0,1.76,.13,9.83,.18,.26,limestone)
     face.box(0,5.53,.121,6.04,.23,.22,limestone)
     arch(face,0,6.88,2.17,.97,.9,.19,limestone,shadow,.127,2)
     for(let s of [-1,1]){
       face.beam([s*4.95,6.41,.13],[0,10.79,.13],.107,ivory)
       face.box(s*4.41,.64,.11,.59,5.76,.45,red,'brick')
       face.box(3.52*s,6.35,.056,.66,.164,.27,ivory)
     }
   }
   const front=body[2]
   for(const sign of [-1,1]){
     const m=sign*6.91
     front.face(m,.34,.072,8.11,1.48,0xb5a289,'stone')
     front.box(m,1.71,.113,8.13,.22,.23,limestone)
     for(let i=-1;i<=1;i++){
       sash(front,m+i*1.93,1.97,1.61,3.49,ivory,.105)
       front.face(m+i*1.93,4.58,.16,1.37,.092,ivory)
       sash(front,m+i*1.93,.53,1.37,.83,bronze,.143)
     }
     front.box(m,5.52,.16,5.94,.24,.28,limestone)
     front.box(m,5.97,.12,7.81,.09,.25,base)
   }
   const tower=wing(cx,51.08,6.93,6.51,11.94,lightBrick,limestone)
   for(const face of [tower[1],tower[2],tower[3]]){
     const span=face===tower[2]?6.93:6.51
     for(const h of [5.81,6.83,10.67,11.61])face.box(0,h,.116,span+.18,.168,.239,limestone)
     for(const u of [-1.51,0,1.51])arch(face,u,7.32,1.05,1.98,.61,.149,limestone,0x352d2a,.116,2)
     for(const s of [-1,1]){
       face.box(s*(span/2-.32),.28,.096,.54,11.46,.343,red,'brick')
       for(const h of [1.63,4.12,6.82,10.67,11.41])face.box(s*(span/2-.32),h,.13,.62,.19,.45,limestone)
     }
   }
   cap(cx,51.08,7.27,6.87,11.97,16.14,3.44,0,0x756863)
   const finial=wall(cx,51.08)
   finial.roundPost(0,16,0,.106,.044,1.16,iron)
   finial.roundPost(0,16.43,0,.17,.12,.23,bronze)
   const entry=tower[2]
   arch(entry,0,1.31,3.49,2.91,1.62,.438,limestone,shadow,.128,0)
   for(const s of [-1,1]){
     entry.roundPost(s*1.86,1.27,.279,.159,.16,2.85,ivory)
     entry.box(s*1.86,4.09,.259,.46,.17,.48,limestone)
   }
   portal(entry,0,1.34,2.53,iron,bronze)
   entry.badge('PARLIN LIBRARY',0,6.068,.142,4.25,.6,limestone,bronze)
   entry.line([0,1],[0,14.35],2.54,0xc8c3b7)
   finish('East Chestnut · Historic Parlin Library',244)
 }
 // 301 East Chestnut. The older church has an east–west spine,
 // a square tower and teaching rooms arranged around an open court.
 {
   start(4775,422,97)
   const axis=.032
   const nave=wing(415.56,99.95,21.72,12.68,6.38,red,limestone,axis)
   cap(415.56,99.95,13,22.02,6.41,11.2,0,PI/2+axis,0x5c524e)
   for(let j=0;j<6;j++){
     const u=(j-2.5)*2.93
     for(const q of [nave[0],nave[2]]){
       arch(q,u,1.94,1.47,2.62,1.12,.132,limestone,glass,.13,2)
       sash(q,u,.27,1.31,1.09)
       q.box(u-1.42,.17,.121,.31,5.73,.34,red,'brick')
       q.box(u-1.42,5.82,.139,.38,.14,.38,limestone)
     }
   }
   const end=nave[3]
   for(let i=-1;i<=1;i++)arch(end,i*1.68,2.11,1.33,i===0?3.53:2.78,.92,.163,limestone,glass,.124,2)
   tracery(end,0,8.14,.79)
   const tower=wing(425.94,92.43,4.34,5.31,12.87,red,limestone,axis)
   for(const q of tower){
     arch(q,0,5.2,1.24,1.82,.89,.14,limestone,glass,.104,2)
     for(const u of [-.72,.72])louver(q,u,9.21,.98,2.07)
     for(const y of [4.25,8.75,11.86,12.67])q.box(0,y,.118,4.34,.15,.29,limestone)
   }
   arch(tower[0],0,.62,2.47,2.31,1.04,.25,ivory,shadow,.112,0)
   portal(tower[0],0,.63,2.17)
   tower[0].line([0,.33],[0,6.45],2.83,0xc8c3b7)
   cross(425.94,92.43,12.88,1.4)
   const link=wing(429.91,99.8,9.47,17.64,7.17,lightBrick,base,axis)
   for(const u of [-.53,1.15,2.83])sash(link[0],u,4.18,1.27,1.89)
   portal(link[0],1.7,.387,2.77,iron)
   link[0].badge('TRINITY LUTHERAN',1.65,3.01,.18,5.16,.69,0x473128,ivory)
   const classroom=wing(450.29,105.35,31.53,7.98,4.29,lightBrick,base,axis)
   windows(classroom[2],30.4,12,.95,2.25,1.92)
   for(let i=0;i<6;i++)sash(classroom[0],-14.35+i*2.35,.91,1.83,2.16)
   const south=wing(452.46,96.68,11.59,10.76,4.32,lightBrick,base,axis)
   windows(south[0],11.06,5,.86,2.39,1.69)
   for(const i of [1,3])windows(south[i],10.52,4,1.21,1.98,1.91)
   finish('East Chestnut · Trinity Lutheran Church',285)
 }
}
