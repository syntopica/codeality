import { randomUUID } from 'node:crypto'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * Replaces a file in one step: the content goes to a sibling temporary file
 * that is renamed over the target, so a reader or a crash never sees half of
 * it. Parent directories are created. The temporary name is unpredictable and
 * must not exist, so a link committed in its place is never followed. A `.sh`
 * file is written executable.
 */
export async function writeAtomic(path, content) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- a planned path inside the repository
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${randomUUID()}.codeality-tmp`
  const mode = path.endsWith('.sh') ? 0o755 : 0o666
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- same
  await writeFile(temporary, content, { flag: 'wx', mode })
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- same
    await rename(temporary, path)
  } catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
}
