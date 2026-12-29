import { originDefaultBranch } from './originDefaultBranch.mjs'
import { readSymbolicRef } from './readSymbolicRef.mjs'

/**
 * The branch a new workflow gates: the default branch of `origin`, else
 * `master` when that is checked out, else `main`. Any other checked-out branch
 * may be a feature branch, and a workflow filtered to it never runs again.
 */
export async function defaultBranch(root) {
  const recorded = await originDefaultBranch(root)
  if (recorded) return recorded
  return (await readSymbolicRef(root, 'HEAD')) === 'master' ? 'master' : 'main'
}
