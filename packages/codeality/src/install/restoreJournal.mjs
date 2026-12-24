import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'

import { readJournal } from './readJournal.mjs'
import { writeAtomic } from './writeAtomic.mjs'

/**
 * Puts back every file a run recorded before changing it (deleting the ones
 * that did not exist) and removes the journal. Returns the restored paths,
 * `[]` when there is no journal. It compares nothing: only the run that wrote
 * the journal may call it directly, a later one goes through restoreLeftover.
 */
export async function restoreJournal(root) {
  const journal = await readJournal(root)
  if (!journal) return []
  for (const [path, base64] of Object.entries(journal.files)) {
    const target = resolve(root, path)
    if (base64 == null) await rm(target, { force: true })
    else await writeAtomic(target, Buffer.from(base64, 'base64'))
  }
  await rm(journal.path, { force: true })
  return Object.keys(journal.files).sort()
}
