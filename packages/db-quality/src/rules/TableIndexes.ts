import type { TableIndex } from '@/rules/TableIndex.js'

/** The indexes and keys in place, by qualified table. */
export type TableIndexes = Map<string, TableIndex[]>
