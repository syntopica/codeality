/** True for an index that enforces a key: it cannot be dropped however little it is read, so "never scanned" is not actionable. */
export const isConstraintIndex = (
  name: string,
  uniqueIndexes: Set<string>,
): boolean => /_p?key$/.test(name) || uniqueIndexes.has(name.toLowerCase())
