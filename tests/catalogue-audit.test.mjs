import test from 'node:test'
import assert from 'node:assert/strict'
import { auditLocation, auditCatalogue, coverageByNation, missingFromCatalogue } from '../scripts/lib/catalogueAudit.js'

const now = new Date('2026-12-16T12:00:00Z')
const weather = { type: 'weather', targetId: 'w', adapter: 'open_meteo_weather', coverage: 'model_point', latitude: 47, longitude: 18 }
const codes = f => f.issues.map(i => i.code).sort()

test('a lake with a marine model is an error; a coastal site without bearing is a warning', () => {
  const lake = auditLocation({ id: 'l', nation: 'X', waterType: 'lake' },
    { id: 'l', latitude: 47, longitude: 18, waterType: 'lake', classification: 'Good', classificationYear: 2025,
      sources: [weather, { type: 'marine', targetId: 'm', adapter: 'open_meteo_marine', coverage: 'model_point', latitude: 47, longitude: 18 }] }, null, new Map(), now)
  assert.deepEqual(codes(lake), ['lake_has_marine'])
  const coast = auditLocation({ id: 'c', nation: 'X', waterType: 'coastal' },
    { id: 'c', latitude: 47, longitude: 18, waterType: 'coastal', classification: 'Good', classificationYear: 2022, sources: [weather] }, null, new Map(), now)
  assert.deepEqual(codes(coast), ['classification_outdated', 'missing_sea_bearing', 'no_marine_model'])
})

test('model points far from the beach and unavailable shared sources are reported', () => {
  const obs = new Map([['t', { status: 'unavailable' }]])
  const f = auditLocation({ id: 'a', nation: 'X', waterType: 'lake' },
    { id: 'a', latitude: 47, longitude: 18, waterType: 'lake', classification: 'Good', classificationYear: 2025,
      sources: [{ ...weather, latitude: 47.1 }, { type: 'temperature', targetId: 't', adapter: 'hungaromet_temperature', coverage: 'water_body' }] }, null, obs, now)
  assert.deepEqual(codes(f), ['model_point_offset', 'source_unavailable'])
  assert.equal(f.measured, true)
  assert.deepEqual(codes(auditLocation({ id: 'x', nation: 'X', waterType: 'lake' }, null, 'HTTP 503')), ['detail_unavailable'])
})

test('duplicates, coverage and missing official sites', () => {
  const cat = [
    { id: 'a', name: 'Plage Nord', nation: 'France', waterType: 'coastal', latitude: 43, longitude: 5 },
    { id: 'b', name: 'Plage-Nord', nation: 'France', waterType: 'coastal', latitude: 43.005, longitude: 5 },
    { id: 'c', name: 'Other', nation: 'France', waterType: 'lake', latitude: 43.0001, longitude: 5 },
  ]
  const pairs = auditCatalogue(cat).possibleDuplicates
  assert.deepEqual(pairs.map(p => p.ids.join('|')), ['a|b'])
  const cov = coverageByNation([{ id: 'a', nation: 'France', waterType: 'coastal', types: ['marine', 'annual_quality'], hasBearing: true, flags: { closed: true } }], { researched: new Set(['a']), webcams: new Set() })
  assert.deepEqual([cov.France.marine, cov.France.seaBearing, cov.France.closed, cov.France.researched, cov.France.webcam], [1, 1, 1, 1, 0])
  const missing = missingFromCatalogue([{ officialId: 'FR1', nation: 'France' }, { officialId: 'FR2', nation: 'France' }], new Set(['eea-FR1']))
  assert.deepEqual([missing.missing, missing.byNation.France], [1, 1])
})
