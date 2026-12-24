import type { TableIndex } from '@/rules/TableIndex.js'

/** `indexes` after a constraint is dropped, or renamed when `to` is given. */
export const indexesWithoutConstraint = (
  indexes: TableIndex[],
  constraint: string,
  to: string | undefined,
): TableIndex[] =>
  to === undefined
    ? indexes.filter(({ name }) => name !== constraint)
    : indexes.map((index) =>
        index.name === constraint ? { ...index, name: to } : index,
      )
