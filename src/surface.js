// Repeatable, band-limited material inputs. Pack correlated low-frequency
// weathering, crushed stone, fractured binder and fine grain in a single fetch.
// The four channels are linear data. Generate once, then let WebGL mip-filter.
export function surfaceData(n = 512) {
  const bytes = new Uint8Array(n * n * 4)
  let seed = 15593
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const tile = Float32Array.from({ length: n*n }, random)
  function sample(x, y, frequency) {
    const mask = frequency - 1
    const a = Math.floor(x *= frequency), b = Math.floor(y *= frequency)
    const u = x - a, v = y - b
    const s = u*u*(3-2*u), t = v*v*(3-2*v)
    const row = (j) => (1-s)*tile[(j&mask)*n+(a&mask)] + s*tile[(j&mask)*n+((a+1)&mask)]
    return row(b)*(1-t) + row(b+1)*t
  }
  const encode = (v) => Math.round(Math.min(1,Math.max(0,v))*255)
  for(let j=0; j<n; ++j) for(let i=0; i<n; ++i) {
    const x=i/n, y=j/n, idx=(j*n+i)*4
    const band=(h)=>sample(x,y,h)-.5
    const fine=band(256), medium=band(64), coarse=band(8), stone=band(128)
    const grain=tile[j*n+i]-.5
    const crack=band(4)+.36*coarse+.18*band(16)+.093*band(32)+.042*medium+.018*stone
    bytes[idx] = encode(.5 + coarse*.68 + .41*band(16) + .22*medium + .19*grain)
    bytes[idx+1] = encode(.5+.7*fine+.43*stone+.43*grain)
    bytes[idx+2] = encode((1-Math.abs(crack)*80)*Math.max(0,.4+band(2)*2))
    bytes[idx+3] = encode(.5+grain)
  }
  return bytes
}
