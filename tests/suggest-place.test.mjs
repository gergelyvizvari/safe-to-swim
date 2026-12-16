import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createSuggestPlaceHandler } from '../api/suggest-place.js'
import { ROUTES } from '../server/index.js'

const body = { place: 'Sárga strand', locality: 'Szeged', waterType: 'river', note: 'Official site on the Tisza.', requestId: '01234567-89ab-4cde-8fab-0123456789ab' }
const env = { RESEND_API_KEY: 'test-private-key', RESEND_FROM_EMAIL: 'Safe to Swim <hello@example.com>' }
async function call(handler, data = body, options = {}) {
  const req = Object.assign(Readable.from([]), { method: 'POST', headers: { 'content-type': 'application/json' }, socket: { remoteAddress: '127.0.0.1' }, body: data }, options)
  const res = { headers: {}, setHeader(key, value) { this.headers[key] = value }, status(code) { this.code = code; return this }, json(value) { this.body = value; return this } }
  await handler(req, res)
  return res
}

test('emails a missing-place suggestion to the owner only, with an optional reply address', async () => {
  const calls = []
  const handler = createSuggestPlaceHandler({ env, fetchImpl: async (url, options) => { calls.push(options); return { ok: true, json: async () => ({ id: 'email-id' }) } } })
  assert.equal((await call(handler, { ...body, to: 'attacker@example.com' })).code, 200)
  const payload = JSON.parse(calls[0].body)
  assert.deepEqual(payload.to, ['vizvari.gergely@gmail.com'])
  assert.equal(payload.reply_to, undefined)
  assert.match(payload.subject, /Missing place: Sárga strand/)
  assert.match(payload.text, /Where: Szeged\nType: river/)
  assert.match(calls[0].headers['Idempotency-Key'], /^suggest-place\//)
  await call(handler, { ...body, email: 'visitor@example.com' })
  assert.equal(JSON.parse(calls[1].body).reply_to, 'visitor@example.com')
  assert.equal(ROUTES['/api/suggest-place'].name, 'handler')
})

test('rejects incomplete or malformed suggestions before sending anything', async () => {
  let sent = 0
  const handler = createSuggestPlaceHandler({ env, fetchImpl: async () => { sent++; return { ok: true, json: async () => ({ id: 'x' }) } } })
  const bad = [{ place: 'x' }, { locality: '' }, { waterType: 'pool' }, { email: 'not-an-email' }, { note: 'x'.repeat(2001) }, { place: 'Line\nbreak' }, { requestId: 'nope' }]
  for (const [index, patch] of bad.entries()) {
    // A separate address per attempt keeps the per-visitor rate limit out of the way.
    assert.equal((await call(handler, { ...body, ...patch }, { socket: { remoteAddress: `10.0.0.${index}` } })).code, 400, JSON.stringify(patch))
  }
  assert.equal((await call(handler, { ...body, website: 'spam' })).code, 200)
  assert.equal(sent, 0)
  assert.equal((await call(createSuggestPlaceHandler({ env: {} }))).body.error, 'unavailable')
})
