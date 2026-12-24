import { AMOUNT_TEXT } from '@/behaviour/AMOUNT_TEXT.js'

/**
 * The number a cell shows, with its currency, unit and grouping removed, or
 * null when it is not one. The last of "," and "." is the decimal mark, except
 * a lone one before exactly three digits, which groups thousands: "1.234", and
 * "1,234" unless the column writes decimals with a comma.
 */
export const numberOf = (
  text: string,
  decimalComma: boolean,
): number | null => {
  const bare = text.replace(/[^\d,.\-+]/g, '')
  if (!AMOUNT_TEXT.test(text)) return null
  const lastComma = bare.lastIndexOf(',')
  const lastDot = bare.lastIndexOf('.')
  const grouped =
    /^[-+]?[1-9]\d{0,2}(?:\.\d{3})+$/.test(bare) ||
    (!decimalComma && /^[-+]?[1-9]\d{0,2}(?:,\d{3})+$/.test(bare))
  const lastMark = lastComma > lastDot ? ',' : '.'
  const decimalMark =
    grouped || Math.max(lastComma, lastDot) < 0 ? null : lastMark
  const grouping = decimalMark === ',' ? /\./g : /,/g
  const normalized = bare
    .replace(decimalMark === null ? /[.,]/g : grouping, '')
    .replace(',', '.')
  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}
