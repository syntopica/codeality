import { setTimeout as sleep } from 'node:timers/promises'

import { runGit } from '../git/runGit.mjs'
import { isAncestor } from './isAncestor.mjs'
import { readLiveCommit } from './readLiveCommit.mjs'

/**
 * Waits up to `seconds` until production runs `commit` or a later one.
 * Resolves to whether it does.
 */
export async function waitLive({ root, live, commit, seconds, poll }) {
  const deadline = Date.now() + seconds * 1000
  for (;;) {
    const running = await readLiveCommit(root, live)
    if (running) {
      if (await isAncestor(root, commit, running)) return true
      // A commit another clone pushed is not here until it is fetched.
      await runGit(['fetch', '-q', 'origin'], { cwd: root }).catch(() => null)
      if (await isAncestor(root, commit, running)) return true
    }
    if (Date.now() >= deadline) return false
    await sleep(poll * 1000)
  }
}
