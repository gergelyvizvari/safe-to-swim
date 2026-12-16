# Daily source discovery

`registry.json` records stable catalogue IDs, source candidates, evidence, verification scope, status and next review date. `runs/` separates provider-level screening, verified live identities and actually integrated coverage. A `candidate` or `failed` record does not enable anything in the application.

## Selection and concurrency

Start from current origin/main and inspect other active worktrees/runs before selecting a batch. Work separately from uncommitted user changes. Choose 15 unreviewed sites (10–20 allowed), rotate countries using `nextCountry`, and group shared providers. Failed or deferred candidates are not due again before `nextReviewAt` unless new evidence becomes available. A provider failure can block several sites, but must not be reported as successful individual API verification. Do not alter a completed run's counts to count subsequent work.

Only report a site as integrated once its adapter is used in the application and matching, normalization, freshness, errors and affected UI are verified. Changes to dynamic observations must be fetched at runtime with appropriate caching, not replaced by daily static commits. Preserve the original timestamp and source; missing or stale data never implies safe bathing.

## 2026-09-08 outcome

15 sites screened: 10 Swedish sites at provider level, 5 English sites matched against a live official collection. **0 new integrations**. The Swedish request timed out; the English source is reachable and has linked sample/risk data, but safe timestamp semantics and sample payloads still require verification. No changes to runtime/UI or safety ratings were made. Next country: France. Failed/deferred records are due 2026-10-08, unless new evidence unlocks them earlier.

### Sweden — Havs- och vattenmyndigheten

- Documentation: https://www.havochvatten.se/data-kartor-och-rapporter/data-och-statistik/data-och-apier/api-badplatser-och-badvatten.html
- Developer bundle: https://www.havochvatten.se/download/18.45f2ffbc19c32b90d8ea5dd3/1771253338149/apispec-bathing-waters-public-2.3.0.0-hav-doc.zip
- API: `https://gw.havochvatten.se/external-public/bathing-waters/v2`
- Documented GET resources: `/bathing-waters`, `/bathing-waters/{id}`, `/bathing-waters/{id}/results`.
- Official OpenAPI v2.3.0 declares no authentication; developer guide documents 1,000 calls/minute. Respect rate limiting and back off on 429.
- Documented data: municipal bacterial samples, algae observations, advice against bathing and sampling coordinates. Updates are primarily seasonal. Coastal temperature forecasts may be available; these are model forecasts, not lake measurements. Exact observation units and freshness still require payload validation.
- Terms linked by the publisher: https://www.havochvatten.se/data-kartor-och-rapporter/data-och-statistik/om-oppna-data-och-statistik/om-oppna-data-pa-havs--och-vattenmyndigheten.html . Redistribution terms not yet fully reviewed; this audit has not verified production integration readiness.
- Actual probe on 2026-09-08: GET `/bathing-waters/SE0441290000000676`, curl exit 28 after 30 seconds without an HTTP response. Documentation ZIP downloaded successfully. Do not interpret this as authentication failure or global service downtime.
- Catalogue IDs remain candidates, not verified mappings. Notably `SE0110138000002104A` does not match the documented identifier pattern; never strip a suffix or choose a nearby waterbody to force a match. Some coordinate examples in the specification appear reversed; use actual payload verification, not copied examples.

### England — Environment Agency

- Official catalogue/API entry: https://environment.data.gov.uk/apiportal
- Live GET tested successfully: https://environment.data.gov.uk/doc/bathing-water.json?_pageSize=1000 (464 records).
- Five existing `ea-` catalogue IDs matched the returned `eubwidNotation` and sampling coordinates; evidence recorded in the registry. They are coastal bathing waters, not lake-station substitutions.
- Response includes latest annual assessment, latest sample assessment URL, and risk-prediction object. Latest risk is a prediction, not a bacterial measurement. No water temperature, wave or current observation was verified.
- `expiresAt` is returned without a UTC offset in the inspected records. Do not parse it using the server/browser's implicit timezone; resolve the provider's timestamp convention first. Store observed source strings unchanged in this audit.
- Latest sample links were discovered but their payloads have not yet been fetched/validated. Freshness, sample units and exact sample status semantics remain unverified.
- This read required no credentials. Rate limits and redistribution requirements must still be checked in the publisher's documentation before deployment of a new adapter. Do not treat existing static catalogue values as fresh warnings.

## 2026-09-12 outcome

15 new Spanish sites reviewed, plus completion of the preceding 15 Italian
shoreline records. **30 orientations integrated locally, 0 applied in production;
0 new dynamic adapters or verified live cameras.** The source evidence and
per-location IDs are in `runs/2026-09-12.json`. The registry also preserves the
pending France research from local commit `2f37035` so it is not repeated.

The OSM-derived bearings have source/version/method/date provenance and a public
ODbL dataset. Local catalogue and database API propagation are tested. Apply
`supabase/imports/20260912_shore-orientations.sql` only to the configured project
after the accompanying attribution UI is deployed. It fills missing metadata
only, checks location identity/coordinates/type, and is safe to rerun. Existing
orientations and their provenance survive the full catalogue import.

Arpae supplied 15 exact identities; general reuse terms are CC BY-NC-SA, so no
new production adapter is enabled. PlatgesCat supplied 253 beach records and
14 detailed beaches for 15 selected EEA points. Its historical and current-season
sample arrays differ: do not treat the latest historical row as a current sample.
The retained Barceloneta current-season sample is dated 31 August 2026, with
Europe/Madrid timezone metadata. Listing update times are not measurement times.
Meteocat's public offshore XML is reachable, but region forecasts are not local
beach observations; timezone and reuse validation remain.

Verification: `npm test`, `npm run lint`, `npm run build`,
`node scripts/verify-shore-orientations.mjs`. The standalone PostgreSQL regression
check is `node scripts/check-shore-import.mjs`, against an **empty disposable local**
`sts_shore_test` database on port 55439. It is never pointed at Supabase.

## 2026-09-13 outcome

15 Portuguese bathing-water identities verified against the official APA ArcGIS
collection, and 15 new OSM-derived orientations integrated locally (45 cumulative).
Production additions remain zero. The new SQL import is prepared, not applied.
No new adapter or live camera was enabled.

APA returns 761 beach/concession records; several share one bathing-water code.
The official sample-detail link returned 403, and was not retried for every beach.
The untimestamped water-status description is not a recent bacterial measurement.
IPMA's daily offshore forecast and warnings are reachable; spatial coverage and
reuse conditions still need resolution before enabling an adapter.

Three cameras are directly referenced by the corresponding APA records. Riviera
played beach video, but capture time and exact camera position remain unknown;
Cabana do Pescador and CDS reported playback errors. None is counted as a verified
live-camera integration. See `runs/2026-09-13.json` for per-location evidence and
review dates. Tests, lint, build and the new SQL's local PostgreSQL regression pass.

## 2026-09-15 outcome

Completed the unfinished 15-site Croatian selection: 14 exact official catalogue
identities, no new production coverage, dynamic adapters, orientations or live cameras.
The 2026 IZOR catalogue returns 1,168 records. Radisson Blu Resort is absent.
Detail access is intermittent (6 of 14 requests returned 403); several sites share
a profile ID, which must not be treated as a sample-station ID without validation.
Samples are dated August 31 or September 2, not current swimming clearance.

DHMZ offers a reusable XML source under Croatia’s Open Licence. The sea-temperature
XML contains today’s Split value, but station coordinates and timezone still need
verification. CAP warnings have explicit offsets; regional coverage remains to map.
Bačvice and the officially linked Žnjan construction camera both display Offline.
Overpass returned 406 for both request formats, leaving geometry retrieval blocked.

The production collector is advancing; storm publication is correctly stale.
SEPA’s existing weekly retry is due later today, not at this morning’s check.
96 tests, lint and build pass. See `runs/2026-09-15.json` for exact evidence,
identifiers, per-source limitations and October 15 review dates. No SQL was applied.

## 2026-09-16 outcome

15 Attica coastal sites reviewed; 15 new estimated orientations integrated locally
(60 cumulative), with a missing-only SQL import prepared. No new dynamic source
or verified live camera was enabled; production database additions remain zero.
Eight orientations use local weighted normals and seven use individually reviewed
beach chords around bays/headlands. Versioned OSM geometry permits reproduction.

The Greek bathing-water registry home page is accessible, but its search returned
503 and its map timed out. POSEIDON documentation and a real platforms request
confirm OAuth2 authorization is required (401). No credentials requested from the
provider. HNMS marine bulletins are a regional candidate, not a local safety signal.
Meteocam Anavyssos reports a playback error; WatermanVision has no stream connected.

Production API pagination, 15 details/observation identities and 15 weather/marine
model responses pass. The collector is advancing. EA and NRW weekly link checks
failed once, but direct reads now recover; SEPA has two recorded failures. These
are reachability checks, not fresh water-quality observations.

96 tests, lint, build, 60-bearing reproduction and local PostgreSQL import regression
pass. See `runs/2026-09-16.json` for evidence and October 16 re-review dates.

## 2026-09-17 outcome

15 Berlin lake sites reviewed; all 15 matched by exact EU ID in the official
WFS, then by shared official article ID to LAGeSo CSV station codes. **0 new
production integrations, 0 verified/integrated live cameras, 0 new orientations.**
This run rotates back to lakes; next country is the Netherlands.

The shared CSV returned 39 records with dated measurements and textual advice.
Selected samples are September 8–10, not current temperatures. A critical parser
case was found outside the selected batch: Grunewaldturm contains numeric zeros
while its accompanying note says sampling was impossible. Treating these as
measurements would be incorrect. Less-than values, case-sensitive advice columns,
per-site dates and day precision must survive normalization. Exact identities
do not erase sampling distance: two points differ by roughly 490/740 metres.

The DWD Atom feed is reachable and current, but regional CAP coverage and
cancellation semantics are not yet mapped. The Müggelsee operator camera reports
“Invalid player id”; no nearby camera from another lake was substituted.

The configured database and production catalogue/observation identities were
checked. Collection continues; weekly link-check failures remain unchanged.
111 tests, lint and build pass. No runtime, schema, assignments or schedule changed.
See `runs/2026-09-17.json` for exact source links, station identities, remaining
adapter requirements, source evidence and October 17 re-review dates.

## 2026-09-19 — Netherlands, 15 coastal sites

Completed the interrupted September 18 batch (not previously committed or counted).
[Run evidence](runs/2026-09-19.json): 15 exact Rijkswaterstaat bathing-water IDs,
15 reviewed OSM shoreline bearings, 15 valid per-site wind/wave model probes.
The local catalogue/API includes the bearings; the guarded transactional
`supabase/imports/20260919_shore-orientations.sql` remains **prepared, not applied**.
Production coverage added: **0**. No new schema or runtime adapter is required.

The RWS MapServer catalogue establishes identity, not current microbiology. The
new Waterdata API returned historical temperature series at the Hoek van Holland
river station; it is not assigned to the North Sea beach. July Zwemwater measures
are not current warnings. KNMI warning files remain an unbound candidate.

Camera search covered these same 15 sites: 11 candidate groups, **0 fully verified
live cameras, 0 integrated**. Royal's player showed the beach, but capture time and
exact bathing-site FOV remain unverified. Wassenaar's former source is now a
reserved domain. Other operator/tourism links remain candidates. Review dates
are October 19; no neighbouring camera was automatically substituted.

Validation: 111 tests, lint/build, all 75 shoreline bearings reproduced, actual
PostgreSQL idempotence/curated-value preservation checks, local browser wind
assessment. Four production lake/coastal pages and 15 details/observations checked.
Source collection advances; unchanged weekly failures are not new incidents.
Next country: Denmark.

## 2026-09-21 — Denmark, 15 lake sites

Completed the interrupted September 20 batch after the authorized Supabase read
succeeded. [Run evidence](runs/2026-09-21.json): **15 exact municipal DKBW IDs
verified; 0 new dynamic integrations or production coverage; 0 live cameras;
0 shoreline bearings.** This lake batch has no marine-model assignments.

Silkeborg's twelve official profiles identify all fifteen sites. The municipal
Power BI table provides bacterial results and sample temperatures, last sampled
August 15–17. These are historical observations; classification excludes algae.
Sejs Ladeplads sits at the Borresø/Brassø boundary, explaining differing labels.

Five actual JSON temperature endpoints are published under CC0 in the municipal
Open Data DK dataset. All return HTTP 200, but their latest observations are from
January or March **2024**. The mid-lake Almindsø sensor is not a shore measurement;
TimeStampLocal/Z semantics also require clarification before a future adapter.
The closed Water Web Tools app and stale data are documented, with October 21
review dates. No stale measurements were imported as live values. DMI's complete
201-station ocean catalogue has no station in the selected lake area.

Camera research found two unbound city/weather candidates, with no verified
operator + exact bathing-site field of view + capture freshness. A camping drone
film and road camera were rejected. No nearby camera was assigned by distance.

Four production catalogue pages, all fifteen details/observation identities and
weather models pass; all lake marine flags remain false. The existing collector
is advancing. 111 tests, lint and build pass. No database writes or runtime
changes. Research registry now has 150 entries; next country: Norway.

## 2026-09-22 — Ireland, 15 coastal sites

[Run evidence](runs/2026-09-22.json): 15 exact EPA identities, **14 shoreline
orientations integrated locally (89 cumulative), 14 prepared SQL updates,
0 applied in production, 0 new dynamic integrations, 0 verified/live cameras**.
Norway rotation returned zero active catalogue sites, so this run moved to Ireland.

EPA public collections returned 243 locations, 25,978 in-season samples and two
active incidents. Selected samples date September 7–15. API page length reflects
the request, not actual rows; initial results are from 2014. Preserve date-only
precision and censored values. Out-of-season coverage and alert timezone/area
semantics need verification before a collector adapter can be activated.

Marine Institute coastal temperature stations are on other coasts; none assigned
by proximity. Met Éireann warning JSON includes agricultural and future marine
alerts, which cannot be treated as current local swimming warnings.

OSM geometry gives eight local normals and six reviewed chords. Balbriggan map
access remains rate-limited after one delayed retry; no invented orientation.
The guarded transactional import preserves curated bearings and unrelated data.
Greystones' tourism-linked stream is unavailable. Bray image verification was
blocked by automatic approval review because of credential-bearing links; no
credentials or image endpoints are stored here and no workaround was attempted.

Production pagination and all 15 model/detail/observation checks pass. Existing
collector activity continues; weekly link failures are due later today. Review
candidates again October 22 unless new evidence arrives; next country: Austria.

Validation: 111 tests, lint/build, reproduction of all 89 bearings, actual local
PostgreSQL import/idempotence/curated-value preservation checks pass. Browser
Greystones South shows Along the shore and keeps current water quality unknown.

## 2026-09-27 outcome

15 new Finnish lake sites around Tampere researched; all15 official identities
verified (14 EU IDs, Liuttu exact name/lake/coordinates). The public Sometec
shared query returns13 matching station candidates, mostly stale seasonal
readings. Kaukajärvi uimala has a previous-day automatic temperature reading,
but its algae status is from August. Rauhaniemi has a null JSON status even
though the UI says no algae: null must never normalize to clear. Siivikkala
has a July laboratory sample on Pirteva's official page. API reuse, timezone
and status contracts remain unresolved; **0 new dynamic integrations or
production coverage**, and no inactive adapter or database binding published.

One Hiedanranta panorama was verified to refresh, but no selected beach view
was verified; **0 camera assignments/integrations**. All15 are lakes, so
**0 coastal orientations determined/applied;15 not applicable**. Existing
production collection continues to advance. Full evidence and follow-ups:
`runs/2026-09-27.json`. Next country: Poland. Recheck deferred findings on
2026-10-27 unless new evidence becomes available.

## 2026-09-28 outcome

15 Polish Baltic sites reviewed. 14 local shore-to-water orientations
determined from versioned OSM geometry and added to the existing static
catalogue path, with a tested missing-only transactional import prepared.
Jurata geometry remained rate-limited after one delayed retry; no neighbour
orientation substituted. **0 orientations applied to the authoritative DB**.

GIS direct reads return a protection shell; cached seasonal results are not
current observations. IMGW public hydro/warning APIs respond, but harbor
representativeness, dataset reuse and timestamp contracts need verification.
Existing marine model request returned waves for all15 coordinates.
**0 new dynamic integrations/production coverage;0 verified and0 integrated
cameras**. Puck Bay cameras/stations cannot substitute for the north shore.
117 tests, lint, build, geometry reproduction and local PostgreSQL import
checks passed. See `runs/2026-09-28.json`; next country Slovenia, deferred
findings reviewed again2026-10-28 unless new evidence is available.

## 2026-09-29 outcome

14 new Slovenian sites researched (8 lakes,6 coastal); all14 exact official
EU IDs and seasonal categorical sample joins verified. Samples are August24/26
for lakes and September7 for coastal sites, not current safety assessments.
The shared response also includes older unrelated rows: always join by station
before deriving sample time. NUM2=0 must not become zero bacteria. Bohinj
Sveti Duh has a temperature reading; Bled/Sobec receive no nearby river substitute.

6 coastal orientations determined, verified through the existing static API
and assessment path, and prepared in a tested transactional import; **0 applied
to the authoritative database**. 8 lakes require no coastal bearing. **0 new
dynamic integrations/production coverage**. One Bohinj camera playback works
but exact beach view/coordinates and clock offset remain unverified; **0 verified
fresh site cameras and0 integrated cameras**. Bled Straza and Sobec playback
failed in this browser. All29 currently configured Slovenian sites now have
first-pass research; European catalogue work continues. Next country Belgium;
deferred findings reviewed again2026-10-29 unless new evidence appears.
117 tests, lint/build,148 bearing reproductions and local SQL checks passed.
Evidence: `runs/2026-09-29.json`.

## 2026-09-30 production activation

Newly available SQL access matched the configured Safe to Swim project exactly.
Applied the existing September28/29 missing-only imports in one transaction:
**20 reviewed sites,20 newly usable production orientations (14 Poland,6 Slovenia)**.
These are previously researched sites, not20 new first-pass locations.
**0 newly determined orientations,0 new dynamic integrations,0 newly verified
fresh site cameras and0 integrated cameras**. Original provider/camera evidence
and October28/29 review dates remain unchanged. Next country remains Belgium.

All20 production detail/observation identities, bearing provenance and the
API-to-wind-assessment path passed. Jastarnia Leśna browser check shows the
shore-relative wind direction without the missing-orientation notice; current
water quality remains unconfirmed. Other metadata was preserved. RLS/grants
were inspected; the single existing minute scheduler and recent successful
runs were verified, without changing scheduling or forcing collection.
117 tests, lint, build and148 geometry reproductions passed.
Evidence: `runs/2026-09-30.json`. Historical prepared-only counts above refer
to their original run dates; this activation supersedes them for these20 sites.

## 2026-10-01 Netherlands production activation

15 previously researched Dutch coastal sites now have their verified estimated
shore orientations in the authoritative database. Applied the existing September19
missing-only import after matching IDs, coordinates and coastal type.
**15 reviewed /15 newly integrated production orientations;0 newly determined
orientations;0 new dynamic integrations;0 newly verified fresh cameras /0 camera
integrations.** These are not new first-pass sites. Existing source/camera
evidence and October19 review dates remain unchanged; Belgium remains next.

All15 production detail/observation identities and API-to-wind-assessment checks
passed. Existing metadata is preserved; private-table RLS/grants remain intact.
The single minute scheduler and recent successful runs are verified, with source
checks advancing. No forced collection or duplicate schedule.
117 tests, lint, build and148 bearing reproductions passed.
Evidence: `runs/2026-10-01.json`; this activation supersedes the September19
prepared-only status for these15 orientations.

## 2026-10-02 Greece production activation

15 previously researched Greek coastal sites now have their estimated local
shore orientations in the authoritative database. Applied the unchanged
September16 missing-only import after exact ID/coordinate/type checks.
**15 reviewed /15 production integrations;0 newly determined orientations;
0 new dynamic sources;0 newly verified fresh cameras /0 camera integrations.**
No new first-pass sites claimed. Provider/camera findings and October16 review
dates retained; Belgium remains the next country for new research.

All15 production detail/observation identities, bearing provenance and
API-to-wind-assessment checks passed. Other metadata and RLS/grants preserved.
The single existing minute scheduler runs and collection advances. No forced
collection or duplicate scheduling.117 tests, lint, build and148 geometry
reproductions passed. Evidence: `runs/2026-10-02.json`; this supersedes the
September16 prepared-only status for these15 orientations.

## 2026-10-03 Portugal production activation

15 previously researched Portuguese coastal sites now have their estimated local
shore orientations in the authoritative database. Applied the unchanged September 13
missing-only transaction after exact ID/coordinate/type checks.
**15 reviewed / 15 production integrations; 0 newly determined orientations;
0 new dynamic sources; 0 newly verified fresh cameras / 0 camera integrations.**
No new first-pass sites claimed. Existing provider/camera findings and October 13
review dates retained; Belgium remains next for new research.

All 15 production detail/observation identities, bearing provenance and
API-to-wind-assessment checks passed; Fonte da Telha also passed a browser check.
Other metadata preserved; locations RLS enabled and client updates denied.
The existing single minute scheduler continues running. No forced collection or
duplicate scheduling. 117 tests, lint, build and 148 geometry reproductions passed.
Evidence: `runs/2026-10-03.json`; this supersedes September 13's prepared-only
status for these 15 orientations.

## 2026-10-04 Spain production activation

15 previously researched Barcelona-area coastal sites now have their estimated
shore orientations in the authoritative database. The new transaction selects
exactly the 15 Spanish records from the September 12 shared Italy/Spain import,
with unchanged geometry payloads and missing-only guards.
**15 reviewed / 15 production integrations; 0 newly determined orientations;
0 new dynamic sources; 0 newly verified fresh cameras / 0 camera integrations.**
No new first-pass sites claimed. Provider/camera evidence and October 12 review
dates retained; Belgium remains next for new research.

All 15 production details, observation identities, bearing provenance and
API-to-wind-assessment checks passed. Barceloneta's browser view displays
shore-relative wind and keeps current water quality unconfirmed. Other metadata
was preserved; the repeated import leaves rows and timestamps unchanged.
RLS remains enabled and client updates denied. The existing scheduler advances.
117 tests, lint, build and 148 geometry reproductions passed.
Evidence: `runs/2026-10-04.json`; supersedes September 12's prepared-only status
for these 15 Spanish orientations, not the separate Italian batch.

## 2026-10-05 Italy production activation

15 previously researched Cattolica, Misano and Riccione coastal sites now have
their estimated shore orientations in the authoritative database. The transaction
selects exactly the 15 original Italian records from the September 12 shared
import with unchanged geometry payloads and missing-only guards.
**15 reviewed / 15 production integrations; 0 newly determined orientations;
0 new dynamic sources; 0 newly verified fresh cameras / 0 camera integrations.**
No new first-pass sites claimed. Arpae reuse restrictions and camera findings
remain unresolved; October 12 review dates preserved. Belgium remains next
for new research.

All 15 API details, observation identities, provenance and API-to-wind-assessment
checks passed. Cattolica's browser view shows shore-relative wind and retains
unconfirmed current water quality. Other metadata was preserved; repeating the
import leaves full rows and timestamps unchanged. RLS remains enabled, client
updates denied, and the existing single scheduler continues to collect data.
117 tests, lint, build and 148 geometry reproductions passed. Evidence:
`runs/2026-10-05.json`; supersedes the prepared-only state of these 15 Italian
orientations in the September 12 report.

## 2026-10-06 Belgium first-pass research

15 Belgian coastal sites reviewed: 15 unique VMM measuring-point identities
verified by local name and coordinates, with coastal-water labels checked on
each detail page. Latest samples are September 14–15, not fresh October data.
**15 researched / 0 prepared imports / 0 production integrations;
0 determined or applied bearings; 0 verified fresh or integrated cameras.**

The documented Vlaamse Banken catalog returned 401 (authentication required).
The official regional coastal forecast remains a candidate, without a verified
warning/data contract. Three municipal camera pages were reviewed; playback,
precise mounting coordinates and site field of view remain unverified. Wenduine
is not automatically assigned to De Haan centrum. Overpass returned 406, so no
shore geometry was obtained; these coastlines are not deemed indeterminate.

All candidates, failures and next reviews (November 5) are recorded in
`runs/2026-10-06.json`. No runtime adapter or database changes published.
4 catalogue pages and 15 production detail/observation checks passed; the single
scheduler continues. 117 tests, lint and build passed. Next country: France.

## 2026-10-07 — France, 15 lake sites

12 first-pass sites plus3 existing Annecy entries reviewed;15 ministry
name/commune matches, but no coordinate crosswalk verified (map API timeout).
The old France entries lack country fields: select by stable locationId before
research, not country metadata. Existing records are preserved; the repeated
Marquisats review is not counted as new research. Albigny now has a ministry
identity candidate and fresh camera evidence.

One refreshing Albigny panorama is integrated through the existing camera module
for2 adjacent lake sites as **nearby shore**, with distance and external source
link. Its rendered capture label advanced09:43→10:13 onOctober7. No beach-specific
field of view is claimed; no image/stream is embedded. Desktop and390px mobile
checks pass, along with118 tests, lint and build.

No new dynamic measurement adapter or DB import. Ministry samples endAugust17–27;
the public cyanobacteria dataset contains2021–2025 CSVs. The tourism office shows
a current SRV temperature, but exact sensor/depth/time and reuse remain unresolved.
Météo-France Vigilance returns401 without an account. Lake orientations are not
applicable in this coastal-orientation batch (0 determined/applied).

Production catalogue pagination and15 detail/observation identity checks passed.
The existing cron advances; known provider failures are retained, without forcing
extra collection. [Run evidence](runs/2026-10-07.json) includes limitations,
camera evidence andNovember6 follow-ups. Next country: Sweden.

## 2026-10-08 — Sweden, 15 Varberg coastal sites

15 new sites reviewed; 15 local shoreline bearings applied to the configured
Supabase catalogue. Six weighted normals and nine individually reviewed chords
cover the bays and piers. Fästningsbadet faces north from the sampled pier side;
the opposite side must not supply its bearing. Versioned ODbL geometry and the
missing-only import preserve existing/manual values and unrelated metadata.

One operator camera plays changing video across Apelviken. It is linked to two
sites as nearby shore, with distance and verification date; capture timestamp is
unknown and no stream is embedded. Pool footage, Kåsa and the Getterön bird
reserve are not substituted for these beaches. Mobile card verification passed.

No new dynamic adapter: HaV API collection timed out, but 15 official HTML pages
matched names and coordinates. Their samples are August 3/10, not current safety
clearance. SMHI Varberg 2 returns hourly temperature (latest 14.7°C at 06:00 UTC),
but harbour representativeness and quality/depth semantics need verification.
The SMHI warning feed is reachable; regional/event mapping remains pending.

119 tests, lint/build, 163-bearing reproduction and actual PostgreSQL import
preservation/idempotence checks passed. Production paging, 15 detail/observation
identities and per-point wind/wave model payloads checked. The single scheduler
continues; no extra collection or cron was created.
[Run evidence](runs/2026-10-08.json). Next country: Norway; deferred research
is due November 7. The shared Swedish API retry is not counted as ten renewed
individual reviews of the September 8 sites.

## 2026-10-09 — Finland, 15 southern lake sites

Norway has no active catalogue locations, so this run rotates to Finland.
15 new sites screened; eight municipal service-map names/coordinates matched.
One fresh UiRaS sensor at Vetokannas is implemented with exact sensor identity,
coordinates and service-map-link guards. The shared CC BY 4.0 export is collected
once every 30 minutes by the existing source-check workflow. Per-sensor timestamps,
three-hour staleness, provider errors and missing data are preserved. No new cron.
The sensor is 42m from the catalogue point; it does not measure bathing safety.

Other temperature ranges are old seasonal reports. Municipal bacterial/algae
samples remain candidates; algae-only rows must not become bacterial samples.
The Aurlahden camera player failed, so no fresh camera or assignment is claimed.
Coastal orientation is not applicable to these lakes (0 determined/applied).

123 tests, lint/build and actual local PostgreSQL import preservation/identity
checks passed. The production catalogue, existing collector and single cron were
verified. The adapter deployment is Ready and the guarded import is applied.
The existing cron collected the measurement at 08:17 UTC; production API and
Hungarian UI confirm measured temperature, attribution, timestamp and 42 m.
15 reviewed / 1 newly integrated; cameras 0 verified / 0 integrated.
Activation evidence is tracked in the run record. Next country: Estonia.
[Run evidence](runs/2026-10-09.json), follow-ups November8.

## 2026-10-11 — Estonia

Reviewed 15 coastal sites; 15 local shore orientations applied to the configured Supabase catalogue and verified through production detail APIs. No new dynamic measurement or verified camera binding. Official observation/warning XML candidates and water-quality portal403 limitation are recorded in [run evidence](runs/2026-10-11.json). Haabneeme uses a reviewed local beach chord excluding pier/indentations; all other bearings use the existing local coastline estimator. Next country Latvia; unresolved source/camera review November10.

## 2026-10-12 — Latvia

Reviewed15 coastal sites;15 shore orientations applied to Supabase and verified through production APIs. No new dynamic measurements or verified camera bindings. Staldzene offshore catalogue point and Mersrags notches use reviewed chords. Official near-bottom temperature CSV, warning exports and seasonal quality evidence remain candidates. Marine model15/15 succeeded;weather11/15 returned503. [Run evidence](runs/2026-10-12.json). Next country Lithuania; unresolved source/camera review November11.

## 2026-10-13 — Lithuania

Reviewed15 coastal sites;13 orientations applied to Supabase and verified through production APIs. Two municipal/catalogue coordinate conflicts remain unresolved. Palanga pier measured temperature integrated for one beach, with hourly shared collection and3h staleness. Existing cron collected08:00UTC14°C measurement at08:25UTC; production API verified. No verified live camera assignments. [Run evidence](runs/2026-10-13.json). Next country Poland; unresolved candidates review November12.

## 2026-10-15 outcome

15 German Baltic beaches reviewed; 15 local shoreline bearings applied and verified through production API (236 reproducible bearings total). MV official API returned 15 beach sample histories, latest August31/September1: candidate only, no fresh water-quality claim. DWD warning payload retrieved, regional matching pending. One Zinnowitz camera verified playing with advancing current timestamp, zero exact beach matches and zero integrations. Existing model probes: weather14/15 (one503), marine15/15; persisted observation envelopes empty for all15. Tests127, lint, build and disposable PostgreSQL preservation/idempotence passed. Evidence: `runs/2026-10-15.json`. Next country Netherlands; deferred research due November14.

## 2026-10-16 — North Holland / Texel

15 new sites reviewed; 15 local shore bearings applied to Supabase and verified in production detail APIs (251 reproducible total). RWS historical bathing-area IDs match all 15, but annual data through 2023 and coordinate differences are not current measurement coverage. No new dynamic adapter. De Toko Callantsoog verified with current timestamp and published as an external nearby-shore camera link, 0.1km away. Weather model probes 8/15 succeeded (seven503); marine15/15. Tests128, lint, build, PostgreSQL preservation/idempotence and desktop/mobile camera checks passed. Publication status is tracked in [run evidence](runs/2026-10-16.json). Next country Belgium; new unresolved candidates due November15, prior Dutch provider research due October19.

## 2026-10-17 — Belgium

15 new Knokke-Heist/Koksijde/Westende sites reviewed;15 local shore bearings applied, including3 individually reviewed offshore sample-point chords. Total266 reproducible bearings. VMM matches all15 exact coordinates/names, but September14/15 samples are stale; October16 is page modification. No new dynamic adapter or verified camera binding. Weather10/15 (five503), marine15/15 model probes; these are not persisted observations. Tests128, lint, build and PostgreSQL preservation/idempotence passed. [Run evidence](runs/2026-10-17.json). New candidates dueNovember16; earlier shared Belgian provider checks remain dueNovember5. Next country France.

## 2026-10-18 — Normandy

15 new coastal sites reviewed;15 local shore bearings applied to the configured Supabase catalogue and verified through production APIs (281 reproducible total). Eight weighted normals and seven reviewed local chords; landward sampling offsets retained explicitly. No new dynamic adapter or verified live camera binding. Two ministry sample pages read, seasonal September samples only; remaining sites screened at shared-provider level. SMILE and CANDHIS candidates require further coverage/access validation. Tests128, lint/build and PostgreSQL preservation/idempotence pass. [Run evidence](runs/2026-10-18.json). Next country Sweden; new candidates review November17.

## 2026-10-19 — Stockholm archipelago

15 new coastal sites reviewed;15 local shore bearings applied and API verified (296 reproducible total). Four weighted normals and eleven individually reviewed beach chords. No new dynamic observations or verified cameras. Official sample pages remain seasonal; Grisslinge/Brevik coordinate differences preclude automatic quality bindings. Farstanas municipal temperature candidate returned403 directly. Weather13/15, marine15/15 model probes succeeded; existing shared marine canary recovered automatically. Tests128, lint/build, local PostgreSQL preservation/idempotence and production Grisslinge UI passed. [Run evidence](runs/2026-10-19.json). Next country Norway; new unresolved candidates dueNovember18, existing Swedish provider research remains dueNovember7.

## 2026-10-20 — Helsinki / Espoo

16 new coastal sites reviewed;16 local shore orientations applied and production API verified. Two exact UiRaS sensors integrated: existing11:24UTC scheduled collection and production API/assessment verified Rastila9C and Marjaniemi9.87C, retaining Vetokannas. Desktop UI passed; mobile viewport override did not take effect, so mobile visual verification remains unconfirmed. The shared adapter now supports verified coastal sites and per-station distance while retaining Vetokannas. No verified cameras; Hailuoto lighthouse is not Helsinki Marjaniemi.129 tests, lint/build,312 geometry reproductions and actual PostgreSQL import preservation/idempotence pass. Production activation is recorded in [run evidence](runs/2026-10-20.json). Next country Estonia; new unresolved research dueNovember19.

## 2026-10-21 — western Estonia

15 new coastal sites reviewed; 15 local shore orientations applied to the configured Supabase catalogue and verified through the production API and Pärnu wind assessment. No new dynamic adapters or verified/integrated cameras. The weather/marine probes are model samples, not stored measured observations. The official XML request returned403; the operator camera embed redirects away. Seasonal Kuressaare laboratory reports remain a candidate, not fresh clearance.129 tests, lint/build,327 geometry reproductions and PostgreSQL preservation/idempotence checks passed. Details: [run evidence](runs/2026-10-21.json). Next country Latvia; new unresolved searches dueNovember20.

## 2026-10-22 — Latvia coast and lakes

15 new sites reviewed (3 coastal,12 lakes);3 local shore orientations prepared and applied to the configured Supabase catalogue, verified through production API. No new dynamic integrations or verified/integrated cameras. Shared hydrology reads and a bounded new marine-model candidate probe timed out; no unverified station assigned. Weather15/marine3 probes remain model samples.129 tests, lint/build,330 geometry reproductions and PostgreSQL preservation/idempotence checks passed. [Run evidence](runs/2026-10-22.json). Next country Lithuania; new unresolved searches dueNovember21. Latvian catalogue review remains incomplete.

## 2026-10-24 — Rewal municipality, Poland

15 new coastal sites reviewed;15 local shore orientations applied and production API verified (345 reproducible total). Pustkowo UI correctly classifies southerly wind as offshore and discourages swimming. No new dynamic integrations or verified/integrated cameras; all15 observations endpoints return empty items. Seasonal official samples do not establish current safety.129 tests, lint/build and PostgreSQL preservation/idempotence checks passed. [Run evidence](runs/2026-10-24.json). Next country Germany; new unresolved research dueNovember23, existing national provider review remains dueOctober28.

## 2026-10-25 — Mecklenburg Baltic coast, Germany

15 new coastal sites reviewed;15 local shore orientations applied and verified through production APIs (360 reproducible total). Heiligendamm north0 UI correctly classifies southwesterly wind as offshore. Official MV sample histories matched all15 sites, but September samples remain stale candidates; no new dynamic integration. Cameras verified/integrated0/0. Weather15/marine15 probes are model samples, and all15 persisted observation envelopes are empty.129 tests, lint/build and PostgreSQL preservation/idempotence checks passed. [Run evidence](runs/2026-10-25.json). Next country Denmark; new unresolved research dueNovember24.

## 2026-10-26 — North Jutland, Denmark

15 new coastal sites reviewed;15 local shore orientations applied and production API verified (375 reproducible total). Husmoderstranden UI uses the bearing for alongshore wind assessment without a missing-orientation note. Nine Eurofins station IDs and six SGS sample pages found; two October received dates still require exact sampling-time and coordinate verification. Fresh DMI harbour temperature is not assigned to open beaches without representativeness evidence. No new dynamic integration; cameras verified/integrated0/0.30 model probes passed, persisted observations remain empty.129 tests, lint/build and PostgreSQL preservation/idempotence passed. [Run evidence](runs/2026-10-26.json). Next country Norway; unresolved new research dueNovember25.

## 2026-10-27 — Donegal, Ireland

15 new coastal sites reviewed; 14 local shore orientations determined, applied and verified through production APIs (389 reproducible total). Dooey remains unresolved because the offshore catalogue point does not unambiguously identify the rocky headland versus the long beach segment. Culdaff UI correctly classifies southwesterly wind as offshore; the missing-orientation note is absent. Exact EPA beach IDs matched all 15 sites, but latest samples are September 7–9 and remain stale candidates. No new dynamic integration; cameras verified/integrated 0/0. All 15 stored observation envelopes are empty; one browser weather/marine probe is not full-site coverage. 129 tests, lint/build and PostgreSQL preservation/idempotence checks passed. [Run evidence](runs/2026-10-27.json). Next country Portugal; unresolved new research due November 26.

## 2026-10-28 outcome

15 northern Portugal coastal sites reviewed; 15 local shoreline orientations applied and verified in production catalogue API (404 cumulative). APA bathing-water IDs matched; untimestamped map status and a 403 sample page do not establish fresh quality. IPMA offshore daily model and district warning feeds are candidates pending local matching and reuse verification. Cameras: 0 verified, 0 integrated; three Surftotal candidates retained with unknown freshness/FOV. No new dynamic adapter. Next country: Spain; deferred research due 2026-11-27. See `runs/2026-10-28.json`.

## 2026-10-29 outcome

15 Basque coastal sites reviewed; 14 local shoreline bearings applied and production API verified (418 cumulative). Ea remains unresolved: tidal beach versus estuary-bank orientation requires further review. Official Basque sample IDs, names and coordinates matched all 15; season-closed recommendations do not establish fresh quality. Euskalmet API requires registration. Cameras: 0 fully verified, 0 integrated; Zarautz image did not advance during observation, Mutriku official camera link failed TLS verification. No new dynamic adapter. Next country: France; deferred review 2026-11-28. See `runs/2026-10-29.json`.

## 2026-10-30 — Saint-Malo / Cancale

15 coastal sites reviewed;14 local shore orientations applied and API verified (432 cumulative). Varde remains unresolved due to branching tidal-channel geometry. Annual Saint-Malo API latest2024; recent metadata processing is not fresh water quality. SHOM ncWMS documentation403; no new dynamic adapter. Cameras0 fully verified/0 integrated; Thermes playback moves but capture freshness and exact FOV unverified.129 tests, lint/build and PostgreSQL preservation/idempotence passed.30 model probes are point forecasts, not stored observations. Next country Sweden; deferred research dueNovember29. [Run evidence](runs/2026-10-30.json).

## 2026-10-31 — Karlstad lakes (completed November 1)

15 new lake sites screened; no new integration or prepared import. Eleven municipal temperature badges lack verified measurement timestamps/sensor metadata; four pages have no numeric badge. All15 production details match lake identities and weather bindings, with empty stored observations and no marine bindings. Cameras verified/integrated0/0; bearings determined/applied0/0 (lakes). HungaroMet storm endpoint now returns only its April–October service-season notice, explaining unavailable state; conservative handling retained.129 tests, lint/build passed. Next country Norway; new unresolved research dueDecember1. [Run evidence](runs/2026-10-31.json).

## 2026-11-01 — Hämeenlinna / Lahti lakes

15 new lake sites screened; no verified new integration or prepared import. Syke OData reads succeeded after removing unsupported $format; Kalkkinen temperature series ends in1999 and other regional sensors belong to different lakes. Seasonal municipal sample listings remain candidates. Messilä profile/catalogue coordinate discrepancy needs resolution. Lahti Aqua panorama is broken according to its operator; cameras verified/integrated0/0. Bearings determined/applied0/0 (lakes).15 production identities and empty observation envelopes verified;129 tests, lint/build passed. Norway has no active catalogue sites, so rotation advanced to Finland; next Estonia. New research dueDecember1. [Run evidence](runs/2026-11-01.json).

## 2026-11-02 — Estonia lakes

15 new lake sites screened. The official replacement KTI public JSON API is reachable: four pages/169 distinct facilities,15 exact bathing-water codes matched. Latest selected samples August5–25 remain stale. Aidu laboratory protocol and sampling-point IDs verified; unit classifier, coordinates and reuse terms remain unresolved, so no adapter or import activated. Cameras verified/integrated0/0; bearings determined/applied0/0 (lakes).15 production identities and empty observations verified; existing scheduled collection advances. Next Latvia; new research dueDecember2. [Run evidence](runs/2026-11-02.json).

## 2026-11-14 outcome

Re-reviewed the fifteen due Istrian sites from September26; these are not fifteen
first-time reviews. Applied fourteen previously prepared orientations to the
configured production catalogue after reproducing their geometry and confirming
all eight source OSM way versions are unchanged. Fourteen sites gain live
orientation coverage; zero orientations were newly determined. Camping Istra
remains unresolved around an artificial round shore feature and main beach.

All fifteen exact IZOR station identities still match name and coordinates.
A Borozija detail probe returns seasonal observations through September22, not
current swimming clearance; no dynamic adapter was added. Shared DHMZ temperature
XML is dated today, but station/site mapping remains unverified. Both existing
Open-Meteo batch checks return fifteen model points with expected units and times.

Actual browser checks followed BiVillage's two operator-linked cameras. Both
players report media-loading errors: zero verified or integrated cameras. Local
operator/campsite and tourism searches for the remaining sites did not establish
a site-specific live view; nearby marinas and other bays were not substituted.

The existing minute collector and its HTTP200 responses are advancing. Known
seasonal storm and other provider failures are preserved, without a new duplicate
incident. Tests134, lint, build, all528 geometry reproductions and disposable
PostgreSQL guards/idempotence pass. Fifteen production details/observation
identities and fourteen applied bearings pass; BiVillage's live wind panel now
uses the orientation and displays offshore-wind caution. Full evidence and
December14 review dates: `runs/2026-11-14.json`.

## 2026-11-17 — Peniche/Lourinhã batch completion

Completed the15 sites started November15:15 previously determined shoreline bearings now applied to the confirmed Supabase catalogue and verified through production details. No new dynamic provider or camera integration. Bar do Bruno playback changes, but capture freshness and exact beach mapping remain unverified. Existing collection schedule unchanged. See [run evidence](runs/2026-11-17.json).

## 2026-11-18 — German lake sources and Herrsching camera

15 first-time lake-site reviews. One timestamped refreshing HSC camera linked only to Herrschinger Bucht as an approximate-distance nearby shore view; other Ammersee shores and lakes excluded. GKD returns HTTP200 rejection pages, not measurements. Seasonal quality samples remain historical. No dynamic adapter, schema, scheduling or shoreline-orientation change. See [evidence](runs/2026-11-18.json).

## 2026-11-20 — Côte d’Émeraude batch completion

Completed the fifteen first-time reviews started November19:15 local shore orientations applied to the confirmed catalogue and verified through production details and wind assessment;558 reproducible total. No new dynamic adapter; cameras verified/integrated0/0. Official local camera sources found, but fresh playback and exact mounts remain unverified. Seasonal quality remains unknown for current swimming.135 tests, lint/build and actual fifteen-row PostgreSQL idempotence passed. See [evidence](runs/2026-11-20.json). Next country Italy; unresolved research dueDecember20.

## 2026-11-21 — Lazio lake research

15 first-time lake reviews; no new live coverage or prepared import. Official September workbook downloaded:2 exact IDs matched, aggregated A-containing area IDs require reviewed mapping. Historical temperatures and microbiology remain stale. One Oltre Bar camera has timestamped changing frames, but no selected-site/mount assignment; cameras verified/integrated1/0. All15 production identities and observation envelopes checked. No lake sea-bearing, marine substitution, DB or schedule changes.135 tests, lint/build passed. [Evidence](runs/2026-11-21.json). Next country Croatia; deferred research dueDecember21.

## 2026-11-22 — Istrian camping shores

15 first-time coastal reviews;15 local bearings determined/applied and production API verified (573 cumulative). All15 official station identities matched; one sample probe latestOctober2 remains historical. Shared camera searches and actual operator browser checks found no verified beach assignment; cameras0/0.135 tests, lint/build and actual15-row SQL preservation/idempotence passed. No new dynamic adapter, schema or schedule. [Evidence](runs/2026-11-22.json). Next country Greece; unresolved site research dueDecember22.

## 2026-11-25 — Greek batch completion

Completed the fifteen coastal reviews begun November24:15 local shore bearings applied to the confirmed catalogue and verified through production details, observation identities and wind assessment;588 reproducible total. Previous573 orientation records preserved. Afytos camera timestamped changing frames verified, but mount unresolved: cameras verified/integrated1/0. No dynamic adapter or schedule change. Historical Greek samples and HCMR dataset index are candidates, not fresh beach observations.135 tests, lint/build pass. [Evidence](runs/2026-11-25.json). Next country Cyprus.

## 2026-11-27 — Cyprus coastal shores

15 first-time coastal reviews:15 local estimated bearings applied and production API/wind-assessment verified;603 reproducible total. Historic official BWD CSV access403; current regional sea bulletin is not a beach measurement. Limassol Marina operator browser player fails despite a fresh poster: cameras verified/integrated0/0. No schema, adapter or schedule change.135 tests, lint/build and actual15-row PostgreSQL idempotence pass. [Evidence](runs/2026-11-27.json). Next country Spain; unresolved research dueDecember27.

## 2026-12-05 — Spain batch completed

15 coastal sites reviewed;15 local shore orientations determined and applied to the authoritative database and verified through the production API and wind assessment. Seven weighted local normals and eight individually reviewed beach chords;618 total reproducible orientations. One changing G24 camera verified, zero beach camera assignments integrated: Barbeira visibility/mount unresolved. Sardinero players failed/blank. MeteoGalicia forecast and SERGAS sample candidates remain deferred with evidence and January4 review dates; no new dynamic adapter. Full evidence: `runs/2026-12-05.json`. Next country: Portugal.

## 2026-12-10 — Netherlands coastal review

15 new coastal sites screened;9 local estimated shore bearings applied and production-checked (627 total). One dated updating Badhuys camera integrated as an explicit nearby-shore external link using independently checked pavilion coordinates. Six harbour/inner-water geometries deferred for local polygon review December11; missing coastline tags are not absent geometry. RWS new catalogue read2492locations/264metadata, no fresh matched beach measurement enabled.136 tests,lint,build and actual9-row PostgreSQL idempotence/preservation passed. [Evidence](runs/2026-12-10.json). Next country Belgium.

## 2026-12-11 — Belgian inland review and Coupure correction

15 new inland sites reviewed;historical WFS matches13identities and12linked sample pages read successfully. Seasonal samples are stale;page updated dates are not measurement dates. Two primary camera sources browser-reviewed:Aan de Plas playback has no capture date;Galgenweel EarthCam fails. Cameras verified/integrated0/0;new coverage0. Retired obsolete Brugge Coupure after official relocation to Langerei/Sasplein, preserving stableID,2025annual class and2source bindings. Six due Dutch local-water geometries reviewed and retained unresolved with concrete missing evidence;0new bearings.136tests,lint/build and real PostgreSQL repeat/reimport preservation pass. [Evidence](runs/2026-12-11.json). Next country Denmark.

## 2026-12-12 — Danish inland source screening

15 first-time lake reviews;15 exact official PULS station identities matched in one shared1488-feature WFS read. Master-data sample dates remain historical; actual Eurofins index supersedes stale search snippets with November16 entries. No current analyte values or dynamic integration claimed. Cameras verified/integrated0/0;new coverage0;shore bearings0/0 (15lakes not applicable). No schema, import, schedule or application change. [Evidence](runs/2026-12-12.json). Next country Norway; deferred research dueJanuary11.

## 2026-12-13 — Finnish inland initial screening

Norway has0 active catalogue sites in both production list kinds and database; continued to15 new Finnish lakes. Actual SYKE station/temperature JSON and FMI seven-alert CAP parsed; national probes are not beach assignments. Municipal summer samples remain historical; Helilampi report returned500. Cameras verified/integrated0/0;new coverage0;shore bearings0/0 (15lakes not applicable). No DB/app/schedule change. [Evidence](runs/2026-12-13.json). Next country Sweden; candidates dueJanuary12.

## 2026-12-14 — Swedish lakes and Brunnsviken coordinate correction

15 first-time lake reviews;no new live observation or verified camera (0/0). Fixed Brunnsvikens strandbad from erroneous EEA coordinates about7km southwest to the exact-ID official HaV point59.3618,18.0485;updated authoritative location and linked weather model point,production API verified. Reviewed coordinates/provenance now survive catalogue reimport. StableID,2025Good classification and2bindings retained. SMHI station/warning JSON parsed;river temperatures and water-shortage notices are not lake bathing data.136tests,lint/build and real PostgreSQL idempotence/reimport preservation passed. [Evidence](runs/2026-12-14.json). Next country Germany; deferred sources dueJanuary13.

## 2026-12-15 — German lake sources and Aartalsee camera

15 first-time lake reviews. WSCA Aartalsee camera verified with two dated changing frames;explicit same-lake nearby-shore external link added using operator clubhouse map and approximate distance. Own embedding prohibited by operator terms;none added. HLNUG summer samples remain stale;DWD9CAP files parsed as a national probe,not lake warning assignments. No dynamic adapter,DB or schedule change.137tests,lint/build passed. [Evidence](runs/2026-12-15.json). Next country France; deferred sources dueJanuary14.
Publication verified: `dab5007`, Vercel success; production AARTAL SEE card shows WSCA source link and ≈0.4km nearby-shore label. Cameras verified/integrated1/1;one location gained camera coverage.

## 2026-12-16 — Corsican coastal review

15 first-time coastal reviews;14 estimated local bearings applied to the confirmed catalogue and production API/wind assessment verified (641 cumulative). Public Shom-IGN line and land polygon geometry supplies water/land checks independently of line order;9 weighted normals and5 locally reviewed chords. Calzarellu lagoon-mouth/outer-beach assignment remains unresolved for December17. Two primary camera pages browser-checked:Propriano player fails;Porto-Vecchio security verification prevents playback. Cameras verified/integrated0/0. Ministry seasonal samples remain historical;no new dynamic adapter or schedule.143tests,lint/build,641bearing reproduction and actual14-row PostgreSQL repeat/preservation pass. [Evidence](runs/2026-12-16.json). Next country Italy;source/camera candidates dueJanuary15.
Publication verified: `4f1e9a8`, Vercel success; production641-bearing asset and reloaded AGOSTA onshore-wind panel confirmed. Fourteen database/API bearings are active;no new live observation or camera coverage claimed.
