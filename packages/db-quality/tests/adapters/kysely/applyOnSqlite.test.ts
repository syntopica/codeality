import { describe, expect, it } from 'vitest'

import { compilationHash } from '@/adapters/kysely/compilationHash.js'
import { compileKyselyMigrations } from '@/adapters/kysely/compileKyselyMigrations.js'
import { kyselySqliteFindings } from '@/adapters/kysely/kyselySqliteFindings.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'
import { spawnRunner } from '@/tools/spawnRunner.js'
import { kyselyTempProject } from '@tests/adapters/kysely/kyselyTempProject.js'
import { locatedFixture } from '@tests/adapters/kysely/locatedFixture.js'

const available = !spawnRunner('sqlite3', ['--version'], { cwd: process.cwd() })
  .missing

/** The findings of migrations given as the bodies of their up(), with `rows` in scope. */
const messagesOf = async (...bodies: string[]): Promise<string[]> => {
  const root = kyselyTempProject({
    'm.ts': `import { sql, type Kysely } from 'kysely'
const rows = (count: number) => Array.from({ length: count }, (_, id) => ({ id, n: 'postal code entry number ' + id }))
export const migrations = {
${bodies.map((body, index) => `m${String(index)}: { up: async (db: Kysely<any>) => { ${body} } },`).join('\n')}
}
`,
  })
  const compiled = await compileKyselyMigrations({
    root,
    module: 'm.ts',
    export: 'migrations',
    dialects: ['sqlite'],
  })
  return kyselySqliteFindings(
    spawnRunner,
    compiled.map((migration) => ({ ...migration, line: 1 })),
    'm.ts',
    [],
  ).map((finding) => `${finding.subject}: ${finding.message}`)
}
const TABLE =
  'await sql`create table s (id integer primary key, n text) strict`.execute(db)'
const LARGE = "await db.insertInto('s').values(rows(4000)).execute()"

describe.skipIf(!available)('the SQLite application of a migration', () => {
  it('reports a boolean and a Date, which better-sqlite3 cannot bind', async () => {
    const table =
      'await sql`create table t (id integer primary key, v text)`.execute(db)'
    const insert = (value: string) =>
      `await db.insertInto('t').values({ id: 1, v: ${value} }).execute()`
    expect(
      await messagesOf(
        table,
        insert('true'),
        insert('new Date(0)'),
        insert('null'),
        "await db.schema.alterTable('t').addColumn('ok', 'boolean', (c) => c.defaultTo(true)).execute()",
      ),
    ).toEqual([
      'm1: migration fails on SQLite: better-sqlite3 cannot bind a boolean (parameter 2) in: insert into "t" ("id", "v") values (?, ?)',
      'm2: migration fails on SQLite: better-sqlite3 cannot bind a Date (parameter 2) in: insert into "t" ("id", "v") values (?, ?)',
    ])
  })
  it('names what SQLite refuses before the parameter, and rolls the migration back', async () => {
    const table =
      'await sql`create table t (id integer primary key)`.execute(db)'
    const boolean = 'await sql`insert into t values (${true})`.execute(db)'
    const [refused, ...others] = await messagesOf(
      `await sql\`create type x\`.execute(db); ${boolean}`,
      `${table}; ${boolean}`,
      table,
    )
    expect(refused).toContain('near "type": syntax error')
    expect(others).toEqual([
      'm1: migration fails on SQLite: better-sqlite3 cannot bind a boolean (parameter 1) in: insert into t values (?)',
    ])
  })
  it('gives SQLite bytes and bigint as such, and a string that looks like bytes as text', async () => {
    expect(
      await messagesOf(
        `await sql\`create table b (id integer primary key, b blob not null, big any, t text) strict\`.execute(db)
        await db.insertInto('b').values({ id: 1, b: Buffer.from('ab'), big: 10n, t: "x'6162'" }).execute()
        await db.insertInto('b').values({ id: 2, b: new Float32Array([1]), big: 10n, t: '' }).execute()
        await sql\`create table c (ok integer primary key check (ok = 2)) strict\`.execute(db)
        await sql\`insert into c select count(*) from b where typeof(b) = 'blob' and typeof(big) = 'integer' and typeof(t) = 'text'\`.execute(db)`,
      ),
    ).toEqual([])
  })
  it('keeps the recorded hash of a statement with such parameters', () => {
    const statement = { sql: 'select ?', parameters: ['10'] }
    expect(
      compilationHash({
        up: [{ ...statement, bindings: { 0: { literal: '10' } } }],
        down: [],
      }),
    ).toBe(compilationHash({ up: [statement], down: [] }))
  })
  it('applies a statement that starts with a comment, and runs no shell command', async () => {
    const [shell, ...others] = await messagesOf(
      "await sql.raw('-- Create the table\\ncreate table a (id integer primary key) -- done').execute(db)",
      "await sql.raw('insert into a values (1)').execute(db)",
      "await sql.raw('.tables').execute(db)",
    )
    expect(shell).toContain('near ".": syntax error')
    expect(others).toEqual([])
  })
  it('applies a seed too large for the command line', async () => {
    expect(
      await messagesOf(
        `${TABLE}; ${LARGE}`,
        `await sql.raw(\`-- it's a comment
/* one; */ create table u (id integer primary key, n text);
.tables
\`.replace('.tables', '-- .tables')).execute(db)
        await sql\`create trigger tr after insert on u begin
  update u set n = 'a;b' where id = 1;
  delete from u where id = 9;
end\`.execute(db)
        await sql\`insert into u values (1, \${'line\\n.quit\\ngo\\n/\\n-- text; it\\'s'})\`.execute(db)
        for (let i = 1; i < 61; i += 1) await db.insertInto('s').values(rows(100).map((r) => ({ ...r, id: 10000 * i + r.id }))).execute()`,
        `await sql\`create table c (ok integer primary key check (ok = 10000)) strict\`.execute(db)
        await sql\`insert into c select count(*) from s\`.execute(db)
        await sql\`insert into c select 10000 from u where n <> 'a;b'\`.execute(db)`,
      ),
    ).toEqual([])
  })
  it('names the statement a large migration fails on, and rolls it back', async () => {
    const [refused, ...others] = await messagesOf(
      TABLE,
      `${LARGE}; await sql.raw("insert into s\\nvalues (1, 'again')").execute(db)`,
      `${LARGE}; await sql.raw('.shell touch x').execute(db)`,
      LARGE,
    )
    expect(refused).toBe(
      "m1: migration fails on SQLite: UNIQUE constraint failed: s.id (19) in: insert into s\nvalues (1, 'again')",
    )
    expect(others).toEqual([
      'm2: migration fails on SQLite: near ".": syntax error in: .shell touch x',
    ])
  })
  it('is a tool error when sqlite3 never ran', () => {
    const stopped: CommandRunner = () => ({
      status: -1,
      stdout: '',
      stderr: '',
      missing: false,
    })
    const migration = locatedFixture('a', { sqlite: ['select 1'] })
    expect(() =>
      kyselySqliteFindings(stopped, [migration], 'm.ts', []),
    ).toThrow(/sqlite3 was not started/)
  })
})
