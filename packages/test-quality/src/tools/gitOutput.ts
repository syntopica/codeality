import { execFileSync } from 'node:child_process'

import { hookIndexEnv } from '@/tools/hookIndexEnv.js'
import { repositoryDiscoveryEnv } from '@/tools/repositoryDiscoveryEnv.js'

/**
 * What `git <args>` prints in `cwd`; throws when git fails. git finds the
 * repository from `cwd`, even inside a hook. `readsHookIndex` is for a call
 * that asks what the commit in progress holds.
 */
export const gitOutput = (
  cwd: string,
  args: string[],
  readsHookIndex = false,
): string =>
  execFileSync('git', args, {
    cwd,
    env: readsHookIndex
      ? hookIndexEnv(process.env)
      : repositoryDiscoveryEnv(process.env),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
