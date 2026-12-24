import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { KYSELY_SQUAWK_EXCLUDES } from '@/adapters/squawk/KYSELY_SQUAWK_EXCLUDES.js'
import { runSquawk } from '@/adapters/squawk/runSquawk.js'
import { runSquawkWith } from '@/adapters/squawk/runSquawkWith.js'
import { readMigrationSet } from '@/sql/readMigrationSet.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

const installed = !spawnRunner('squawk', ['--version'], { cwd: process.cwd() })
  .missing

describe.skipIf(!installed)('runSquawk with the real binary', () => {
  it('reports prefer-bigint-over-int on an int primary key', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'm'))
    writeFileSync(join(root, 'm/1.sql'), 'create table t (id int primary key);')
    const findings = runSquawk(
      spawnRunner,
      root,
      readMigrationSet(root, 'm'),
      [],
    )
    expect(findings.map((f) => f.code)).toContain(
      'BDB100/prefer-bigint-over-int',
    )
  })
  it('names the line and the statement of each violation', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'm'))
    writeFileSync(
      join(root, 'm/1.sql'),
      [
        'select 1;',
        '',
        'alter table t add column c int not null;',
        'alter table u add column d int not null;',
      ].join('\n'),
    )
    const findings = runSquawk(
      spawnRunner,
      root,
      readMigrationSet(root, 'm'),
      [],
    ).filter((f) => f.code === 'BDB100/adding-required-field')
    expect(findings.map((f) => f.line)).toEqual([3, 4])
    expect(new Set(findings.map((f) => f.fingerprint)).size).toBe(2)
  })
  const project = (files: Record<string, string | Buffer>): string => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'm'))
    for (const [path, content] of Object.entries(files))
      writeFileSync(join(root, path), content)
    return root
  }
  const rulesOf = (sql: string, excludes?: string[]): string[] => {
    const root = project({ 'm/1.sql': sql })
    const set = readMigrationSet(root, 'm')
    const findings = excludes
      ? runSquawkWith(spawnRunner, root, set, { excludes, disabled: [] })
      : runSquawk(spawnRunner, root, set, [])
    return findings.map((finding) => finding.subject).sort()
  }
  it('fails with the message of squawk on a file or a configuration it cannot read', () => {
    const hazard = { 'm/1.sql': 'drop table public.old;' }
    const run = (extra: Record<string, string | Buffer>) => () => {
      const root = project({ ...hazard, ...extra })
      return runSquawk(spawnRunner, root, readMigrationSet(root, 'm'), [])
    }
    expect(run({})()).toHaveLength(1)
    expect(
      run({ 'm/2.sql': Buffer.from('-- caf\u00e9\nselect 1;', 'latin1') }),
    ).toThrow(/squawk exited 1 without a report: .*UTF-8/)
    expect(
      run({ '.squawk.toml': 'excluded_rules = ["no-such-rule"]' }),
    ).toThrow(/invalid rule name no-such-rule/)
  })
  it('judges a migration as one transaction', () => {
    expect(
      rulesOf(
        `create table public.n (id bigint primary key, p bigint);
         alter table public.n add constraint fk foreign key (p) references public.n (id);
         alter table public.n add constraint u unique (p);`,
      ),
    ).toEqual([])
    expect(
      rulesOf('alter table public.o add constraint u unique (p);'),
    ).toEqual(['disallowed-unique-constraint'])
    expect(
      rulesOf('select 1; create index concurrently z on public.n (p);'),
    ).toEqual(['ban-concurrent-index-creation-in-transaction'])
  })
  it('keeps prefer-robust-stmts for a profile that does not exclude it', () => {
    expect(
      rulesOf(
        'alter table public.o add column b bigint; drop table public.p;',
        [...KYSELY_SQUAWK_EXCLUDES],
      ),
    ).toEqual(['ban-drop-table', 'prefer-robust-stmts', 'prefer-robust-stmts'])
  })
})
