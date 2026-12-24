import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'

import { createLefthookConfig } from '../src/lefthook'
import { createCruiseFixture } from './createCruiseFixture'

const OXLINT = join(
  dirname(createRequire(import.meta.url).resolve('oxlint/package.json')),
  'bin/oxlint',
)
const CONFIG = readFileSync(
  new URL('../oxlintrc.json', import.meta.url),
  'utf8',
)

let root = ''
afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

/** Runs the pre-commit command of the preset on one staged file. */
const commit = (file: string) => {
  root = createCruiseFixture({ '.oxlintrc.json': CONFIG, [file]: 'debugger\n' })
  const config = createLefthookConfig() as {
    'pre-commit': { commands: Record<string, { run: string }> }
  }
  const flags = config['pre-commit'].commands['lint:fast'].run
    .split(' ')
    .filter((word) => word.startsWith('--'))
  return spawnSync(process.execPath, [OXLINT, ...flags, file], {
    cwd: root,
    encoding: 'utf8',
  }).status
}

it.each([
  'src/features/reports/x.js',
  'src/out/x.js',
  'packages/a/src/build/x.js',
  'src/coverage/x.js',
])('lints a source folder: %s', (file) => {
  expect(commit(file)).toBe(1)
})

it.each(['out/x.js', 'reports/x.js', 'packages/a/coverage/x.js'])(
  'passes a commit of only build output: %s',
  (file) => {
    expect(commit(file)).toBe(0)
  },
)
