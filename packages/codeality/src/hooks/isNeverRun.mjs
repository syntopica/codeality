/**
 * Whether lefthook never runs a hook, command or job on a plain commit or
 * push: `skip: true`, or `only:` listing nothing but git states (merge,
 * rebase, merge-commit). A conditional `skip` list, or an `only` on a ref
 * or a command, can still run, so it counts as run.
 */
export function isNeverRun(entry) {
  if (entry?.skip === true) return true
  const only = entry?.only
  const conditions = Array.isArray(only) ? only : only == null ? [] : [only]
  return (
    conditions.length > 0 &&
    conditions.every((condition) =>
      ['merge', 'rebase', 'merge-commit'].includes(condition),
    )
  )
}
