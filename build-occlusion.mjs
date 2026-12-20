// Offline ambient occlusion for build-blocks.mjs. Its builders emit untransformed,
// meter-scale world positions. Work across the entire scene before splitting
// into streamed chunks, so trim can shade glass in a different draw batch.
const {min,max,sqrt,sin,cos,PI,hypot}=Math
const radius=1.35, bias=.009, strength=.195

// A fixed cosine-weighted hemisphere: two nested, rotated rings of four
// rays. Opposite pairs reduce directional bias along long framing members.
const rays=[]
for(let ring=0;ring<2;ring++){
  const r=sqrt((ring+.5)/2)
  for(let j=0;j<4;j++){
    const angle=(j+.134+ring*.372)*PI/2
    rays.push([r*cos(angle),r*sin(angle),sqrt(1-r*r)])
  }
}

// Depth-first bounding volume hierarchy. Each node stores its bounds and the
// index immediately beyond its subtree. A missed box skips all descendants,
// so ray traversal needs neither a stack nor any per-sample allocations.
function makeTracer(parts){
  const count=parts.reduce((sum,p)=>sum+p.indices.length/3,0)
  const triangles=new Float64Array(9*count)
  const centers=new Float64Array(3*count)
  const order=new Uint32Array(count)
  let n=0
  for(const {positions:p,indices:ix} of parts){
    for(let i=0;i<ix.length;i+=3,n++){
      order[n]=n
      for(let axis=0;axis<3;axis++){
        const a=p[3*ix[i]+axis],b=p[3*ix[i+1]+axis],c=p[3*ix[i+2]+axis]
        triangles[9*n+axis]=a
        triangles[9*n+3+axis]=b-a
        triangles[9*n+6+axis]=c-a
        centers[3*n+axis]=(a+b+c)/3
      }
    }
  }
  const nodes=new Float64Array(18*count)
  // A street wall may span hundreds of much smaller parts. A median split
  // would make nearly every ray visit both branches all the way down.
  // Minimize child surface area times face count along the longest axis.
  const costs=new Float64Array(count)
  function sweep(start,stop,step){
    let lx=Infinity,ly=Infinity,lz=Infinity,hx=-Infinity,hy=-Infinity,hz=-Infinity
    let best=Infinity,split
    for(let k=start;k!==stop;k+=step){
      const t=9*order[k],x=triangles[t],y=triangles[t+1],z=triangles[t+2]
      lx=min(lx,x,x+triangles[t+3],x+triangles[t+6])
      ly=min(ly,y,y+triangles[t+4],y+triangles[t+7])
      lz=min(lz,z,z+triangles[t+5],z+triangles[t+8])
      hx=max(hx,x,x+triangles[t+3],x+triangles[t+6])
      hy=max(hy,y,y+triangles[t+4],y+triangles[t+7])
      hz=max(hz,z,z+triangles[t+5],z+triangles[t+8])
      const a=hx-lx,b=hy-ly,c=hz-lz
      const cost=(a*b+a*c+b*c)*(1+step*(k-start))
      if(step===1)costs[k+1]=cost
      else if(cost+costs[k]<best){
        split=k
        best=cost+costs[k]
      }
    }
    return split
  }
  let end=0
  function divide(start,stop){
    const node=end
    end+=9
    let lx=Infinity,ly=Infinity,lz=Infinity,hx=-Infinity,hy=-Infinity,hz=-Infinity
    for(let k=start;k<stop;k++){
      const t=9*order[k],x=triangles[t],y=triangles[t+1],z=triangles[t+2]
      lx=min(lx,x,x+triangles[t+3],x+triangles[t+6])
      ly=min(ly,y,y+triangles[t+4],y+triangles[t+7])
      lz=min(lz,z,z+triangles[t+5],z+triangles[t+8])
      hx=max(hx,x,x+triangles[t+3],x+triangles[t+6])
      hy=max(hy,y,y+triangles[t+4],y+triangles[t+7])
      hz=max(hz,z,z+triangles[t+5],z+triangles[t+8])
    }
    nodes[node]=lx;nodes[node+1]=ly;nodes[node+2]=lz
    nodes[node+3]=hx;nodes[node+4]=hy;nodes[node+5]=hz
    if(stop-start<=5){
      nodes[node+7]=start
      nodes[node+8]=stop
    }else{
      const axis=hx-lx>=hy-ly&&hx-lx>=hz-lz?0:hy-ly>=hz-lz?1:2
      order.subarray(start,stop).sort((a,b)=>centers[3*a+axis]-centers[3*b+axis])
      sweep(start,stop-1,1)
      const split=sweep(stop-1,start,-1)
      const mid=split>start&&(split-start)*32>stop-start&&(stop-split)*32>stop-start?split:(start+stop)>>>1
      divide(start,mid)
      divide(mid,stop)
    }
    nodes[node+6]=end
  }
  if(count)divide(0,count)

  function nearest(x,y,z,dx,dy,dz){
    const ix=1/(dx||1e-15),iy=1/(dy||1e-15),iz=1/(dz||1e-15)
    const left=ix<0?3:0,bottom=iy<0?4:1,back=iz<0?5:2
    const right=3-left,top=5-bottom,front=7-back
    let limit=radius
    for(let node=0;node<end;){
      const near=max(0,(nodes[node+left]-x)*ix,(nodes[node+bottom]-y)*iy,(nodes[node+back]-z)*iz)
      if(near>limit||near>(nodes[node+right]-x)*ix||near>(nodes[node+top]-y)*iy||near>(nodes[node+front]-z)*iz){
        node=nodes[node+6]
        continue
      }
      // Two-sided Möller–Trumbore intersection. Interior shade cloth,
      // awnings and the backs of signboards should all interrupt skylight.
      for(let k=nodes[node+7];k<nodes[node+8];k++){
        const t=9*order[k],ax=triangles[t+3],ay=triangles[t+4],az=triangles[t+5]
        const bx=triangles[t+6],by=triangles[t+7],bz=triangles[t+8]
        const px=dy*bz-dz*by,py=dz*bx-dx*bz,pz=dx*by-dy*bx
        const det=ax*px+ay*py+az*pz
        if(det>-1e-11&&det<1e-11)continue
        const ux=x-triangles[t],uy=y-triangles[t+1],uz=z-triangles[t+2]
        const u=(ux*px+uy*py+uz*pz)/det
        if(u<0||u>1)continue
        const qx=uy*az-uz*ay,qy=uz*ax-ux*az,qz=ux*ay-uy*ax
        const v=(dx*qx+dy*qy+dz*qz)/det
        if(v<0||u+v>1)continue
        const distance=(bx*qx+by*qy+bz*qz)/det
        if(distance>.003&&distance<limit)limit=distance
      }
      node+=9
    }
    return limit
  }
  return nearest
}

function luminous(mesh){
  const mat=mesh.material,emission=mat?.emissiveColor
  return mat?.emissiveTexture||emission?.r>0||emission?.g>0||emission?.b>0||
    mesh.metadata?.emissive||/\bbulbs\b/i.test(mesh.name)
}

export function bakeOcclusion(scene){
  const parts=scene.meshes.map(mesh=>({
    mesh,positions:mesh.getVerticesData('position'),indices:mesh.getIndices()
  })).filter(p=>p.positions?.length&&p.indices?.length)
  const nearest=makeTracer(parts)
  let vertices=0,shaded=0,total=0,deepest=0
  for(const {mesh,positions:p} of parts){
    if(luminous(mesh))continue
    const colors=mesh.getVerticesData('color'),normals=mesh.getVerticesData('normal')
    if(!colors||!normals)continue
    const uv=/Majestic Theatre/i.test(mesh.name)?mesh.getVerticesData('uv'):null
    for(let i=0,j=0;i<p.length;i+=3,j+=4){
      // Bright lamp inserts share otherwise opaque materials. The Majestic
      // canopy is also on a shared atlas, at (0,512)–(1024,832) in west-detail.
      if(max(colors[j],colors[j+1],colors[j+2])>1.001)continue
      if(uv&&uv[j/2]<=.5&&uv[j/2+1]>=.1875&&uv[j/2+1]<=.5)continue
      const len=hypot(normals[i],normals[i+1],normals[i+2])
      if(len<1e-7)continue
      const nx=normals[i]/len,ny=normals[i+1]/len,nz=normals[i+2]/len
      // Construct a local tangent basis. Offset the origin outward to avoid
      // self-shadow on adjacent coplanar bricks and thin decorative decals.
      const horizontal=hypot(nx,nz)
      const tx=horizontal<1e-8?1:nz/horizontal,tz=horizontal<1e-8?0:-nx/horizontal
      const bx=ny*tz,by=nz*tx-nx*tz,bz=-ny*tx
      const x=p[i]+bias*nx,y=p[i+1]+bias*ny,z=p[i+2]+bias*nz
      let occlusion=0,weights=0
      for(let k=0;k<rays.length;k++){
        const ray=rays[k],u=ray[0],v=ray[1],w=ray[2]
        const dx=tx*u+bx*v+nx*w,dy=by*v+ny*w,dz=tz*u+bz*v+nz*w
        const distance=nearest(x,y,z,dx,dy,dz)
        const weight=1+.45*dy
        const contact=1-distance/radius
        occlusion+=weight*contact*contact
        weights+=weight
      }
      // Mild, neutral darkening. Quantization keeps repeated colors cheap
      // in the gzip stream and leaves alpha, UVs, normals and geometry intact.
      const shade=min(strength,Math.round(256*strength*occlusion/weights)/256)
      vertices++
      if(!shade)continue
      shaded++
      total+=shade
      deepest=max(deepest,shade)
      colors[j]*=1-shade
      colors[j+1]*=1-shade
      colors[j+2]*=1-shade
    }
  }
  return {vertices,shaded,meanOcclusion:total/max(vertices,1),maxOcclusion:deepest}
}
