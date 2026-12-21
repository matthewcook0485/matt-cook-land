#!/bin/sh
# Linux x86-64. No root, updates, system installs or profile changes.
set -eu
dest="${1:-$PWD/.cache}"
mkdir -p "$dest"
cd "$dest"
name=blender-5.3.1-linux-x64
archive="$name.tar.xz"
digest=32949925325bb85ee4273ea4c05841aa7abad81c5549c1543409f6824bc182fe
check() { printf '%s  %s\n' "$digest" "$archive" | sha256sum -c -; }
if [ ! -f "$archive" ]; then
  for mirror in download.blender.org mirrors.ocf.berkeley.edu/blender mirror.clarkson.edu/blender; do
    if curl -fLsS --retry 1 "https://$mirror/release/Blender5.3/$archive" -o "$archive.part"; then
      mv "$archive.part" "$archive"
      break
    fi
  done
fi
check
if [ ! -e "$name" ]; then tar -xf "$archive"; fi
"$PWD/$name/blender" --version | head -8
printf 'Executable %s\n' "$PWD/$name/blender"
