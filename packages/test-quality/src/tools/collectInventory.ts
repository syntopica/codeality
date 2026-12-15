import { spawnSync } from 'node:child_process'
import { env, execPath } from 'node:process'

import { parseInventory } from '@/inventory/parseInventory.js'
import type { TestFile } from '@/model/TestFile.js'
import { findVitestPackage } from '@/tools/findVitestPackage.js'
import { InventoryError } from '@/tools/InventoryError.js'
import { packageAssetPath } from '@/tools/packageAssetPath.js'

/** Asks the project's own vitest which files it runs, where, under what. */
export const collectInventory = (root: string): TestFile[] => {
  if (findVitestPackage(root) === undefined)
    throw new InventoryError(
      `vitest is not installed in ${root} or above it, so this root runs no suite of its own; audit each package that has one with codeality-test --project <dir> check`,
      [],
    )
  const run = spawnSync(execPath, [packageAssetPath('vitest-inventory.mjs')], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    // The same resolution findVitestPackage checked, without the shim's path.
    env: { ...env, NODE_PATH: undefined },
  })
  if (run.error) throw run.error
  if (run.status !== 0)
    throw new InventoryError(
      `vitest could not list the suite's files in ${root} (exit ${String(run.status)})`,
      run.stderr
        .split('\n')
        .filter((line) => line.trim() !== '' && !/^\s+at /.test(line))
        .slice(0, 12),
    )
  return parseInventory(run.stdout)
}
