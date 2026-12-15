/**
 * The fixed order of operations inside a plan: project, then path (commands
 * have none), then check id, then subject. A plan built from the same
 * findings in any order is the same plan.
 */
export function compareOperations(left, right) {
  for (const key of ['project', 'path', 'check', 'subject']) {
    const a = left[key] ?? ''
    const b = right[key] ?? ''
    if (a !== b) return a < b ? -1 : 1
  }
  return 0
}
