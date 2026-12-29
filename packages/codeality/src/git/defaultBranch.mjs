import { originDefaultBranch } from './originDefaultBranch.mjs'
import { readSymbolicRef } from './readSymbolicRef.mjs'

/**
 * The branch a new workflow gates: the default branch of `origin`, else the
 * checked-out one, else `main`.
 */
export async function defaultBranch(root) {
  return (
    (await originDefaultBranch(root)) ??
    (await readSymbolicRef(root, 'HEAD')) ??
    'main'
  )
}
