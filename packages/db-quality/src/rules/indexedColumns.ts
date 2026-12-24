import { effectiveIndexes } from '@/rules/effectiveIndexes.js'
import type { TableKnowledge } from '@/rules/TableKnowledge.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** Every table the migrations leave in place, mapped to the columns they index or constrain unique. */
export const indexedColumns = (
  set: MigrationFile[],
): Map<string, TableKnowledge> =>
  new Map(
    [...effectiveIndexes(set)].map(([table, indexes]) => {
      const single = indexes.filter(
        ({ columns, unique }) => unique && columns.length === 1,
      )
      const leading = (list: typeof indexes): Set<string> =>
        new Set(list.flatMap(({ columns }) => columns[0] ?? []))
      return [table, { indexed: leading(indexes), unique: leading(single) }]
    }),
  )
