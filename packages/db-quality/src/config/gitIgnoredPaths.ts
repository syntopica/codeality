import { spawnRunner } from '@/tools/spawnRunner.js'

/** The paths git ignores and does not track; none outside a repository or without git. */
export const gitIgnoredPaths = (root: string, paths: string[]): Set<string> => {
  if (paths.length === 0) return new Set()
  const result = spawnRunner('git', ['check-ignore', '-z', '--stdin'], {
    cwd: root,
    systemPathOnly: true,
    input: paths.join('\0'),
  })
  return new Set(result.stdout.split('\0').filter((path) => path !== ''))
}
