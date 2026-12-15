import { join } from 'node:path'

import { runGit } from '../git/runGit.mjs'

/**
 * Where a run records the files it is about to change: inside the git
 * directory, so it is never committed and a worktree gets its own.
 */
export async function journalPath(root) {
  const { stdout } = await runGit(['rev-parse', '--absolute-git-dir'], {
    cwd: root,
  })
  return join(stdout.trim(), 'codeality-install-journal.json')
}
