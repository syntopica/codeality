import { runGit } from '../git/runGit.mjs'

/**
 * Which of `paths` have uncommitted changes, untracked files included.
 * `install --write` refuses to touch those: its restore would otherwise be
 * the only copy of someone's unsaved work.
 */
export async function dirtyPaths(root, paths) {
  if (!paths.length) return []
  const { stdout } = await runGit(
    ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--', ...paths],
    { cwd: root },
  )
  return stdout
    .split('\0')
    .filter(Boolean)
    .map((entry) => entry.slice(3))
}
