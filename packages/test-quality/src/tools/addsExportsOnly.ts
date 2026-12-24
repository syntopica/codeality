import { matchesExportPattern } from '@/tools/matchesExportPattern.js'

/**
 * Whether `after` keeps every entry of `before` and only adds subpaths that
 * did not resolve: a new key a `./*` pattern already covered repoints it. The
 * order of conditions decides which one wins, so entries compare as text.
 */
export const addsExportsOnly = (
  before: Record<string, unknown> | undefined,
  after: Record<string, unknown> | undefined,
): boolean => {
  if (before === undefined || after === undefined) return false
  const known = Object.keys(before)
  return (
    known.every(
      (key) => JSON.stringify(before[key]) === JSON.stringify(after[key]),
    ) &&
    Object.keys(after)
      .filter((key) => !known.includes(key))
      .every((key) => !known.some((old) => matchesExportPattern(key, old)))
  )
}
