import { execFile } from 'node:child_process'
import { realpath } from 'node:fs/promises'
import { promisify } from 'node:util'

/**
 * The working tree root and the shared git directory of the repository that
 * contains `path`, or null outside one. A linked worktree reports its main
 * checkout's common dir, which is what lets a workspace scan count a
 * repository once however many worktrees it has. Read-only: `rev-parse`.
 */
export async function findGitRoot(path) {
  try {
    const { stdout } = await promisify(execFile)(
      'git',
      [
        'rev-parse',
        '--path-format=absolute',
        '--show-toplevel',
        '--git-common-dir',
      ],
      { cwd: path },
    )
    const [root, commonDir] = stdout.trim().split('\n')
    // Both paths come from git itself; resolving symlinks makes them
    // comparable across a workspace scan.
    return {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      root: await realpath(root),
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      commonDir: await realpath(commonDir),
    }
  } catch {
    return null
  }
}
