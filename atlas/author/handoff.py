"""Create the standalone, offline external artist kit for the current contract."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from hashlib import sha256
import sys
atlas=Path(__file__).resolve().parents[1]
source=atlas/'packs/canton/scenes'
name='jones-finial'
guide=(atlas/'docs/artist.md').read_text()
rules=guide[guide.index('1. Set'):guide.index('5. Run')]
repo='https://github.com/matthewcook0485/matt-cook-land/blob/45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4/'
rules=rules.replace('](../../',']('+repo)
body="""# Canton exterior kit · atlas.static/1

This offline example shows a small fictional copper weather vane mounted on the authored gazebo in Jones Park. It demonstrates a single packed exterior, its provenance and the production validator. No interior, source photos, GIS download or network access is required.

Use official stable [Blender 5.3.1](https://www.blender.org/download/releases/) for the new profile. Keep all 4.3.2 originals and edit copies only. The runtime build number and your asset revision are independent.

## Deliver a single mesh and a same-stem JSON file

"""+rules+"""5. Validate the saved files in a shell from the extracted directory. Use the Blender executable path in place of blender when needed.

```sh
blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 -P validate.py -- jones-finial.blend
```

The example should report valid=true, revision 1, 649 triangles and three materials. Replace jones-finial.blend in that command with your file. Return your own two files and the printed result for review. The validator checks technical compliance only. Registration and evidence, rights, identity, clearance, collision and appearance are reviewed separately before integration.
"""
assets={'START.md':body.encode(),'validate.py':(atlas/'author/blender-validate.py').read_bytes(),
        **{name+ext:(source/(name+ext)).read_bytes() for ext in ['.blend','.json']}}
assets['SHA256SUMS']=''.join(f'{sha256(b).hexdigest()}  {f}\n' for f,b in assets.items()).encode()
with ZipFile(sys.argv[1],'w',ZIP_DEFLATED) as archive:
    for f,b in assets.items():archive.writestr(f,b)
