import { readFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

import { journalPath } from './journalPath.mjs'
import { writeAtomic } from './writeAtomic.mjs'

/**
 * Puts back every file a run recorded before changing it (deleting the ones
 * that did not exist) and removes the journal. Called when a run fails, and
 * first thing by the next run when one was killed part-way. Returns the
 * restored paths, `[]` when there is no journal.
 */
export async function restoreJournal(root) {
  const journal = await journalPath(root)
  let recorded
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- inside the git directory
    recorded = JSON.parse(await readFile(journal, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  for (const [path, base64] of Object.entries(recorded.files)) {
    const target = resolve(root, path)
    if (base64 == null) await rm(target, { force: true })
    else await writeAtomic(target, Buffer.from(base64, 'base64'))
  }
  await rm(journal, { force: true })
  return Object.keys(recorded.files).sort()
}
