import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const main = fileURLToPath(
  new URL('../../src/legacy/createBaselineMain.mjs', import.meta.url),
)
const run = (...args) =>
  spawnSync(process.execPath, [main, ...args], { encoding: 'utf8' })

describe('create-baseline arguments', () => {
  it('exits 2 and names an argument it does not know', () => {
    const { status, stderr } = run('--chek')
    expect(status).toBe(2)
    expect(stderr).toContain('unknown argument --chek')
  })
})
