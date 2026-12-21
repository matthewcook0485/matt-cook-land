// The small map is an independent instrument. Draw the neighborhood into a
// reusable buffer and crop it as the wearer moves. Rotation needs no geometry.
const points = ['N','NE','E','SE','S','SW','W','NW']
const full = Math.PI * 2
const $ = id => document.getElementById(id)

// Both charts use the collision anchors and draw in east/north metres.
export function drawCanopy(g, world, l, b, r, t) {
  const trunks = world.trunks, stems = world.stems
  g.beginPath()
  for (let i = Math.floor(l/trunks.size); i <= Math.floor(r/trunks.size); i++) {
    for (let j = Math.floor(b/trunks.size); j <= Math.floor(t/trunks.size); j++) {
      for (const id of trunks.at(i*trunks.size,j*trunks.size)) {
        const u = stems[id]/10, v = stems[id+1]/10, reach = Math.min(7,stems[id+2]/4)
        if (Math.floor(u/trunks.size)!==i || Math.floor(v/trunks.size)!==j) continue
        g.moveTo(u + reach,v)
        g.arc(u,v,reach,0,full)
      }
    }
  }
  for (const [u, v, reach] of world.canopies) {
    if (u + reach < l || u - reach > r || v + reach < b || v - reach > t) continue
    g.moveTo(u + reach, v)
    g.arc(u, v, reach, 0, full)
  }
  g.fill()
}

function terrain(world, x, y, radius) {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d', { alpha: false })
  canvas.width = canvas.height = 640
  const size = radius * 1.7, k = 320 / size
  const l = x - size, b = y - size, r = x + size, t = y + size
  const data = world.data
  g.fillStyle = '#626451'
  g.fillRect(0,0,640,640)
  g.setTransform(k,0,0,-k,320-x*k,320+y*k)
  g.lineJoin = g.lineCap = 'round'
  function path(p, close = true) {
    g.moveTo(p[0][0], p[0][1])
    for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1])
    if (close) g.closePath()
  }
  function area(layer, fill, line) {
    for (const rings of layer) {
      g.beginPath()
      for (const p of rings) path(p)
      g.fillStyle = fill
      g.fill('evenodd')
      g.strokeStyle = line
      g.lineWidth = 1
      g.stroke()
    }
  }
  area(data.city, '#796f60', '#797960')
  area(data.park, '#79904e', '#a29d71')
  area(data.water, '#285676', '#99ae9c')
  g.fillStyle = '#354a2b91'
  drawCanopy(g, world, l, b, r, t)
  g.beginPath()
  for (const {p} of data.buildings) {
    const [u,v] = p[0]
    if (u < l-160 || u > r+160 || v < b-160 || v > t+160) continue
    path(p)
  }
  g.strokeStyle = '#292d27'
  g.lineWidth = 1.6
  g.stroke()
  g.fillStyle = '#a29c90'
  g.fill()
  g.strokeStyle = '#c7c0ae'
  g.lineWidth = .55
  g.stroke()
  const roads = data.roads.filter(({p}) => p.some(([u,v]) => u > l-200 && u < r+200 && v > b-200 && v < t+200))
  for (const edge of [true, false]) for (const road of roads) {
    g.strokeStyle = edge ? '#564f43' : road.kind === 'alley' ? '#c2b59b' : '#e7dec7'
    g.lineWidth = Math.max(3, road.w*2.2) + (edge ? 2 : 0)
    g.beginPath()
    path(road.p, false)
    g.stroke()
  }
  g.strokeStyle = '#d1994e'
  g.lineWidth = 1.6
  for (const road of roads) if (road.kind === 'secondary' || road.w > 5) {
    g.beginPath()
    path(road.p, false)
    g.stroke()
  }
  for (const d of data.decks) {
    g.fillStyle = '#e3dbbf'
    g.beginPath()
    g.arc(d.x, d.y, d.r, 0, full)
    g.fill()
  }
  return { canvas, x, y, radius, k }
}

function ribbon(canvas, yaw) {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpi = Math.min(2, devicePixelRatio)
  if (!w || !h) return
  const g = canvas.getContext('2d')
  if (canvas.width !== Math.round(w*dpi) || canvas.height !== Math.round(h*dpi)) {
    canvas.width = Math.round(w*dpi)
    canvas.height = Math.round(h*dpi)
  }
  g.setTransform(dpi,0,0,dpi,0,0)
  g.clearRect(0,0,w,h)
  const mid = w/2, center = yaw * 32 / full, gap = Math.max(w/19, 11)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#fffdf3'
  g.strokeStyle = '#112026b0'
  g.lineJoin = 'round'
  g.lineWidth = 2.5
  g.fillRect(0,17,w,1)
  for (let i = Math.floor(center)-10; i <= Math.ceil(center)+10; i++) {
    const at = mid + (i - center)*gap
    const major = i%4 === 0
    g.fillRect(at - (major ? 1 : .55),major ? 7 : 12,major ? 2 : 1.1,major ? 13 : 7)
    if (major) {
      const text = points[(i/4)&7]
      g.font = i%8 === 0 ? '700 14px system-ui' : '600 12px system-ui'
      g.strokeText(text,at,30)
      g.fillText(text,at,30)
    }
  }
  g.beginPath()
  g.moveTo(mid-5.5,1.5); g.lineTo(mid+5.5,1.5); g.lineTo(mid,11); g.closePath()
  g.stroke()
  g.fillStyle = '#ffde9d'
  g.fill()
}

export function instruments(signal) {
  const compass = $('bearing'), map = $('radar'), g = map.getContext('2d')
  let cache, oldX, oldY, oldYaw
  function reset() {
    cache = oldX = oldY = oldYaw = undefined
  }
  window.addEventListener('resize', reset, {signal})
  function show(world,p) {
    if ($('hud').hidden) return
    const {x,y} = p, yaw = p.yaw + p.look
    const radius = Math.min(world.data.extent[2],p.driving ? 195 : 125)
    if (yaw !== oldYaw) ribbon(compass, yaw)
    if (yaw === oldYaw && x === oldX && y === oldY && cache?.radius === radius) return
    if (!cache || cache.radius !== radius || Math.hypot(x-cache.x,y-cache.y) > radius*.57) {
      cache = terrain(world,x,y,radius)
    }
    oldX = x; oldY = y; oldYaw = yaw
    const c = map.width / 2
    g.setTransform(1,0,0,1,c,c)
    g.rotate(-yaw)
    const m = c / radius
    g.scale(m/cache.k,m/cache.k)
    g.drawImage(cache.canvas,-320-(x-cache.x)*cache.k,-320+(y-cache.y)*cache.k)
    $('north').style.transform = 'rotate(' + -yaw + 'rad)'
    $('north').firstElementChild.style.transform = 'rotate(' + yaw + 'rad)'
    $('pointer').style.transform = 'rotate(' + -p.look + 'rad)'
  }
  return {show,reset}
}
