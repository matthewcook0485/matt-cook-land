// Project 2025 Canton NAIP onto Microsoft footprint roofs. Input is the
// Jones Park 75 cm local raster. No coordinates are inferred from addresses.
// Usage: node build-roof-atlas.mjs /path/Canton_NAIP.tif dist recovered.json
// Run recover.py after the point-cloud fit to create the optional third argument.
// Requires GDAL and @napi-rs/canvas. Outputs roof-patches.{bin,webp}.
// Building order is houses.json. Removed buildings and Harvester are skipped.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const [file,dist]=process.argv.slice(2)
const {removed}=await import('./'+dist+'/reconcile.js')
const raw=JSON.parse(readFileSync(join(dist,'houses.json')))
const tones=readFileSync(join(dist,'roof-tones.bin'))
function raster(){
  if(file.endsWith('.bin'))return readFileSync(file)
  const info=JSON.parse(execFileSync('gdalinfo',['-json',file]))
  if(info.geoTransform.join()!=='-4825,0.75,0,6075,0,-0.75'||info.bands.length!==3)throw Error('Expected Canton NAIP, Jones Park AEQD')
  const tmp=mkdtempSync(join(tmpdir(),'canton-roofs-'))
  try{
    const path=join(tmp,'ortho.bin')
    execFileSync('gdal_translate',['-q','-of','ENVI','-co','INTERLEAVE=BIP',file,path])
    return readFileSync(path)
  }finally{rmSync(tmp,{recursive:true,force:true})}
}
const rgb=raster()
if(rgb.length!==14400*14400*3||tones.length!==4*raw.length)throw Error('Missing imagery or tones')
const {min,max,abs,floor,ceil,hypot,round,sqrt}=Math
const med=a=>a.sort((x,y)=>x-y)[a.length>>1]
const clamp=(v,l,h)=>min(h,max(l,v))
function inside(x,z,p){
  let ok=false,dd=Infinity
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j],[c,d]=p[i],dx=c-a,dz=d-b
    if((b>z)!==(d>z)&&x<a+dx*(z-b)/dz)ok=!ok
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    dd=min(dd,(x-a-t*dx)**2+(z-b-t*dz)**2)
  }
  return ok?sqrt(dd):-sqrt(dd)
}
const stats={},tiles=[]
const count=(key,d=1)=>stats[key]=(stats[key]||0)+d
const luma=i=>.24*rgb[i]+.64*rgb[i+1]+.12*rgb[i+2]
function foliage(i){
  const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
  return (g>r+5 && g>b+4)||(g>r && g>b+14)||max(r,g,b)<43||min(r,g,b)>248
}
// Compare roof brightness against two competing ridge alignments. A split
// needs support across the eave, not just a patch of shadow at one corner.
function analyze(p,valid,id){
  if(p.length!==4||valid.length<48)return 0
  const fits=[]
  for(let k=0;k<2;k++){
    const [a,b,c]=p.slice(k)
    const u=b[0]-a[0],v=b[1]-a[1],m=c[0]-b[0],n=c[1]-b[1]
    const w=hypot(u,v),d=hypot(m,n)
    if(min(w,d)<6.4||abs(u*m+v*n)>.064*w*d||w<.67*d)continue
    const pts=valid.map(({x,z,y})=>[((x-a[0])*u+(z-a[1])*v)/(w*w),((x-a[0])*m+(z-a[1])*n)/(d*d),y])
    for(const hip of [false,true]){
      if(hip&&(w<d||d<10))continue
      const cap=min(.41,.45*d/w)
      const bins=hip?[[],[],[],[]]:[[],[]]
      for(const [s,t,y] of pts){
        const end=min(s,1-s)/cap, side=2*min(t,1-t)
        if(hip&&abs(end-side)<.08||(!hip||end>=side)&&abs(t-.5)<.044)continue
        bins[hip&&end<side?2+(s>.5):+(t>.5)].push(y)
      }
      if(bins.some(bin=>bin.length<9))continue
      const mid=bins.map(med),err=bins.map((bin,i)=>med(bin.map(y=>abs(y-mid[i])))),delta=abs(mid[0]-mid[1])
      if(delta<16||delta<max(err[0],err[1])*2.5)continue
      if(hip&&(abs(mid[2]-mid[3])<10||max(err[2],err[3])>delta*.48))continue
      let cost=0,central=0
      for(const [s,t,y] of pts){
        const end=min(s,1-s)/cap,side=2*min(t,1-t),bin=hip&&end<side?2+(s>.5):+(t>.5)
        cost+=min(48,abs(y-mid[bin]));central+=min(48,abs(y-(mid[0]+mid[1])*.5))
      }
      const saving=(central-cost)/pts.length
      if(cost>.73*central||saving<4.2)continue
      fits.push({code:k+1+(hip?2:0),score:cost/pts.length+(hip?2.2:0)})
    }
  }
  fits.sort((a,b)=>a.score-b.score)
  if(!fits.length)return 0
  const winner=fits[0],prior=tones[id*4+3]
  if(prior&&prior!==1+(winner.code-1)%2)return 0
  if(fits.slice(1).some(f=>f.code%2!==winner.code%2&&f.score<winner.score+2))return 0
  return winner.code
}
function crop(h,id){
  if(removed.has(id)||id===4109)return
  count('considered')
  if(!tones[4*id])return count('noTone')
  const p=[]
  for(let i=2;i<h.length;i+=2)p.push([(482500+h[i])/75,(607500-h[i+1])/75])
  const left=floor(min(...p.map(a=>a[0]))),top=floor(min(...p.map(a=>a[1])))
  const w=ceil(max(...p.map(a=>a[0])))-left,d=ceil(max(...p.map(a=>a[1])))-top
  if(min(w,d)<5||left<3||top<3||left+w>=14397||top+d>=14397)return count('small')
  const core=[],edge=[],outer=[]
  for(let j=-1;j<=d;j++)for(let i=-1;i<=w;i++){
    const x=left+i+.5,z=top+j+.5,dd=inside(x,z,p)
    const offset=3*((top+j)*14400+left+i)
    const pt={idx:j*w+i,x,z,offset,dd}
    if(dd>=1.25)core.push(pt)
    else if(dd>=.5)edge.push(pt)
    else if(dd<=-.1&&dd>=-1)outer.push(pt)
  }
  const t=tones.subarray(4*id,4*id+3),tone=.24*t[0]+.64*t[1]+.12*t[2]
  const good=i=>!foliage(i)&&abs((rgb[i]-rgb[i+1])-(t[0]-t[1]))<31&&abs((rgb[i+1]-rgb[i+2])-(t[1]-t[2]))<32&&luma(i)>max(42,tone*.45)
  // Only allow pixel alignment corrections supported by a stronger interior
  // match AND by a visible difference across the exterior of the footprint.
  function fit(shift){
    let inliers=0,contrast=0
    for(const {offset} of core)inliers+=good(offset+shift)?1-min(.33,abs(luma(offset+shift)-tone)/230):0
    for(const {offset} of outer)contrast+=good(offset+shift)?min(1,abs(luma(offset+shift)-tone)/45):1
    return [inliers/core.length,contrast/max(outer.length,1)]
  }
  if(core.length<12)return count('small')
  const [match,contrast]=fit(0)
  let shift=0,score=match+.3*contrast,edgeScore=contrast
  if(match<.92&&core.length>22){
    for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){
      const s=3*(dx+dz*14400),[m,c]=fit(s)
      if(m>match+.035&&c>contrast+.012&&m+.3*c-.055>score){shift=s;score=m+.3*c-.055;edgeScore=c}
    }
  }
  if(edgeScore<.27&&core.length<620)return count('ambiguous')
  if(shift)count('adjustmentsTried')
  const usable=core.filter(pt=>good(pt.offset+shift))
  if(usable.length<.71*core.length||usable.length<12)return count('obscured')
  // Remove extreme shadows, reflected sun and border spill. Keep distinct
  // facets (light/dark slopes) and roof equipment on commercial flat roofs.
  const ys=usable.map(pt=>luma(pt.offset+shift))
  const center=med(ys),mad=med(ys.map(y=>abs(y-center)))
  const tolerance=clamp(4.5*mad,core.length>500?68:46,88)
  if(mad>37&&core.length<500)return count('uncertain')
  const valid=usable.filter(pt=>abs(luma(pt.offset+shift)-center)<=tolerance)
  if(valid.length<core.length*.66)return count('uncertain')
  const accepted=valid.length
  for(const pt of edge)if(good(pt.offset+shift)&&abs(luma(pt.offset+shift)-center)<min(tolerance,29))valid.push(pt)
  for(const pt of valid)pt.y=luma(pt.offset+shift)
  const code=analyze(p,valid,id)
  if(code)count(code>2?'hip':'gable')
  if(code&&!tones[4*id+3])count('newGeometry')
  if(shift)count('realigned')
  count('clearPixels',accepted);count('corePixels',core.length);count('accepted')
  // Extend the nearest accepted pixel towards obscured parts of the SAME roof.
  // Lower contrast for these pixels. This keeps the next roof and canopy out.
  const src=new Int32Array(w*d).fill(-1),depth=new Uint16Array(w*d),queue=new Int32Array(w*d)
  let tail=0
  for(const {idx,offset} of valid){src[idx]=offset+shift;queue[tail++]=idx}
  for(let k=0;k<tail;k++){
    const i=queue[k]
    for(const j of [i-1,i+1,i-w,i+w]){
      if(src[j]!==-1||abs(i%w-j%w)>1)continue
      src[j]=src[i];queue[tail++]=j;depth[j]=depth[i]+1
    }
  }
  const data=new Uint8Array(w*d*3)
  for(let i=0;i<w*d;i++){
    const weight=(core.length>=500?.80:.63)/(1+.24*depth[i])
    for(let k=0;k<3;k++){
      const base=t[k],diff=rgb[src[i]+k]-base
      // Match buildings.js's 10+185*v² photometric curve while retaining
      // the variation in illuminated roof planes and weathering.
      data[3*i+k]=clamp(round(10+185*((base+diff*weight)/255)**2),9,213)
    }
  }
  tiles.push({id,w,d,left,top,code,data})
}
raw.forEach(crop)
if(process.argv[4]){
 const seen=new Set(tiles.map(t=>t.id))
 for(const {id,left,top,w,d,source,pixels} of JSON.parse(readFileSync(process.argv[4]))){
   if(removed.has(id)||id===4109||seen.has(id))continue
   const data=Buffer.from(pixels,'base64')
   if(data.length!==w*d*3||![2,3].includes(source))throw Error('Bad recovery record')
   tiles.push({id,w,d,left,top,code:0,data,source})
   count(source===2?'partialPhoto':'lidarIntensity')
   seen.add(id)
 }
}
console.log(stats)
for(const pad of [0,1,2])console.log({pad,sum:tiles.reduce((s,t)=>s+(t.w+pad*2)*(t.d+pad*2),0)})
// One border texel per edge. Bilinear filtering and no mip maps are deliberate:
// the 75 cm source pixels subtend several screen pixels even near the block LOD.
const SIZE=2048
const sheet=createCanvas(SIZE,SIZE),context=sheet.getContext('2d'),atlas=context.createImageData(SIZE,SIZE)
const bytes=atlas.data
bytes.fill(73)
for(let i=3;i<bytes.length;i+=4)bytes[i]=255
// Near full capacity, try both skyline orientations. This changes the
// order of placement only. Pixel pages always keep their geographic axes.
function layout(columns){
 const skyline=new Uint16Array(SIZE),placed=[]
 const u=t=>columns?t.d:t.w,v=t=>columns?t.w:t.d
 const order=tiles.slice().sort((a,b)=>v(b)-v(a)||u(b)-u(a))
 let bottom=0
 for(const t of order){
  let sx=0,sy=Infinity
  const w=u(t),d=v(t)
  for(let x=0;x+w+2<=SIZE;){
   let y=0,end=x
   for(let i=x;i<x+w+2;i++)if(skyline[i]>=y){y=skyline[i];end=i}
   if(y<sy){sy=y;sx=x}
   x=end+1
  }
  skyline.fill(sy+d+2,sx,sx+w+2)
  bottom=max(bottom,sy+d+2)
  placed.push([t,1+(columns?sy:sx),1+(columns?sx:sy)])
 }
 return {placed,bottom}
}
const rows=layout(false)
const {placed,bottom}=rows.bottom<=SIZE?rows:layout(true)
if(bottom>SIZE)throw Error('Texture size exceeded '+bottom)
const records=Buffer.alloc(raw.length*6)
for(const [{id,w,d,left,top,code,data,source=1},x,y] of placed){
  for(let j=-1;j<=d;j++)for(let i=-1;i<=w;i++){
    const src=(clamp(j,0,d-1)*w+clamp(i,0,w-1))*3
    const dst=((y+j)*SIZE+x+i)*4
    bytes[dst]=data[src];bytes[dst+1]=data[src+1];bytes[dst+2]=data[src+2]
  }
  records.writeInt16LE(x-left,6*id)
  records.writeInt16LE(y-top,6*id+2)
  records[id*6+4]=source;records[id*6+5]=code
}
console.log('Height',bottom)
context.putImageData(atlas,0,0)
writeFileSync(join(dist,'roof-patches.bin'),records)
writeFileSync(join(dist,'roof-patches.webp'),sheet.toBuffer('image/webp',94))
