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
    await runGit(['worktree', 'prune'], { cwd: root })
  } catch (error) {
    say(`warning: could not remove ${tree}: ${error.message.trim()}`)
  }
}
