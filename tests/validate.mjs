import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {NodeIO} from '@gltf-transform/core'
import {EXTMeshoptCompression,KHRMeshQuantization} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const root='public/city/'
const meta=JSON.parse(fs.readFileSync(root+'manifest.json'))
test('KTX2 trim formats',()=>{
 const files=fs.readdirSync(root+'trim')
 assert.equal(files.length,12)
 for(const file of files){
  const buf=fs.readFileSync(root+'trim/'+file)
  assert.equal(buf.subarray(0,12).toString('hex'),'ab4b5458203230bb0d0a1a0a')
  assert.equal(buf.readUInt32LE(20),1024)
  assert.equal(buf.readUInt32LE(44),/_(normal|orm)/.test(file)?2:1)
 }
})
test('meshopt round trip and GLB validation',async()=>{
 for(const {id} of meta.chunks)for(const prefix of ['chunks/chunk_','hlods/hlod_']){
  const bytes=fs.readFileSync(root+prefix+id+'.glb')
  const report=await validator.validateBytes(new Uint8Array(bytes))
  assert.equal(report.issues.numErrors,0,JSON.stringify(report.issues.messages.filter(m=>!m.severity).slice(0,2)))
  const doc=await io.readBinary(bytes)
  const prim=doc.getRoot().listMeshes()[0].listPrimitives()
  assert(prim.length>0&&prim.length<8)
  if(prefix.startsWith('hlods'))assert.equal(prim.length,1)
  for(const p of prim)assert(p.getAttribute('POSITION').getArray().every(Number.isFinite))
 }
})
