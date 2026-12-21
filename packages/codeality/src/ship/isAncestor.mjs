import { runGit } from '../git/runGit.mjs'

/** Whether `descendant` contains `commit`; false when either is unknown. */
export async function isAncestor(root, commit, descendant) {
  try {
    await runGit(['merge-base', '--is-ancestor', commit, descendant], {
      cwd: root,
    })
    return true
  } catch {
    return false
  }
}
