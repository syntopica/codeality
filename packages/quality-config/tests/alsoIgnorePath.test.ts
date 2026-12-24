import { mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'

import { createCruiseFixture } from './createCruiseFixture'
import { runBin } from './runBin'

const JSCPD = dirname(
  createRequire(import.meta.url).resolve('jscpd/package.json'),
)

let root = ''
afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

it('scans the paths of the given config when it also adds ignores', () => {
  const clone = Array.from(
    { length: 40 },
    (_, index) =>
      `export const value${String(index)} = [${String(index)}, 'x']`,
  ).join('\n')
  root = createCruiseFixture({
    'package.json': '{}',
    'src/a.js': clone,
    'src/b.js': clone,
    'dupes.json': JSON.stringify({
      path: ['src'],
      threshold: 0,
      minTokens: 50,
      reporters: ['console'],
    }),
  })
  mkdirSync(join(root, 'node_modules'))
  symlinkSync(JSCPD, join(root, 'node_modules/jscpd'), 'dir')
  const args = ['--config', join(root, 'dupes.json')]
  const plain = runBin('baseline-dupes', root, args)
  const merged = runBin('baseline-dupes', root, [
    ...args,
    '--also-ignore',
    '**/generated/**',
  ])
  expect(plain.stdout).toContain('Found 1 clones')
  expect(merged.stdout).toContain('Found 1 clones')
  expect(merged.status).toBe(plain.status)
})
