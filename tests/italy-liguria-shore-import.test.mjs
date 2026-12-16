import { URL } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const dataset = JSON.parse(await readFile(new URL('public/data/shore-orientations.json', root)))
const sql = await readFile(new URL('supabase/imports/20261216_italy_liguria_shore_orientations.sql', root), 'utf8')
const records = dataset.locations.filter(l => l.shoreOrientation.snapshotFile === '2026-12-16-italy-liguria-osm.json')

test('Liguria import matches the static overlay and never overwrites existing bearings', () => {
  assert.equal(records.length, 11)
  for (const r of records) {
    assert.ok(sql.includes(`"locationId":"${r.locationId}"`), r.locationId)
    assert.ok(r.seaBearing >= 0 && r.seaBearing < 360)
    assert.equal(r.shoreOrientation.estimated, true)
    assert.equal(r.shoreOrientation.license, 'ODbL-1.0')
  }
  assert.match(sql, /l\.metadata->'seaBearing' is null/)
  assert.match(sql, /water_type='coastal'/)
})

test('Unresolved complex sites stay without a bearing', () => {
  const deferred = ['IT007008065001', 'IT007008021001', 'IT007009024003', 'IT007009006003']
  for (const id of deferred) assert.ok(!dataset.locations.some(l => l.locationId === `eea-${id}`), id)
})
