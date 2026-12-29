import { originDefaultBranch } from '../git/originDefaultBranch.mjs'
import { readSymbolicRef } from '../git/readSymbolicRef.mjs'

/**
 * The branch `ship` publishes to: the default branch of `origin`, or `main`
 * when this clone does not record it. Throws on any other checked-out branch,
 * so a feature branch never lands on it by accident. A detached HEAD passes.
 */
export async function publishBranch(root) {
  const target = (await originDefaultBranch(root)) ?? 'main'
  const current = await readSymbolicRef(root, 'HEAD')
  if (current && current !== target) {
    throw new Error(`on branch ${current}: ship publishes ${target} only`)
  }
  return target
}
