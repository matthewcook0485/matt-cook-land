import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { World, Player } from '../src/world.js'

const release = existsSync('dist/release.json') && JSON.parse(readFileSync('dist/release.json'))
const built = release && !release.proof && release.city === 'canton'
test('a second city can supply artwork, collision, a place and an interactive room via data alone',
  { skip: !built }, (t) => {
    // Reuse exported samples as stand-in art. The inputs live only in this temporary package.
    const cwd = mkdtempSync(tmpdir() + '/city-example-')
    t.after(() => rmSync(cwd, { recursive: true }))
    const city = cwd + '/cities/example/'
    const out = cwd + '/dist/'
    for (const d of [city, out + 'chunks']) mkdirSync(d, { recursive: true })
    for (const d of ['src','node_modules']) symlinkSync(resolve(d), cwd + '/' + d, 'dir')
    const json = (name, value) => writeFileSync(city + name + '.json', JSON.stringify(value))
    const read = (name) => JSON.parse(readFileSync('cities/canton/' + name + '.json'))
    const config = read('city')
    const room = read('rooms')[0]
    room.name = 'Example shop'
    room.spots[0].label = 'Example activity'
    const start = room.doors[0].outside
    json('city', { id:'example', format:1, title:'Example & Harbor', start, avatar:'guide.glb',
      map:{...config.map,image:'test.jpg',label:'Test map'}, credit:'Example', spawns:[{name:'Quay',pose:start}] })
    json('land', {...read('land'), water:[]})
    json('habitat', read('habitat'))
    json('rooms', [room])
    json('buildings', [])
    json('landmarks', {obstacles:[[[3,3],[5,3],[5,5],[3,5]]]})
    for (const [f, name] of [['dist/life.webp','life.webp'], ['dist/land.bin','land.bin'],
      ['dist/region.jpg','test.jpg'], ['dist/matt.glb','guide.glb']]) copyFileSync(f,city+name)
    writeFileSync(city+'credits.html','Example credits')
    const {chunks} = JSON.parse(readFileSync('dist/chunks/index.json'))
    const subset = Object.fromEntries(Object.entries(chunks).filter(([k]) =>
      ['0_0','car','cockpit','shell','room_'+room.id].includes(k)||k.startsWith('model_')))
    for(const {file} of Object.values(subset)) copyFileSync('dist/chunks/'+file,out+'chunks/'+file)
    writeFileSync(out+'chunks/index.json',JSON.stringify({chunks:subset,tile:240,edits:[],outlines:{}}))
    execFileSync(process.execPath,[resolve('build.mjs'),'--web'],{cwd,env:{...process.env,CITY:'example'}})
    const pkg=JSON.parse(gunzipSync(readFileSync(out+'city.mcl')))
    const world=new World(pkg,new Int16Array(readFileSync(out+'land.bin').buffer))
    const p=new Player(world)
    assert.equal(pkg.id,'example')
    assert.equal(pkg.spawns[0].name,'Quay')
    assert.equal(world.clear(4,4),false)
    assert.equal(p.action().room.name,'Example shop')
    assert.equal(pkg.rooms[0].spots[0].label,'Example activity')
    assert.match(readFileSync(out+'index.html','utf8'),/Example &amp; Harbor/)
    assert.match(readFileSync(out+'index.html','utf8'),/Test map/)
    assert.ok(existsSync(out+'guide.glb') && existsSync(out+'test.jpg'))
    assert.equal(readFileSync(out+'credits.html','utf8'),'Example credits')
    assert.deepEqual(readFileSync(out+'game.js'),readFileSync('dist/game.js'))
  })
