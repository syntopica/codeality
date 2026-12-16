import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { runVitestMeasured } from '@/tools/runVitestMeasured.js'
import { runVitestSelected } from '@/tools/runVitestSelected.js'

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'hook-environment-'))
  const vitest = join(root, 'node_modules', 'vitest')
  mkdirSync(vitest, { recursive: true })
  writeFileSync(
    join(vitest, 'package.json'),
    JSON.stringify({ name: 'vitest', version: '5.0.0', bin: './vitest.mjs' }),
  )
  writeFileSync(
    join(vitest, 'vitest.mjs'),
    "process.exit('GIT_INDEX_FILE' in process.env ? 3 : 0)\n",
  )
  vi.stubEnv('GIT_INDEX_FILE', join(root, 'next-index.lock'))
})

afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

describe('tests started from a git hook', () => {
  it.each([
    ['affected', runVitestSelected],
    ['measure', runVitestMeasured],
  ] as const)(
    '%s does not hand them the index of the running commit',
    async (_, run) => {
      const { exitCode } = await run(root, [])
      expect(exitCode).toBe(0)
    },
  )
})
