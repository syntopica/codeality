import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { runVitestMeasured } from '@/tools/runVitestMeasured.js'
import { runVitestSelected } from '@/tools/runVitestSelected.js'

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'project-report-'))
  mkdirSync(join(root, 'node_modules'))
  symlinkSync(
    dirname(createRequire(import.meta.url).resolve('vitest/package.json')),
    join(root, 'node_modules', 'vitest'),
  )
  writeFileSync(join(root, 'junit.xml'), 'the report of the last CI run')
  writeFileSync(
    join(root, 'sum.test.mjs'),
    "import { it } from 'vitest'\nit('adds', () => {})\n",
  )
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('a run whose only test is skipped', () => {
  it('counts no test file', async () => {
    writeFileSync(
      join(root, 'sum.test.mjs'),
      "import { it } from 'vitest'\nit.skip('adds', () => {})\nit.todo('subtracts')\n",
    )
    const run = await runVitestSelected(root, ['run'])
    expect(run).toEqual({ exitCode: 0, testFiles: 0 })
  })
})

describe.each([
  ['a string', "reporters: ['default', 'junit'], outputFile: 'junit.xml'"],
  [
    'one entry per reporter',
    "reporters: ['default', 'junit'], outputFile: { junit: 'junit.xml' }",
  ],
  [
    'an option of the JSON reporter',
    "reporters: ['default', ['json', { outputFile: 'junit.xml' }]]",
  ],
])("a config whose outputFile is %s keeps the project's report", (_, test) => {
  beforeEach(() => {
    writeFileSync(
      join(root, 'vitest.config.mjs'),
      `export default { test: { ${test} } }\n`,
    )
  })

  it('after affected, which reads its own report', async () => {
    const run = await runVitestSelected(root, ['run'])
    expect(run).toEqual({ exitCode: 0, testFiles: 1 })
    expect(readFileSync(join(root, 'junit.xml'), 'utf8')).toBe(
      'the report of the last CI run',
    )
  })

  it('after measure, which reads its own report', async () => {
    const run = await runVitestMeasured(root, [])
    expect(run.report?.testResults).toHaveLength(1)
    expect(readFileSync(join(root, 'junit.xml'), 'utf8')).toBe(
      'the report of the last CI run',
    )
  })
})
