import { DAY_MONTH_YEAR } from '@/behaviour/DAY_MONTH_YEAR.js'

/** The sortable YYYYMMDD of a slash date, or null for any other text. */
export const slashDateKeyOf = (
  text: string,
  monthFirst: boolean,
): number | null => {
  const match = DAY_MONTH_YEAR.exec(text)
  if (!match) return null
  const [, first = '', second = '', year = ''] = match
  const [day, month] = monthFirst ? [second, first] : [first, second]
  return Number(`${year}${month.padStart(2, '0')}${day.padStart(2, '0')}`)
}
