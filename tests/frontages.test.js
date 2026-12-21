import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { World } from '../src/world.js'
import { ContactField } from '../src/occlusion.js'

const read = name => JSON.parse(readFileSync('cities/canton/' + name + '.json'))
const review = read('frontage-review')
const recipe = read('frontages')
const slots = read('replacements').reserved.filter(s => s.frontage)
const selected = review.filter(r => ['replace','combine'].includes(r.decision))
const release = existsSync('dist/release.json') && JSON.parse(readFileSync('dist/release.json'))
const built = release?.city === 'canton' && !release.proof
const pkg = built && JSON.parse(gunzipSync(readFileSync('dist/city.mcl')))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

test('all 100 decisions reconcile the frozen reservations and checked Blender source', () => {
  assert.deepEqual(review.map(r => r.id), slots.map(s => s.frontage))
  assert.equal(new Set(review.map(r => r.outline)).size, 97)
  assert.deepEqual(recipe.records.map(r => r.id), selected.map(r => r.id))
  assert.equal(selected.length, 91)
  assert.equal(new Set(selected.map(r => r.outline)).size, 88)
  assert.deepEqual(review.filter(r => r.decision === 'retain').map(r => [r.outline, r.streetOutline]),
    [[1139,7191],[2234,4624],[415,6142]])
  assert.deepEqual(review.filter(r => r.decision === 'block').map(r => r.outline),
    [5576,2275,1083,1220,3918,665])
  const intake = readFileSync('cities/canton/frontage-intake.csv','utf8').trim().split('\n').slice(1)
  assert.equal(intake.length, 50)
  assert.equal(new Set(intake.map(line => line.split(',').at(-2))).size, 50)
  for (const [index,r] of review.entries()) {
    assert.match(recipe.sources[r.id.slice(3,5)], /^[0-9a-f]{64}$/)
    assert.ok(r.reason)
    if (index < 50) {
      const fields = intake[index].trim().split(',')
      assert.equal(fields[0], r.id)
      assert.equal(fields[1], 'match')
      assert.equal(fields.at(-1), recipe.sources[r.id.slice(3,5)])
      assert.ok(r.naip)
    }
    if (selected.includes(r)) {
      assert.equal(r.outline, slots[index].outline)
      const item = recipe.records.find(s => s.id === r.id)
      assert.equal(item.outline, r.outline)
      const group = selected.filter(s => s.outline === r.outline)
      assert.equal(group[0].id, r.primary)
      assert.equal(group.length > 1, r.decision === 'combine')
      if (group.length === 1) assert.ok(item.wallFaces.length)
    }
  }
  assert.doesNotMatch(JSON.stringify(recipe), /Lot_Grass|_lot|parcel|_out\d|\.py\b|\.png\b|\/workspace/i)
})

test('the second 50 fit their original wall loops and have independent, graded approaches', () => {
  const studies = review.filter(r => r.design)
  const houses = new Map(read('buildings').map(b => [b.id, b]))
  const collision = read('frontage-collision')
  const terrain = read('frontage-ground').features.filter(r => r.id.startsWith('NE-'))
  assert.equal(studies.length, 50)
  assert.equal(new Set(studies.map(r => r.outline)).size, 50)
  assert.equal(terrain.filter(r => r.kind === 'walk').length, 49)
  assert.equal(terrain.filter(r => r.kind === 'drive').length, 40)
  assert.equal(terrain.filter(r => r.kind === 'bed').length, 100)
  for (const [k,r] of studies.entries()) {
    assert.equal(r.id, 'NE-' + String(6+Math.floor(k/10)).padStart(2,'0') + '-' + String(1+k%10).padStart(2,'0'))
    assert.equal(r.sourceFacade,'inferred')
    assert.equal(r.scope,'exterior only')
    assert.equal(r.confidence,'art-directed')
    const b = houses.get(r.outline)
    const item = recipe.records.find(s => s.id === r.id)
    assert.equal(item.wallFaces.length, b.p.length)
    assert.deepEqual(r.anchors,[b.p[r.edge],b.p[(r.edge+1)%b.p.length]])
    assert.ok(item.anchorError <= .005 && item.registrationShift < 1.5 && item.alignedWallError <= .05)
    assert.ok(item.openings.some(([name])=>name==='door_slab'))
    assert.ok(r.design.eave >= 2.9 && r.design.eave <= 7 && r.design.rise > 1 && r.design.rise <= 3.5)
    const walk = terrain.find(t=>t.id===r.id+'.entry' || t.id===r.id+'.court')
    assert.deepEqual(walk.outlines,[r.outline])
    const [a,z] = collision.filter(t=>t.id===r.id).at(-1).p
    const dx=z[0]-a[0], dy=z[1]-a[1]
    for (const [x,y] of walk.join || walk.corners.filter((_,i)=>i===0 || i===3)) {
      assert.ok(Math.abs((x-a[0])*dy-(y-a[1])*dx) < .0001, r.id)
      const along = ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)
      assert.ok(along >= 0 && along <= 1, r.id)
    }
  }
  assert.doesNotMatch(JSON.stringify([studies,terrain]), /parcel|_lot|lot_ring|\.py\b|https?:|\/workspace|address|private|inventory_origin/i)
})

test('the compiled game contains one exact Blender packet per revised shell, with no tenant copies',
  {skip: !built}, () => {
    const chunks = new Map()
    assert.deepEqual(Object.keys(pkg.revised).map(Number), [...new Set(selected.map(r => r.outline))].sort((a,b)=>a-b))
    for (const row of selected) {
      const packet = pkg.revised[row.outline]
      assert.equal(packet.tile,pkg.outlines[row.outline])
      const tile = pkg.chunks[packet.tile]
      assert.ok(tile.scenes.includes('frontages'))
      if (!chunks.has(packet.tile))
        chunks.set(packet.tile, gunzipSync(readFileSync('dist/chunks/' + tile.file)))
      const bytes = chunks.get(packet.tile)
      const part = bytes.subarray(packet.offset, packet.offset + 40*packet.triangles)
      assert.equal(hash(part),packet.digest)
      assert.equal(bytes.indexOf(part), packet.offset)
      assert.equal(bytes.lastIndexOf(part), packet.offset)
      const b = pkg.buildings.find(b => b.id === row.outline)
      if (row.id === row.primary) assert.equal(b.front,row.edge)
      assert.equal(b.status, row.evidence)
      if (row.design) assert.equal(b.h, row.design.eave)
      if (row.suppressLabel) assert.equal(b.name, undefined)
      for (const [x,y] of b.p) {
        let anchored = false
        for (let off = 0; off < part.length && !anchored; off += 40)
          for (let v = off; v < off + 36; v += 12)
            if (Math.hypot(part.readFloatLE(v)-x, part.readFloatLE(v+4)-y)<.01) anchored = true
        assert.ok(anchored, row.id + ' · corner ' + [x,y])
      }
    }
    for (const i of [2275,1220]) assert.equal(pkg.outlines[i],undefined)
    for (const i of [6212,7191,1139,4624,6142,2234,415,5576,3918,665,1083,8005,8006]) {
      assert.ok(pkg.outlines[i])
      assert.equal(pkg.revised[i],undefined)
    }
  })

test('every reviewed street edge and step stays solid before streaming and approach roads remain clear',
  {skip: !built}, () => {
    const bytes = readFileSync('dist/land.bin')
    const world = new World(pkg, new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2))
    for (const {outline,edge} of selected) {
      const b = pkg.buildings.find(b => b.id === outline)
      const [x,y] = b.p[edge], [u,v] = b.p[(edge+1)%b.p.length]
      assert.equal(world.clear((x+u)/2,(y+v)/2,.28),false, String(outline))
    }
    const approaches = read('frontage-collision')
    assert.ok(approaches.length > 20)
    for (const {p,id} of approaches) {
      assert.ok(pkg.obstacles.some(q => JSON.stringify(q) === JSON.stringify(p)), id)
      const [x,y] = p.reduce(([a,b],[x,y]) => [a+x/p.length,b+y/p.length],[0,0])
      assert.equal(world.clear(x,y,.28),false,id)
      const road = world.road(x,y)
      assert.ok(road && road.d > road.road.w, id)
    }
    const ground = read('frontage-ground')
    for (const [id,w] of Object.entries(ground.alleyHalfWidth)) {
      const road = pkg.roads.find(r=>r.id===id)
      assert.equal(road.w,w)
      for (const s of world.all.filter(s=>s.road.id===id)) {
        const [x,y] = s.a, [u,v] = s.b
        const n = Math.ceil(Math.hypot(u-x,v-y))
        for (let i=0;i<=n;i++) assert.ok(world.driveClear(x+(u-x)*i/n,y+(v-y)*i/n,s.yaw),id+' '+i)
      }
    }
    assert.ok(pkg.chunks['-1_0'].scenes.includes('frontage_ground'))
    assert.equal(new Set(ground.features.map(f=>f.id)).size,ground.features.length)
    for (const f of ground.features) assert.ok(f.evidence && f.outlines.length, f.id)
    assert.deepEqual(pkg.rooms,[])
  })

test('the player can reach all new steps from their approach, with every world obstacle enabled',
  {skip: !built}, () => {
    const world = new World(pkg)
    // Read the same mitered sidewalk coordinates as the Blender terrain pass.
    const rows = JSON.parse(execFileSync('python3', ['-c', `
import sys,json
sys.path.insert(0,'author')
from frontage_ground import PLAN, runs
rows={}
for r in PLAN['features']:
    if r['id'].startswith('NE-') and r['kind']=='walk':
        rows[r['id']]=list(runs(r))[-1]
    if r['id']=='NE-08-05.court':
        a,b,c,d=r['corners']
        rows[r['id']]=[[b,c],[a,d]]
print(json.dumps(rows))
`], {encoding:'utf8'}))
    assert.equal(Object.keys(rows).length, 50)
    for (const [id,[[a,b],[c,d]]] of Object.entries(rows)) {
      const [x,y] = a.map((v,k)=>(v+b[k])*.5)
      const [u,v] = c.map((v,k)=>(v+d[k])*.5)
      const length = Math.hypot(u-x,v-y)
      assert.ok(length > .15,id)
      for (let t=id.endsWith('.court') ? 0 : -.53; t<length-.32; t+=.1)
        assert.ok(world.clear(x+(u-x)*t/length,y+(v-y)*t/length,.28),id+' at '+t)
      assert.equal(world.clear(u,v,.28),false,id)
    }
  })

test('contact shadows follow metre positions and local terrain, remaining stable between field updates', () => {
  const field = new ContactField()
  const obstacle = [[-1,-1],[1,-1],[1,1],[-1,1]]
  const world = { walls: { get: () => [obstacle] }, elevation: (x,y) => x * .25 + y * .125 }
  const groups = new Map()
  assert.ok(field.rebuild(world,groups,0,0))
  const at = (x,y) => 2*((field.size/2 + 4*y)*field.size + field.size/2 + 4*x)
  const shade = field.bytes[at(1,0)]
  assert.ok(shade > field.bytes[at(2,0)] && field.bytes[at(2,0)] > field.bytes[at(3,0)])
  assert.ok(field.bytes[at(1,0)+1] > 128)
  assert.equal(field.rebuild(world,groups,4,1),false)
  assert.equal(field.rebuild(world,groups,16,0),true)
  assert.equal(field.bytes[at(-15,0)],shade)
})
