import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

/**
 * The directories git ignores in a repository, as `path/` relative to its
 * root, in one read-only call. `--directory` stops at each ignored directory,
 * so a node_modules tree costs one line, not a walk. Empty when git cannot
 * answer, so detection degrades to the fixed skip list instead of failing.
 */
export async function listIgnoredDirectories(repoRoot) {
  try {
    const { stdout } = await promisify(execFile)(
      'git',
      [
        'ls-files',
        '--others',
        '--ignored',
        '--exclude-standard',
        '--directory',
        '--no-empty-directory',
      ],
      { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024 },
    )
    return new Set(stdout.split('\n').filter((line) => line.endsWith('/')))
  } catch {
    return new Set()
  }
}
