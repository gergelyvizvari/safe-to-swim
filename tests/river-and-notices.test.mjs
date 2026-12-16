import { URLSearchParams } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { isInlandWater } from '../shared/waterTypes.js'
import { findNonBathingWaters } from '../shared/nonBathingWaters.js'
import { parseSearch, searchCatalogue } from '../server/catalogue.js'
import { initialBindings } from '../server/sourceRegistry.js'
import { getSafety } from '../shared/safety.js'
import { makeTranslator } from '../shared/i18n.js'

const river = { id: 'eea-TESTRIVER', name: 'Test river beach', waterType: 'river', latitude: 46.25, longitude: 20.15, marineModelSupported: false }

test('rivers are inland and never get the marine model', () => {
  assert.equal(isInlandWater(river), true)
  assert.equal(isInlandWater({ waterType: 'lake' }), true)
  assert.equal(isInlandWater({ waterType: 'coastal' }), false)
  assert.equal(initialBindings({ ...river, marineModelSupported: undefined }).some(b => b.data_type === 'marine'), false)
})

test('catalogue search accepts the river filter', () => {
  assert.equal(parseSearch(new URLSearchParams('kind=river')).kind, 'river')
  assert.throws(() => parseSearch(new URLSearchParams('kind=pond')))
})

test('river assessment uses inland evidence and states that flow is not assessed', async () => {
  const t = await makeTranslator('en')
  const conditions = { time: '2026-07-01T12:00', windSpeed: 4, windGusts: 8, windDirection: 180, weatherCode: 1, temperature: 25 }
  const safety = getSafety(conditions, river, t, 'en', { source: 'live', now: Date.parse('2026-07-01T12:00Z') })
  assert.equal(safety.eyebrow, t('lakeDecision.riverLabel'))
  assert.ok(safety.gaps.includes(t('lakeDecision.riverFlow')))
  const lake = getSafety(conditions, { ...river, waterType: 'lake' }, t, 'en', { source: 'live', now: Date.parse('2026-07-01T12:00Z') })
  assert.ok(!lake.gaps.includes(t('lakeDecision.riverFlow')))
})

test('searching a known non-bathing water returns a notice', async () => {
  for (const q of ['feher to szeged', 'Fehér-tó', 'szegedi fehér-tó', 'Fehértó']) assert.equal(findNonBathingWaters(q)[0]?.id, 'hu-szeged-feher-to', q)
  for (const q of ['feher', 'kunfeherto', 'Szeged', '']) assert.deepEqual(findNonBathingWaters(q), [], q)
  const result = await searchCatalogue(parseSearch(new URLSearchParams('q=feher to szeged')))
  assert.equal(result.total, 0)
  assert.equal(result.notices[0].reason, 'protected')
})

test('a water-type import only carries that category and its bindings', async () => {
  const { buildImport } = await import('../scripts/import-catalogue.mjs')
  const tables = buildImport({ waterType: 'lake' })
  assert.ok(tables.locations.length > 0)
  assert.ok(tables.locations.every(row => row.water_type === 'lake'))
  const ids = new Set(tables.locations.map(row => row.id))
  assert.ok(tables.location_sources.every(row => ids.has(row.location_id)))
})

test('non-designated waters show on the map unless a filter rules them out', async () => {
  const { visibleNonBathingWaters } = await import('../src/nonBathingMap.js')
  assert.ok(visibleNonBathingWaters().some(water => water.id === 'hu-szeged-feher-to'))
  assert.deepEqual(visibleNonBathingWaters('Fehértó').map(water => water.id), ['hu-szeged-feher-to'])
  assert.deepEqual(visibleNonBathingWaters('Brighton'), [])
  assert.deepEqual(visibleNonBathingWaters('', 'Croatia'), [])
  assert.deepEqual(visibleNonBathingWaters('', '', 'coastal'), [])
})
