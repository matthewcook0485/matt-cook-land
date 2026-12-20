// 0.020 m per texel. Each stone joint, rough patch, tree ring and plant
// shadow is locked to its metre position in the playable square.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {trees,parkItems} from './dist/park-layout.js'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const {sin,cos,PI,abs,max,min,floor}=Math,S=50
let state=18677
const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
const sheet=createCanvas(1600,4000),g=sheet.getContext('2d')
const set=(ctx)=>ctx.setTransform(S,0,0,-S,700,1900)
set(g)
function fill(x,z,w,h,c){g.fillStyle=c;g.fillRect(x,z,w,h)}
function oval(x,z,w,h,c,a=0){g.beginPath();g.fillStyle=c;g.ellipse(x,z,w,h,a,0,2*PI);g.fill()}
function haze(x,z,t,c){let q=g.createRadialGradient(x,z,0,x,z,t);q.addColorStop(0,c);q.addColorStop(1,'rgba(15,20,10,0)');fill(x-t,z-t,2*t,2*t,q)}
fill(-14,-42,32,80,'#83924c')
for(let j=0;j<27000;j++){
 let x=r()*32-14,z=r()*80-42,w=r()*r()*.49
 oval(x,z,w,w*.54,r()<.52?'#ceac5c12':'#3a552418',r()*6)
}
for(let j=0;j<136000;j++){
 let x=r()*32-14,z=r()*80-42,w=r()*.045
 oval(x,z,.018,w+.03,r()<.5?'#cfcd805b':'#2c4a2959',r()*6)
}
function path(l,z,L,H,sw=1.7,sh=1.96,edge=false){
 fill(l-.023,z-.023,L-l+.046,H-z+.046,'#605949')
 let n=Math.ceil((L-l)/sw),m=Math.ceil((H-z)/sh)
 const W=(L-l)/n,D=(H-z)/m
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  let a=l+i*W,b=z+j*D,c=161+floor(15*r())+(edge?18:0)
  fill(a+.01,b+.008,W-.017,D-.018,'rgb('+c+','+(c-8)+','+(c-19)+')')
  fill(a+.018,b+.014,W-.026,.026,'#eddbc853');fill(a+.021,b+.022,.021,D-.027,'#fdf4e83a')
  if(r()<.17){
   let x=a+r()*W,Z=b;g.beginPath();g.moveTo(x,Z)
   for(let k=1;k<=15;k++)g.lineTo(x+=(r()-.5)*.183,b+D*k/15)
   g.strokeStyle='#51493780';g.lineWidth=.014;g.stroke()
  }
 }
}
path(-13.65,-42,-11.39,38,2.6,1.895,true);path(14.85,-42,17.2,38,2.6,1.895,true)
path(-11.4,-42,14.9,-39.8,1.76,2.6,true)
path(-3.01,-39.8,6.33,-10.45,2.6,2.14)
path(-2.9,-10.45,6.22,-1.62,2.4,2.19)
path(-11.39,-3.55,14.85,-1.24,1.87,2.4,true)
path(-11.39,-1.24,-5.25,2.03,2.1,1.68)
path(8.73,-1.24,14.85,2.03,2.1,1.68)
path(-4.03,5.96,7.37,24.17,1.98,1.8)
path(-11.39,20.5,14.85,23.37,2,1.57,true)
path(-11.4,20.83,-5.95,24.23)
path(-1.16,23.37,4.55,33.1)
for(let [x,z,t] of [[1.7,4.2,6.05],[1.7,31.6,6.93]]){
 g.save();g.beginPath();g.arc(x,z,t,0,PI*2);g.clip();path(x-t,z-t,x+t,z+t,2.2,2.23);g.restore()
}
for(const [x,z,t] of trees){
 oval(x,z,1.12*t,.89*t,'#634c37',x)
 haze(x,z,2.5,'#1a1a13cb')
 for(let i=0;i<42;i++){let a=r()*PI*2,R=.74+r()*.38;oval(x+cos(a)*R*t,z+.8*sin(a)*R*t,.15,.12,r()>.5?'#4c422e':'#70533c')}
}
fill(.01,-22.58,3.28,8.3,'#796447')
fill(6.46,-39.81,4.16,3.71,'#493923')
fill(-.5,-32.3,4.3,3.6,'#c1baac')
for(const [k,x,z] of parkItems){
 const w=({Bench:1.28,Planter:.96,Bin:.64,Cabinet:1.56,Table:1.59,Clock:1.09,Memorial:2.4})[k]||.66
 haze(x,z,w,'rgba(20,14,17,.87)')
 if(k==='Bench')for(const f of [-1,1])haze(x,z+f*.63,.58,'rgba(20,17,17,.61)')
}
for(let i=0;i<5500;i++){
 const x=r()*32-14,z=r()*80-42
 if(r()<.25)haze(x,z,r()*.75,'rgba(26,22,13,.075)')
 if(r()<.28)oval(x,z,.022+r()*.038,.013+r()*.016,r()<.6?'#7043218f':'#b7853487',r()*6)
}
let p=g.getImageData(0,0,sheet.width,sheet.height)
for(let k=0;k<p.data.length;k+=4){
 const d=p.data,i=k/4,x=i%1600,z=floor(i/1600),grass=d[k]<d[k+1]
 const t=(r()-.5)*(grass?39:23)+sin(x*.014+sin(z*.023))*2.46+sin(z*.086+x*.146)*1.7+sin(z*.024-x*.022)*2.8+(grass?3.4*sin(z*.059):r()<.13?(r()-.5)*45:0)
 for(let c=0;c<3;c++)d[k+c]+=t
}
g.resetTransform();g.putImageData(p,0,0)
fs.writeFileSync('dist/plaza.webp',sheet.toBuffer('image/webp',87))
const shade=createCanvas(768,1920),q=shade.getContext('2d')
q.setTransform(24,0,0,-24,336,912);q.fillStyle='#000';q.fillRect(-14,-42,32,80)
const shadow=(x,z,w,h,a,c)=>{q.beginPath();q.ellipse(x,z,w,h,a,0,2*PI);q.fillStyle='rgba(255,255,255,'+c+')';q.fill()}
for(let [x,z,h] of trees){
 for(let i=0;i<65;i++){
  let a=r()*6.28,t=r()**.6*5*h,xx=x+4.67*h+cos(a)*t,zz=z+3.15*h+sin(a)*t
  shadow(xx,zz,.82,1.07,a,.13)
  for(let j=0;j<66;j++){
   let A=r()*6.28,d=r()*1.36
   shadow(xx+cos(A)*d,zz+sin(A)*d,.05+r()*.19,.064+r()*.081,r()*PI,.24)
  }
 }
 shadow(x+1.42,z+.95,1.95,.24,.59,.82)
}
q.beginPath()
for(let i=0;i<=8;i++){let a=(i+.5)*PI/4;q.lineTo(4.67+6.03*cos(a),6.39+6.03*sin(a))}
q.fillStyle='#eaeaea';q.fill()
for(const [k,x,z] of parkItems){
 if(k==='Bench')shadow(x+.29,z+.22,.5,1.12,.11,.64)
 if(k==='Table')shadow(x+.38,z+.27,1,1,0,.7)
 if(k==='Clock'||k==='Lantern')shadow(x+.98,z+.69,1.31,.087,.6,.81)
 if(k==='Clock')shadow(x+1.95,z+1.33,.71,.56,.24,.9)
 if(k==='Planter'||k==='Bin')shadow(x+.35,z+.24,.58,.5,0,.72)
 if(k==='Plaque'||k==='Memorial')shadow(x+.55,z+.39,1.3,.48,.12,.71)
}
fs.writeFileSync('dist/plaza-shadow.webp',shade.toBuffer('image/webp',86))
