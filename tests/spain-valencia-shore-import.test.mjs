import { URL } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const snap = '2026-12-30-spain-valencia-osm.json'
const dataset = JSON.parse(await readFile(new URL('public/data/shore-orientations.json', root)))
const sql = await readFile(new URL('supabase/imports/20261230_spain_valencia_shore_orientations.sql', root), 'utf8')
const snapshot = JSON.parse(await readFile(new URL(`data/shorelines/${snap}`, root)))
const records = dataset.locations.filter(l => l.shoreOrientation.snapshotFile === snap)

test('Valencia import matches the static overlay and never overwrites existing bearings', () => {
  assert.equal(records.length, 13)
  for (const r of records) {
    assert.ok(sql.includes(`"locationId":"${r.locationId}"`), r.locationId)
    assert.ok(r.seaBearing >= 0 && r.seaBearing < 360)
    assert.equal(r.shoreOrientation.estimated, true)
    assert.equal(r.shoreOrientation.license, 'ODbL-1.0')
    assert.ok(r.seaBearing > 60 && r.seaBearing < 110, "east facing Valencia Gulf coast")
  }
  assert.match(sql, /l\.metadata->'seaBearing' is null/)
  assert.match(sql, /water_type='coastal'/)
})

test('Complex or distant shores stay without a bearing', () => {
  assert.equal(snapshot.deferred.length, 2)
  for (const d of snapshot.deferred) {
    assert.ok(!dataset.locations.some(l => l.locationId === d.locationId), d.locationId)
    assert.ok(!sql.includes(d.locationId), d.locationId)
  }
})
