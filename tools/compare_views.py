"""Verify and embed two corridor runs. Usage: python3 tools/compare_views.py v20 v21 review.html"""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import re
import struct

# Keep every named camera and a short, neutral inspection cue. The cue points
# at the image and makes no claims of real-world verification or acceptance.
VIEWS = {
    "01-chestnut": ("120 & 128 W Chestnut", "Compare the porch steps, window recesses and the edge where lawn meets sidewalk."),
    "01-west": ("166 W Chestnut", "Follow the fence past the trees. Look at the shaded porch and the roof against the sky."),
    "01-avenue": ("33 N Avenue B", "Look for the projecting entrance, its shadow and the ground at the base of the walls."),
    "01-avenue-north": ("60 N Avenue B", "Compare the garage opening, chimney and overlapping roof edges."),
    "downtown": ("East Elm storefronts", "Compare the brick courses, glass and sign above the Cup of Canton storefront."),
    "library": ("Parlin-Ingersoll Library", "Follow the public sidewalk at 205 W Chestnut. Inspect the frontage through the tree canopy."),
    "02-locust": ("West Locust houses", "Compare the row of porches, dormers, window spacing and how the houses meet the street."),
    "02-shared": ("143 & 145 W Locust", "Check the roofline and frontage along the shared outline. Watch for overlapping walls."),
    "03-main": ("North Main, east side", "Follow the edges of the smaller roofs and check the spacing between buildings."),
    "03-west": ("North Main, west side", "Inspect the shopfront glazing, wall returns and the pavement near the street."),
    "04-east-chestnut": ("East Chestnut", "Trace the long wall south of the street and its junction with the corner."),
    "04-fourth": ("North Fourth Avenue", "Compare the roof silhouettes, lawn and driveway area beneath the canopy."),
    "05-ash": ("East Ash, north side", "Check the path from the sidewalk toward the entrances and the shadows along the foundation."),
    "05-east": ("East Ash, south side", "Compare the gables and door surrounds. Look for visual gaps where the lots meet the road."),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_run(folder):
    folder = folder / "walk"
    report = json.loads((folder / "corridors.json").read_text(encoding="utf-8"))
    require(not report["errors"] and report["touchEmulation"] is False, f"Expected clean desktop views in {folder}")
    require(re.fullmatch(r"[0-9a-f]{64}", report["content"]), f"Invalid release digest in {folder}")
    size = report["viewport"]["width"], report["viewport"]["height"]
    entries = {item["name"]: item for item in report["views"]}
    require(len(report["views"]) == len(VIEWS) and entries.keys() == VIEWS.keys(),
            f"Expected one capture for each of {len(VIEWS)} views in {folder}")
    for name, item in entries.items():
        pose = item["pose"]
        require(len(pose) == 3 and all(math.isfinite(v) for v in pose), f"Invalid pose at {name}")
        path = folder / (name + ".png")
        raw = path.read_bytes()
        require(hashlib.sha256(raw).hexdigest() == item["sha256"], f"Hash mismatch for {path}")
        require(raw.startswith(b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR") and struct.unpack(">II", raw[16:24]) == size,
                f"PNG or viewport mismatch for {path}")
        item["image"] = "data:image/png;base64," + base64.b64encode(raw).decode("ascii")
    return report, entries, size


def render(before, after):
    old, left, size = read_run(before)
    new, right, other = read_run(after)
    require(size == other, "Viewport dimensions differ")
    require(new.get("comparedWith", old["version"]) == old["version"], "Wrong comparison baseline")
    rows = []
    for name, (title, cue) in VIEWS.items():
        a, b = left[name], right[name]
        require(a["pose"] == b["pose"] and a["ids"] == b["ids"], f"Camera or target mismatch at {name}")
        rows.append(dict(title=title, cue=cue, pose=a["pose"], ids=a["ids"], left=a["image"], right=b["image"]))
    data = dict(size=size, rows=rows, releases=[dict(version=r["version"], content=r["content"]) for r in (old, new)])
    return HTML.replace("/*DATA*/", json.dumps(data, ensure_ascii=True, separators=(",", ":")).replace("<", r"\u003c"))


HTML = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>Matt Cook Land · Canton exterior review</title>
<style>
:root{color-scheme:dark;--paper:#f4f5ef;--mute:#b4c4c5;--line:#34464c;--accent:#ffcf79}
*{box-sizing:border-box}
body{margin:0;background:#101a20;color:var(--paper);font:1rem/1.5 system-ui,sans-serif}
main{max-width:1140px;width:95%;margin:auto;padding:20px 0 32px}
header,.bar,.switches,.guide,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:14px}
.brand{font-weight:750;letter-spacing:-.03em;font-size:1.25rem}
.brand b{color:var(--accent);margin-right:12px}
small,footer,.keys{font-size:.875rem;color:var(--mute)}
h1{font-size:clamp(1.45rem,3vw,2rem);line-height:1.18;letter-spacing:-.035em;margin:0}
.bar{margin:16px 0;justify-content:space-between}
nav{display:flex;gap:6px;align-items:center}
button,select{font:inherit;font-size:.94rem;color:inherit;background:#1c2d35;border:1px solid #50636a;border-radius:7px;min-height:42px;padding:7px 12px;cursor:pointer}
select{max-width:100%;width:230px}
button:hover,select:hover{background:#30454d}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
figure{margin:0}
.stage{--p:50%;position:relative;background:#070e11;isolation:isolate;overflow:hidden;touch-action:pan-y;cursor:ew-resize;user-select:none;border-radius:10px;display:block;margin:0 auto;max-width:100%}
.stage img{position:absolute;width:100%;height:100%;inset:0;pointer-events:none;display:block}
#old{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
.line{position:absolute;left:var(--p);width:2px;inset-block:0;background:white;box-shadow:0 0 4px #0009;transform:translateX(-50%)}
.line:after{content:"";position:absolute;top:50%;left:50%;width:38px;height:38px;border-radius:50%;border:2px solid white;transform:translate(-50%,-50%);box-shadow:0 1px 7px #0005;background:repeating-linear-gradient(90deg,#172730 0 14px,#fff 14px 16px,#172730 16px 22px,#fff 22px 24px,#172730 24px 38px)}
.tag{position:absolute;top:12px;background:#0a151cee;color:#fff;padding:5px 11px;border-radius:6px;font-size:.9rem;font-weight:650}
#before{left:12px}#after{right:12px;color:var(--accent)}
.switches{margin-top:12px;gap:10px}
input{flex:1;min-height:38px;accent-color:var(--accent);min-width:55px;cursor:ew-resize}
.switches button{padding-inline:14px}
button[aria-pressed=true]{background:var(--accent);color:#101a20;border-color:var(--accent)}
.guide{display:grid;grid-template-columns:1.4fr 1fr;align-items:start;gap:24px;margin:14px 0}
p{margin:0}.keys{line-height:1.6}
footer{border-top:1px solid var(--line);padding-top:13px;justify-content:space-between;gap:7px}
#count{color:var(--accent);font-weight:700;font-size:.9rem;font-variant-numeric:tabular-nums}
#camera, #digests{font-variant-numeric:tabular-nums}
#digests{overflow-wrap:anywhere}
@media(min-width:851px) and (max-height:920px){
  main{padding-top:10px;max-width:min(1140px,max(818px,calc((100svh - 188px) * var(--ratio))))}
  header{padding-bottom:8px}.bar{margin:9px 0}.switches{margin-top:8px}
}
@media(max-width:850px){.bar{align-items:start;flex-direction:column}.guide{grid-template-columns:1fr;gap:8px}nav{width:100%}select{width:0;flex:1}main{padding-top:10px}header{gap:3px}.tag{top:6px;font-size:.8rem}#before{left:6px}#after{right:6px}.switches{gap:5px}.switches button{padding-inline:7px}}
</style>
</head>
<body>
<main>
<header><div class="brand"><b>Matt Cook Land</b>Canton, Illinois</div><small>Exterior review · Matched in-game captures</small></header>
<div class="bar">
<div aria-live="polite" aria-atomic="true"><div id="count"></div><h1 id="title"></h1></div>
<nav aria-label="Camera views"><button id="prev">Previous</button><select id="view" aria-label="Choose camera"></select><button id="next">Next</button></nav>
</div>
<figure aria-labelledby="title" aria-describedby="cue">
<div id="stage" class="stage">
<img id="new" alt=""><img id="old" alt="">
<span id="before" class="tag">v20 · Before</span><span id="after" class="tag">v21 · After</span>
<div class="line"></div>
</div>
<div class="switches">
<button id="onlyOld" aria-label="Show v20 only">v20</button>
<input type="range" id="split" value="50" min="0" max="100" aria-label="Share of image showing v20" aria-describedby="keys">
<button id="onlyNew" aria-label="Show v21 only">v21</button>
<button id="half" aria-label="Reset split to the middle">50/50</button>
</div>
<figcaption class="guide"><p id="cue"></p><p class="keys" id="keys">Drag across the image to compare. Use the left and right arrow keys to change views, or focus the slider to adjust the split.</p></figcaption>
</figure>
<footer><span id="camera"></span><span id="digests"></span>
<p>Raw game frames share a camera position, heading and viewport. Tree motion and clouds may differ. Compare the images for rendering changes. They cannot establish real-world accuracy.</p></footer>
</main>
<script>
const data=/*DATA*/
const $=id=>document.getElementById(id)
const stage=$('stage'), split=$('split'), select=$('view'), count=data.rows.length
let index=0
document.documentElement.style.setProperty('--ratio',data.size[0]/data.size[1])
stage.style.aspectRatio=data.size.join(' / ')
stage.style.width='min(100%, '+data.size[0]+'px)'
data.rows.forEach(({title},i)=>select.add(new Option((i+1)+' · '+title,i)))
$('digests').textContent=data.releases.map((r,i)=>'v'+(20+i)+' · '+(r.version==='local' ? 'local ' + r.content.slice(0,10):r.version.slice(0,10))).join('   /   ')
function show(i){
  index=(i+count)%count
  select.value=index
  const row=data.rows[index], [east,north,yaw]=row.pose
  $('count').textContent='VIEW '+String(index+1).padStart(2,'0')+' / '+count
  $('title').textContent=row.title
  $('cue').textContent=row.cue
  $('camera').textContent=data.size.join(' × ')+' px · East '+east+' m · North '+north+' m · Heading '+((yaw*180/Math.PI+360)%360).toFixed(1)+'° · '+row.ids.map(n=>'#'+n).join(', ')
  $('old').alt='v20 street view of '+row.title
  $('new').alt='v21 street view of '+row.title
  $('old').src=row.left
  $('new').src=row.right
}
function position(p){
  split.value=Math.round(Math.min(100,Math.max(0,p)))
  const v=Number(split.value)
  stage.style.setProperty('--p',v+'%')
  split.setAttribute('aria-valuetext',v+'% before and '+(100-v)+'% after')
  $('before').hidden=v<20
  $('after').hidden=v>80
  $('onlyOld').setAttribute('aria-pressed',v===100)
  $('onlyNew').setAttribute('aria-pressed',v===0)
  $('half').setAttribute('aria-pressed',v===50)
}
$('prev').onclick=()=>show(index-1)
$('next').onclick=()=>show(index+1)
select.onchange=()=>show(Number(select.value))
split.oninput=()=>position(split.value)
$('onlyOld').onclick=()=>position(100)
$('onlyNew').onclick=()=>position(0)
$('half').onclick=()=>position(50)
function drag(e){
  const box=stage.getBoundingClientRect()
  position(100*(e.clientX-box.left)/box.width)
}
stage.onpointerdown=e=>{if(e.button===0){stage.setPointerCapture(e.pointerId);drag(e)}}
stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))drag(e)}
document.addEventListener('keydown',e=>{
  if(e.target===split || e.target===select || e.ctrlKey || e.altKey || e.metaKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    show(index+(e.key==='ArrowRight'?1:-1))
  }
})
show(0)
position(50)
</script>
</body>
</html>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("v20", "v21", "output"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    document = render(args.v20, args.v21)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(document, encoding="utf-8")
    print(f"Wrote {args.output} with {len(VIEWS)} verified pairs")


if __name__ == "__main__":
    main()
