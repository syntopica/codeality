import { spawnRunner } from '@/tools/spawnRunner.js'

/** Where the project lies below the git top level, such as `apps/web`; empty at the top level, outside a repository or without git. */
export const pathInRepository = (root: string): string => {
  // git resolves symbolic links on both sides, which comparing paths would not.
  const result = spawnRunner('git', ['rev-parse', '--show-prefix'], {
    cwd: root,
    systemPathOnly: true,
  })
  return result.status === 0 ? result.stdout.trim().replace(/\/$/, '') : ''
}
