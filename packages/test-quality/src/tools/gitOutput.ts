import { execFileSync } from 'node:child_process'

import { repositoryDiscoveryEnv } from '@/tools/repositoryDiscoveryEnv.js'

/**
 * What `git <args>` prints in `cwd`; throws when git fails. git finds the
 * repository from `cwd`, even inside a hook.
 */
export const gitOutput = (cwd: string, args: string[]): string =>
  execFileSync('git', args, {
    cwd,
    env: repositoryDiscoveryEnv(process.env),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
