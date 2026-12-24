import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { runVitestMeasured } from '@/tools/runVitestMeasured.js'

let root = ''
let bin = ''
let temporary = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'run-vitest-measured-'))
  const vitest = join(root, 'node_modules', 'vitest')
  bin = join(root, 'bin')
  temporary = join(root, 'tmp')
  for (const dir of [vitest, bin, temporary])
    mkdirSync(dir, { recursive: true })
  writeFileSync(join(vitest, 'package.json'), '{"name":"vitest"}')
  writeFileSync(
    join(vitest, 'vitest.mjs'),
    'console.log(JSON.stringify(process.argv.slice(2)))\n',
  )
  vi.stubEnv('TMPDIR', temporary)
})

afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

describe('runVitestMeasured', () => {
  it.each([
    ['is missing', undefined],
    [
      'rejects its options',
      '#!/bin/sh\necho "unrecognized option: a" >&2\nexit 1\n',
    ],
    ['prints another format', '#!/bin/sh\necho "PID USER TIME COMMAND"\n'],
  ])('finishes the run without samples when ps %s', async (_, ps) => {
    if (ps !== undefined) {
      writeFileSync(join(bin, 'ps'), ps)
      chmodSync(join(bin, 'ps'), 0o755)
    }
    vi.stubEnv('PATH', bin)
    const run = await runVitestMeasured(root, [])
    expect(run.exitCode).toBe(0)
    expect(run.rssSamplesMb).toEqual([])
    expect(run.workerSamples).toEqual([])
    expect(readdirSync(temporary)).toEqual([])
  })

  it('gives vitest the last value of a coverage option a rerun repeats', async () => {
    const run = await runVitestMeasured(root, [
      '--coverage.enabled=true',
      '--coverage.enabled=false',
    ])
    const args = JSON.parse(run.stdout) as string[]
    expect(args.filter((arg) => arg.startsWith('--coverage'))).toEqual([
      '--coverage.enabled=false',
    ])
  })
})
