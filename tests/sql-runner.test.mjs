import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applyPendingSql, listSqlFiles } from '../server/sqlRunner.js'
import { SQL_BASELINE } from '../server/sqlBaseline.js'

function fakeClient({ applied = [], failOn = null } = {}) {
  const ran = []
  const table = new Set(applied)
  return { ran, table, async query(sql, params) {
    if (sql.startsWith('select file')) return { rows: [...table].map(file => ({ file })) }
    if (sql.startsWith('insert into public.applied_sql')) { table.add(params[0]); return { rows: [] } }
    if (/^(select pg_|create table|revoke|rollback|notify)/.test(sql)) return { rows: [] }
    if (failOn && sql.includes(failOn)) throw new Error('boom')
    ran.push(sql); return { rows: [] }
  } }
}

async function root(files) {
  const dir = await mkdtemp(join(tmpdir(), 'sql-'))
  for (const [name, body] of Object.entries(files)) {
    await mkdir(join(dir, name.split('/')[0]), { recursive: true })
    await writeFile(join(dir, name), body)
  }
  return pathToFileURL(dir + '/')
}

const quiet = { log() {}, error() {} }

test('first run records the baseline without re-running it, then applies only new files in order', async () => {
  const r = await root({ 'migrations/001.sql': 'old migration', 'imports/a.sql': 'old import', 'imports/b.sql': 'new import' })
  const client = fakeClient()
  const result = await applyPendingSql(client, { root: r, baseline: ['migrations/001.sql', 'imports/a.sql'], log: quiet })
  assert.deepEqual(result, { applied: ['imports/b.sql'], failed: null })
  assert.deepEqual(client.ran, ['new import'])
  const again = await applyPendingSql(client, { root: r, baseline: [], log: quiet })
  assert.deepEqual(again.applied, [])
})

test('a failing file stops the run and is not recorded', async () => {
  const r = await root({ 'imports/a.sql': 'bad', 'imports/b.sql': 'later' })
  const client = fakeClient({ applied: ['x'], failOn: 'bad' })
  const result = await applyPendingSql(client, { root: r, baseline: [], log: quiet })
  assert.deepEqual(result, { applied: [], failed: 'imports/a.sql' })
  assert.ok(!client.table.has('imports/a.sql'))
  assert.deepEqual(client.ran, [])
})

test('every baseline entry is a SQL file in the repository', async () => {
  // New SQL files must stay out of the baseline so that the runner applies them on deploy.
  const files = await listSqlFiles()
  assert.ok(SQL_BASELINE.length >= 50)
  assert.deepEqual(SQL_BASELINE.filter(f => !files.includes(f)), [])
})
