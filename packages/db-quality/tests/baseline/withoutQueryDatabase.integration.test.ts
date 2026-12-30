import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { baselineCommand } from '@/commands/baselineCommand.js'
import { gateCommand } from '@/commands/gateCommand.js'
import { spawnRunner } from '@/tools/spawnRunner.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const installed = !spawnRunner('sqlite3', ['--version'], { cwd: process.cwd() })
  .missing

const createDatabase = (root: string): void => {
  execFileSync('sqlite3', [
    join(root, 'dev.db'),
    'create table jobs (id integer primary key, a int); insert into jobs (a) values (1), (2);',
  ])
}

const STALE_CHECK = ['check', '--check-stale']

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
  createDatabase(root)
  return commandIoFor(root, spawnRunner)
}

// Each test spawns sqlite3 many times over, which passes the 5 s default on a
// busy machine.
const options = { timeout: 60_000 }

describe.skipIf(!installed)(
  'a baseline without the query database',
  options,
  () => {
    it('keeps the query-plan entries in update and does not call them stale', () => {
      const io = project()
      expect(baselineCommand(['create'], io)).toBe(0)
      expect(io.out.join('')).toMatch(/recorded 1 findings in/)
      rmSync(join(io.root, 'dev.db'))
      expect(baselineCommand(STALE_CHECK, io)).toBe(0)
      expect(io.out.join('')).toMatch(/0 new, 0 known, 0 resolved/)
      expect(baselineCommand(['update'], io)).toBe(0)
      expect(io.out.join('')).toMatch(/recorded 0 findings and kept 1/)
      expect(baselineCommand(STALE_CHECK, io)).toBe(0)
    })
    it('judges the guard rule the same way with and without the database', () => {
      const io = project()
      // The index serves the first statement and not the second.
      writeFileSync(
        join(io.root, 'sql/list.sql'),
        'select id from jobs where id = ?2 and (?1 is null or a = ?1);\nselect id from jobs where ?1 is null or a = ?1;',
      )
      baselineCommand(['create'], io)
      expect(baselineCommand(STALE_CHECK, io)).toBe(0)
      expect(gateCommand([], io)).toBe(0)
      rmSync(join(io.root, 'dev.db'))
      expect(gateCommand([], io)).toBe(0)
      expect(baselineCommand(STALE_CHECK, io)).toBe(0)
      expect(io.err.join('')).toMatch(/BDB404 and BDB406/)
      expect(baselineCommand(['update'], io)).toBe(0)
      expect(io.out.join('')).toMatch(/recorded 0 findings and kept 2/)
      createDatabase(io.root)
      expect(baselineCommand(STALE_CHECK, io)).toBe(0)
    })
    it('does not keep the entries of a rule that is switched off', () => {
      const io = project()
      baselineCommand(['create'], io)
      rmSync(join(io.root, 'dev.db'))
      writeFileSync(
        join(io.root, 'codeality-db.json'),
        JSON.stringify({
          schemaVersion: 2,
          sqlite: {
            files: [],
            queries: { paths: ['sql'], database: 'dev.db', minRows: 1 },
          },
          disable: [{ code: 'BDB406', reason: 'scans are intended here' }],
        }),
      )
      expect(baselineCommand(STALE_CHECK, io)).toBe(1)
    })
    it('still calls an entry stale once its query file is gone', () => {
      const io = project()
      baselineCommand(['create'], io)
      rmSync(join(io.root, 'dev.db'))
      rmSync(join(io.root, 'sql/list.sql'))
      expect(baselineCommand(STALE_CHECK, io)).toBe(1)
    })
  },
)
