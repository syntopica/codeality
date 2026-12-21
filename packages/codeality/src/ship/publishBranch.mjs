import { runGit } from '../git/runGit.mjs'

/**
 * The branch `ship` publishes to: the default branch of `origin`, or `main`
 * when this clone does not record it. Throws on any other checked-out branch,
 * so a feature branch never lands on it by accident. A detached HEAD passes.
 */
export async function publishBranch(root) {
  const symbolic = async (ref) => {
    try {
      const { stdout } = await runGit(['symbolic-ref', '--short', '-q', ref], {
        cwd: root,
      })
      return stdout.trim()
    } catch {
      return null
    }
  }
  const remote = await symbolic('refs/remotes/origin/HEAD')
  const target = remote?.replace(/^origin\//, '') ?? 'main'
  const current = await symbolic('HEAD')
  if (current && current !== target) {
    throw new Error(`on branch ${current}: ship publishes ${target} only`)
  }
  return target
}
