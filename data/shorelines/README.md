# Shoreline derivation

© OpenStreetMap contributors. The source snapshot and derived dataset
`public/data/shore-orientations.json` are distributed under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
[Source attribution](https://www.openstreetmap.org/copyright).

Snapshot: Overpass API, 2026-09-11T08:13:21Z; query:
`[out:json][timeout:25];way["natural"="coastline"](43.95,12.55,44.06,12.77);out meta geom;`

OSM coastlines place water on the right. `scripts/lib/shore-orientation.mjs`
clips directed segments within 60 metres of the nearest local coast point,
weights their right normals by length and rejects sharp turns or competing shores.
This approximates the high-water shoreline, not currents or surf-zone hazards.
Six complex sites use a map-reviewed local beach chord; source way versions and
vertex indices are stored in each record. Reproduce with
`node scripts/verify-shore-orientations.mjs`. Integer bearings do not imply
one-degree accuracy; no calibrated uncertainty is claimed.

Bindings require exact catalogue IDs, coastal water type and coordinates within
0.00001 degrees. Existing bearings are preserved. The DB remains authoritative;
the static overlay supplies only local development and reviewed imports.

2026-09-12 Spain snapshot query:
`[out:json][timeout:25];way["natural"="coastline"](41.25,1.99,41.41,2.23);out meta geom;`
Fifteen new orientations: fourteen local normals, one reviewed beach chord at
Remolar across a small indentation. The EEA coordinates sometimes sit just
landward of the OSM high-water line; water-side verification uses the directed
coastline convention and the north-up local plot, not the sample point's side.

2026-09-13 Portugal snapshot query:
`[out:json][timeout:25];way["natural"="coastline"](38.56,-9.26,38.66,-9.18);out meta geom;`
Fifteen local beach normals reviewed in north-up plots. Atlantic water is on the
western/right side; northern groynes do not replace the nearby beach tangent.
All 15 records feed the existing catalogue overlay and detail/map API tests.
`supabase/imports/20260913_shore-orientations.sql` contains only today's 15
conditional updates; do not count the preceding 30 as newly processed.

2026-09-16 Greece snapshot: one OSM API map download,
`https://api.openstreetmap.org/api/0.6/map.json?bbox=23.900,37.649,24.029,37.740`.
Coastline ways only, reconstructed from their referenced nodes; way versions and
retrieval date retained. The map API does not supply an Overpass base timestamp.
Eight local normals and seven manually reviewed chords cover the 15 Attica sites.
Review each bay independently: Anavyssos faces southeast here; Mavro Lithari faces
northwest. Do not extrapolate a generic south/west direction along this coast.
The derived public dataset and source snapshot remain under ODbL. Apply the new
`supabase/imports/20260916_shore-orientations.sql` only to the configured database.

2026-09-18 Netherlands snapshot, reviewed and integrated locally September 19:
15 bounded OSM API map extracts; exact request URLs are retained in the snapshot.
Only coastline ways and their node-derived geometry are retained. Fifteen local
normals point into the North Sea (NW to W, WSW at curved Kennemerstrand).
Catalogue offsets as far as 102 m landward were reviewed against the same beach;
these are not offshore station bindings. Each record retains way versions,
retrieval time, method and review date. The database import remains prepared.

2026-09-22 Ireland: 14 reviewed orientations from bounded OSM API map extracts.
Eight local normals and six reviewed beach chords; directed vertices and way
versions retained. Rush sample points are about 189/199 m seaward of the mapped
high-water line. Dollymount is landward. Loughshinny uses its inner sandy cove,
not the pier. Balbriggan remains unresolved: Overpass 406, OSM 429 including one
retry after several minutes; no further retries or neighbouring bearing copied.
The transactional database import is prepared, not applied.

2026-09-22 Brighton expansion: twelve reviewed estimates between Goring and
Seaford, with seven local normals and five beach chords across mapped groynes.
The directed vertices and OSM way versions are in 2026-09-22-brighton-osm.json.
Littlehampton's bounded map request returned HTTP 429; no bearing was invented.
The existing curated Brighton Beach 180-degree value is unchanged. The separate
Brighton REST importer uses conditional metadata equality to preserve concurrent
edits and applies only these twelve exact coastal identities.

2026-09-25 Slovenia: thirteen reviewed coastal estimates from bounded OSM API
map extracts. Local chords distinguish the Punta north face, Salinera bay,
marina-adjacent beaches and small groynes; directed vertices and way versions
are retained. Ankaran and Fiesa returned 429 and remain missing. Thirteen values
are in the static fallback; the conditional transactional database import is
prepared, not applied. Production Supabase remains authoritative.

2026-09-26 Istria: fourteen reviewed orientations, six local weighted normals
and eight local beach chords. Borozija/Finida catalogue points are seaward;
the same local shore was reviewed. Kanegra Bullea uses its concave beach, not
the adjacent headland. AC Istra remains unresolved between an artificial round
feature and the main shore. Exact directed vertices and versions are retained.
The guarded transactional SQL is prepared, not applied to production Supabase.

2026-10-08 Sweden: fifteen bounded OSM API map extracts (URLs in snapshot),
coastline ways reconstructed from referenced nodes. Six local normals and nine
reviewed chords; water on right verified independently in each north-up plot.
Fästningsbadet uses way739696608 vertices10→11 on the north side of its pier,
not the opposite22→23 side. All fifteen are applied to the configured database.

## Corsica — 2026-12-16

`2026-12-16-corsica-shom.json` contains Shom-IGN, 2021 Limite terre-mer
WFS geometry under [Licence Ouverte / Etalab 2.0](https://www.data.gouv.fr/datasets/limite-terre-mer-1).
It is separate from the ODbL snapshots above. Actual GetCapabilities and bounded
line/polygon GeoJSON reads succeeded; request URLs and response SHA256 digests
are in the snapshot. Original provider gids are retained. Source coastline
resolution is 1–5m; local bearings are estimates, not navigation instructions.
Line segments within 300m are retained; land rings are clipped to a 500m box.
Clipping creates artificial edges only at the outer box, away from every
reviewed local 60m arc and both 30m land/water probes. Local north-up polygon
plots were reviewed for all 15 points. Nine weighted normals and five explicitly
reviewed continuous-boundary chords are reproduced by the shared verifier.
Detached rocks and neighbouring shore segments are not averaged into reviewed
chords. Calzarellu remains unassigned: the catalogue point lies landward of a
lagoon-mouth shore; the intended outer-sea bathing arc needs official profile
or coordinate evidence. Review 2026-12-17. OSM responses 406/429 were access
failures, not evidence of absent coast geometry.

## Italy, Liguria (Imperia) — 2026-12-16

`2026-12-16-italy-liguria-osm.json`: fifteen bounded OSM API map extracts
(±0.004°, URLs in the snapshot), © OpenStreetMap contributors, ODbL-1.0. Eight
length-weighted local normals and three reviewed ±60m chords (Madonna della Ruota,
Bussana, Spiaggia Piaggio) were reviewed in north-up plots; water is on the right of
the directed coastline. Baia Garavano, Pennello Ponente Aregai, Cantiere Patrone and
Conca Verde stay unresolved (bays, port structures or a hook at the point); review
2027-01-15. Values are estimates. The SQL import
`supabase/imports/20261216_italy_liguria_shore_orientations.sql` is prepared, not applied.

2026-12-18 Malta snapshot: 15 OSM API map extracts (`api.openstreetmap.org/api/0.6/map.json`,
bbox ±0.004° around each catalogue point; Overpass was rate limited). Only one site passed the automatic
estimator (Marsalforn, not map-reviewed, `reviewed: false`); 14 rocky/inlet shores were complex and stay
without a bearing.

## Spain, Málaga — 2026-12-17

`2026-12-17-spain-malaga-osm.json`: fifteen bounded OSM API map extracts (±0.004°), © OpenStreetMap contributors, ODbL-1.0. Ten simple straight shores were accepted automatically (water right of the directed coastline; nearest coastline ≤150 m, direction spread ≤20°) and are NOT individually plot-reviewed (`reviewed: false`). Five (Algarrobo, Mezquitilla, La Yuca, Torremuelle, Saladillo) are deferred: bays/groynes or no coastline near the point; review 2027-01-16. Values are estimates. The SQL import `supabase/imports/20261217_spain_malaga_shore_orientations.sql` is prepared, not applied.

## Spain, Valencia — 2026-12-30

`2026-12-30-spain-valencia-osm.json`: fifteen bounded OSM API map extracts (±0.0055°), © OpenStreetMap contributors, ODbL-1.0. Thirteen simple straight shores were accepted automatically (water right of the directed coastline; nearest coastline ≤150 m, direction spread ≤20°) and are NOT individually plot-reviewed (`reviewed: false`). Two (Port Saplaya PM1, Recati PM2) have a complex local coastline (marina/groynes) and are deferred to 2027-01-29. Values are estimates. The SQL import `supabase/imports/20261230_spain_valencia_shore_orientations.sql` is prepared, not applied.
