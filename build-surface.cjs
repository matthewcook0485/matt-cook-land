// Original analytic material texture. Periodic dimensions are essential for the mips.
const fs=require('node:fs'),{createCanvas}=require('@napi-rs/canvas')
const N=1024,n=N*N,M=N-1
let seed=259671
const {floor,ceil,cos,sin,sqrt,min,max}=Math,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const hash=()=>rand()+rand()+rand()-1.5
const idx=(x,y)=>(x&M)+(y&M)*N
const array=()=>new Float32Array(n)
const grass=array(),rock=array(),field=array()
function noise(v,freq,amount){
 const grid=Float32Array.from({length:freq*freq},hash)
 const a=(x,y)=>grid[x%freq+freq*(y%freq)],s=t=>t*t*(3-2*t)
 for(let y=0;y<N;y++){
  const sy=y*freq/N,j=floor(sy),b=s(sy-j)
  for(let x=0;x<N;x++){
   const sx=x*freq/N,i=floor(sx),u=s(sx-i)
   v[x+y*N]+=amount*((1-b)*((1-u)*a(i,j)+u*a(i+1,j))+b*((1-u)*a(i,j+1)+u*a(i+1,j+1)))
  }
 }
}
function stroke(v,x,y,u,w,r,R,light,tip,opacity){
 const dx=u-x,dy=w-y,L=max(.01,dx*dx+dy*dy),b=max(r,R)+1
 const B=floor(min(y,w)-b),T=ceil(max(y,w)+b),left=floor(min(x,u)-b),right=ceil(max(x,u)+b)
 for(let j=B;j<=T;j++)for(let i=left;i<=right;i++){
   const s=i-x,t=j-y,q=max(0,min(1,(s*dx+t*dy)/L))
   const d=(s-dx*q)**2+(t-dy*q)**2,radius=r+(R-r)*q+.57
   if(d>=radius*radius)continue
   const p=idx(i,j)
   v[p]+=(light+(tip-light)*q-v[p])*min(1,radius-sqrt(d))*opacity
 }
}
grass.fill(85)
for(const [f,a] of [[7,41],[31,41],[61,47],[251,44],[971,41]])noise(grass,f,a)
// Thousands of intertwined tapered stems, alternating dark feet and bright tips.
for(let j=0;j<10350;j++){
 const X=rand()*N,Y=rand()*N,spin=.58+hash()*1.94+cos(X*.0246)*.97+sin(Y*.0184)*.73,fat=rand()*.58+.71
 const length=(9+rand()*17)*fat,green=125+hash()*49
 for(let k=0;k<7;k++){
   const theta=spin+hash()*.97,H=length*(.55+rand()*.66)
   const x=X+hash()*3,y=Y+hash()*3,u=x+cos(theta)*H+2,w=y+sin(theta)*H+1
   const tip=green+hash()*43
   stroke(grass,x+1.36,y+.96,u+1,w+1,1.46*fat,.52,16,41,.56)
   stroke(grass,x,y,u,w,1.225*fat,.30,green*.46,tip+53,.97)
   if(k%2===0)stroke(grass,(x+u)*.5-.49,(y+w)*.5-.36,u-.29,w,.38,.06,tip+69,tip+42,.84)
 }
}
rock.fill(102)
for(const [f,a] of [[10,15],[24,19],[81,19],[251,28],[977,49]])noise(rock,f,a)
for(let j=0;j<126000;j++){
 const x=N*rand(),y=N*rand(),a=rand()*6.28,R=.43+rand()**3*2.3
 const u=x+cos(a)*R,w=y+sin(a)*R,t=min(252,max(39,140+hash()*66))
 if(R>.79)stroke(rock,x+.6,y+.7,u+.82,w+.82,R+.3,.82*R,45,32,.68)
 stroke(rock,x,y,u,w,R*.74,.54*R,t+34,t-11,.93)
 if(R>1.18)stroke(rock,x-R*.26,y-R*.34,u-.3,w-.49,.26*R,.16,t+65,t+11,.76)
}
field.fill(149)
for(const [f,a] of [[3,37],[8,29],[18,21],[38,18],[100,13],[377,11],[807,14]])noise(field,f,a)
function fissure(x,y,a,len,r){
 let angle=a
 for(let i=0;i<len;i++){
  const l=3+rand()*10
  angle=.9*angle+.1*a+hash()*.74
  const u=x+l*cos(angle),w=y+l*sin(angle)
  const S=r*(1-i/len*.65)*(.95+hash()*.25)
  stroke(field,x+.77,y+2,u+.91,w+1.8,S*1.52,S*1.71,223,211,.4)
  stroke(field,x,y,u,w,S*2.4,S*2.3,80,84,.46)
  stroke(field,x,y,u,w,S,S*.82,18,29,.95)
  if(i%6===0&&len>12&&rand()<.67)fissure(x,y,a+(rand()<.5?1:-1)*1.15,4+floor(rand()*7),.92)
  x=u;y=w
 }
}
for(let i=0;i<9;i++)fissure(rand()*N,rand()*N,rand()*6.28,12+floor(rand()*52),1+rand()*.94)
const canvas=createCanvas(N,N),ctx=canvas.getContext('2d'),data=ctx.createImageData(N,N)
for(const [t,a] of [grass,rock,field].entries()){
 const mean=a.reduce((s,v)=>s+v,0)/n
 const deviation=sqrt(a.reduce((s,v)=>s+(mean-v)**2,0)/n)
 console.log(t,mean.toFixed(2),deviation.toFixed(2))
 for(let i=0;i<n;i++){
  data.data[4*i+t]=128+((a[i]-mean)*[49,43,38][t])/deviation
  data.data[4*i+3]=255
 }
}
ctx.putImageData(data,0,0)
fs.writeFileSync('dist/course.webp',canvas.toBuffer('image/webp',96))
