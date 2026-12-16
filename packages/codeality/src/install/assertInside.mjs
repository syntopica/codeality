import { realpath } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

/**
 * Throws unless the directory a file would be written in is inside `root`
 * with every symbolic link followed. A directory that does not exist yet is
 * judged by its nearest existing ancestor. The file itself may be a link:
 * the writer renames over it and does not follow it.
 */
export async function assertInside(root, path) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the repository being installed
  const real = await realpath(root)
  let directory = dirname(resolve(root, path))
  let found = null
  while (found === null) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- resolved only, to be checked
      found = await realpath(directory)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      directory = dirname(directory)
    }
  }
  if (found !== real && !found.startsWith(real + sep)) {
    throw new Error(`${path} resolves outside the repository`)
  }
}
