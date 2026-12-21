"""Match the Sites snapshot to GitHub and package only the public files.

Run in the clean GitHub checkout after building. Use --site once the copy
in the separate Sites repository has been committed with its dist directory.
No network, credentials or write access to either repository are used.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import subprocess
import tarfile

def git(repo, *args):
    return subprocess.check_output(['git','-C',str(repo),*args]).decode('utf8').strip()

def need(ok, message):
    if not ok: raise SystemExit(message)

def tree(repo):
    need(not git(repo,'status','--porcelain'), f'{repo} has local changes')
    result={}
    for row in git(repo,'ls-tree','-r','HEAD').splitlines():
        info,name=row.split('\t',1)
        need(info.split()[0] in ('100644','100755'), 'Non-file entry '+name)
        result[name]=info
    return result

def check(repo,version):
    root=repo/'dist'
    data=json.loads((root/'release.json').read_bytes())
    need(data['schema']=='atlas.release/1' and data['pilot'] is False and data['blender']=='5.3.1', 'Expected full Atlas package')
    source=data['source']
    need(len(source)==40 and all(c in '0123456789abcdef' for c in source),'Bad commit ID')
    if source != version:
        # Only documents and evidence may follow the stamped engine commit.
        subprocess.run(['git','merge-base','--is-ancestor',source,version],check=True)
        changed=git(Path.cwd(),'diff','--name-only',source,version).splitlines()
        need(all(name.startswith(('docs/','atlas/docs/')) or name in ('README.md','SOURCES.md') for name in changed),'Source differs from stamped build')
    files=data['files']
    expected=set(files)|{'release.json'}
    actual={str(p.relative_to(root)) for p in root.rglob('*') if p.is_file()}
    need(actual==expected,'Unexpected or missing distribution files')
    for path,sha in files.items():
        f=root/path
        need(f.resolve().is_relative_to(root.resolve()) and not f.is_symlink(),path)
        need(sha256(f.read_bytes()).hexdigest()==sha,'Digest mismatch '+path)
    need({'index.html','game.js','worker.js','levels.json','credits.html','BABYLON.txt','cdla.txt'} <= set(files), 'Missing application files')
    need(sha256(json.dumps(files,separators=(',',':')).encode()).hexdigest()==data['content'],'Content digest mismatch')
    print(version,len(files),'verified assets',data['content'])
    return {'dist/'+name for name in actual}

def main():
    ap=ArgumentParser()
    ap.add_argument('--site',type=Path)
    ap.add_argument('--tar',type=Path)
    args=ap.parse_args()
    need(bool(args.site)==bool(args.tar),'Supply both --site and --tar for a deployment archive')
    root=Path.cwd()
    version=git(root,'rev-parse','HEAD')
    src=tree(root)
    paths=check(root,version)
    if not args.site: return
    site=args.site.resolve()
    snapshot=tree(site)
    need(set(snapshot)==set(src)|paths, 'Unexpected or missing Sites source paths')
    need(all(snapshot[k]==v for k,v in src.items()), 'Sites source differs from GitHub')
    check(site,version)
    need((site/'dist/release.json').read_bytes()==(root/'dist/release.json').read_bytes(),'Different manifests')
    config='.openai/hosting.json'
    need(json.loads((site/config).read_bytes())['static']['directory']=='dist','Wrong public directory')
    # Use normalized headers. All deployment members correspond to verified Git blobs.
    def header(h):
        h.uid=h.gid=h.mtime=0
        h.mode=0o644
        h.uname=h.gname=''
        return h
    with tarfile.open(args.tar,'x',format=tarfile.USTAR_FORMAT) as tar:
        for name in [config,*sorted(paths)]:
            tar.add(site/name,arcname=name,recursive=False,filter=header)
    with tarfile.open(args.tar,'r:') as tar:
        need(set(tar.getnames())==paths|{config},'Archive path mismatch')
        for f in tar:
            need(f.isfile() and tar.extractfile(f).read()==(root/f.name).read_bytes(),f.name)
    print('Sites commit',git(site,'rev-parse','HEAD'))
    print(len(paths)+1,'archive members',sha256(args.tar.read_bytes()).hexdigest())

if __name__=='__main__':main()
