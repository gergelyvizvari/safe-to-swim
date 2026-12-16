// Copies the catalogue database from Supabase to a self-hosted PostgREST endpoint.
// Source: SUPABASE_URL + SUPABASE_SECRET_KEY. Target: TARGET_REST_URL + TARGET_SERVICE_TOKEN
// (or TARGET_JWT_SECRET, the PostgREST JWT secret, to sign the token here).
// Existing target rows are kept (insert-or-ignore), so a rerun only adds what is missing.
// Usage: node --env-file=.env.supabase.local scripts/copy-database.mjs   (with TARGET_* set)
import process from 'node:process'
import { serviceToken } from '../server/serviceToken.js'

const PAGE = 1000
// Parents before children, so foreign keys hold. "position" is generated in the target.
const TABLES = [
  { name: 'water_types', key: 'id' },
  { name: 'water_bodies', key: 'id' },
  { name: 'locations', key: 'id', omit: ['position'] },
  { name: 'data_sources', key: 'id' },
  { name: 'source_targets', key: 'id' },
  { name: 'location_sources', key: 'location_id,target_id,data_type' },
  { name: 'annual_classifications', key: 'location_id,source_id,year' },
  { name: 'source_state', key: 'source_id' },
]

const endpoint = (base, key) => async (path, { method = 'GET', body, prefer } = {}) => {
  const response = await fetch(`${base.replace(/\/$/, '')}/${path}`, {
    method,
    headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) throw new Error(`${method} ${path.split('?')[0]}: HTTP ${response.status} ${(await response.text()).slice(0, 300)}`)
  return response.status === 204 || response.status === 201 && !prefer?.includes('return=representation') ? null : response.json()
}

// Inside the API container the target defaults to the stack's own PostgREST and JWT secret,
// so only the Supabase settings have to be added: node scripts/copy-database.mjs
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
const TARGET_REST_URL = process.env.TARGET_REST_URL || process.env.DATABASE_REST_URL
const TARGET_JWT_SECRET = process.env.TARGET_JWT_SECRET || process.env.PGRST_JWT_SECRET
const TARGET_SERVICE_TOKEN = process.env.TARGET_SERVICE_TOKEN || (TARGET_JWT_SECRET ? serviceToken(TARGET_JWT_SECRET) : '')
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !TARGET_REST_URL || !TARGET_SERVICE_TOKEN) throw new Error('Set SUPABASE_URL, SUPABASE_SECRET_KEY, TARGET_REST_URL and TARGET_SERVICE_TOKEN or TARGET_JWT_SECRET')
const source = endpoint(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1`, SUPABASE_SECRET_KEY)
const target = endpoint(TARGET_REST_URL, TARGET_SERVICE_TOKEN)

for (const table of TABLES) {
  let copied = 0
  for (let offset = 0; ; offset += PAGE) {
    const rows = await source(`${table.name}?select=*&order=${table.key}&limit=${PAGE}&offset=${offset}`)
    if (rows.length) {
      const body = table.omit ? rows.map(row => Object.fromEntries(Object.entries(row).filter(([column]) => !table.omit.includes(column)))) : rows
      await target(`${table.name}?on_conflict=${table.key}`, { method: 'POST', body, prefer: 'resolution=ignore-duplicates,return=minimal' })
      copied += rows.length
    }
    if (rows.length < PAGE) break
  }
  const [sourceCount, targetCount] = await Promise.all([source, target].map(async api => (await api(`${table.name}?select=count`))[0].count))
  console.log(`${table.name}: read ${copied}, source ${sourceCount}, target ${targetCount}${sourceCount === targetCount ? '' : '  <-- MISMATCH'}`)
}
