import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { baselineCommand } from '@/commands/baselineCommand.js'
import { spawnRunner } from '@/tools/spawnRunner.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const prettierBin = join(
  dirname(createRequire(import.meta.url).resolve('prettier/package.json')),
  'bin/prettier.cjs',
)

describe('the baseline with the project Prettier', () => {
  it('is written as prettier --check accepts it, and still reads back', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'node_modules/.bin'), { recursive: true })
    symlinkSync(prettierBin, join(root, 'node_modules/.bin/prettier'))
    mkdirSync(join(root, 'sql'))
    writeFileSync(
      join(root, 'sql/q.sql'),
      'select id from jobs where ?1 is null or a = ?1;',
    )
    writeFileSync(
      join(root, 'codeality-db.json'),
      JSON.stringify({
        schemaVersion: 2,
        sqlite: { files: [], queries: { paths: ['sql'] } },
      }),
    )
    const io = commandIoFor(root, spawnRunner)
    expect(baselineCommand(['create'], io)).toBe(0)
    expect(io.out.join('')).toMatch(/recorded 1 findings/)
    expect(() =>
      execFileSync(
        process.execPath,
        [prettierBin, '--check', BASELINE_FILENAME],
        { cwd: root, stdio: 'pipe' },
      ),
    ).not.toThrow()
    expect(baselineCommand(['check', '--check-stale'], io)).toBe(0)
  })
})
