// Build the checked-in comparison from traceable captures. Refuse mixed builds,
// missing samples, unmatched poses, empty frames and duplicated views.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'

const [input='.cache/bench', dist='dist', docs='docs'] = process.argv.slice(2)
const read = path => JSON.parse(readFileSync(path))
const hash = b => createHash('sha256').update(b).digest('hex')
const release = read(resolve(dist,'release.json'))
assert.equal(release.pilot,false)
assert.equal(release.content, hash(JSON.stringify(release.files)))
for(const [file,sha] of Object.entries(release.files)) assert.equal(hash(readFileSync(resolve(dist,file))),sha)
const reports = {}
const output = new Map()
const tags = ['v22','atlas']
const tests = ['route','touch','motion','stills']
const pictures = {}
const buffers = {v22:{},atlas:{}}
function countSizes(log,passage) {
  const [down,up]=passage.inputs
  const a=log.frames.findLastIndex(f=>f.t<=down.t)
  const b=log.frames.findIndex(f=>f.t>=up.t)
  const drawn=log.frames.slice(a,b+1).filter(f=>f.calls)
  assert.equal(drawn.length,passage.submitted.n+1)
  const sizes={}
  for(const {w,h} of drawn) {
    const resolution=w+' × '+h
    sizes[resolution]=(sizes[resolution]||0)+1
  }
  return Object.entries(sizes).sort((a,b)=>b[1]-a[1]).map(([pixels,n])=>pixels+' ('+n+')').join(', ')
}
const fieldFolder=resolve(input,'atlas','field')
const field=read(resolve(fieldFolder,'report.json'))
const wkFolder=resolve(input,'atlas','webkit')
const wk=existsSync(resolve(wkFolder,'report.json'))?read(resolve(wkFolder,'report.json')):null
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
const page = await browser.newPage()
async function checkPicture(file,jpg,viewport) {
  // Read-only luminance check over the whole submitted screenshot.
  pictures[file]=await page.evaluate(async src=>{
    const image = new Image()
    image.src=src
    await image.decode()
    const {width,height}=image
    const ctx=new OffscreenCanvas(width,height).getContext('2d')
    ctx.drawImage(image,0,0)
    const {data}=ctx.getImageData(0,0,width,height)
    let l=0,l2=0
    for(let i=0;i<data.length;i+=4){
      const y=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
      l+=y;l2+=y*y
    }
    const n=width*height
    return {width,height,mean:+(l/n).toFixed(2),sd:+Math.sqrt(l2/n-(l/n)**2).toFixed(2)}
  },'data:image/jpeg;base64,'+jpg.toString('base64'))
  assert.equal(pictures[file].width,viewport.width)
  assert.equal(pictures[file].height,viewport.height)
  assert(pictures[file].sd>4,'flat image '+file)
}
try {
  for(const tag of tags) {
    const seen = new Set()
    const data = reports[tag] = {}
    for(const test of tests) {
      const source = resolve(input,tag,test)
      const report = data[test] = read(resolve(source,'report.json'))
      assert.equal(report.tag,tag)
      assert.equal(report.test,test)
      assert(report.complete && report.errors.length===0)
      assert.equal(report.digest,data.route.digest,'mixed artifacts')
      assert.equal(report.release,data.route.release)
      if(tag==='atlas')assert.equal(report.release,release.content,'changed candidate')
      for(const p of report.passages) {
        assert.equal(p.unready,0,'unready in '+p.label)
        assert.equal(p.from.camera,tag==='v22'?'walk':'foot')
        assert.equal(p.to.camera,p.label.includes('drive')?'car':p.from.camera)
        assert(p.submitted.n>=2 && p.metres>.25)
      }
      const baseline = reports.v22[test]
      for(const key of ['viewport','deviceScaleFactor','browser','touchEmulation','args']) {
        assert.deepEqual(report[key],baseline[key])
      }
      assert.equal(report.coldStart.renderer,baseline.coldStart.renderer)
      assert.deepEqual(report.passages.map(p=>p.label),baseline.passages.map(p=>p.label))
      if(test==='route'||test==='motion') assert(report.arrivals.length>0)
      if(test==='motion') {
        assert(report.sidewalkEnd?.ready)
        assert.deepEqual(report.captures.map(s=>s.name),['park','square','elm','neighborhood','sidewalk'])
        for(const {name,from,to} of report.captures) {
          assert(Math.hypot(to.x-from.x,to.y-from.y)>.005,'no motion at '+name)
          assert.equal(from.camera,['elm','neighborhood'].includes(name)?'car':tag==='v22'?'walk':'foot')
        }
      }
      if(test==='stills') assert.equal(report.captures.length,tag==='v22'?30:42)
      if(test==='touch') assert.equal(report.passages.length,5)
      if(test==='route') assert.equal(report.passages.length,4)
      const dir='bench/'+tag+'/'+test
      output.set(dir+'/report.json',JSON.stringify(report,null,2)+'\n')
      if(test==='route'||test==='touch') {
        const trace=readFileSync(resolve(source,'trace.json'))
        const {log}=JSON.parse(trace)
        assert(log.ready===report.coldStart.toReadyDraw)
        buffers[tag][test]=report.passages.map(p=>countSizes(log,p))
        output.set(dir+'/trace.json.gz',gzipSync(trace,{level:9}))
      }
      for(const shot of report.captures) {
        const name=shot.name
        const jpg=readFileSync(resolve(source,name+'.jpg'))
        assert.equal(hash(jpg),shot.sha256)
        assert(!seen.has(shot.sha256),'duplicate frame '+tag+' '+name)
        seen.add(shot.sha256)
        if(test==='stills') {
          const reference=baseline.captures.find(s=>s.name===name.replace('-dusk',''))
          if(reference)assert(Math.hypot(shot.from.x-reference.from.x,shot.from.y-reference.from.y)<.03)
          assert.equal(shot.from.camera,tag==='v22'?'walk':'foot')
        }
        const file=dir+'/'+name+'.jpg'
        output.set(file,jpg)
        await checkPicture(file,jpg,report.viewport)
      }
    }
  }
  assert.equal(field.browser,reports.atlas.route.browser)
  assert.equal(field.release,release.content)
  assert(field.complete && !field.pilot && !field.scout && field.errors.length===0)
  assert.deepEqual(field.viewport,{width:1600,height:900})
  assert.deepEqual(field.captures.map(s=>s.name),['park','park-moving','road','road-moving','lake','lake-moving','marina','marina-moving'])
  assert.equal(field.settings.profile,field.quality)
  assert(field.settings.shell && !field.settings.dusk)
  output.set('bench/atlas/field/report.json',JSON.stringify(field,null,2)+'\n')
  const fieldHashes=new Set()
  for(const shot of field.captures) {
    const {name,from,to}=shot
    const file='bench/atlas/field/'+name+'.jpg'
    const jpg=readFileSync(resolve(fieldFolder,name+'.jpg'))
    assert.equal(hash(jpg),shot.sha256)
    assert(!fieldHashes.has(shot.sha256))
    fieldHashes.add(shot.sha256)
    assert(from.hud && to.hud && from.ready && to.ready)
    assert.equal(from.camera,name.startsWith('park')?'follow':name.startsWith('road')?'car':'foot')
    if(name.endsWith('-moving')){
      assert(from.speed>0 && from.stride>0 && Math.hypot(to.x-from.x,to.y-from.y)>.005)
    } else assert.equal(from.speed,0)
    output.set(file,jpg)
    await checkPicture(file,jpg,field.viewport)
  }
  if(wk){
    assert(wk.release===release.content && !wk.pilot && wk.complete && wk.audioRMS>0 && wk.errors.length===0)
    output.set('bench/atlas/webkit/report.json',JSON.stringify(wk,null,2)+'\n')
    for(const shot of wk.captures){
      const body=readFileSync(resolve(wkFolder,shot.name+'.jpg'))
      assert.equal(hash(body),shot.sha256)
      const file='bench/atlas/webkit/'+shot.name+'.jpg'
      output.set(file,body)
      await checkPicture(file,body,shot.layout)
    }
  }
} finally {await browser.close()}
output.set('bench/luminance.json',JSON.stringify(pictures,null,2)+'\n')

const text=[]
const add = line=>text.push(line)
const labels = {
  jones:'Jones Park',square:'East Side Square',repeat:'Jones Park repeat',chestnut:'West Chestnut',
  pine:'West Pine',elm:'West Elm',first:'South First',third:'North Third',spruce:'West Spruce',
  retail:'Sunspur Drive-In',industry:'Fourth Avenue works',civic:'High school exterior',
  wallace:'Wallace Park',lakeland:'Lakeland Park',marina:'Marina',breeze:'Lake Breeze Drive',shore:'Lake Canton shore',
  'cold park':'Run south · first','warm park':'Run south · repeat',
  'cold square and drive':'West through downtown · first','warm square and drive':'West through downtown · repeat',
}
const areas = ['Downtown','Square & Depot outer','Wallace & west grid','Locust works','Ingersoll field','Lakeland',
  'Big Creek','North Main','Northeast grid','East Chestnut','Canton Lake district','Southeast grid','South Fifth','Graham & south grid']
const targets = ['4109','2436','1581','6020','IL2072006','6292','4179','2445','6198','1229','7643','1525','4177','5200']
const link=(tag,test,label)=>'['+label+'](bench/'+tag+'/'+test+'/report.json)'
const img=(tag,test,name,label)=>'['+label+'](bench/'+tag+'/'+test+'/'+name+'.jpg)'
const decimal = x=>x.toFixed(1)
const builds={v22:'v22',atlas:'Atlas'}
add('# WebGL 2 route measurements')
add('')
add('Both releases ran from verified local distributions in Chromium '+reports.v22.route.browser+
  ' using ANGLE SwiftShader on Linux. The two profiles use 1140 × 690 keyboard and mouse or 390 × 844 simulated touch, both at device pixel ratio 1. These runs cannot establish performance on a physical phone, hardware GPU or Safari. The browser runs were sequential. A short Blender export overlapped part of the first v22 park run. CPU scheduling and shader compilation also affect these single passages.')
add('')
add('The [procedure and limitations](bench.md) describe the timing boundaries. Each row is one passage using actual input. “First” includes travel into a newly loaded tile. “Repeat” runs in the same page with its natural cache. All timing columns are milliseconds except FPS. The frame count is the number of intervals between animation callbacks that observed WebGL draws. This includes long stalls and excludes idle frames.')
add('')
add('| Test | Release | Metres | Intervals | FPS | p50 | p95 | p99 | Worst | Over 100 ms |')
add('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|')
for(const test of ['route','touch']) {
  for(const [i] of reports.v22[test].passages.entries()) {
    for(const tag of tags) {
      const p=reports[tag][test].passages[i], s=p.submitted
      add('| '+(test==='touch'?'Touch · ':'')+labels[p.label]+' | '+link(tag,test,builds[tag])+' | '+[
        decimal(p.metres),s.n,s.fps,s.p50,s.p95,s.p99,s.max,s.over100].join(' | ')+' |')
    }
  }
}
add('')
for(const tag of tags) {
  const all=[...reports[tag].route.passages,...reports[tag].touch.passages]
  add('* '+builds[tag]+' averaged ≥30 FPS on '+all.filter(p=>p.submitted.fps>=30).length+' of '+all.length+
    ' inputs. The 95th percentile fit the 33.3 ms budget on '+all.filter(p=>p.submitted.p95<=33.3).length+' inputs.')
}
add('')
add('## Internal resolution on the default profiles')
add('')
add('Each cell lists the canvas backing dimensions in pixels and the number of draw-bearing callbacks at that size in parentheses, most frequent first. A passage includes both ends of each interval, so the total count exceeds the interval count by one. The two builds can choose different resolutions and detail levels, even when using identical viewports. Interpret timing alongside image quality and buffer size.')
add('')
add('| Passage | v22 | Atlas |')
add('|---|---|---|')
for(const test of ['route','touch']) {
  for(const [i,p] of reports.v22[test].passages.entries()) {
    add('| '+(test==='touch'?'Touch · ':'')+labels[p.label]+' | '+tags.map(tag=>buffers[tag][test][i]).join(' | ')+' |')
  }
}
add('')
add('## Geometry submitted during motion')
add('')
add('Median calls and triangles per draw-bearing callback. The two builds use different geometry, instance groups, shade passes and culling. This is a comparison of complete builds on a shared route. It cannot isolate the effect of a single renderer change.')
add('')
add('| Passage | v22 calls | Atlas calls | v22 triangles | Atlas triangles |')
add('|---|---:|---:|---:|---:|')
for (const [i,base] of reports.v22.route.passages.entries()) {
  const candidate=reports.atlas.route.passages[i]
  add('| '+labels[base.label]+' | '+[base.draws.p50,candidate.draws.p50,base.triangles.p50,candidate.triangles.p50].join(' | ')+' |')
}
add('')
add('## Cold start and sampled memory')
add('')
add('Ready is navigation to the first observed ready draw. Peaks can occur at different times. The RSS columns are sample maxima across browser processes and two subsets. They include browser overhead and shared pages. Treat them as process telemetry. JS heap is reported separately. Resolution is the set of observed draw buffer sizes during input, including scale transitions.')
add('')
add('| Profile | Release | Ready ms | JS MiB | Renderer RSS MiB | GPU process RSS MiB | All RSS MiB | Buffer pixels |')
add('|---|---|---:|---:|---:|---:|---:|---|')
for(const test of ['route','touch']) for(const tag of tags) {
  const r=reports[tag][test], m=r.peakSampledRSSMiB
  add('| '+(test==='touch'?'Touch':'Keyboard')+' | '+builds[tag]+' | '+[
    Math.round(r.coldStart.toReadyDraw),r.peakJSHeapMiB,m.renderer,m.gpu,m.rss,
    [...new Set(r.passages.flatMap(p=>p.sizes))].join(', ')].join(' | ')+' |')
}
add('')
add('## Cold crossing and in-motion frames')
add('')
for(const tag of tags){
  const r = reports[tag].route, a = r.arrivals.at(-1)
  add('* '+link(tag,'route',builds[tag])+' requested tile `'+a.tile+'` during the trip. '+
    (tag==='v22'?'The worker returned decoded geometry':'The '+a.tier+' tier became ready')+
    ' '+decimal(a.leadMs)+' ms before entry. The sampled route stayed ready in both passes.')
}
add('')
add('Motion captures ran separately. Identical input thresholds do not imply the same screenshot position. The capture reports record coordinates immediately before and after each screenshot. Sizes below the frames are the internal buffer dimensions immediately before capture. The final walk on the library sidewalk starts from its own restored position.')
add('')
add('| Stage | '+link('v22','motion','v22')+' | '+link('atlas','motion','Atlas')+' |')
add('|---|---|---|')
for(const [name,label] of Object.entries({park:'Leaving Jones Park',square:'Commercial block',elm:'West Elm crossing',neighborhood:'Residential block',sidewalk:'Library sidewalk'})) {
  add('| '+label+' | '+tags.map(tag=>{
    const {w,h}=reports[tag].motion.captures.find(s=>s.name===name).from
    return '!'+img(tag,'motion',name,builds[tag]+' '+label)+'<br>'+w+' × '+h
  }).join(' | ')+' |')
}
add('')
add('## Field views with the HUD')
add('')
add('These eight frames use a 1600 × 900 viewport, the '+field.quality+' graphics profile and the fictional dome enabled. For each scene the [input script](../tests/bench-scenes.mjs) visits a saved starting position, waits for scene detail and then holds W. The ['+field.browser+' capture log](bench/atlas/field/report.json) records camera position, vertical field of view and movement on both sides of each screenshot. Each linked image is an unedited browser capture. Dimensions below give the WebGL buffer size immediately before capture.')
add('')
add('| Location | At rest | Moving |')
add('|---|---|---|')
for(const [name,label] of [['park','Jones Park facing East Side Square'],['road','Westbound on West Chestnut Street'],['lake','Canton Lake shoreline'],['marina','Canton Lake Marina']]){
  const frames=[name,name+'-moving'].map(key=>{
    const {width,height}=field.captures.find(s=>s.name===key).from
    return '!'+img('atlas','field',key,label)+'<br>'+width+' × '+height
  })
  add('| '+label+' | '+frames.join(' | ')+' |')
}
add('')
add('## Matched stills and evening checks')
add('')
add('Daytime stills match starting position and heading. The [source poses](../tests/bench.mjs) are in metres east, metres north and heading in radians. A second light setting is available only in Atlas.')
add('')
add('| Scene | '+link('v22','stills','v22')+' | '+link('atlas','stills','Atlas')+' | Atlas dusk |')
add('|---|---|---|---|')
for(const {name} of reports.v22.stills.captures.filter(s=>!s.name.startsWith('d'))) {
  add('| '+labels[name]+' | '+tags.map(tag=>img(tag,'stills',name,'Day')).join(' | ')+' | '+
    (['jones','square','pine','breeze'].includes(name)?img('atlas','stills',name+'-dusk','Dusk'):'—')+' |')
}
add('')
add('Additional Atlas views cover '+Object.entries({
  marquee:'the Majestic',plaza:'Opera House Plaza',tea:'East Elm',redcrest:'Redcrest',library:'the library',inn:'the inn',depot:'the depot',lookout:'the lakeside overlook'
}).map(([name,label])=>img('atlas','stills',name,label)).join(', ')+'.')
add('')
add('The independent panel faces the first sampled centroid in each [fidelity stratum](fidelity.md) from the nearest named road. Trees, intervening buildings or distance can obscure the intended outline. These views audit scene continuity without assigning a recognition score. The [luminance table](bench/luminance.json) checks for flat output.')
add('')
add('| Area | Target ID | v22 | Atlas |')
add('|---|---|---|---|')
for(const [i,label] of areas.entries()){
  const name='d'+String(i).padStart(2,'0')
  add('| '+label+' | '+targets[i]+' | '+tags.map(tag=>img(tag,'stills',name,'View')).join(' | ')+' |')
}
add('')
add('Touch controls at West Pine are visible in the '+img('v22','touch','pine','v22')+' and '+img('atlas','touch','pine','Atlas')+' captures.')
add('')
if(wk){
  add('The supplemental ['+wk.browser+' run](bench/atlas/webkit/report.json) verified touch controls in '+img('atlas','webkit','portrait','portrait')+' and '+img('atlas','webkit','landscape','landscape')+' layouts. This used software rendering and Playwright touch emulation. The Web Audio master measured '+wk.audioRMS.toPrecision(3)+' RMS on a normalized scale.')
  add('')
}
add('Release content hashes')
add('')
for(const tag of tags) add('* '+builds[tag]+' `'+reports[tag].route.release+'`')
output.set('bench-results.md',text.join('\n')+'\n')
for(const [path,data] of output) {
  const destination=resolve(docs,path)
  mkdirSync(resolve(destination,'..'),{recursive:true})
  writeFileSync(destination,data)
}
console.log('Checked',Object.keys(pictures).length,'views across',tags.length,'builds')
