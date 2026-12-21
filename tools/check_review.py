"""Verify the release has the same playable files as a tested checkout.

Run after site_archive.py has verified both releases. An evidence-only commit
changes the build revision embedded in the world archive and its digest.
"""
import gzip
import hashlib
import json
from pathlib import Path
import sys

def inspect(folder):
    files = json.loads((folder / 'release.json').read_bytes())
    if files['proof']:
        raise ValueError('Cannot compare a proof build')
    for name, digest in files['files'].items():
        if hashlib.sha256((folder / name).read_bytes()).hexdigest() != digest:
            raise ValueError('Digest mismatch in '+name)
    city = json.loads(gzip.decompress((folder / 'city.mcl').read_bytes()))
    if city.pop('version') != files['version']:
        raise ValueError('Incorrect version in city.mcl')
    del files['files']['city.mcl']
    return files['version'], files['files'], city


def main():
    candidate, before, earlier = inspect(Path(sys.argv[1]))
    release, after, later = inspect(Path('dist'))
    changed = {key for key in before.keys()|after.keys() if before.get(key) != after.get(key)}
    if changed:
        raise ValueError('Changed assets '+str(sorted(changed)))
    if earlier != later:
        raise ValueError('Changed world data')
    print('Verified', len(after), 'identical assets and matching world data', candidate, release)


if __name__ == '__main__':
    main()
