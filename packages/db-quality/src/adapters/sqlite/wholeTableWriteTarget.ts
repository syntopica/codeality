import { isWholeTableWrite } from '@/adapters/sqlite/isWholeTableWrite.js'
import { sqlSources } from '@/adapters/sqlite/sqlSources.js'

/** The names a plan may give the table an UPDATE or DELETE with no WHERE writes, its alias first; undefined for any other statement. */
export const wholeTableWriteTarget = (
  statement: string,
): string[] | undefined => {
  if (!isWholeTableWrite(statement)) return undefined
  const [written] = sqlSources(statement)
  return written && [written.shown, written.target]
}
