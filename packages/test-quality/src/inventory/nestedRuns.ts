/** Every `run` string inside a hook's `commands`, `jobs` and `group` blocks, in order. */
export const nestedRuns = (value: unknown): string[] => {
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, child]: [string, unknown]) =>
    key === 'run' && typeof child === 'string' ? [child] : nestedRuns(child),
  )
}
