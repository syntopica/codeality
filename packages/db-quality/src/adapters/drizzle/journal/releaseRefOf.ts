import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The branch releases come from: what `origin/HEAD` names, else `origin/main` or `origin/master`. */
export const releaseRefOf = (
  runner: CommandRunner,
  root: string,
): string | undefined =>
  ['origin/HEAD', 'origin/main', 'origin/master'].find(
    (ref) =>
      runner('git', ['rev-parse', '-q', '--verify', `${ref}^{commit}`], {
        cwd: root,
        systemPathOnly: true,
      }).status === 0,
  )
