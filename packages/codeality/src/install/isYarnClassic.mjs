import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

/**
 * Whether a Yarn project runs Yarn 1: the version `packageManager` declares,
 * otherwise the header of the nearest yarn.lock between the project and the
 * repository root.
 */
export async function isYarnClassic(root, project, version) {
  if (version) return version.startsWith('1.')
  let directory = project
  for (;;) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a lockfile inside the repository
      const lock = await readFile(resolve(root, directory, 'yarn.lock'), 'utf8')
      return lock.includes('# yarn lockfile v1')
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    if (directory === '.') return false
    directory = dirname(directory)
  }
}
