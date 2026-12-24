import { access, constants } from 'node:fs/promises'

import { runGit } from '../git/runGit.mjs'

/**
 * The pre-push hook a push has to run: the one of the clean checkout `tree`,
 * or that of the working clone `root` when the checkout has none, or null when
 * neither has. A Husky `prepare` that skips CI leaves the checkout without it.
 */
export async function projectPushHook({ root, tree }) {
  for (const cwd of [tree, root]) {
    const { stdout } = await runGit(
      ['rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-push'],
      { cwd },
    )
    const path = stdout.trim()
    try {
      await access(path, constants.X_OK)
      return path
    } catch {
      /* absent, or git would not run it either */
    }
  }
  return null
}
