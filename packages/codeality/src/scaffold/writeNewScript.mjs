import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * Writes an executable script that is not there yet; false when a file already
 * is. Executable, because lefthook makes it so on the first run and the change
 * of mode would show up as uncommitted.
 */
export async function writeNewScript(path, text) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed name in the chosen directory
  await mkdir(dirname(path), { recursive: true })
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed name in the chosen directory
    await writeFile(path, text, { flag: 'wx', mode: 0o755 })
    return true
  } catch (error) {
    if (error.code === 'EEXIST') return false
    throw error
  }
}
