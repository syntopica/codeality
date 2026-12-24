import { AGGREGATE_CALL } from '@/adapters/sqlite/AGGREGATE_CALL.js'
import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import { READS_ON } from '@/adapters/sqlite/READS_ON.js'
import { sqlSources } from '@/adapters/sqlite/sqlSources.js'
import { targetOfSource } from '@/adapters/sqlite/targetOfSource.js'
import { topLevelWordEnd } from '@/sql/topLevelWordEnd.js'

/** A SELECT straight from one table, with nothing that reads more rows than it returns: no filter, grouping, aggregate, OFFSET or subquery. */
export const isUnfilteredRead = (
  text: string,
  names: DatabaseNames,
): boolean => {
  const [source] = sqlSources(text).filter(({ listed }) => !listed)
  return (
    /^\s*select\b/i.test(text) &&
    text.match(/\bselect\b/gi)?.length === 1 &&
    !AGGREGATE_CALL.test(text) &&
    READS_ON.every((word) => topLevelWordEnd(text, word) === undefined) &&
    source !== undefined &&
    typeof targetOfSource(source, new Set(), names) === 'object'
  )
}
