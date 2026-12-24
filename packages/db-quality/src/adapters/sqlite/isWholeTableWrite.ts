import { topLevelWordEnd } from '@/sql/topLevelWordEnd.js'

/**
 * A DELETE or UPDATE with no WHERE of its own: it touches every row on
 * purpose, so its full scan is the operation itself and no index could narrow
 * it. A WHERE inside a subquery of the SET list filters that subquery, and
 * says nothing about the rows written.
 */
export const isWholeTableWrite = (statement: string): boolean =>
  /^(?:delete|update)\b/i.test(statement) &&
  topLevelWordEnd(statement, 'where') === undefined
