import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { SQL_BASELINE } from './sqlBaseline.js'

// Applies new files from supabase/migrations and supabase/imports once, in order, when the API
// starts after a deploy. Each file is idempotent and carries its own transaction; a file that fails
// is not recorded, logged, and stops the run so later files never apply on top of a missing one.
const ROOT = new URL('../supabase/', import.meta.url)
const LOCK = 7310452

export async function listSqlFiles(root = ROOT) {
  const out = []
  for (const dir of ['migrations', 'imports']) {
    const names = await readdir(new URL(`${dir}/`, root)).catch(() => [])
    for (const name of names.filter(n => n.endsWith('.sql')).sort()) out.push(`${dir}/${name}`)
  }
  return out
}

export async function applyPendingSql(client, { root = ROOT, baseline = SQL_BASELINE, log = console } = {}) {
  await client.query('select pg_advisory_lock($1)', [LOCK])
  try {
    await client.query(`create table if not exists public.applied_sql (
      file text primary key, sha256 text not null, applied_at timestamptz not null default now(), baseline boolean not null default false)`)
    await client.query('revoke all on public.applied_sql from anon, authenticated')
    const files = await listSqlFiles(root)
    const { rows } = await client.query('select file from public.applied_sql')
    const done = new Set(rows.map(r => r.file))
    if (!done.size) {
      for (const file of files.filter(f => baseline.includes(f))) {
        const sha = createHash('sha256').update(await readFile(new URL(file, root))).digest('hex')
        await client.query('insert into public.applied_sql(file, sha256, baseline) values ($1,$2,true) on conflict do nothing', [file, sha])
        done.add(file)
      }
    }
    const applied = []
    for (const file of files.filter(f => !done.has(f))) {
      const sql = await readFile(new URL(file, root), 'utf8')
      try {
        await client.query(sql)
      } catch (error) {
        await client.query('rollback').catch(() => {})
        log.error(`sql runner: ${file} failed: ${error.message}`)
        return { applied, failed: file }
      }
      await client.query('insert into public.applied_sql(file, sha256) values ($1,$2)', [file, createHash('sha256').update(sql).digest('hex')])
      applied.push(file)
      log.log(`sql runner: applied ${file}`)
    }
    // PostgREST caches the schema; a new table or column is invisible to the API until it reloads.
    if (applied.length) await client.query(`notify pgrst, 'reload schema'`)
    return { applied, failed: null }
  } finally {
    await client.query('select pg_advisory_unlock($1)', [LOCK]).catch(() => {})
  }
}

export async function runPendingSql(databaseUrl) {
  const { default: pg } = await import('pg')
  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  try { return await applyPendingSql(client) } finally { await client.end() }
}
