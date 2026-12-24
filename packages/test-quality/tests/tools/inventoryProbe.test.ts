import { spawnSync } from 'node:child_process'
import { basename } from 'node:path'
import { describe, expect, it } from 'vitest'

import { parseInventory } from '@/inventory/parseInventory.js'
import { packageAssetPath } from '@/tools/packageAssetPath.js'
import { fixturePath } from '@tests/fixturePath.js'

/** Runs the probe as `check` does, outside vitest, and names the files it lists. */
const probe = (fixture: string, nodeEnv?: string) => {
  const run = spawnSync(
    process.execPath,
    [packageAssetPath('vitest-inventory.mjs')],
    {
      cwd: fixturePath(fixture),
      encoding: 'utf8',
      env: {
        ...process.env,
        TEST: undefined,
        VITEST: undefined,
        NODE_ENV: nodeEnv,
      },
      timeout: 25_000,
    },
  )
  expect(run.error).toBeUndefined()
  expect(run.stderr).toBe('')
  expect(run.status).toBe(0)
  return parseInventory(run.stdout).map(({ file }) => basename(file))
}

describe('the vitest inventory probe', () => {
  it('ends although the config leaves a timer open and never closes', () => {
    expect(probe('open-handle')).toEqual(['pure.test.mjs'])
  }, 30_000)

  it('loads the config with the variables the vitest CLI sets', () => {
    expect(probe('vitest-env')).toEqual(['true-test.test.mjs'])
  }, 30_000)

  it('keeps a NODE_ENV the caller chose', () => {
    expect(probe('vitest-env', 'staging')).toEqual(['true-staging.test.mjs'])
  }, 30_000)
})
