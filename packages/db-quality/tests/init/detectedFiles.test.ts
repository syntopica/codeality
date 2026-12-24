import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'
import { detectStacks } from '@/config/detectStacks.js'
import { planConfigFile } from '@/init/planConfigFile.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

describe('what init proposes', () => {
  it('leaves out a folder of plain SQL, so the check after init runs', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    writeFileSync(join(root, 'drizzle.config.ts'), '')
    writeFileSync(join(root, 'package.json'), '{"dependencies":{"kysely":"*"}}')
    mkdirSync(join(root, 'src'))
    writeFileSync(
      join(root, 'src/a.ts'),
      'export const wipe = () => db.delete(users)\n',
    )
    mkdirSync(join(root, 'db'))
    writeFileSync(join(root, 'db/1.sql'), 'select 1;')
    const stacks = detectStacks(root)
    expect(stacks.drizzle?.roots).toEqual(['src'])
    expect(stacks.kysely?.roots).toEqual(['src'])
    const output: string[] = []
    const run = (...argv: string[]): number =>
      runCli(['--project', root, ...argv], {
        root,
        runner: spawnRunner,
        stdout: (text) => output.push(text),
        stderr: (text) => output.push(text),
      })
    expect(run('init', '--apply')).toBe(0)
    expect(run('check')).toBe(1)
    expect(output.at(-1)).toMatch(/^src\/a\.ts/m)
  }, 60_000)
  it('configures a tracked SQLite file and names the ignored one it left out', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    const git = (...args: string[]): void => {
      execFileSync('git', args, { cwd: root })
    }
    git('init', '-q')
    writeFileSync(join(root, '.gitignore'), '*.db\n')
    writeFileSync(join(root, 'dev.db'), '')
    writeFileSync(join(root, 'seed.db'), '')
    git('add', '-f', 'seed.db')
    expect(detectStacks(root).sqlite).toEqual({ files: ['seed.db'] })
    expect(planConfigFile(root, false).detail).toContain(
      'leaves out what git ignores: dev.db',
    )
  })
})
