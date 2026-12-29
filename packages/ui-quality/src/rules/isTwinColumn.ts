import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { MIN_TWIN_COLUMN_ROWS } from '@/rules/MIN_TWIN_COLUMN_ROWS.js'
import { soleTextOf } from '@/rules/soleTextOf.js'

/**
 * Whether `parent` is a table row whose column at `index` and the next one are
 * one column rendered twice: equal on every row, over values that mostly differ. Two plans that
 * include the same things agree on every row too, over a handful of values.
 */
export const isTwinColumn = (
  parent: ElementBox,
  index: number,
  elements: ElementBox[],
): boolean => {
  if (parent.tag !== 'tr' && parent.role !== 'row') return false
  const rows = childrenIndexOf(elements).get(parent.parent ?? -1) ?? []
  const pairs = rows.flatMap((row) => {
    const cells = childrenIndexOf(elements).get(row.id) ?? []
    const [one, other] = [cells[index], cells[index + 1]]
    // A header row names the columns, so its two names differ.
    if (!one || !other || one.tag === 'th' || other.tag === 'th') return []
    if (one.role === 'columnheader') return []
    return [
      [soleTextOf(one, elements)?.text, soleTextOf(other, elements)?.text],
    ]
  })
  const values = new Set(pairs.map(([one]) => one)).size
  return (
    pairs.every(([one, other]) => one !== undefined && one === other) &&
    values >= MIN_TWIN_COLUMN_ROWS &&
    values * 2 > pairs.length
  )
}
