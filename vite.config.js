import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// The API handlers are loaded only by the dev/preview server, so a production build (Vercel,
// which no longer receives api/ and server/) never imports them. Production serves /api from
// the Hetzner stack through the rewrite in vercel.json.
const API_ROUTES = {
  '/api/weather-alerts': './api/weather-alerts.js',
  '/api/contact': './api/contact.js',
  '/api/suggest-place': './api/suggest-place.js',
  '/api/balaton': './api/balaton.js',
  '/api/catalogue': './api/catalogue.js',
  '/api/observations': './api/observations.js',
  '/api/source-checks': './api/source-checks.js',
  '/api/webcam-checks': './api/webcam-checks.js',
  '/api/webcams': './api/webcams.js',
}

function localApi() {
  const configure = (server) => {
    for (const [route, file] of Object.entries(API_ROUTES)) server.middlewares.use(route, async (req, res) => {
      const { default: handler } = await import(/* @vite-ignore */ new URL(file, import.meta.url).href)
      res.status = (code) => { res.statusCode = code; return res }
      res.json = (data) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      }
      return handler(req, res)
    })
  }
  return { name: 'local-api', configureServer: configure, configurePreviewServer: configure }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'CRON_SECRET', 'RESEND_API_KEY', 'RESEND_FROM_EMAIL']) if (env[key]) process.env[key] = env[key]
  return { plugins: [react(), localApi()] }
})
