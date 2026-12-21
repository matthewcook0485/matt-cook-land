import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { decode } from '../engine/decode.js'
import { cell, expand } from '../engine/contract.js'

// Tiny authored GEO1 sample, independent of the exporter. The first group is
// a glazed panel. The second is a canopy triangle and a single scaled tree.
const description = {triangles:2,instances:{'Tree 1':1}}
function fixture() {
  const stream = new ArrayBuffer(16 + 2*32 + 2*40 + 28)
  const u = new Uint32Array(stream)
  const f = new Float32Array(stream)
  const i = new Int32Array(stream)
  const b = new Uint8Array(stream)
  u.set([0x314f4547,2,2,1])
  u.set([1,0],4)
  f.set([-4,0,5,0,2,5],6)
  u.set([1,1],12)
  f.set([1,0,-8,3,3,-8],14)
  i.set([-4000,0,5000, 0,0,5000, 0,2000,5000],20)
  b.set([19,48,52,64+0+4+3*16],116)
  i.set([1000,0,-8000, 3000,0,-8000, 3000,3000,-8000],30)
  b.set([55,130,75,128+0+4+2*16],156)
  f.set([11,7,-6, 2,3,4, Math.PI/2],40)
  return stream
}

test('GEO1 preserves paint tags, orientation, bounds and thin-instance basis', async()=>{
  const data = await expand(gzipSync(new Uint8Array(fixture())),188)
  const {positions,paint,groups,models} = decode(data,description)
  assert.deepEqual([...positions],[-4,0,5,0,0,5,0,2,5,1,0,-8,3,0,-8,3,3,-8])
  assert.deepEqual([...paint.filter((_,j)=>j%4===3)],[16,17,19,12,13,14])
  assert.deepEqual(groups.map(g=>[g.first,g.length,g.cutout]),[[0,3,false],[3,3,true]])
  assert.deepEqual(groups[0].box,[-4,0,5,0,2,5])
  assert.equal(models[0].model,'Tree 1')
  const rounded = Array.from(models[0].matrices,n=>Math.round(n)||0)
  assert.deepEqual(rounded,[0,0,-2,0,0,3,0,0,4,0,0,0,11,7,-6,1])
})

test('GEO1 rejects corrupted headers, bad group spans, nonfinite matrices and expansion overflow',async()=>{
  for(const [index,value] of [[0,0],[1,3],[2,4],[3,2],[4,0],[12,2],[6,0x7fc00000],[42,0x7fc00000]]) {
    const data = fixture()
    new Uint32Array(data)[index] = value
    assert.throws(()=>decode(data,description))
  }
  await assert.rejects(expand(gzipSync(new Uint8Array(fixture())),187))
})

test('The negative half-cell edge belongs to the tile on its positive side',()=>{
  const m = {tile:240}
  assert.equal(cell(m,-120,-120),'0_0')
  assert.equal(cell(m,-120.001,120),'-1_1')
  assert.equal(cell(m,120,-360),'1_-1')
})
