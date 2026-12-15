import { execFile } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

/**
 * Where git looks for this repository's hooks and what is installed there.
 * `git rev-parse --git-path hooks` honours `core.hooksPath` and resolves a
 * linked worktree (`.git` as a file) to the shared hooks directory; reading
 * `.git/hooks` directly gets both wrong. Read-only.
 */
export async function readHookState(repoRoot) {
  const run = promisify(execFile)
  const { stdout } = await run(
    'git',
    ['rev-parse', '--path-format=absolute', '--git-path', 'hooks'],
    { cwd: repoRoot },
  )
  const hooksDir = resolve(repoRoot, stdout.trim())
  let configured = false
  try {
    const { stdout: path } = await run(
      'git',
      ['config', '--get', 'core.hooksPath'],
      {
        cwd: repoRoot,
      },
    )
    configured = path.trim() !== ''
  } catch {
    /* unset */
  }
  const hooks = {}
  for (const name of ['pre-commit', 'commit-msg', 'pre-push']) {
    const path = join(hooksDir, name)
    try {
      // A path inside the repository's own hooks directory.
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      const info = await stat(path)
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      const text = await readFile(path, 'utf8')
      hooks[name] = {
        exists: true,
        executable: (info.mode & 0o111) !== 0,
        manager: /lefthook/.test(text)
          ? 'lefthook'
          : /husky/.test(text)
            ? 'husky'
            : 'custom',
      }
    } catch {
      hooks[name] = { exists: false, executable: false, manager: null }
    }
  }
  return { hooksDir, configured, hooks }
}
