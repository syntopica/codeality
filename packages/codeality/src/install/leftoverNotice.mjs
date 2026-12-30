import { lockInstall } from './lockInstall.mjs'
import { readJournal } from './readJournal.mjs'

/**
 * What a dry run says about the journal of a repository, or null without one.
 * A journal whose lock is held belongs to a run that is still working.
 */
export async function leftoverNotice(root) {
  const journal = await readJournal(root)
  if (!journal) return null
  const release = await lockInstall(root)
  if (!release) {
    return 'another install --write is running in this worktree, so this plan may be out of date when it ends'
  }
  await release()
  return `an earlier --write stopped part-way. The next one restores the files listed in ${journal.path}, or refuses if they were edited since`
}
