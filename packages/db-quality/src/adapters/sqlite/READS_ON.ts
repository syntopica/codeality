/** Clauses that can make SQLite read rows it does not return. */
export const READS_ON = [
  'where',
  'group',
  'having',
  'distinct',
  'window',
  'offset',
]
