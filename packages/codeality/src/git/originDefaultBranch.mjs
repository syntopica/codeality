import { readSymbolicRef } from './readSymbolicRef.mjs'

/** The default branch of `origin`, or null when this clone does not record it. */
export async function originDefaultBranch(root) {
  const ref = await readSymbolicRef(root, 'refs/remotes/origin/HEAD')
  return ref?.replace(/^origin\//, '') ?? null
}
