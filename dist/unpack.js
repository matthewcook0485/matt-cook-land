export function unpack(b,buffer){
 if(buffer.byteLength!==b.size*32+b.count*2)throw Error('Incomplete geometry '+b.file)
 const bytes=new DataView(buffer),n=b.size,vd={}
 const p=vd.positions=new Float32Array(n*3),norm=vd.normals=new Float32Array(n*3)
 const c=vd.colors=new Float32Array(n*4),uv=vd.uvs=new Float32Array(n*2)
 for(let i=0;i<n;i++){
  let o=32*i
  for(let j=0;j<3;j++){
   p[i*3+j]=bytes.getFloat32(o+4*j,true)
   norm[i*3+j]=bytes.getInt16(o+12+2*j,true)/32767
   c[i*4+j]=bytes.getUint16(o+18+2*j,true)/16384
  }
  c[4*i+3]=1;uv[2*i]=bytes.getFloat32(o+24,true);uv[2*i+1]=bytes.getFloat32(o+28,true)
 }
 vd.indices=new Uint16Array(buffer,n*32,b.count)
 return vd
}

export async function decode(b,data){
 const sig=new Uint8Array(data,0,2)
 if(sig[0]===31&&sig[1]===139)
  data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return unpack(b,data)
}
