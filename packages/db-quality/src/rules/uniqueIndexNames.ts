import { effectiveIndexes } from '@/rules/effectiveIndexes.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'

/** The unique indexes and keys the migrations leave in place, as `schema.index`. */
export const uniqueIndexNames = (set: MigrationFile[]): Set<string> =>
  new Set(
    [...effectiveIndexes(set)].flatMap(([table, indexes]) =>
      indexes
        .filter(({ unique }) => unique)
        .map(({ name }) => `${table.slice(0, table.indexOf('.'))}.${name}`),
    ),
  )
