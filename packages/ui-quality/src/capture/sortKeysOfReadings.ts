import { columnOrderOf } from '@/behaviour/columnOrderOf.js'
import { hasDecimalComma } from '@/behaviour/hasDecimalComma.js'
import { monthFirstOf } from '@/behaviour/monthFirstOf.js'
import type { SortKey } from '@/behaviour/SortKey.js'
import type { CellSortReading } from '@/capture/CellSortReading.js'
import { sortKeyFromReading } from '@/capture/sortKeyFromReading.js'

/**
 * The sort keys of a whole column, whose values settle each other: a decimal
 * comma, and whether slash dates put the month first. A column whose dates
 * read both ways and then run differently has no keys, so it is not judged.
 */
export const sortKeysOfReadings = (readings: CellSortReading[]): SortKey[] => {
  const decimalComma = readings.some(({ text }) => hasDecimalComma(text))
  const keys = (monthFirst: boolean) =>
    readings.map((reading) =>
      sortKeyFromReading(reading, decimalComma, monthFirst),
    )
  const known = monthFirstOf(readings.map(({ text }) => text))
  if (known !== null) return keys(known)
  const dayFirst = keys(false)
  return columnOrderOf(dayFirst) === columnOrderOf(keys(true))
    ? dayFirst
    : dayFirst.map(() => null)
}
