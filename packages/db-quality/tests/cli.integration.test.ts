import {
  execFileSync,
  spawnSync,
  type SpawnSyncReturns,
} from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { beforeAll, describe, expect, it } from 'vitest'

const bin = new URL('../bin/codeality-db.mjs', import.meta.url).pathname
const run = (args: string[], cwd: string): SpawnSyncReturns<string> =>
  spawnSync('node', [bin, ...args], { cwd, encoding: 'utf8' })

// Each case spawns the built CLI, and several build a TypeScript program,
// which takes 5-10 s on a loaded machine or a CI runner against vitest's 5 s
// default.
describe('codeality-db', { timeout: 60_000 }, () => {
  beforeAll(() => {
    execFileSync('pnpm', ['build'], {
      cwd: new URL('..', import.meta.url).pathname,
      stdio: 'ignore',
    })
  }, 60_000)
  it('prints the version and the usage', () => {
    expect(run(['--version'], tmpdir()).stdout).toMatch(
      /^codeality-db \d+\.\d+\.\d+\n$/,
    )
    const help = run(['--help'], tmpdir())
    expect(help.status).toBe(0)
    expect(help.stdout).toMatch(/init.*check.*audit.*gate.*baseline/s)
    expect(run([], tmpdir()).status).toBe(2)
  })
  it('runs init then check on a fresh project with a permissive policy', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'supabase/migrations'), { recursive: true })
    writeFileSync(
      join(root, 'supabase/migrations/1.sql'),
      'create table public.t (id bigint primary key);\nalter table public.t enable row level security;\ncreate policy "p" on public.t for select using (true);',
    )
    expect(run(['init', '--apply'], root).status).toBe(0)
    const check = run(['--project', root, 'check'], tmpdir())
    expect(check.status).toBe(1)
    expect(check.stdout).toMatch(/BDB001/)
  })
  it('writes the whole report to a pipe that is read late', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-pipe-'))
    mkdirSync(join(root, 'supabase/migrations'), { recursive: true })
    const tables = Array.from(
      { length: 700 },
      (_, index) =>
        `create table public.t${String(index)} (id bigint primary key);\nalter table public.t${String(index)} enable row level security;\ncreate policy "p" on public.t${String(index)} for select using (true);`,
    )
    writeFileSync(join(root, 'supabase/migrations/1.sql'), tables.join('\n'))
    expect(run(['init', '--apply'], root).status).toBe(0)
    const late = execFileSync(
      'sh',
      ['-c', 'node "$0" check | (sleep 1; cat)', bin],
      { cwd: root, encoding: 'utf8' },
    )
    expect(late.length).toBeGreaterThan(65_536)
    expect(late).toMatch(/\n700 findings\n$/)
  })
  it('runs without typescript until the PostgREST rules need it', () => {
    // A copy of the published files with no node_modules anywhere above it:
    // the bundle's own imports must all resolve, and typescript must not.
    const copy = mkdtempSync(join(tmpdir(), 'dbq-nots-'))
    for (const entry of ['bin', 'dist', 'package.json'])
      cpSync(new URL(`../${entry}`, import.meta.url), join(copy, entry), {
        recursive: true,
      })
    const bare = (args: string[], cwd: string): SpawnSyncReturns<string> =>
      spawnSync('node', [join(copy, 'bin/codeality-db.mjs'), ...args], {
        cwd,
        encoding: 'utf8',
      })
    expect(bare(['--help'], copy).status).toBe(0)
    const root = mkdtempSync(join(tmpdir(), 'dbq-nots-project-'))
    mkdirSync(join(root, 'src'))
    const config = join(root, 'codeality-db.json')
    writeFileSync(config, JSON.stringify({ schemaVersion: 2 }))
    expect(bare(['check'], root).status).toBe(0)
    writeFileSync(
      config,
      JSON.stringify({ schemaVersion: 2, postgrest: { roots: ['src'] } }),
    )
    const postgrest = bare(['check'], root)
    expect(postgrest.status).toBe(3)
    expect(postgrest.stderr).toMatch(/typescript.*PostgREST rules/)
  })
  it('checks a Kysely project: the code lint and the compiled migrations', () => {
    const fixture = new URL('fixtures/kysely', import.meta.url).pathname
    const check = run(['--project', fixture, 'check'], tmpdir())
    expect(check.status).toBe(1)
    expect(check.stdout).toMatch(/BDB320\/inline-references/)
    expect(check.stdout).toMatch(/BDB320\/migration-fails-on-sqlite/)
    expect(check.stdout).toMatch(/BDB100\/prefer-robust-stmts postgres:/)
    const root = mkdtempSync(join(tmpdir(), 'dbq-kysely-'))
    mkdirSync(join(root, 'src'))
    writeFileSync(
      join(root, 'src/repo.ts'),
      "declare const db: any\ndb.deleteFrom('membership').execute()\ndb.deleteFrom('membership').where('id', '=', 1).execute()\n",
    )
    writeFileSync(
      join(root, 'codeality-db.json'),
      JSON.stringify({ schemaVersion: 2, kysely: { roots: ['src'] } }),
    )
    const lint = run(['check'], root)
    expect(lint.status).toBe(1)
    expect(lint.stdout).toMatch(/src\/repo.ts:2: BDB310\/delete-without-where/)
    expect(lint.stdout).toMatch(/1 findings/)
  }, 60_000)
  it('fails with exit 3 when the project cannot resolve kysely', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-kysely-'))
    writeFileSync(join(root, 'm.ts'), 'export const migrations = {}\n')
    writeFileSync(
      join(root, 'codeality-db.json'),
      JSON.stringify({
        schemaVersion: 2,
        kysely: {
          roots: [],
          migrations: { module: 'm.ts', dialects: ['sqlite'] },
        },
      }),
    )
    // pnpm puts its store on NODE_PATH, where kysely would be found anyway.
    const { NODE_PATH: _, ...env } = process.env
    const missing = spawnSync('node', [bin, 'check'], {
      cwd: root,
      encoding: 'utf8',
      env,
    })
    expect(missing.status).toBe(3)
    expect(missing.stderr).toMatch(/kysely is not installed/)
  })
})
