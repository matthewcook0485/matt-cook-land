// Decode every exported asset through the shipping interpreter and inspect
// batch extents, face attributes, model references and placement ownership.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { decode } from '../engine/decode.js'
import { cell, descriptor, level } from '../engine/contract.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const directory = process.argv.slice(2).find(arg=>arg!=='--release') || resolve(root,'atlas/.cache/geometry')
const index = JSON.parse(readFileSync(join(directory,'geometry.json')))
const sha256 = data => createHash('sha256').update(data).digest('hex')
const report = {tiles:0, outlines:0, streams:0, sourceFiles:0, compressedBytes:0, triangles:{}, placements:{}, shadowBytes:0, shadows:{}}
assert.equal(index.version,1)
assert.equal(index.tile,240)
for (const [file, hash] of Object.entries(index.sourceHashes)) {
  assert.equal(sha256(readFileSync(resolve(root,file))),hash,'Stale Blender input ' + file)
  report.sourceFiles++
}
function read(asset) {
  descriptor(asset)
  const data = readFileSync(join(directory,asset.file))
  assert.equal(data.length,asset.bytes)
  assert.equal(sha256(data),asset.sha256)
  report.compressedBytes += asset.bytes
  report.streams++
  return data
}
function inspect(asset, tier, key) {
  if (!asset) return
  const raw = gunzipSync(read(asset))
  const {positions,paint,groups,models} = decode(
    raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length), asset)
  report.triangles[tier] = (report.triangles[tier] || 0) + positions.length / 9
  for (const {box,cutout,first,length} of groups) {
    for (let v=first; v<first+length; v++) {
      const kind = paint[v*4+3]
      if ((kind>=12 && kind<16)!==cutout || kind>19) throw Error('Bad material in '+asset.file)
      for (let axis=0; axis<3; axis++) {
        const position = positions[v*3+axis]
        if (!(position>=box[axis]-.001 && position<=box[axis+3]+.001)) {
          throw Error('Incorrect draw bounds in '+asset.file)
        }
      }
    }
  }
  for (const {model,matrices} of models) {
    assert.ok(index.models[model])
    report.placements[model] = (report.placements[model] || 0) + matrices.length / 16
    for (let offset=0; offset<matrices.length; offset+=16) {
      assert.equal(cell(index,matrices[offset+12],-matrices[offset+14]),key)
      assert.equal(matrices[offset+15],1)
    }
  }
}
for (const [key,tile] of Object.entries(index.tiles)) {
  const [i,j] = key.split('_').map(Number)
  assert.deepEqual(tile.bounds, [i*240-120,j*240-120,i*240+120,j*240+120])
  assert.ok(tile.far || tile.mid || tile.near)
  for (const lod of ['far','mid','near','canopy']) inspect(tile[lod],lod,key)
  if (tile.shadow) {
    const size = tile.shadow.resolution
    assert.ok([256,512,1024].includes(size))
    const raw = gunzipSync(read(tile.shadow))
    assert.equal(raw.length,size*size*2)
    assert.ok(raw.some(x=>x>0))
    report.shadowBytes += tile.shadow.bytes
    report.shadows[size] = (report.shadows[size]||0)+1
  }
  report.tiles++
}
for (const [id,key] of Object.entries(index.outlines)) {
  assert.ok(index.tiles[key], 'Missing tile for outline '+id)
  report.outlines++
}
if (index.sun) {
  assert.deepEqual(index.sun,[-.76,.59,.32])
  assert.ok(report.shadowBytes>0)
}
if (process.argv.includes('--release')) {
  const dir = resolve(root,'atlas/dist')
  const release = JSON.parse(readFileSync(join(dir,'release.json')))
  assert.equal(release.pilot,false)
  assert.equal(index.pilot,false)
  const registry = JSON.parse(readFileSync(join(dir,'levels.json')))
  const id = Object.keys(index.sourceHashes).some(f=>f.startsWith('cities/canton/')) ? 'canton' : 'harbor'
  const hit = registry.find(v=>v.id===id)
  const data = readFileSync(join(dir,descriptor(hit).file))
  assert.equal(sha256(data), hit.sha256)
  const pack = level(JSON.parse(gunzipSync(data)),id)
  assert.deepEqual(pack.sun,[-.76,.59,.32])
  assert.equal(pack.tiles['0_0'].shadow.resolution,1024)
  assert.deepEqual(Object.keys(pack.tiles).sort(),Object.keys(index.tiles).sort())
  for(const [key,tile] of Object.entries(index.tiles)) {
    for(const slot of ['far','mid','near','canopy','shadow']) {
      const built = pack.tiles[key][slot]
      if(!tile[slot]) { assert.equal(built,undefined); continue }
      assert.equal(built.sha256,tile[slot].sha256)
      assert.equal(release.files[built.file],built.sha256)
      assert.equal(sha256(readFileSync(join(dir,built.file))),built.sha256)
      if(slot==='shadow') assert.equal(built.resolution,tile.shadow.resolution)
    }
  }
}
for (const tier of ['models','special']) for (const asset of Object.values(index[tier])) inspect(asset,tier)
for (const asset of index.details) {
  const glb = read(asset)
  assert.equal(glb.toString('ascii',0,4),'glTF')
  assert.equal(glb.readUInt32LE(8),glb.length)
  const json = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
  assert.ok([...json.buffers,...(json.images||[])].every(v=>!v.uri))
  assert.equal(index.outlines[asset.id],asset.tile)
  report.triangles.detail = (report.triangles.detail || 0) + asset.triangles
}
if (!index.pilot && Object.keys(index.sourceHashes).some(f=>f.startsWith('cities/canton/'))) {
  const get = file=>JSON.parse(readFileSync(resolve(root,'cities/canton/'+file+'.json')))
  const inventory = [...get('buildings'),...get('additions')].map(o=>String(o.id))
  assert.deepEqual(Object.keys(index.outlines).sort(),inventory.sort())
  for (const x of get('city').spawns) assert.ok(index.tiles[cell(index,...x.pose)]?.far,x.name)
  for (const k of ['car','cockpit','shell']) assert.ok(index.special[k].triangles)
  for (const k of ['Tree ','Parked ']) assert.ok(Object.keys(report.placements).some(s=>s.startsWith(k)))
}
console.log(JSON.stringify(report,null,2))
