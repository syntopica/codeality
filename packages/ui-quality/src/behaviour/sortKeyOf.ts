import { amountSortKeyOf } from '@/behaviour/amountSortKeyOf.js'
import { EMPTY_CELL } from '@/behaviour/EMPTY_CELL.js'
import { slashDateKeyOf } from '@/behaviour/slashDateKeyOf.js'
import type { SortKey } from '@/behaviour/SortKey.js'

/**
 * What a person reads a cell as when judging whether a column is sorted.
 * `decimalComma` says that other cells of the column write decimals with a
 * comma, which settles what "1,234" is; `monthFirst`, that they write slash
 * dates month first.
 */
export const sortKeyOf = (
  cell: string,
  decimalComma = false,
  monthFirst = false,
): SortKey => {
  const text = cell.replace(/\s+/g, ' ').trim()
  if (EMPTY_CELL.test(text)) return null
  const date = slashDateKeyOf(text, monthFirst)
  if (date !== null) return date
  if (/^\d{4}-\d{2}-\d{2}/.test(text))
    return Number(text.slice(0, 10).replaceAll('-', ''))
  if (/^\d{4}-\d{2}$/.test(text)) return Number(`${text.replace('-', '')}00`)
  return amountSortKeyOf(cell, text, decimalComma)
}
