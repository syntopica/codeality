import { contentHash } from './contentHash.mjs'
import { readJournal } from './readJournal.mjs'
import { readPlannedFile } from './readPlannedFile.mjs'
import { restoreJournal } from './restoreJournal.mjs'

/**
 * Undoes what a killed run left behind, unless someone worked on those files
 * since: a file has to hold either its content from before that run or what
 * the run wrote. Returns `{ restored, reason }`; with a `reason` nothing was
 * touched and the journal is still there.
 */
export async function restoreLeftover(root) {
  const journal = await readJournal(root)
  if (!journal) return { restored: [], reason: null }
  const changed = []
  for (const [path, base64] of Object.entries(journal.files)) {
    const now = contentHash(await readPlannedFile(root, path))
    const before = contentHash(
      base64 == null ? null : Buffer.from(base64, 'base64'),
    )
    if (now !== before && now !== journal.written[path]) changed.push(path)
  }
  if (changed.length) {
    return {
      restored: [],
      reason: `an earlier install stopped part-way and ${changed.join(', ')} no longer has what it wrote. Check those files, then delete ${journal.path}`,
    }
  }
  return { restored: await restoreJournal(root), reason: null }
}
