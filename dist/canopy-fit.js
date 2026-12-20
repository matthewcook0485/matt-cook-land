// Four outward distances in eighths of three metres, measured from each
// seed. A close crown and its baked shadow use the same offset and radii.
// A zero word is deliberately omitted. If this optional layer cannot load,
// terrain.js retains every original tree, its collision and its old height.
export function crownShape(word) {
  const e=word&31,w=word>>>5&31,n=word>>>10&31,s=word>>>15&31
  return {rx:(e+w)*.1875,rz:(n+s)*.1875,dx:(e-w)*.1875,dz:(n-s)*.1875}
}
export function crownHeight(word,laser,fallback) {
  return laser?Math.min(29,Math.max(4.3,laser/6)):(word>>>27)*.5||fallback
}
// Read-only views for most data. The collision grid expects a contiguous
// sequence of x,z pairs, so copy just those when the addendum is present.
export function readCanopy(original,data) {
  if(!data||data.byteLength<12)return {seeds:original}
  const [magic,n,m]=new Uint32Array(data,0,3)
  if(magic!==0x54494643||n*2!==original.length||data.byteLength!==12+n*4+m*9)return {seeds:original}
  const fits=new Uint32Array(data,12,n+m)
  const seeds=new Int16Array((n+m)*2)
  const offset=12+(n+m)*4
  seeds.set(original)
  seeds.set(new Int16Array(data,offset,m*2),original.length)
  const extraTop=new Uint8Array(data,offset+m*4,m)
  return {seeds,fits,extraTop}
}
