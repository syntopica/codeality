import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { projectPushHook } from './projectPushHook.mjs'

// The hook lefthook installs says this and exits 0 when it finds no binary.
const LEFTHOOK_MISSING = `echo "Can't find lefthook in PATH"`

/**
 * Writes a hooks directory for the push from `tree` and returns its path. Its
 * pre-push runs the project's own without the variables git sets for a hook in
 * a linked worktree: with GIT_DIR inherited, a test that runs `git init` or
 * `git config` in a temporary directory changes the project's repository. A
 * lefthook hook that finds no lefthook refuses the push instead of passing.
 */
export async function writePushHook({ root, tree }) {
  const directory = `${tree}.push-hooks`
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
  await mkdir(directory, { recursive: true })
  let project = await projectPushHook({ root, tree })
  if (project) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path git runs the hook from
    const text = await readFile(project, 'utf8')
    if (text.includes(LEFTHOOK_MISSING)) {
      project = join(directory, 'project-pre-push')
      const strict = text.replace(
        LEFTHOOK_MISSING,
        `${LEFTHOOK_MISSING}; exit 1`,
      )
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
      await writeFile(project, strict, { mode: 0o755 })
    }
  }
  const quoted = `'${project?.replaceAll("'", String.raw`'\''`)}'`
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
  await writeFile(
    join(directory, 'pre-push'),
    `#!/bin/sh
unset $(git rev-parse --local-env-vars)
${project ? `exec ${quoted} "$@"` : 'exit 0'}
`,
    { mode: 0o755 },
  )
  return directory
}
