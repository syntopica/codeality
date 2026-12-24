import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/** Runs one of this package's commands from its source, in `cwd`. */
export const runBin = (
  name: string,
  cwd: string,
  args: readonly string[] = [],
  env: Readonly<Record<string, string>> = {},
) =>
  spawnSync(
    process.execPath,
    [fileURLToPath(new URL(`../bin/${name}.mjs`, import.meta.url)), ...args],
    {
      cwd,
      encoding: 'utf8',
      timeout: 30_000,
      env: { ...process.env, ...env },
    },
  )
