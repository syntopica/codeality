import { MONTH_NAMES } from '@/rules/MONTH_NAMES.js'

/** A lowercase month, whole or cut to three letters, with or without its full stop; "sept" too. */
export const isMonthName = (word: string): boolean => {
  const bare = word.replace(/\.$/, '')
  return (
    bare === 'sept' ||
    MONTH_NAMES.some((name) => bare === name || bare === name.slice(0, 3))
  )
}
