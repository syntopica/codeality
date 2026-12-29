import { matchesBranchPattern } from './matchesBranchPattern.mjs'

/**
 * Whether the branch filters of one event of `on:` let `branch` through.
 * `branches` is read in order, a later `!pattern` taking a branch out again.
 * A tag filter with no branch filter lets no branch through.
 */
export function admitsBranch(filters, branch) {
  const { branches, 'branches-ignore': ignored } = filters ?? {}
  const tags = filters?.tags ?? filters?.['tags-ignore']
  if (tags && !branches && !ignored) return false
  if (branches) {
    let admitted = false
    for (const entry of [branches].flat()) {
      const pattern = String(entry)
      const negated = pattern.startsWith('!')
      if (matchesBranchPattern(pattern.slice(negated ? 1 : 0), branch)) {
        admitted = !negated
      }
    }
    return admitted
  }
  return ![ignored ?? []]
    .flat()
    .some((pattern) => matchesBranchPattern(pattern, branch))
}
