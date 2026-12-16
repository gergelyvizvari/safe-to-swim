import { serviceToken } from './serviceToken.js'

// The server talks to the catalogue database through a PostgREST endpoint.
// Self-hosted (Hetzner/Coolify): DATABASE_REST_URL is the PostgREST base URL and
// DATABASE_SERVICE_TOKEN a JWT for its service_role, or PGRST_JWT_SECRET to sign one here. Supabase: SUPABASE_URL and
// SUPABASE_SECRET_KEY, served under /rest/v1.
function connection() {
  const { DATABASE_REST_URL: restUrl, PGRST_JWT_SECRET: jwtSecret, SUPABASE_URL: supabaseUrl, SUPABASE_SECRET_KEY: supabaseKey } = process.env
  const token = process.env.DATABASE_SERVICE_TOKEN || (restUrl && jwtSecret ? serviceToken(jwtSecret) : '')
  if (Boolean(restUrl) !== Boolean(token)) throw new Error('Incomplete database configuration')
  if (restUrl) return { base: restUrl.replace(/\/$/, ''), key: token }
  if (Boolean(supabaseUrl) !== Boolean(supabaseKey)) throw new Error('Incomplete Supabase configuration')
  if (supabaseUrl) return { base: `${supabaseUrl.replace(/\/$/, '')}/rest/v1`, key: supabaseKey }
  return null
}

export function hasDatabase() {
  return Boolean(connection())
}

// Server only. Never expose this key through a VITE_ environment variable.
export async function database(path, { method = 'GET', body, prefer } = {}) {
  const target = connection()
  if (!target) throw new Error('Database is not configured')
  const { base, key } = target
  const response = await fetch(`${base}/${path}`, {
    method,
    headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
      'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`Database request failed (${response.status})`)
  return response.status === 204 ? null : response.json()
}

export const rpc = (name, body) => database(`rpc/${name}`, { method: 'POST', body })
