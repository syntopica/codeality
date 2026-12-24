import { chmodSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

import { pnpmCommand } from '../bin/pnpmCommand.mjs'
import { createCruiseFixture } from './createCruiseFixture'

let root = ''
afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

it.each([
  ['npm-cli.js', false],
  ['pnpm.cjs', true],
  ['pnpm.mjs', true],
])('uses npm_execpath %s: %s', (entry, used) => {
  root = createCruiseFixture({ [entry]: '', pnpm: '#!/bin/sh\n' })
  chmodSync(join(root, 'pnpm'), 0o755)
  vi.stubEnv('npm_execpath', join(root, entry))
  vi.stubEnv('PATH', root)
  expect(pnpmCommand().includes(join(root, entry))).toBe(used)
})
