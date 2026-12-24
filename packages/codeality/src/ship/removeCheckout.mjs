import { rm } from 'node:fs/promises'

import { runGit } from '../git/runGit.mjs'

/**
 * Deletes the ship checkout with its hook directories. Kept, each one holds a
 * full install and build: 57 repositories took 61 GiB in a day. Its removal
 * never changes the outcome of a publish, so a failure is only reported.
 */
export async function removeCheckout({ root, tree, say }) {
  try {
    for (const path of [tree, `${tree}.hooks`, `${tree}.push-hooks`]) {
      await rm(path, { recursive: true, force: true, maxRetries: 3 })
    }
    // Only the record of this checkout: `git worktree prune` also drops those of
    // the user's worktrees on a disk that is not mounted right now.
    await runGit(['worktree', 'remove', '--force', tree], {
      cwd: root,
      env: { ...process.env, LC_ALL: 'C' },
    }).catch((error) => {
      if (!error.stderr?.includes('is not a working tree')) throw error
    })
  } catch (error) {
    say(`warning: could not remove ${tree}: ${error.message.trim()}`)
  }
}
