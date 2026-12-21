# New World exterior intake

The [100 decisions](new-world.csv) correspond to the 2026-12-20 delivery.
80 unique primary exteriors replace meshes in the editable frontages override.
The other 20 preserve prior decisions and scenery. The archival scene remains
available. The source revision is 1 and the registered adaptation is revision 2.
The final three columns are SHA-256 digests of the private original, its JSON
and the individual validated intermediate. The approved mesh lives in the
combined override. No original delivery files ship.

The identity authority is cities/canton/frontage-review.json, including its
street address evidence, suppressed proxies and shared outlines. Match the
primary to buildings.json, check the outward street edge, compare both winding
directions and every start vertex, and register to the existing polygon. East
and north are offsets in metres. Residual is the worst corner discrepancy
after translation. The elevation is the terrain sample at the facade midpoint.
Below-ground footings extend down on falling ground. Existing navigation
rings and stream ownership stay authoritative. Individual steps and landscaping
still approximate the original obstacle layout.

Starting from the named exterior only, rebuild raw mesh faces and viewport
swatches in an empty Blender database. Exclude parcel objects, images, shader
graphs and detached geometry outside the main frontage. The excluded vertex
count refers to components in the main object only. Detached yard furniture,
long sidewalk panels and neighboring structures remain in the private source.
Reject ambiguous envelopes, multi-address partitions and conflicting fronts.
Run the pinned static validator on each cleaned pair. Replace exactly one
numeric Outline per accepted item. Regenerate the home and joinery detail
layers without attaching the earlier facade trim to the replacements.

The new exteriors are original scenic interpretations using the existing
Microsoft footprint registration and USGS terrain. A passing geometry check
does not verify contemporary appearance. Keep the existing map attribution.
