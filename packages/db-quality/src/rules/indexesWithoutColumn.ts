import type { TableIndex } from '@/rules/TableIndex.js'

/** `indexes` after a column is dropped, or renamed when `to` is given. */
export const indexesWithoutColumn = (
  indexes: TableIndex[],
  column: string,
  to: string | undefined,
): TableIndex[] =>
  to === undefined
    ? indexes.filter(({ columns }) => !columns.includes(column))
    : indexes.map((index) => ({
        ...index,
        columns: index.columns.map((name) => (name === column ? to : name)),
      }))
