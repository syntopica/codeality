import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** The visible rows of a table that hold data cells, nested tables aside. */
export const bodyRowCountOf = (
  table: ElementBox,
  elements: ElementBox[],
): number => {
  const children = childrenIndexOf(elements)
  return descendantsOf(table, elements).filter(
    (row) =>
      row.tag === 'tr' &&
      ancestorsOf(row, elements).find(({ tag }) => tag === 'table') === table &&
      (children.get(row.id) ?? []).some(({ tag }) => tag === 'td'),
  ).length
}
