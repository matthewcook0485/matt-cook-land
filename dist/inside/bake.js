// A 64 × 32 × 96 grid of light probes packed into two bilinear atlases.
// Sample two adjacent slices in the shader. A single mean incoming direction
// per probe preserves highlights without summing 16 lights per phone pixel.
export function bake(scene,room,lights){
 const B=BABYLON,w=512,h=384,irr=new Uint8Array(w*h*4),dir=new Uint8Array(w*h*4)
 const {width,height,depth}=room
 for(let j=0;j<32;j++){
   const y=j*height/31,index=(j%8)*64+(j>>3)*96*w
   for(let k=0;k<96;k++)for(let i=0;i<64;i++){
     const x=(i/63-.5)*width,z=k*depth/95,t=4*(index+k*w+i)
     let R=0,G=0,B=0,X=0,Y=0,Z=0
     for(const lamp of lights){
       const dx=lamp.x-x,dy=lamp.y-y,dz=lamp.z-z
       const r2=dx*dx+dy*dy+dz*dz+.014,a=1-r2/(lamp.radius*lamp.radius)
       if(a<=0)continue
       const q=lamp.power*a*a/(1+.115*r2),u=lamp.rgb
       R+=q*u[0];G+=q*u[1];B+=q*u[2]
       const l=(u[0]+u[1]+u[2])*q/Math.sqrt(r2)
       X+=dx*l;Y+=dy*l;Z+=dz*l
     }
     const s=126/(R+G+B+.0001)
     irr[t]=Math.min(255,R*60);irr[t+1]=Math.min(255,G*60);irr[t+2]=Math.min(255,B*60)
     dir[t]=128+X*s;dir[t+1]=128+Y*s;dir[t+2]=128+Z*s
     irr[t+3]=dir[t+3]=255
   }
 }
 return [irr,dir].map(buf=>{
   const tex=B.RawTexture.CreateRGBATexture(buf,w,h,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE)
   // The packed slices have discontinuous texture gradients at every layer.
   tex.anisotropicFilteringLevel=1
   tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE
   return tex
 })
}
