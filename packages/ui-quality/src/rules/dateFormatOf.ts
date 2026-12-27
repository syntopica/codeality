import { isMonthName } from '@/rules/isMonthName.js'

/**
 * How a text that is wholly a date writes it, or null for any other text. The
 * year and the length of the month name are not compared: a list may drop the
 * current year. Relative times have no format to compare.
 */
export const dateFormatOf = (text: string): string | null => {
  const date = text
    .trim()
    .toLowerCase()
    .replace(/[a-z]{3,}\.?/g, (word) => (isMonthName(word) ? 'M' : word))
  const formats: [string, RegExp][] = [
    ['ISO', /^\d{4}-\d{2}-\d{2}$/],
    ['slashes', /^\d{1,2}\/\d{1,2}\/(?:\d{2}|\d{4})$/],
    ['dots', /^\d{1,2}\.\d{1,2}\.\d{4}$/],
    ['dashes', /^\d{1,2}-\d{1,2}-\d{4}$/],
    ['month first', /^M \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?$/],
    [
      'day first',
      /^\d{1,2}(?:st|nd|rd|th)? (?:(?:of|de) )?M(?:(?:,| de)? \d{4})?$/,
    ],
  ]
  return formats.find(([, pattern]) => pattern.test(date))?.[0] ?? null
}
