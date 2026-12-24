import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

/** The content of a file of the repository as a Buffer, or null when absent. */
export async function readPlannedFile(root, path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a planned path inside the repository
    return await readFile(resolve(root, path))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
