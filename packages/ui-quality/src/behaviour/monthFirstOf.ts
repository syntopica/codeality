import { DAY_MONTH_YEAR } from '@/behaviour/DAY_MONTH_YEAR.js'

/**
 * Whether a column writes its slash dates month first, judged from the values
 * that only read one way. Null when none does.
 */
export const monthFirstOf = (cells: string[]): boolean | null => {
  const dates = cells.flatMap((cell) => {
    const match = DAY_MONTH_YEAR.exec(cell.trim())
    return match ? [{ first: Number(match[1]), second: Number(match[2]) }] : []
  })
  if (dates.some(({ second }) => second > 12)) return true
  return dates.some(({ first }) => first > 12) ? false : null
}
