import { clamp } from './navigation.js'
import { drawCanopy } from './instruments.js'

const $ = id => document.getElementById(id)
const compact = text => text.toLowerCase().replace(/\b(street|avenue|north|south|east|west|drive|road)\b/g,
  word => ({street:'st', avenue:'ave', north:'n', south:'s', east:'e', west:'w', drive:'dr', road:'rd'})[word]).replace(/[.,]/g, '').trim()
const mileage = d => d < 160 ? Math.round(d * 3.28084) + ' ft' : (d / 1609.34).toFixed(1) + ' mi'

function credits(nav) {
  const area = $('attribution')
  area.replaceChildren()
  for (const [label, href] of nav.attribution ?? [[nav.credit]]) {
    if (area.firstChild) area.append(' · ')
    if (!href || !/^https:\/\//.test(href)) area.append(label)
    else {
      const link = document.createElement('a')
      Object.assign(link, { href, textContent: label, target: '_blank', rel: 'noopener' })
      area.append(link)
    }
  }
}

function matches(query, nav, world) {
  const term = compact(query)
  if (!term) return nav.spawns
  const items = nav.spawns.filter(s => compact(s.name + ' ' + (s.address || '')).includes(term))
  const names = new Set(items.map(s => compact(s.name)))
  for (const { name, p } of nav.roads) {
    if (!name || names.has(compact(name)) || !compact(name).includes(term)) continue
    const mid = Math.floor(p.length / 2)
    const [a, b] = p[mid - 1], [c, d] = p[mid]
    items.push({ name, pose: [(a + c) / 2, (b + d) / 2, Math.atan2(c - a, d - b)] })
    names.add(compact(name))
  }
  if (term.length >= 2) for (const b of nav.buildings) {
    if ('#' + String(b.id).toLowerCase() !== term && (!b.name || !compact(b.name).includes(term))) continue
    const i = b.front ?? 0, [x1, y1] = b.p[i], [x2, y2] = b.p[(i + 1) % b.p.length]
    const x = (x1 + x2) / 2, y = (y1 + y2) / 2
    const edge = world.road(x, y) ?? world.road(x, y, true)
    if (!edge) continue
    items.push({ name: b.name ?? 'Outline #' + b.id,
      pose: [...edge.p, Math.atan2(x - edge.p[0], y - edge.p[1])],
      description: (b.fictional ? 'Fictional business' : 'Estimated viewpoint') + ' · Outline #' + b.id })
  }
  return items
}

// Render vector geometry only while the atlas is open. Coordinates stay in CSS
// pixels so touch selection and map line weights are independent of render scale.
export function createChart(visit, signal) {
  const canvas = $('atlas'), ctx = canvas.getContext('2d')
  let world, player, nav, x, y, scale, w, h, drag, pending, current
  const client = (u, v) => [w / 2 + (u - x) * scale, h / 2 - (v - y) * scale]
  const worldPoint = (u, v) => [x + (u - w / 2) / scale, y - (v - h / 2) / scale]
  const clampZoom = z => clamp(z, Math.min(w, h) / (nav.extent[2] * 2.15), 15)
  function render() {
    pending = 0
    if (!$('map').open || !nav) return
    const dpi = Math.min(devicePixelRatio, 2)
    w = canvas.clientWidth; h = canvas.clientHeight
    canvas.width = w * dpi; canvas.height = h * dpi
    ctx.scale(dpi, dpi)
    scale = clampZoom(scale)
    ctx.fillStyle = '#163239'
    ctx.fillRect(0, 0, w, h)
    const [left, top] = worldPoint(-20, -20), [right, bottom] = worldPoint(w + 20, h + 20)
    function drawLine(points, close = false) {
      let first = true
      for (const [u, v] of points) {
        const [a, b] = client(u, v)
        if (first) ctx.moveTo(a, b)
        else ctx.lineTo(a, b)
        first = false
      }
      if (close) ctx.closePath()
    }
    function fill(polygons, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      for (const part of polygons) for (const p of part) drawLine(p, true)
      ctx.fill('evenodd')
    }
    fill(nav.city, '#274547')
    fill(nav.park, '#416858')
    fill(nav.water, '#32778a')
    if (scale >= .7) {
      ctx.save()
      ctx.translate(w / 2 - x * scale, h / 2 + y * scale)
      ctx.scale(scale, -scale)
      ctx.fillStyle = '#75a66870'
      drawCanopy(ctx, world, left, bottom, right, top)
      ctx.restore()
    }
    if (scale > .22) {
      ctx.fillStyle = '#52706b'
      ctx.beginPath()
      for (const { p } of nav.buildings) {
        if (p[0][0] < left - 80 || p[0][0] > right + 80 || p[0][1] < bottom - 80 || p[0][1] > top + 80) continue
        drawLine(p, true)
      }
      ctx.fill()
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    const visible = nav.roads.filter(({ p }) => p.some(([a,b]) => a >= left - 150 && a <= right + 150 && b >= bottom - 150 && b <= top + 150))
    for (const { p, w: radius, kind } of visible) {
      const major = radius >= 4 || kind === 'secondary'
      if (kind === 'alley' && scale < .5) continue
      ctx.beginPath()
      drawLine(p)
      ctx.lineWidth = clamp(2 * scale * radius, major ? 1.6 : .56, 42)
      ctx.strokeStyle = major ? '#d3c49c' : '#a9b9aa'
      ctx.stroke()
    }
    ctx.lineWidth = 1.8
    ctx.setLineDash([6, 5])
    ctx.strokeStyle = '#ffcb74'
    ctx.beginPath()
    for (const rings of nav.city) for (const p of rings) drawLine(p, true)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.font = '600 12px system-ui'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    const [meX, meY] = client(player.x, player.y)
    const tools = document.querySelector('.tools')
    const taken = [[tools.offsetLeft, tools.offsetTop, tools.offsetLeft + tools.offsetWidth, tools.offsetTop + tools.offsetHeight],
      [0,h-72,176,h], [w-80,h-62,w,h], [meX-13,meY-17,meX+13,meY+13]]
    const reserve = (u, v, name) => {
      const radius = ctx.measureText(name).width / 2 + 6
      if (u - radius < 0 || v < 12 || u + radius > w || v > h - 12 ||
        taken.some(([l,t,r,b]) => u + radius > l && u - radius < r && v + 10 > t && v - 10 < b)) return false
      taken.push([u - radius, v - 11, u + radius, v + 11])
      return true
    }
    function label(text, u, v, color) {
      ctx.lineWidth = 3.4
      ctx.strokeStyle = '#112d34'
      ctx.fillStyle = color
      ctx.strokeText(text, u, v)
      ctx.fillText(text, u, v)
    }
    for (const place of nav.spawns) {
      const [u, v] = client(...place.pose)
      ctx.fillStyle = '#ffcd77'
      ctx.beginPath()
      ctx.arc(u, v, 3.5, 0, 2 * Math.PI)
      ctx.fill()
      taken.push([u-4,v-4,u+4,v+4])
    }
    for (const place of nav.spawns) {
      const [u, v] = client(...place.pose)
      const dy = Math.hypot(u - meX, v - meY) < 13 ? 30 : 16
      if (reserve(u, v - dy, place.name)) label(place.name, u, v - dy, '#ffda92')
    }
    if (scale > .32) {
      const seen = new Set()
      for (const { name, p } of visible) {
        if (!name || seen.has(name)) continue
        const [u,v] = client(...p[Math.floor(p.length / 2)])
        if (!reserve(u, v, name)) continue
        seen.add(name)
        label(name, u, v, '#eef1df')
      }
    }
    ctx.save()
    ctx.translate(...client(player.x, player.y))
    ctx.rotate(player.yaw + player.look)
    ctx.beginPath()
    drawArrow(ctx)
    ctx.fillStyle = '#fff8ed'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#162d32'
    ctx.stroke()
    ctx.restore()
    const length = [5,10,20,50,100,200,500,1000,2000].filter(d => d * scale <= 65).at(-1) ?? 5
    label(length + ' m', w - 49, h - 31, '#f1ead4')
    ctx.fillStyle = '#f1ead4'
    ctx.fillRect(w - 49 - length * scale / 2, h - 20, length * scale, 2)
  }
  function drawArrow(c) {
    c.moveTo(0, -16); c.lineTo(9, 10); c.lineTo(0, 6); c.lineTo(-9, 10); c.closePath()
  }
  function refresh() {
    if (!pending) pending = requestAnimationFrame(render)
  }
  function zoom(factor, u = w / 2, v = h / 2) {
    const [px, py] = worldPoint(u, v)
    scale = clampZoom(scale * factor)
    const [qx, qy] = worldPoint(u, v)
    x += px - qx; y += py - qy
    refresh()
  }
  function center() {
    if (!nav) return
    x = player.x; y = player.y
    scale = Math.min(canvas.clientWidth, canvas.clientHeight) / Math.min(870, nav.extent[2] * 2.2)
    render()
  }
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal })
  on(window, 'resize', refresh)
  on($('plus'), 'click', () => zoom(2))
  on($('minus'), 'click', () => zoom(.5))
  on($('center'), 'click', center)
  on(canvas, 'wheel', e => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * .003), e.offsetX, e.offsetY)
  })
  on(canvas, 'pointerdown', e => {
    if (drag) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x, y, a: e.clientX, b: e.clientY }
  })
  on(canvas, 'pointermove', e => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.a, dy = e.clientY - drag.b
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true
    const [cx, cy, radius] = nav.extent
    x = clamp(drag.x - dx / scale, cx - radius, cx + radius)
    y = clamp(drag.y + dy / scale, cy - radius, cy + radius)
    refresh()
  })
  on(canvas, 'pointerup', e => {
    if (drag?.id !== e.pointerId) return
    if (!drag.moved) {
      const [u, v] = worldPoint(e.offsetX, e.offsetY)
      const stop = world.nearby(u, v, 10 / scale)
      if (stop) visit(stop)
      else visit({ pose: [u, v, world.road(u, v)?.yaw ?? player.yaw] })
    }
    drag = null
  })
  on(canvas, 'lostpointercapture', () => { drag = null })
  function search() {
    current = matches($('search').value, nav, world)
    const list = $('places')
    list.replaceChildren()
    for (const stop of current) {
      const b = document.createElement('button')
      const label = document.createElement('span'), distance = document.createElement('span')
      label.textContent = stop.name
      distance.textContent = mileage(Math.hypot(player.x - stop.pose[0], player.y - stop.pose[1]))
      b.append(label, distance)
      b.onclick = () => visit(stop)
      list.append(b)
    }
    if (!current.length) list.textContent = 'No matches. Try a different street or place.'
    list.scrollTop = 0
  }
  on($('search'), 'input', search)
  on($('search'), 'keydown', e => { if (e.key === 'Enter' && current.length) visit(current[0]) })
  return {
    open(w, p) {
      world = w; player = p; nav = w.data
      $('mapTitle').textContent = nav.title
      $('search').value = ''
      credits(nav)
      $('map').showModal()
      search()
      center()
    },
    reset() {
      $('places').replaceChildren()
      world = player = nav = drag = current = null
      cancelAnimationFrame(pending)
      pending = 0
    },
  }
}
