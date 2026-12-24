import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { baselineCommand } from '@/commands/baselineCommand.js'
import { spawnRunner } from '@/tools/spawnRunner.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const installed = !spawnRunner('sqlite3', ['--version'], { cwd: process.cwd() })
  .missing

const project = (): ReturnType<typeof commandIoFor> => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  mkdirSync(join(root, 'sql'))
  writeFileSync(join(root, 'sql/list.sql'), 'select * from jobs j where a = 1;')
  writeFileSync(
    join(root, 'codeality-db.json'),
    JSON.stringify({
      schemaVersion: 1,
      sqlite: {
        files: [],
        queries: { paths: ['sql'], database: 'dev.db', minRows: 1 },
      },
    }),
  )
  execFileSync('sqlite3', [
    join(root, 'dev.db'),
    'create table jobs (id integer primary key, a int); insert into jobs (a) values (1), (2);',
  ])
  return commandIoFor(root, spawnRunner)
}

describe.skipIf(!installed)('a baseline without the query database', () => {
  it('keeps the query-plan entries in update and does not call them stale', () => {
    const io = project()
    expect(baselineCommand(['create'], io)).toBe(0)
    expect(io.out.join('')).toMatch(/recorded 1 findings in/)
    rmSync(join(io.root, 'dev.db'))
    expect(baselineCommand(['check', '--check-stale'], io)).toBe(0)
    expect(io.out.join('')).toMatch(/0 new, 0 known, 0 resolved/)
    expect(baselineCommand(['update'], io)).toBe(0)
    expect(io.out.join('')).toMatch(/recorded 0 findings and kept 1/)
    expect(baselineCommand(['check', '--check-stale'], io)).toBe(0)
  })
  it('still calls an entry stale once its query file is gone', () => {
    const io = project()
    baselineCommand(['create'], io)
    rmSync(join(io.root, 'dev.db'))
    rmSync(join(io.root, 'sql/list.sql'))
    expect(baselineCommand(['check', '--check-stale'], io)).toBe(1)
  })
})
