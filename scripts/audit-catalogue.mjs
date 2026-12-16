// Read-only audit of the live catalogue through the public API. No LLM, no writes.
//   node scripts/audit-catalogue.mjs [apiBase] [outDir]
// Checks every active location and its source bindings for mapping errors and gaps,
// and the shared sources (once each) for availability and freshness.
// Writes <outDir>/catalogue-audit-<date>.json (per-location findings) and a Markdown summary.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import process from 'node:process'
import { auditLocation, auditCatalogue, summarise, toMarkdown, coverageByNation, missingFromCatalogue } from './lib/catalogueAudit.js'
import { getWebcamsForLocation } from '../shared/webcamSources.js'
import { ENDPOINT as EEA_ENDPOINT, normalizeEuropeanSite } from './generate-european-bathing-waters.mjs'

const base = (process.argv[2] ?? 'https://safetoswim-api.gregsolutions.dev').replace(/\/$/, '')
const outDir = process.argv[3] ?? 'docs/data-sources/audits'
const concurrency = Number(process.env.AUDIT_CONCURRENCY ?? 8)

async function getJson(path, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(30000) })
      if (response.status === 404) return null
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return await response.json()
    } catch (error) {
      if (attempt >= attempts) throw error
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
    }
  }
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < items.length) { const i = next++; results[i] = await fn(items[i], i) }
  }))
  return results
}

const startedAt = new Date()
const catalogue = await getJson('/api/catalogue?map=true')
console.error(`catalogue: ${catalogue.length} locations`)

let done = 0
const details = await mapLimit(catalogue, concurrency, async item => {
  let detail = null, error = null
  try { detail = await getJson(`/api/catalogue?id=${encodeURIComponent(item.id)}`) } catch (e) { error = e.message }
  if (++done % 1000 === 0) console.error(`details: ${done}/${catalogue.length}`)
  return { item, detail, error }
})

// Observation-backed sources (stations, samples, official feeds) are shared: read each
// through one representative location instead of once per beach.
const representatives = new Map()
for (const { detail } of details) for (const s of detail?.sources ?? []) {
  if (!/^(open_meteo_|annual_catalogue)/.test(s.adapter) && !representatives.has(s.targetId)) representatives.set(s.targetId, detail.id)
}
const observations = new Map()
await mapLimit([...new Set(representatives.values())], concurrency, async id => {
  try {
    const result = await getJson(`/api/observations?location=${encodeURIComponent(id)}`)
    for (const obs of result?.items ?? []) observations.set(obs.targetId, obs)
  } catch { /* recorded as unknown below */ }
})
console.error(`observation targets: ${observations.size}`)

const findings = details.map(({ item, detail, error }) => auditLocation(item, detail, error, observations, startedAt))
const catalogueFindings = auditCatalogue(catalogue)
const summary = summarise(findings, catalogueFindings, observations, startedAt)

const registry = JSON.parse(await readFile(new URL('../docs/data-sources/registry.json', import.meta.url), 'utf8'))
const researched = new Set(registry.entries.map(e => e.locationId))
const webcams = new Set(catalogue.filter(loc => getWebcamsForLocation(loc).length).map(loc => loc.id))
const coverage = coverageByNation(findings, { researched, webcams })

let missing
try {
  const official = []
  for (let offset = 0; ; offset += 2000) {
    const url = new URL(EEA_ENDPOINT)
    url.search = new URLSearchParams({ where: '1=1', outFields: '*', returnGeometry: 'false', orderByFields: 'OBJECTID', resultOffset: String(offset), resultRecordCount: '2000', f: 'json' })
    const data = await (await fetch(url, { signal: AbortSignal.timeout(60000) })).json()
    for (const feature of data.features ?? []) {
      const row = normalizeEuropeanSite(feature)
      if (row) official.push({ officialId: row[0], name: row[1], nation: row[2], latitude: row[4], longitude: row[5], waterType: row[7] })
    }
    if (!data.exceededTransferLimit || !data.features?.length) break
  }
  missing = missingFromCatalogue([...new Map(official.map(s => [s.officialId, s])).values()], new Set(catalogue.map(l => l.id)))
  console.error(`EEA: ${missing.official} official, ${missing.missing} missing`)
} catch (error) {
  // The live EEA service is sometimes down; fall back to the snapshot the catalogue was built from.
  console.error(`EEA live list unavailable (${error.message}); using the repository snapshot`)
  const { EUROPEAN_BATHING_WATERS, EUROPE_CATALOG_UPDATED_ON } = await import('../shared/europeanBathingWaters.generated.js')
  missing = { ...missingFromCatalogue(EUROPEAN_BATHING_WATERS, new Set(catalogue.map(l => l.id))),
    label: `Az élő EEA-szolgáltatás nem volt elérhető, ezért a ${EUROPE_CATALOG_UPDATED_ON}-i EEA-pillanatképpel vetettem össze. Ebben` }
}

const date = startedAt.toISOString().slice(0, 10)
await mkdir(outDir, { recursive: true })
await writeFile(`${outDir}/catalogue-audit-${date}.json`, JSON.stringify({ summary, coverage, missingOfficial: missing, catalogueFindings,
  locations: findings.filter(f => f.issues.length) }, null, 1) + '\n')
await writeFile(`${outDir}/catalogue-audit-${date}.md`, toMarkdown(summary, catalogueFindings, base, coverage, missing))
console.error(`wrote ${outDir}/catalogue-audit-${date}.{json,md}`)
