import { execFileSync } from 'node:child_process'

/** What `git <args>` prints in `cwd`; throws when git fails. */
export const gitOutput = (cwd: string, args: string[]): string =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
