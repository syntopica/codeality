import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { env, execPath } from 'node:process'

import { parseInventory } from '@/inventory/parseInventory.js'
import type { TestFile } from '@/model/TestFile.js'
import { findVitestPackage } from '@/tools/findVitestPackage.js'
import { InventoryError } from '@/tools/InventoryError.js'
import { packageAssetPath } from '@/tools/packageAssetPath.js'

/**
 * Asks the project's own vitest which files it runs, where, under what; with
 * an environment, what `--environment <name>` would make of it.
 */
export const collectInventory = (
  root: string,
  environment?: string,
): TestFile[] => {
  // The root as given may end in `/.`; a message names the directory itself.
  const directory = resolve(root)
  if (findVitestPackage(root) === undefined)
    throw new InventoryError(
      `vitest is not installed in ${directory} or above it, so this root runs no suite of its own; audit each package that has one with codeality-test --project <dir> check`,
      [],
    )
  const run = spawnSync(
    execPath,
    [
      packageAssetPath('vitest-inventory.mjs'),
      ...(environment === undefined ? [] : [environment]),
    ],
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      // The same resolution findVitestPackage checked, without the shim's path.
      env: { ...env, NODE_PATH: undefined },
    },
  )
  if (run.error) throw run.error
  if (run.status !== 0)
    throw new InventoryError(
      `vitest could not list the suite's files in ${directory} (exit ${String(run.status)})`,
      run.stderr
        .split('\n')
        .filter((line) => line.trim() !== '' && !/^\s+at /.test(line))
        .slice(0, 12),
    )
  return parseInventory(run.stdout)
}
