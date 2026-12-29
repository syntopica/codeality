import { isMonthName } from '@/rules/isMonthName.js'

/** A date that names its month, in English or Spanish: "23 sep", "Oct 7, 2026", "7 de enero de 2026". */
export const isMonthDate = (text: string): boolean => {
  const dayFirst = /^\d{1,2}[\s-](?:de )?(\p{L}+\.?)(?:[\s-](?:de )?\d{2,4})?$/u
  const monthFirst = /^(\p{L}+\.?) \d{1,2}(?:, \d{4}| \d{4})?$/u
  const month = (dayFirst.exec(text) ?? monthFirst.exec(text))?.[1]
  return month !== undefined && isMonthName(month.toLowerCase())
}
