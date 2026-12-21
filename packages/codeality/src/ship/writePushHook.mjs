import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { runGit } from '../git/runGit.mjs'

/**
 * Writes a hooks directory for the push from `tree` and returns its path. Its
 * pre-push runs the project's own without the variables git sets for a hook in
 * a linked worktree: with GIT_DIR inherited, a test that runs `git init` or
 * `git config` in a temporary directory changes the project's repository.
 */
export async function writePushHook(tree) {
  const { stdout } = await runGit(
    ['rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-push'],
    { cwd: tree },
  )
  const hook = `'${stdout.trim().replaceAll("'", String.raw`'\''`)}'`
  const directory = `${tree}.push-hooks`
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
  await mkdir(directory, { recursive: true })
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
  await writeFile(
    join(directory, 'pre-push'),
    `#!/bin/sh
unset $(git rev-parse --local-env-vars)
[ -x ${hook} ] || exit 0
exec ${hook} "$@"
`,
    { mode: 0o755 },
  )
  return directory
}
