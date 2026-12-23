"""Pack a verified static build for Git, or restore it without a GIS toolchain."""
from pathlib import Path
from hashlib import sha256
import sys,zipfile,tempfile
root=Path('release')
def digest(b):return sha256(b).hexdigest()
def pack():
    root.mkdir(exist_ok=True)
    with tempfile.TemporaryFile() as out:
        with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
            for p in sorted(Path('dist').rglob('*')):
                if p.is_file():z.write(p)
        out.seek(0)
        checks=[]
        while part:=out.read(int(sys.argv[2])):
            name=f'canton.{len(checks):04d}'
            (root/name).write_bytes(part)
            checks.append(digest(part)+'  '+name+'\n')
        (root/'SHA256SUMS').write_text(''.join(checks))
def restore():
    with tempfile.TemporaryFile() as out:
        for line in (root/'SHA256SUMS').read_text().splitlines():
            check,name=line.split()
            data=(root/name).read_bytes()
            if digest(data)!=check:raise ValueError(name)
            out.write(data)
        with zipfile.ZipFile(out) as z:
            if z.testzip() is not None:raise ValueError('corrupt build')
            if any(not f.startswith('dist/') or '..' in Path(f).parts for f in z.namelist()):raise ValueError('unexpected member')
            player=root/'player.zip'
            if not player.exists():z.extractall()
            else:
                for name in z.namelist():
                    if name.startswith('dist/city/'):z.extract(name)
                if digest(player.read_bytes())!=(root/'player.sha256').read_text().strip():raise ValueError('player checksum')
                with zipfile.ZipFile(player) as runtime:
                    if any(not f.startswith('dist/') or '..' in Path(f).parts for f in runtime.namelist()):raise ValueError('unexpected path')
                    runtime.extractall()
def player():
    with zipfile.ZipFile(root/'player.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(Path('dist').rglob('*')):
            if f.is_file() and 'city' not in f.parts:z.write(f)
    (root/'player.sha256').write_text(digest((root/'player.zip').read_bytes())+'\n')
if __name__=='__main__':
    if sys.argv[1:2]==['pack']:pack()
    elif sys.argv[1:2]==['player']:player()
    else:restore()
