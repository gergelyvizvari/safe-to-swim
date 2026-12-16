import process from 'node:process'
import { URL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import assert from 'node:assert/strict'

test('database map catalogue reads every page in parallel batches, in id order', async t => {
  const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY }
  process.env.SUPABASE_URL = 'https://catalogue.example.invalid'
  process.env.SUPABASE_SECRET_KEY = 'test-only'
  t.after(() => {
    if (saved.url === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = saved.url
    if (saved.key === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = saved.key
  })
  const total = 9500
  const all = Array.from({ length: total }, (_, i) => ({ id: `loc-${String(i).padStart(5, '0')}`, name: `Beach ${i}`, nation: 'Italy', latitude: 1, longitude: 2, water_type: 'coastal' }))
  const offsets = []
  let inFlight = 0
  let maxInFlight = 0
  t.mock.method(globalThis, 'fetch', async input => {
    const u = new URL(input)
    assert.ok(u.pathname.endsWith('/locations'))
    assert.equal(u.searchParams.get('order'), 'id')
    const offset = Number(u.searchParams.get('offset'))
    const limit = Number(u.searchParams.get('limit'))
    offsets.push(offset)
    inFlight++
    maxInFlight = Math.max(maxInFlight, inFlight)
    await delay(5)
    inFlight--
    return globalThis.Response.json(all.slice(offset, offset + limit))
  })
  const api = await import('../server/catalogue.js?map-db-pages-test')
  const items = await api.getMapCatalogue()
  assert.equal(items.length, total)
  assert.equal(new Set(items.map(item => item.id)).size, total)
  assert.deepEqual(items.map(item => item.id), all.map(row => row.id))
  assert.equal(items[0].waterType, 'coastal')
  assert.ok(maxInFlight > 1, 'pages should be requested concurrently')
  assert.ok(offsets.includes(9000))
})
