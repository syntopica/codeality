import { acquireLock } from '../ship/acquireLock.mjs'
import { journalPath } from './journalPath.mjs'

/**
 * The lock of one `--write` per worktree: the journal belongs to whoever holds
 * it. Resolves to the release function, or to null when another run has it.
 */
export async function lockInstall(root) {
  // shortcut: Windows has neither lockf nor flock; add a lock there if asked.
  if (process.platform === 'win32') return async () => {}
  return acquireLock(`${await journalPath(root)}.lock`, 0)
}
