# Canton property registry

The working Google Sheet in AI / Canton holds current assignments. The offline generator creates a **one-time starting inventory**. Never upload a fresh seed over an edited ledger. Keep production IDs, assignment changes and accepted files in the working record. Use a reviewed export from that record when validating a new package.

## Repeat the seed

Use Python 3.11 or later with the standard library. From the repository root run the commands below in order, choosing an empty output folder.

```sh
python3 tools/registry.py --out /tmp/canton-seed
node --test tests/registry.test.js
python3 tools/validate_property.py --registry /tmp/canton-seed/registry.csv --site cities/canton/library-seam.json --starter 3227
```

The generator reads versioned geography and evidence from [the city package](../cities/canton). It checks the coverage input digests before writing any CSV. Regenerate stale feature evidence with `python3 author/buildings_report.py` and review the resulting change. The registry export uses UTF-8, LF and headers in row 1. Keep output outside the distribution. The generator never connects to Drive.

| File | Unit | Role |
|---|---|---|
| registry.csv | One registered frontage | Canonical IDs, owner, scope, evidence, state, accepted revision and next action |
| registry-batches.csv | One planned assignment | Production, research, queued work, exceptional handoffs and the pilot |
| registry-issues.csv | One review decision or unresolved question | Discrepancies, exclusions, related IDs, source dates, responsibility and action |
| registry-coverage.csv | One geographic total or connected road segment | Dated baseline with explicit numerators and denominators |

The live workbook adds an overview and the pilot control points. Update production state on Registry and schedule on Batches. The baseline preserves the initial comparison. It does not recalculate as work advances. The overview formulas count current frontage and issue states within the seeded ranges. Extend those formulas when adding rows.

## Identity and ownership

The first twelve columns in Registry are `city_id`, `district`, `tile`, `property_id`, `building_id`, `frontage_id`, `outline_id`, `footprint_version`, `owner`, `scope`, `status` and `accepted_revision`. Keep identifiers as text. Outline 0 is valid. The six alternate outlines use IDs starting with IL. The version v19 identifies the reference outlines. The digest is SHA-256 of the UTF-8 JSON object with keys `p` and `parts`, sorted and serialized with Python's compact separators. Missing `parts` becomes an empty array. A changed footprint requires review and a new version.

P-3227, B-3227 and F-3227-01 identify the pilot work package, the building and its frontage. Property IDs are provisional work groupings, one per source outline at initialization. Ownership in this ledger means production responsibility. No ownership, parcel boundaries or legal mergers are established. Store validated parcel and address crosswalks separately with appropriate access. Keep one owner per property and one mesh assignment per building. Resolve multi-building sites and adjoining shells under a reviewed crosswalk before changing groups. Never merge on an address alone.

The original district and 256 m authoring tile are preserved wherever available. The remaining geographic IDs use the nearest archived district seed to the outline centroid inside the city, or B00 outside. The fallback tile indices are floor(east / 256) + 20 and floor(north / 256) + 20. Streaming uses a separate 240 m grid. Area uses the reference ring centroid against the Census components and holes. It can differ from the archive district. Each block is an editing group based on the nearest connected road to the selected frontage or outdoor stop. The group need not be a legal block, postal street or driveway.

The seed numbers shared fronts in [the stored bay order](../cities/canton/square-evidence.json). New fronts get new IDs. Preserve prior numbers even when the physical order changes. Outline 3537 has eight, 1979 seven and 2678 five. F-2678-04 corresponds to 52 E Elm. Three West Walnut studies at 5123 and two West Vine studies at 5205 remain blocked pending physical reconciliation. Outlines 6992 and 4251 retain two and three existing NE assignment IDs, respectively. A single frontage slot elsewhere is a review target. It does not establish the tenant count or imply a verified door.

Before the initial freeze, an approved local mapping can preserve prior IDs. For example, supply a JSON object such as `{"frontage_id":{"F-2678-04":"EXISTING-FRONT-04"}}` with `--ids mapping.json`. The property_id and building_id maps work the same way. The generator rejects unknown keys, collisions and unsafe values. Reconcile any affected receiver controls and manifests before acceptance. The mapping never approves a merge.

## Scope and handoff

Sebastian owns production. Work owns shared seams, release checks and spatial reconciliation. These are workflow codes. Unclassified buildings default to private exterior. A public exterior designation describes the proposed work, with no authorization to enter. All private interiors remain closed. Prior modeled rooms have separate review tickets. Evidence and explicit approval are prerequisites to eligible public interior work. Unknown evidence dates stay unknown. Confidence refers to the observation cited, never the whole property.

Advance a frontage from queued through evidence ready, reserved, modeling, asset QA, integration QA, accepted and released. Record a blocker and next action when work stops. Use superseded for retired assignments and retain their history. Every incoming revision identifies the prior accepted revision it replaces. Keep the last accepted files immutable until the new source and browser checks pass. The two v19 exterior exception IDs refer to the integrated Redcrest exterior and adapted high school, including the corrected campus placement. Separate upgrade issues preserve these baselines.

NE-01 carries ten current exterior assignments. Backfill those grounds after the next batches are flowing. NE-02 is next for research and has two assignment conflicts. NE-03 through NE-05 remain queued, with another conflict in NE-03. A blocked slot with no verified outline stays in Batches and Issues. A suggested suppressed ID never produces an extra mesh. The NE-01-03 outbuilding already exists as 6212 (Microsoft 023111111-61350). Reconcile its handoff against that outline before integration. Treat lot geometry as reference only.

The public library at **205 W Chestnut St** is outline 3227. Microsoft 023111111-31823 matches 3227 in both v16 and v19. The earlier 4333 reference points to an unrelated D06 structure. The historical library at 210 E Chestnut St is 1642. Use [the current library controls](../cities/canton/library-seam.json) for the LibraryWest and LibraryEast anchors and seven sidewalk controls. Keep the two drives and adjoining walk to the west in public street checks only. Test the opening, sidewalk, cold crossing and phone-sized route. The reading-room review can proceed independently. No interior or door is approved by this seed.

## Starting counts on 20 December 2026

| Area | Connected road segments | Geographic outlines | Frontage slots | Source-gap outlines | Accepted exterior exceptions |
|---|---:|---:|---:|---:|---:|
| Main city | 1,361 | 6,801 | 6,824 | 6,321 | 2 |
| Detached lake component | 4 | 0 | 0 | 0 | 0 |
| City total | 1,365 | 6,801 | 6,824 | 6,321 | 2 |
| Buffer | 233 | 1,114 | 1,114 | 1,108 | 0 |
| All | 1,598 | 7,915 | 7,938 | 7,429 | 2 |

A road counts inside when it has a mapped vertex in either city component. Boundary-crossing segments count once. The denominator is the connected game graph. These numbers do not establish a match to every current street. All 1,598 segment IDs appear in coverage, including groups with no registered buildings. Some issues have no block yet and contribute only to area totals.

The source-gap count uses [the feature report](../cities/canton/buildings-coverage.json) and six inferred alternate roofs. Each outline with any missing source category counts once. Availability of source material alone earns no acceptance. The original 98 suppressions and later 4023 retirement remain outside the active inventory. Ten unresolved alternate candidates await more evidence. Three unmatched downtown leads carry anonymous issue codes only. The [adjudication notes](../cities/canton/adjudication.md) distinguish missing evidence, deliberately open ground and dedicated scenery.

At initialization there are zero accepted whole properties or grounds among 7,915 provisional targets, zero separately verified roofs or heights among 7,915 structures and zero separately verified frontage or entrance assessments among 7,938 slots. There are no eligible public interiors and none accepted. Treat a zero denominator as unassessed. Do not display a percentage for that case. Live progress should report actual approved eligibility and revisions separately from the frozen geography.

Geography incorporates © Microsoft Global ML Building Footprints and © OpenStreetMap contributors, available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). USGS, USDA NAIP and Census products retain public-domain status. See [sources](../SOURCES.md). The seed includes no imagery, parcel records, private links or delivery credentials.
