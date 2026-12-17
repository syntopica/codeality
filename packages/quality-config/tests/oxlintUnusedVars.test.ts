import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const CONFIG = fileURLToPath(new URL('../oxlintrc.json', import.meta.url))
const OXLINT = join(
  dirname(createRequire(import.meta.url).resolve('oxlint/package.json')),
  'bin/oxlint',
)

let root: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'oxlint-unused-'))
})
afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

const lint = (source: string) => {
  writeFileSync(join(root, 'a.ts'), source)
  return spawnSync(
    process.execPath,
    [OXLINT, '--deny-warnings', '-c', CONFIG, 'a.ts'],
    { cwd: root, encoding: 'utf8' },
  )
}

// The same options as `no-unused-vars` in eslint-config's base: the fast gate
// must not reject what the authority allows.
describe('the shipped oxlint config', () => {
  it('accepts an omitted rest sibling and names that start with _', () => {
    const result = lint(
      [
        'export function omit(input: { id: string; name: string }, _unused: number) {',
        '  const { id, ...rest } = input',
        '  const _ignored = 1',
        '  return rest',
        '}',
        '',
      ].join('\n'),
    )
    expect(result.stdout).not.toContain('no-unused-vars')
    expect(result.status).toBe(0)
  })

  it('still rejects an unused variable', () => {
    const result = lint('export function f() {\n  const left = 1\n}\n')
    expect(result.stdout).toContain('no-unused-vars')
    expect(result.status).toBe(1)
  })
})
