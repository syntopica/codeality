import { stat } from 'node:fs/promises'

export async function isDirectory(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path the person passed
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}
