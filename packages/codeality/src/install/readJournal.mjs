import { readFile } from 'node:fs/promises'

import { journalPath } from './journalPath.mjs'

/**
 * The journal a run left in the git directory, `{ path, files, written }`, or
 * null when there is none. `files` has the content of each file before the
 * run, in base64 (null when it did not exist), and `written` the hash of what
 * the run put there.
 */
export async function readJournal(root) {
  const path = await journalPath(root)
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- inside the git directory
    const { files, written = {} } = JSON.parse(await readFile(path, 'utf8'))
    return { path, files, written }
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
