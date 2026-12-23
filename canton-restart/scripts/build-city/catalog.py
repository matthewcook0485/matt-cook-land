import json,struct
from pathlib import Path
def catalog(dest,meta):
    with (dest/'props.bin').open('wb') as f:
        for c in meta['chunks']:
            trees=c.pop('trees')
            lamps=c.pop('lamps')
            c['props']=[f.tell()//16,len(trees),len(lamps)]
            for row in trees:f.write(struct.pack('<4f',*row))
            for row in lamps:f.write(struct.pack('<4f',*row,0))
    (dest/'manifest.json').write_text(json.dumps(meta,separators=(',',':')))
if __name__=='__main__':
    dest=Path('public/city')
    meta=json.loads((dest/'manifest.json').read_bytes())
    if 'trees' in meta['chunks'][0]:catalog(dest,meta)
