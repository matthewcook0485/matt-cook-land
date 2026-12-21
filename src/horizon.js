// Resolve distant tree and roof silhouettes once per 8 m movement, with one
// linear texture fetch per sky pixel. Elevation and heading use city coordinates.
const columns = 1024
export class Horizon {
  constructor() {
    this.bytes = new Uint8Array(columns*4)
    this.width = columns
    this.east = new Float32Array(columns)
    this.north = new Float32Array(columns)
    for(let k=0; k<columns; k++) {
      const a=((k+.5)/columns-.5)*2*Math.PI
      this.east[k]=Math.sin(a)
      this.north[k]=Math.cos(a)
    }
  }
  update(world,eye) {
    const {grid,skyline}=world.pkg
    if(!skyline) return false
    if(!this.tops) this.tops=Uint8Array.from(atob(skyline),c=>c.charCodeAt(0))
    const x=8*Math.round(eye.x/8), y=8*Math.round(-eye.z/8)
    const z=Math.round(eye.y)
    if(x===this.x && y===this.y && z===this.z) return false
    Object.assign(this,{x,y,z})
    const n=(grid.width-1)*2, factor=2/grid.step
    for(let k=0; k<columns; k++) {
      let high=-.14, nearest=1500, type=0, base=-.14
      const u=this.east[k], v=this.north[k]
      for(let d=184; d<1440; d+=d>560?14:7) {
        const i=Math.floor((x-grid.west+d*u)*factor)
        const j=Math.floor((grid.north-y-d*v)*factor)
        if(i<0 || j<0 || i>=n || j>=n) break
        const code=this.tops[i+j*n]
        const floor=world.heights[(i>>1)+(j>>1)*grid.width]*grid.scale
        const slope=(floor-z+.5*(code&127))/d
        if(slope>high) {
          nearest=d
          high=slope
          type=code
        }
        base=Math.max(base,(floor-z)/d)
      }
      const idx=k*4
      this.bytes[idx]=Math.max(0,Math.min(255,Math.round(96+high*662)))
      this.bytes[idx+1]=type>127 ? 255 : type ? 0 : 128
      this.bytes[idx+2]=Math.round(nearest*.16)
      this.bytes[idx+3]=Math.max(0,Math.min(255,Math.round(96+base*662)))
    }
    return true
  }
}
