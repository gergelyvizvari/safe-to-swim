// Standalone API server for self-hosting (Hetzner/Coolify). It serves the same
// handlers as the Vercel functions in api/, so both deployments behave alike.
import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'
import process from 'node:process'
import weatherAlertsHandler from '../api/weather-alerts.js'
import contactHandler from '../api/contact.js'
import suggestPlaceHandler from '../api/suggest-place.js'
import balatonHandler from '../api/balaton.js'
import catalogueHandler from '../api/catalogue.js'
import observationsHandler from '../api/observations.js'
import sourceChecksHandler from '../api/source-checks.js'
import webcamChecksHandler from '../api/webcam-checks.js'
import webcamsHandler from '../api/webcams.js'

export const ROUTES = {
  '/api/weather-alerts': weatherAlertsHandler,
  '/api/contact': contactHandler,
  '/api/suggest-place': suggestPlaceHandler,
  '/api/balaton': balatonHandler,
  '/api/catalogue': catalogueHandler,
  '/api/observations': observationsHandler,
  '/api/source-checks': sourceChecksHandler,
  '/api/webcam-checks': webcamChecksHandler,
  '/api/webcams': webcamsHandler,
}

// The Vercel-style helpers the handlers use.
// JSON over 1 KB is gzipped: the map catalogue is ~5 MB raw, ~0.6 MB compressed.
function adapt(req, res) {
  res.status = code => { res.statusCode = code; return res }
  res.json = data => {
    if (!res.hasHeader('Content-Type')) res.setHeader('Content-Type', 'application/json')
    const body = Buffer.from(JSON.stringify(data))
    res.setHeader('Vary', 'Accept-Encoding')
    if (body.length > 1024 && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      res.setHeader('Content-Encoding', 'gzip')
      return res.end(gzipSync(body))
    }
    res.end(body)
  }
  return res
}

export function createApiServer() {
  return createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    if (pathname === '/health') {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      return res.end('{"ok":true}')
    }
    const handler = ROUTES[pathname]
    if (!handler) { res.statusCode = 404; res.setHeader('Content-Type', 'application/json'); return res.end('{"error":"Not found"}') }
    try {
      await handler(req, adapt(req, res))
    } catch {
      if (!res.headersSent) { res.statusCode = 500; res.setHeader('Content-Type', 'application/json') }
      if (!res.writableEnded) res.end('{"error":"Internal error"}')
    }
  })
}

// Replaces the Supabase pg_cron job: call a cron endpoint on a timer,
// through the same authorised path an external cron would use.
function startTimer(port, path, seconds) {
  const run = () => fetch(`http://127.0.0.1:${port}${path}`, { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(Math.min(seconds, 300) * 1000 - 5000) })
    .then(response => { if (!response.ok) console.warn(`${path}: HTTP ${response.status}`) })
    .catch(error => console.warn(`${path}: ${error.message}`))
  setInterval(run, seconds * 1000).unref()
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 8080)
  createApiServer().listen(port, () => {
    console.log(`Safe to Swim API listening on ${port}`)
    // New SQL from merged pull requests applies itself after a deploy; no manual psql step.
    if (process.env.DATABASE_URL) import('./sqlRunner.js').then(m => m.runPendingSql(process.env.DATABASE_URL))
      .then(r => { if (r.failed) console.error(`sql runner stopped at ${r.failed}`) })
      .catch(error => console.error(`sql runner: ${error.message}`))
    if (!process.env.CRON_SECRET) return
    const sourceSeconds = Number(process.env.SOURCE_CHECK_INTERVAL_SECONDS ?? 0)
    if (sourceSeconds > 0) startTimer(port, '/api/source-checks', sourceSeconds)
    // Each tick checks at most 10 cameras that are due (not seen for 20 hours).
    const webcamSeconds = Number(process.env.WEBCAM_CHECK_INTERVAL_SECONDS ?? 0)
    if (webcamSeconds > 0) startTimer(port, '/api/webcam-checks', webcamSeconds)
  })
}
