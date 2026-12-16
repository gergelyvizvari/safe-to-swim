import process from 'node:process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { checkWebcam, dueWebcams, publicWebcamState, webcamTargets, WEBCAM_RECHECK_MS } from '../server/webcamHealth.js'
import { VERIFIED_WEBCAMS } from '../shared/webcamSources.js'
import handler from '../api/webcam-checks.js'

const reply = status => async () => ({ ok: status >= 200 && status < 300, status, body: { cancel: async () => {} } })
const NOW = new Date('2026-12-16T12:00:00Z')

test('every listed camera gets one target with its page and embed players', () => {
  const targets = webcamTargets()
  assert.equal(targets.length, VERIFIED_WEBCAMS.length)
  assert.ok(targets.every(target => target.urls.length && target.urls.every(url => url.startsWith('https://'))))
  assert.equal(targets.find(target => target.id === 'brighton-i360').urls.length, 3)
})

test('only cameras unchecked for 20 hours are due, oldest first, in small batches', () => {
  const targets = [{ id: 'a', urls: [] }, { id: 'b', urls: [] }, { id: 'c', urls: [] }]
  const states = [
    { webcam_id: 'a', checked_at: new Date(NOW - 1000).toISOString() },
    { webcam_id: 'b', checked_at: new Date(NOW - WEBCAM_RECHECK_MS - 1000).toISOString() },
  ]
  assert.deepEqual(dueWebcams(targets, states, NOW.getTime()).map(t => t.id), ['c', 'b'])
  assert.equal(dueWebcams(targets, states, NOW.getTime(), 1).length, 1)
})

test('a reachable page resets failures; 404 is gone; 403 and network errors stay unreachable', async () => {
  const target = { id: 'x', urls: ['https://example.test/cam'] }
  const prior = { consecutive_failures: 2, succeeded_at: '2026-12-10T00:00:00.000Z' }
  const ok = await checkWebcam(target, prior, reply(200), NOW)
  assert.deepEqual([ok.status, ok.consecutive_failures, ok.succeeded_at], ['reachable', 0, NOW.toISOString()])
  const gone = await checkWebcam(target, prior, reply(404), NOW)
  assert.deepEqual([gone.status, gone.error_code, gone.consecutive_failures, gone.succeeded_at], ['gone', 'http_404', 3, prior.succeeded_at])
  assert.equal((await checkWebcam(target, null, reply(403), NOW)).status, 'unreachable')
  const offline = await checkWebcam(target, null, async () => { throw new TypeError('fetch failed') }, NOW)
  assert.deepEqual([offline.status, offline.error_code, offline.consecutive_failures], ['unreachable', 'network_failed', 1])
})

test('the worst of page and players decides the state', async () => {
  const target = { id: 'x', urls: ['https://example.test/page', 'https://example.test/player'] }
  const fetchImpl = async url => reply(url.endsWith('player') ? 410 : 200)()
  assert.equal((await checkWebcam(target, null, fetchImpl, NOW)).status, 'gone')
})

test('a single bad night is not flagged publicly; repeated failures or gone are', () => {
  const base = { checked_at: NOW.toISOString(), succeeded_at: null }
  assert.equal(publicWebcamState({ ...base, status: 'unreachable', consecutive_failures: 1 }).flagged, false)
  assert.equal(publicWebcamState({ ...base, status: 'unreachable', consecutive_failures: 3 }).flagged, true)
  assert.equal(publicWebcamState({ ...base, status: 'gone', consecutive_failures: 1 }).flagged, true)
})

test('the webcam check endpoint requires the cron secret', async () => {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(code) { this.code = code; return this }, json(body) { this.body = body; return this } }
  process.env.CRON_SECRET = 'secret'
  await handler({ method: 'GET', headers: {} }, res)
  assert.equal(res.code, 401)
})
