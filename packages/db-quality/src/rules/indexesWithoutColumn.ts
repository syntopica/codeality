import type { TableIndex } from '@/rules/TableIndex.js'

/** `indexes` after a column is dropped, or renamed when `to` is given; a partial index goes with a column of its condition. */
export const indexesWithoutColumn = (
  indexes: TableIndex[],
  column: string,
  to: string | undefined,
): TableIndex[] =>
  to === undefined
    ? indexes.filter(
        ({ columns, condition }) =>
          !columns.includes(column) && !condition?.includes(column),
      )
    : indexes.map((index) => ({
        ...index,
        columns: index.columns.map((name) => (name === column ? to : name)),
        ...(index.condition && {
          condition: index.condition.map((word) =>
            word === column ? to : word,
          ),
        }),
      }))
