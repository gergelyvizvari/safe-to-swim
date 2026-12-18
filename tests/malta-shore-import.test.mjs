import { URL } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const dataset = JSON.parse(await readFile(new URL('public/data/shore-orientations.json', root)))
const sql = await readFile(new URL('supabase/imports/20261218_malta_shore_orientations.sql', root), 'utf8')
const records = dataset.locations.filter(l => l.shoreOrientation.snapshotFile === '2026-12-18-malta-osm.json')

test('Malta import matches the overlay, is marked estimated and unreviewed, and never overwrites bearings', () => {
  assert.equal(records.length, 1)
  for (const r of records) {
    assert.ok(sql.includes(`"locationId":"${r.locationId}"`), r.locationId)
    assert.ok(r.seaBearing >= 0 && r.seaBearing < 360)
    assert.equal(r.shoreOrientation.estimated, true)
    assert.equal(r.shoreOrientation.reviewed, false)
    assert.equal(r.shoreOrientation.license, 'ODbL-1.0')
  }
  assert.match(sql, /l\.metadata->'seaBearing' is null/)
  assert.match(sql, /water_type='coastal'/)
})

test('Complex Maltese shores stay without a bearing', () => {
  const deferred = JSON.parse(JSON.stringify(['MT0110116500000A01', 'MT0120125200000B06', 'MT0120125900000B12', 'MT0130131500000A12', 'MT0130133500000A05', 'MT0130136700000A16', 'MT0150153700000C10', 'MT0150153800000C01', 'MT0150155500000C17', 'MT0150155500000C23', 'MT0150155500000C29', 'MT0260262200000D21', 'MT0260264200000D07', 'MT0260266300000D16']))
  assert.equal(deferred.length, 14)
  for (const id of deferred) assert.ok(!dataset.locations.some(l => l.locationId === `eea-${id}`), id)
})
