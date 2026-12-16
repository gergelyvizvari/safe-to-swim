import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { loadEnv } from 'vite'
import { database } from '../server/supabase.js'
import { LEGACY_LOCATION_ALIASES } from '../shared/locationAliases.js'
import { FEATURED_LOCATIONS } from '../shared/coastalLocations.js'

// Merges the twelve hand-written UK beaches into their official records in the
// database: the official row becomes featured and gets the curated extras and the
// old name as a search alias; the hand-written row is deactivated (never deleted),
// so a rollback only has to flip the flags back. Read-only unless --apply is given.
export function mergePlan(legacyRows, officialRows) {
  const legacy = new Map(legacyRows.map(row => [row.id, row]))
  const official = new Map(officialRows.map(row => [row.id, row]))
  return Object.entries(LEGACY_LOCATION_ALIASES).map(([legacyId, officialId]) => {
    const from = legacy.get(legacyId)
    const to = official.get(officialId)
    assert.ok(to?.active, `Official record missing or inactive: ${officialId}`)
    const curated = FEATURED_LOCATIONS.find(location => location.id === officialId)
    const extras = Object.fromEntries(['hasDetailedMap', 'rnliUrl'].filter(key => curated[key] !== undefined).map(key => [key, curated[key]]))
    const record = to.metadata?.nameRecord && to.metadata.nameRecord !== null ? to.metadata.nameRecord : { nativeLanguage: 'en', names: {}, aliases: [] }
    const aliases = [...new Set([...(record.aliases ?? []), ...(curated.nameRecord?.aliases ?? [])])]
    return {
      legacyId, officialId, legacyActive: Boolean(from?.active),
      official: { featured: true, metadata: { ...to.metadata, ...extras, nameRecord: { ...record, aliases } } },
      legacy: from ? { active: false, featured: false, metadata: { ...from.metadata, mergedInto: officialId } } : null,
    }
  })
}

async function run() {
  const env = loadEnv('development', process.cwd(), '')
  for (const key of ['DATABASE_REST_URL', 'DATABASE_SERVICE_TOKEN', 'PGRST_JWT_SECRET', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY']) if (!process.env[key] && env[key]) process.env[key] = env[key]
  const list = ids => `in.(${ids.join(',')})`
  const legacyRows = await database(`locations?id=${list(Object.keys(LEGACY_LOCATION_ALIASES))}`)
  const officialRows = await database(`locations?id=${list(Object.values(LEGACY_LOCATION_ALIASES))}`)
  const plan = mergePlan(legacyRows, officialRows)
  console.log(JSON.stringify(plan.map(({ legacyId, officialId, legacyActive }) => ({ legacyId, officialId, legacyActive }))))
  if (!process.argv.includes('--apply')) return console.log('Dry run. Re-run with --apply to write.')

  const backup = `/tmp/safe-to-swim-legacy-merge-${Date.now()}.json`
  await writeFile(backup, JSON.stringify({ legacyRows, officialRows }, null, 2), { mode: 0o600, flag: 'wx' })
  console.log(`Backup: ${backup}`)
  const now = new Date().toISOString()
  for (const step of plan) {
    // Official first: the beach is never missing from the featured list mid-run.
    await database(`locations?id=eq.${step.officialId}`, { method: 'PATCH', prefer: 'return=minimal', body: { ...step.official, updated_at: now } })
    if (step.legacy) await database(`locations?id=eq.${step.legacyId}`, { method: 'PATCH', prefer: 'return=minimal', body: { ...step.legacy, updated_at: now } })
    console.log(`Merged ${step.legacyId} -> ${step.officialId}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run()
