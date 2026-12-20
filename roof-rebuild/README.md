# Rebuild the roof measurements

Run at the site repository root in a temporary copy. This requires the original 14,400 × 14,400 RGB file from the Canton design package. The game does not need Python or the LAS tiles. The fetcher retrieves the 914 public tiles for reproducible sampling at EPT levels 7, 8 and 9. Allow about 1 GB of scratch disk.

Dependencies include Node 24 with @napi-rs/canvas, GDAL, Python 3.12, laspy 2.7, lazrs 0.9, scipy, numpy and pyproj. Use the following commands after setting NAIP to the local Canton_NAIP.tif file.

```sh
python roof-rebuild/fetch.py
python roof-rebuild/extract.py
python roof-rebuild/check-dtm.py
OPENBLAS_NUM_THREADS=1 python roof-rebuild/fit.py
gdal_translate -q -of ENVI -co INTERLEAVE=BIP "$NAIP" ortho.bin
node build-roof-atlas.mjs ortho.bin dist
cp dist/roof-patches.bin original.bin
python roof-rebuild/recover.py
node build-roof-atlas.mjs ortho.bin dist recovered.json
node test-roof-patches.mjs dist
```

Do not distribute intermediate LAS tiles, local caches or the uncompressed aerial with the game. The original 2025 aerial samples are only retained inside the guarded atlas. The measured roof file contains a compact record per footprint, including unused source records. See dist/reference/roof-survey.md.
