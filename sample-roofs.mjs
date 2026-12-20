/*
 * Run in the Site's source root with the 2025 Canton RGB mosaic.
 *   node sample-roofs.mjs /path/to/Canton_NAIP.tif dist/houses.json dist/roof-tones.bin
 * Input uses the Jones Park AEQD local grid.
 * Records are RGB medians, plus an optional roof axis code (4 bytes per
 * footprint, same order as houses.json). Black means no sample.
 * Inferred ridge direction is a lighting heuristic, not a building survey.
 * USDA NAIP 2025, © Microsoft footprint derivatives under ODbL 1.0.
 */
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const [file,footprints,output]=process.argv.slice(2)
if(!output)throw Error('Expected input TIFF, footprint JSON, output binary')
function raster(path){
 const meta=JSON.parse(execFileSync('gdalinfo',['-json',path]))
 if(meta.size.join()!=='14400,14400'||meta.bands.length!==3||meta.geoTransform.join()!=='-4825,0.75,0,6075,0,-0.75')throw Error('Use the local 75 cm Canton mosaic')
 const tmp=mkdtempSync(join(tmpdir(),'canton-rooftones-'))
 try{
   const raw=join(tmp,'pixels.bin')
   execFileSync('gdal_translate',['-q','-of','ENVI','-co','INTERLEAVE=BIP',path,raw])
   return readFileSync(raw)
 }finally{rmSync(tmp,{recursive:true,force:true})}
}
const samples=file.endsWith('.bin')?readFileSync(file):raster(file)
if(samples.length!==14400*14400*3)throw Error('Unexpected size')
const houses=JSON.parse(readFileSync(footprints))
const tones=new Uint8Array(houses.length*4)
const {min,max,hypot,abs}=Math
const median=q=>q.sort((a,b)=>a-b)[q.length>>1]
const luma=([r,g,b])=>.24*r+.64*g+.12*b
const stats={considered:0,insufficient:0,canopy:0,accepted:0,axisA:0,axisB:0}
const counts=new Uint32Array(16), colors=[]
function interior(x,z,pad,p){
  let inside=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j],[c,d]=p[i],dx=c-a,dz=d-b
    if((b>z)!==(d>z)&&x<a+dx*(z-b)/dz)inside=!inside
    const t=min(1,max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    if((x-a-t*dx)**2+(z-b-t*dz)**2<=pad*pad)return false
  }
  return inside
}
function ridge(candidates,p){
  if(p.length!==4||candidates.length<55)return 0
  const [a,b,c]=p, u=b[0]-a[0], v=b[1]-a[1], m=c[0]-b[0],n=c[1]-b[1]
  const w=u*u+v*v,d=m*m+n*n
  if(min(w,d)<35||abs(u*m+v*n)>.08*Math.sqrt(w*d))return 0
  const bands=[[],[],[],[]]
  for(const [r,g,b,x,z] of candidates){
    const s=((x-a[0])*u+(z-a[1])*v)/w, t=((x-a[0])*m+(z-a[1])*n)/d
    if(s<.13||s>.87||t<.13||t>.87)continue
    if(abs(s-.5)>.075)bands[+(s>.5)].push(luma([r,g,b]))
    if(abs(t-.5)>.075)bands[2+(t>.5)].push(luma([r,g,b]))
  }
  if(bands.some(b=>b.length<10))return 0
  const centers=bands.map(median),mad=bands.map((b,i)=>median(b.map(v=>abs(v-centers[i]))))
  // Heavily oblique roofs and continuous tones stay on the modeled defaults.
  const changes=[abs(centers[0]-centers[1]),abs(centers[2]-centers[3])]
  const i=+(changes[1]>changes[0]),delta=changes[i]
  if(delta<19||delta<changes[1-i]*2.15||delta<3*max(mad[2*i],mad[2*i+1]))return 0
  if(i===0&&w>d*2||i===1&&d>w*2)return 0
  return i?1:2
}
houses.forEach((h,id)=>{
  if(id===4906)return
  stats.considered++
  const p=[];let w=Infinity,e=-Infinity,s=Infinity,n=-Infinity
  for(let i=2;i<h.length;i+=2){
    const x=h[i]/100,z=h[i+1]/100
    p.push([x,z]);w=min(w,x);e=max(e,x);s=min(s,z);n=max(n,z)
  }
  const pad=min(1.38,min(e-w,n-s)*.18), candidates=[]
  let considered=0
  for(let row=max(0,Math.floor((6075-n)/.75));row<=min(14399,(6075-s)/.75);row++){
    const z=6075-(row+.5)*.75
    for(let col=max(0,Math.floor((w+4825)/.75));col<=min(14399,(e+4825)/.75);col++){
      const x=(col+.5)*.75-4825
      if(!interior(x,z,pad,p))continue
      considered++
      const offset=(row*14400+col)*3
      const r=samples[offset],g=samples[offset+1],b=samples[offset+2]
      // Reject obvious vegetation (visible-band greenness), deep shade and glare.
      if((g>r+6&&g>b+5)||(g>r+1&&g>b+16)||max(r,g,b)<39||min(r,g,b)>246)continue
      candidates.push([r,g,b,x,z])
    }
  }
  if(candidates.length<10){stats.insufficient++;return}
  if(candidates.length<considered*.46){stats.canopy++;return}
  const tone=[0,1,2].map(k=>median(candidates.map(q=>q[k])))
  if(luma(tone)<45){stats.insufficient++;return}
  tones.set(tone,4*id)
  const axis=ridge(candidates,p)
  if(axis)stats[axis===1?'axisA':'axisB']++
  tones[4*id+3]=axis
  counts[luma(tone)>>4]++
  colors.push(tone)
  stats.accepted++
})
writeFileSync(output,tones)
console.log(stats,counts)
for(let k=0;k<3;k++){
 const v=colors.map(c=>c[k]).sort((a,b)=>a-b)
 console.log('RGB'[k],'deciles',Array.from({length:11},(_,i)=>v[Math.round((v.length-1)*i/10)]))
}
