#!/usr/bin/env bash
set -euo pipefail
mkdir -p ../inputs
cd ../inputs
get(){ if ! test -e "$1"; then curl --retry 3 -fsSL "$2" -o "$1.part"; mv "$1.part" "$1"; fi; }
for i in ROADS/tl_2025_17057_roads PLACE/tl_2025_17_place AREAWATER/tl_2025_17057_areawater; do get "${i#*/}.zip" "https://www2.census.gov/geo/tiger/TIGER2025/$i.zip"; done
get elevation.tif https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w091/USGS_13_n41w091.tif
get east.tif https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w090/USGS_13_n41w090.tif
get il.zip https://minedbuildings.z5.web.core.windows.net/legacy/usbuildings-v2/Illinois.geojson.zip
get state.osm.pbf https://download.geofabrik.de/north-america/us/illinois-latest.osm.pbf
cd ../city
python tools/subset.py
python tools/cloud.py
python tools/roofs.py
