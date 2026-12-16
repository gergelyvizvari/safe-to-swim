// Pure checks for scripts/audit-catalogue.mjs, kept separate so they can be tested offline.

export const SEVERITY = {
  detail_unavailable: 'error', water_type_mismatch: 'error', invalid_coordinates: 'error',
  lake_has_marine: 'error', no_weather_source: 'error', model_point_offset: 'error',
  source_unavailable: 'warning', source_unmatched: 'warning', source_stale: 'warning',
  missing_sea_bearing: 'warning', no_marine_model: 'warning', classification_outdated: 'warning', station_far: 'warning',
  model_only: 'info', no_classification: 'info',
}

const MODEL_POINT_MAX_KM = 2
const STATION_MAX_METRES = 5000

export function distanceKm(a, b) {
  const r = d => d * Math.PI / 180
  const h = Math.sin(r(b.latitude - a.latitude) / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

const issue = (code, detail) => ({ code, severity: SEVERITY[code], ...(detail ? { detail } : {}) })

export function auditLocation(item, detail, error, observations = new Map(), now = new Date()) {
  const base = { id: item.id, name: item.name, nation: item.nation, waterType: item.waterType }
  if (!detail) return { ...base, issues: [issue('detail_unavailable', error ?? 'not found')] }
  const issues = []
  const sources = detail.sources ?? []
  const { latitude, longitude } = detail
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0)) issues.push(issue('invalid_coordinates'))
  if (detail.waterType !== item.waterType) issues.push(issue('water_type_mismatch', `${item.waterType} / ${detail.waterType}`))

  const marine = sources.filter(s => s.type === 'marine' || s.adapter === 'open_meteo_marine')
  if (detail.waterType === 'lake' && marine.length) issues.push(issue('lake_has_marine', marine.map(s => s.targetId).join(', ')))
  if (!sources.some(s => s.type === 'weather')) issues.push(issue('no_weather_source'))
  if (detail.waterType === 'coastal') {
    if (!marine.length) issues.push(issue('no_marine_model'))
    if (!Number.isFinite(detail.seaBearing) && !Number.isFinite(item.seaBearing)) issues.push(issue('missing_sea_bearing'))
  }
  for (const s of sources) {
    if (s.coverage === 'model_point' && Number.isFinite(s.latitude) && Number.isFinite(s.longitude) && Number.isFinite(latitude)) {
      const km = distanceKm(detail, s)
      if (km > MODEL_POINT_MAX_KM) issues.push(issue('model_point_offset', `${s.targetId}: ${km.toFixed(1)} km`))
    }
    const obs = observations.get(s.targetId)
    if (obs) {
      if (obs.status === 'unavailable') issues.push(issue('source_unavailable', s.targetId))
      else if (obs.status === 'unmatched') issues.push(issue('source_unmatched', s.targetId))
      else if (obs.status === 'stale') issues.push(issue('source_stale', `${s.targetId}${obs.publishedAt ? ` (${obs.publishedAt})` : ''}`))
      if (Number.isFinite(obs.distanceMetres) && obs.distanceMetres > STATION_MAX_METRES) issues.push(issue('station_far', `${s.targetId}: ${Math.round(obs.distanceMetres)} m`))
    }
  }
  const measured = sources.some(s => !/^(open_meteo_|annual_catalogue)/.test(s.adapter))
  const annual = sources.some(s => s.type === 'annual_quality') || detail.classification
  if (!measured && !annual) issues.push(issue('model_only'))
  if (!detail.classification) issues.push(issue('no_classification'))
  else if (Number.isFinite(detail.classificationYear) && detail.classificationYear < now.getUTCFullYear() - 2) issues.push(issue('classification_outdated', String(detail.classificationYear)))
  const types = [...new Set(sources.map(s => s.type))]
  const hasBearing = Number.isFinite(detail.seaBearing) || Number.isFinite(item.seaBearing)
  const flags = {
    closed: detail.classification === 'Closed',
    pollutionRisk: detail.riskLevel != null || detail.heavyRainRisk != null,
    lifeguard: Boolean(detail.rnliUrl || detail.lifeguard),
  }
  return { ...base, measured, types, hasBearing, flags, issues }
}

// What each location already has, per data type, plus research and webcam coverage.
export const COVERAGE_KEYS = ['annual_quality', 'quality', 'temperature', 'storm', 'wind', 'marine', 'seaBearing', 'webcam', 'researched', 'closed', 'pollutionRisk', 'lifeguard']
export function coverageByNation(findings, { researched = new Set(), webcams = new Set() } = {}) {
  const out = {}
  for (const f of findings) {
    const row = (out[f.nation] ??= { locations: 0, coastal: 0, lake: 0, ...Object.fromEntries(COVERAGE_KEYS.map(k => [k, 0])) })
    row.locations++
    row[f.waterType === 'lake' ? 'lake' : 'coastal']++
    for (const type of f.types ?? []) if (type in row && type !== 'locations') row[type]++
    if (f.waterType === 'coastal' && f.hasBearing) row.seaBearing++
    if (webcams.has(f.id)) row.webcam++
    if (researched.has(f.id)) row.researched++
    for (const flag of ['closed', 'pollutionRisk', 'lifeguard']) if (f.flags?.[flag]) row[flag]++
  }
  return out
}

// Official EEA bathing waters (coastal and lake) that are not in the catalogue, per country.
export function missingFromCatalogue(officialSites, catalogueIds) {
  const missing = officialSites.filter(site => !catalogueIds.has(`eea-${site.officialId}`))
  const byNation = {}
  for (const site of missing) byNation[site.nation] = (byNation[site.nation] ?? 0) + 1
  return { official: officialSites.length, missing: missing.length, byNation, sample: missing.slice(0, 200) }
}

// Possible duplicates: the same water type within 50 m, or the same name in one country within 1 km.
export function auditCatalogue(catalogue) {
  const cells = new Map()
  const key = (lat, lon) => `${Math.floor(lat * 100)}:${Math.floor(lon * 100)}`
  for (const loc of catalogue) {
    if (!Number.isFinite(loc.latitude) || !Number.isFinite(loc.longitude)) continue
    const k = key(loc.latitude, loc.longitude)
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(loc)
  }
  const pairs = []
  const seen = new Set()
  for (const loc of catalogue) {
    if (!Number.isFinite(loc.latitude)) continue
    const lat = Math.floor(loc.latitude * 100), lon = Math.floor(loc.longitude * 100)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const other of cells.get(`${lat + dy}:${lon + dx}`) ?? []) {
      if (other.id <= loc.id) continue
      const km = distanceKm(loc, other)
      const sameName = loc.nation === other.nation && normalise(loc.name) === normalise(other.name)
      if ((km <= 0.05 && loc.waterType === other.waterType) || (sameName && km <= 1)) {
        const id = `${loc.id}|${other.id}`
        if (seen.has(id)) continue
        seen.add(id)
        pairs.push({ ids: [loc.id, other.id], names: [loc.name, other.name], nation: loc.nation, metres: Math.round(km * 1000), sameName, crossType: loc.waterType !== other.waterType })
      }
    }
  }
  return { possibleDuplicates: pairs }
}

const normalise = name => String(name ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function summarise(findings, catalogueFindings, observations, startedAt) {
  const byCode = {}, byNation = {}
  for (const f of findings) {
    const nation = (byNation[f.nation] ??= { locations: 0, withErrors: 0, withWarnings: 0, measured: 0, codes: {} })
    nation.locations++
    if (f.measured) nation.measured++
    if (f.issues.some(i => i.severity === 'error')) nation.withErrors++
    if (f.issues.some(i => i.severity === 'warning')) nation.withWarnings++
    for (const i of f.issues) {
      byCode[i.code] = (byCode[i.code] ?? 0) + 1
      nation.codes[i.code] = (nation.codes[i.code] ?? 0) + 1
    }
  }
  const sources = {}
  for (const obs of observations.values()) sources[`${obs.provider} · ${obs.type}`] = { status: obs.status, checkedAt: obs.checkedAt, publishedAt: obs.publishedAt }
  return {
    generatedAt: startedAt.toISOString(),
    locations: findings.length,
    clean: findings.filter(f => !f.issues.some(i => i.severity !== 'info')).length,
    withErrors: findings.filter(f => f.issues.some(i => i.severity === 'error')).length,
    withWarnings: findings.filter(f => f.issues.some(i => i.severity === 'warning')).length,
    measured: findings.filter(f => f.measured).length,
    byCode, byNation, sources,
    possibleDuplicates: catalogueFindings.possibleDuplicates.length,
  }
}

const LABELS = {
  detail_unavailable: 'A részletek nem tölthetők be', water_type_mismatch: 'Eltérő víztípus a térképen és a részletekben',
  invalid_coordinates: 'Hibás koordináta', lake_has_marine: 'Tóhoz tengeri modell van rendelve', no_weather_source: 'Nincs időjárás-forrás',
  model_point_offset: 'A modellpont 2 km-nél messzebb van a helyszíntől', source_unavailable: 'A mérő forrás nem elérhető',
  source_unmatched: 'A forrásban nem található a hozzárendelt állomás/minta', source_stale: 'Elavult mérés',
  missing_sea_bearing: 'Hiányzó parttájolás', no_marine_model: 'Tengeri helyszín hullámmodell nélkül',
  classification_outdated: 'Az éves minősítés 2 évnél régebbi', station_far: 'A mérőállomás 5 km-nél messzebb van',
  model_only: 'Csak modelladat (nincs mérés és éves minősítés)', no_classification: 'Nincs éves minősítés',
}

export function toMarkdown(summary, catalogueFindings, base, coverage = {}, missing = null) {
  const codes = Object.entries(summary.byCode).sort((a, b) => b[1] - a[1])
  const nations = Object.entries(summary.byNation).sort((a, b) => b[1].locations - a[1].locations)
  const lines = [
    `# Katalógus-ellenőrzés, ${summary.generatedAt.slice(0, 10)}`, '',
    `Gépi, csak olvasó ellenőrzés a ${base} nyilvános API-ján keresztül (\`scripts/audit-catalogue.mjs\`). LLM nem vett részt benne.`,
    'A hullámmodell tényleges lefedettségét, a part/víz oldalát és a forrás és a víztest egyezését nem vizsgálja: ezek a napi kutatás feladatai.', '',
    '## Összesítés', '',
    `| | Helyszín |`, `| --- | ---: |`,
    `| Összes | ${summary.locations} |`,
    `| Hiba és figyelmeztetés nélkül | ${summary.clean} |`,
    `| Hibával | ${summary.withErrors} |`,
    `| Figyelmeztetéssel | ${summary.withWarnings} |`,
    `| Mért adattal (nem csak modell vagy éves minősítés) | ${summary.measured} |`,
    `| Lehetséges duplikátum-párok | ${summary.possibleDuplicates} |`, '',
    '## Problémák típus szerint', '', '| Probléma | Súlyosság | Helyszín |', '| --- | --- | ---: |',
    ...codes.map(([code, n]) => `| ${LABELS[code] ?? code} (\`${code}\`) | ${SEVERITY[code]} | ${n} |`), '',
    '## Lefedettség országonként', '',
    'Hány helyszínnek van már adott adatfajtája. „Kutatva” = a napi kutatás már megvizsgálta (registry.json). A parttájolás csak a tengeri helyszíneknél számít.', '',
    '| Ország | Helyszín (tenger/tó) | Éves minősítés | Friss vízminőség | Vízhőmérséklet (mért) | Viharjelzés | Szél (mért) | Hullámmodell | Parttájolás | Webkamera | Napi szennyezési kockázat | Strandőr-infó | Lezárt (éves) | Kutatva |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...Object.entries(coverage).sort((a, b) => b[1].locations - a[1].locations).map(([n, c]) =>
      `| ${n} | ${c.locations} (${c.coastal}/${c.lake}) | ${c.annual_quality} | ${c.quality} | ${c.temperature} | ${c.storm} | ${c.wind} | ${c.marine} | ${c.seaBearing}/${c.coastal} | ${c.webcam} | ${c.pollutionRisk} | ${c.lifeguard} | ${c.closed} | ${c.researched} |`), '',
    'Napi lezárás, fürdési tilalom, mérgező algavirágzás, szennyvízkifolyás, áramlat- és zászlójelzés, strandőr és szezon, medúza és UV: ezekre a katalógusban még nincs külön adatfajta. A napi kutatás ezeket is keresi (lásd docs/scheduled-source-task.md).', '',
    ...(missing ? ['## Hivatalos fürdőhelyek, amelyek hiányoznak a katalógusból', '',
      `${missing.label ?? 'Az EEA 2025-ös fürdővíz-listájában'} ${missing.official} tengeri és tavi fürdőhely van; ebből ${missing.missing} nincs a katalógusban.`, '',
      '| Ország | Hiányzó |', '| --- | ---: |',
      ...Object.entries(missing.byNation).sort((a, b) => b[1] - a[1]).map(([n, c]) => `| ${n} | ${c} |`), ''] : []),
    '## Megosztott mérő források', '', '| Forrás | Állapot | Utolsó ellenőrzés | Mérés ideje |', '| --- | --- | --- | --- |',
    ...Object.entries(summary.sources).sort().map(([name, s]) => `| ${name} | ${s.status} | ${s.checkedAt ?? '–'} | ${s.publishedAt ?? '–'} |`), '',
    '## Országonként', '', '| Ország | Helyszín | Hibás | Figyelmeztetés | Mért | Hiányzó parttájolás | Nincs éves minősítés |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...nations.map(([n, s]) => `| ${n} | ${s.locations} | ${s.withErrors} | ${s.withWarnings} | ${s.measured} | ${s.codes.missing_sea_bearing ?? 0} | ${s.codes.no_classification ?? 0} |`), '',
    '## Lehetséges duplikátumok (első 50)', '', '| Azonosítók | Nevek | Ország | Távolság |', '| --- | --- | --- | ---: |',
    ...catalogueFindings.possibleDuplicates.slice(0, 50).map(p => `| ${p.ids.join(' / ')} | ${p.names.join(' / ')} | ${p.nation} | ${p.metres} m${p.crossType ? ' (eltérő víztípus)' : ''} |`), '',
    'A helyszínenkénti részletek a mellette lévő JSON fájlban vannak (csak a problémás helyszínek).', '',
  ]
  return lines.join('\n')
}
