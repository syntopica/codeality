import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runDrizzleLint } from '@/adapters/drizzle/runDrizzleLint.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

const installed = !spawnRunner('eslint', ['--version'], { cwd: process.cwd() })
  .missing

describe.skipIf(!installed)('runDrizzleLint with the real eslint', () => {
  it('flags delete and update without where, and accepts a guarded delete', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'src'))
    writeFileSync(
      join(root, 'src/repo.ts'),
      'declare const db: any\ndb.delete(1)\ndb.update(1).set({})\ndb.delete(1).where(true)\n',
    )
    // The package's own node_modules hold the peers; eslint resolves the
    // config's imports from the asset location, not from the temp root.
    const findings = runDrizzleLint(
      spawnRunner,
      root,
      { roots: ['src'], objectNames: ['db', 'tx'] },
      [],
    )
    expect(findings.map((f) => [f.code, f.line])).toEqual([
      ['BDB300/enforce-delete-with-where', 2],
      ['BDB300/enforce-update-with-where', 3],
    ])
    // A real ESLint process loading the typed config cold: about 3 s on a
    // laptop, past vitest's 5 s default on a shared CI runner.
  }, 60_000)
  it('reads JSX and CommonJS files', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'src'))
    for (const name of ['a.jsx', 'b.cjs', 'c.cts'])
      writeFileSync(join(root, 'src', name), 'db.delete(1)\n')
    const findings = runDrizzleLint(
      spawnRunner,
      root,
      { roots: ['src'], objectNames: ['db'] },
      [],
    )
    expect(findings.map((f) => basename(f.path)).sort()).toEqual([
      'a.jsx',
      'b.cjs',
      'c.cts',
    ])
  }, 60_000)
  it('judges the where on the chain of the call it belongs to', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'src'))
    const guarded = [
      'db.update(o).set({ a: c.a }).from(c).where(true)',
      'db.update(o).set({ a: 1 }).from(c).innerJoin(d, true).where(true).returning()',
      'db.delete(o).returning().where(true)',
      'db.delete(o).$dynamic().where(true).limit(1)',
      'db.delete(o).where(inArray(o.id, db.select().from(c)))',
      'db?.delete(o)?.where(true)',
      'db.delete(o)!.where(true)',
      'this.db.delete(o).where(true)',
      'sessions.delete(options.where)',
    ]
    const unguarded = [
      'if (options.where === undefined) db.delete(o)',
      'if (options.where === undefined) db.update(o).set({ a: 1 })',
      'db.delete(options.where)',
      'db.update(o).set({ a: 1 }).from(c)',
      'db.update(o).set({ a: 1 }).from(db.select().from(c).where(true).as("s"))',
      'ctx.db.delete(o).returning()',
      'q = q.where(true); this.db.delete(o)',
      'db.delete(o).$dynamic()',
      'run(db.delete(o)).where(true)',
    ]
    writeFileSync(
      join(root, 'src/repo.ts'),
      [...guarded, ...unguarded].join('\n'),
    )
    const findings = runDrizzleLint(
      spawnRunner,
      root,
      { roots: ['src'], objectNames: ['db'] },
      [],
    )
    expect(findings.map((f) => f.line)).toEqual(
      unguarded.map((_, index) => guarded.length + index + 1),
    )
    expect(
      findings.filter((f) => f.code === 'BDB300/enforce-update-with-where'),
    ).toHaveLength(3)
    expect(findings[5]?.message).toContain(
      'use `ctx.db.delete(...).where(...)`',
    )
  }, 60_000)
})
