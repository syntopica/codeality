import { cteNames } from '@/adapters/sqlite/cteNames.js'
import type { SourceText } from '@/adapters/sqlite/SourceText.js'
import { sqlSources } from '@/adapters/sqlite/sqlSources.js'

/** The text of every view a statement reads, directly or through another view: SQLite plans show the aliases written in there. */
export const viewTexts = (
  statement: string,
  views: Map<string, string>,
): SourceText[] => {
  const read = new Map<string, string>()
  const pending = [statement]
  for (const text of pending)
    for (const { target } of sqlSources(text)) {
      const sql = views.get(target)
      if (sql === undefined || read.has(target)) continue
      read.set(target, sql)
      pending.push(sql)
    }
  return [...read.values()].map((sql) => ({ sql, ctes: cteNames(sql) }))
}
