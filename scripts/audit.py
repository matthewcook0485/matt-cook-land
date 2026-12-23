from pathlib import Path
import json,collections
root=Path('public/city')
meta=json.loads((root/'manifest.json').read_bytes())
entries=meta['chunks'];n=len(entries)
assert len(set(c['id'] for c in entries))==n
print('Grid bounds XZ',min(c['bounds'][0] for c in entries),min(c['bounds'][1] for c in entries),max(c['bounds'][2] for c in entries),max(c['bounds'][3] for c in entries))
print('Types',collections.Counter(c.get('kind','city') for c in entries))
print('Draw groups',collections.Counter(c['groups'] for c in entries))
print('Tree instances',sum(c['props'][1] for c in entries))
print({k:v for k,v in meta.items() if k!='chunks'})
total=sum(p.stat().st_size for p in root.rglob('*') if p.is_file())
print('City bytes',total,'bytes/cell',total/n)
print('Total build bytes',sum(p.stat().st_size for p in Path('dist').rglob('*') if p.is_file()))
print('Detail + proxies + collision bytes/cell',sum(meta[k+'Bytes'] for k in ('chunks','hlods','colliders'))/n)

