import { chmodSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { execPath } from 'node:process'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { CLI_BIN } from '@tests/CLI_BIN.js'
import { stagedRepository } from '@tests/stagedRepository.js'

// Stands in for the project's vitest: records what it was asked to run.
const recordingVitest = `import { appendFileSync } from 'node:fs'
appendFileSync('vitest-runs.log', process.argv[2] + '\\n')
`

const NOTES = 'web/notes.md'

let repository: ReturnType<typeof stagedRepository>

const inProject = (path: string): string => join(repository.root, 'web', path)

const vitestRuns = (): string[] =>
  existsSync(inProject('vitest-runs.log'))
    ? readFileSync(inProject('vitest-runs.log'), 'utf8').trim().split('\n')
    : []

const hookOutput = (): string =>
  readFileSync(join(repository.root, 'hook.log'), 'utf8')

beforeEach(() => {
  repository = stagedRepository({
    '.gitignore': 'node_modules\n*.log\n',
    'web/src/kept.ts': 'export {}\n',
    'web/src/gone.ts': 'export {}\n',
    [NOTES]: 'one\n',
  })
  repository.write(
    'web/node_modules/vitest/package.json',
    JSON.stringify({ name: 'vitest', version: '5.0.0', bin: './vitest.mjs' }),
  )
  repository.write('web/node_modules/vitest/vitest.mjs', recordingVitest)
  const hook = '.git/hooks/pre-commit'
  repository.write(
    hook,
    `#!/bin/sh
printf '%s\\n' "$GIT_INDEX_FILE" > hook.log
cd web && '${execPath}' '${CLI_BIN}' affected --staged >> ../hook.log 2>&1
`,
  )
  chmodSync(join(repository.root, hook), 0o755)
})

afterEach(() => {
  repository.remove()
})

describe('affected --staged in a pre-commit hook', () => {
  it('runs no test for a commit no test reaches, whatever else the tree holds', () => {
    rmSync(inProject('src/gone.ts'))
    repository.write(NOTES, 'two\n')
    repository.git('add', NOTES)
    repository.git('commit', '-qm', 'notes')

    expect(hookOutput()).toContain('no module changed in the index')
    expect(vitestRuns()).toEqual([])
  }, 60_000)

  it('reads the index git commit --only builds, not the one it leaves aside', () => {
    repository.git('rm', '-q', 'web/src/gone.ts')
    repository.write(NOTES, 'two\n')
    repository.git('commit', '-qm', 'notes', '--only', NOTES)

    // The temporary index is the point of the case: without it this proves nothing.
    expect(hookOutput()).toMatch(/^\S*next-index-\S+\n/)
    expect(hookOutput()).toContain('not traced by the module graph: notes.md')
    expect(hookOutput()).toContain('no module changed in the index')
    expect(vitestRuns()).toEqual([])

    repository.git('commit', '-qm', 'gone', '--only', 'web/src/gone.ts')
    expect(hookOutput()).toContain('src/gone.ts was deleted')
    expect(vitestRuns()).toEqual(['run'])
  }, 60_000)

  it('still widens to the whole suite on a staged deletion', () => {
    repository.git('rm', '-q', 'web/src/gone.ts')
    repository.git('commit', '-qm', 'gone')

    expect(hookOutput()).toContain(
      'whole suite, because src/gone.ts was deleted',
    )
    expect(vitestRuns()).toEqual(['run'])
  }, 60_000)

  it('runs the related tests of a staged module', () => {
    repository.write('web/src/kept.ts', 'export const kept = 1\n')
    repository.git('commit', '-qam', 'kept')

    expect(hookOutput()).toContain(
      'tests related to 1 changed file(s) in the index',
    )
    expect(vitestRuns()).toEqual(['related'])
  }, 60_000)
})
