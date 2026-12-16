import process from 'node:process'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createApiServer } from '../server/index.js'
import { hasDatabase } from '../server/supabase.js'

test('standalone API server serves health, routes handlers and gzips large JSON', async t => {
  const server = createApiServer().listen(0)
  t.after(() => server.close())
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`

  assert.deepEqual(await (await globalThis.fetch(`${base}/health`)).json(), { ok: true })
  assert.equal((await globalThis.fetch(`${base}/nope`)).status, 404)

  const raw = await globalThis.fetch(`${base}/api/catalogue?map=true`, { headers: { 'Accept-Encoding': 'gzip' } })
  assert.equal(raw.status, 200)
  const items = await raw.json() // fetch decodes gzip transparently
  assert.ok(items.length > 21000)

  const { request } = await import('node:http')
  const encoding = await new Promise((resolve, reject) => {
    request(`${base}/api/catalogue?id=brighton`, { headers: { 'Accept-Encoding': 'gzip' } }, res => {
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => resolve({ header: res.headers['content-encoding'], body: JSON.parse(gunzipSync(globalThis.Buffer.concat(chunks))) }))
    }).on('error', reject).end()
  })
  assert.equal(encoding.header, 'gzip')
  // A retired duplicate id still resolves, to the merged official record.
  assert.equal(encoding.body.id, 'ea-ukj2100-14950')
})

test('self-hosted database settings take precedence over Supabase and must be complete', t => {
  const keys = ['DATABASE_REST_URL', 'DATABASE_SERVICE_TOKEN', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY']
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]))
  t.after(() => { for (const key of keys) if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key] })
  for (const key of keys) delete process.env[key]
  assert.equal(hasDatabase(), false)
  process.env.DATABASE_REST_URL = 'http://postgrest:3000'
  assert.throws(() => hasDatabase(), /Incomplete database configuration/)
  process.env.DATABASE_SERVICE_TOKEN = 'eyJ.test.token'
  assert.equal(hasDatabase(), true)
})
