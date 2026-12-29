import { stat } from 'node:fs/promises'
import { dirname } from 'node:path'

/** `path`, or the folder holding it when it is a file: git starts from one. */
export async function folderOf(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path the person passed
    return (await stat(path)).isFile() ? dirname(path) : path
  } catch {
    return path
  }
}
