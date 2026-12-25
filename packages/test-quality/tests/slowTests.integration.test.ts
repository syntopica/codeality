import { execFile } from 'node:child_process'
import { execPath } from 'node:process'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'

import { resolveVitestBin } from '@/tools/resolveVitestBin.js'
import { slowTestReporterModule } from '@/tools/slowTestReporterModule.js'
import { fixturePath } from '@tests/fixturePath.js'

const root = fixturePath('slow-suite')

describe('slow-test reporter', () => {
  it.concurrent.each([
    ['named in the Vitest configuration', []],
    ['carried by affected', [`--reporter=${slowTestReporterModule()}`]],
  ])(
    'names the slow file and passes when %s',
    async (_, reporters) => {
      const { stdout } = await promisify(execFile)(
        execPath,
        [resolveVitestBin(root), 'run', ...reporters],
        { cwd: root },
      )
      expect(stdout).toMatch(
        /1 slow test file takes 100% [\s\S]+ s {2}src\/waits\.test\.mjs {2}\([^)]*tests: 1, slowest 2\.\d s, waits for real\)/,
      )
    },
    30_000,
  )
})
