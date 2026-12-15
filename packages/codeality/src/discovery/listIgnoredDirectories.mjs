import { runGit } from '../git/runGit.mjs'

/**
 * The directories git ignores in a repository, as `path/` relative to its
 * root, in one read-only call. `--directory` stops at each ignored directory,
 * so a node_modules tree costs one line, not a walk. Empty when git cannot
 * answer, so detection degrades to the fixed skip list instead of failing.
 */
export async function listIgnoredDirectories(repoRoot) {
  try {
    const { stdout } = await runGit(
      [
        'ls-files',
        '--others',
        '--ignored',
        '--exclude-standard',
        '--directory',
        '--no-empty-directory',
      ],
      { cwd: repoRoot },
    )
    return new Set(stdout.split('\n').filter((line) => line.endsWith('/')))
  } catch {
    return new Set()
  }
}
