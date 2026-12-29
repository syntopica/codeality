import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const main = fileURLToPath(
  new URL('../../src/legacy/baselineEstateMain.mjs', import.meta.url),
)
const run = (path) =>
  spawnSync(process.execPath, [main, path], { encoding: 'utf8' })

describe('baseline-estate', () => {
  it('exits 2 on a directory that does not exist', () => {
    const { status, stderr } = run('/no/such/dir')
    expect(status).toBe(2)
    expect(stderr).toContain('/no/such/dir is not a directory')
  })
})
