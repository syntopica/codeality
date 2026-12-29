import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

/**
 * Whether a Yarn project gets Yarn 1 commands: by the major version
 * `packageManager` declares, otherwise by the nearest yarn.lock between the
 * project and the repository root. Berry needs positive evidence. Berry
 * rejects `--ignore-scripts` and nothing runs, while Yarn 1 given Berry
 * commands would run dependency scripts.
 */
export async function isYarnClassic(root, project, version) {
  const major = /^[\s^~<>=v]*(\d+)/.exec(version ?? '')?.[1]
  if (major) return Number(major) < 2
  let directory = project
  for (;;) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a lockfile inside the repository
      const lock = await readFile(resolve(root, directory, 'yarn.lock'), 'utf8')
      return !/^__metadata:/m.test(lock)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    if (directory === '.') return true
    directory = dirname(directory)
  }
}
