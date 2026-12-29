import { readContainedFile } from '../eslint/readContainedFile.mjs'
import { stripBom } from './stripBom.mjs'

/**
 * The text of a file of a project, or null when it does not exist. Anything
 * else that stops the read (a link out of the project, an oversized file)
 * throws, and the check that asked reports `unknown`.
 */
export async function readProjectFile(root, path) {
  try {
    return stripBom(await readContainedFile(root, path))
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null
    throw error
  }
}
