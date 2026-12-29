import { AMOUNT_VALUE_TEXT } from '@/rules/AMOUNT_VALUE_TEXT.js'
import { DATE_TEXT } from '@/rules/DATE_TEXT.js'
import { DOCUMENT_NUMBER_TEXT } from '@/rules/DOCUMENT_NUMBER_TEXT.js'
import { isMonthDate } from '@/rules/isMonthDate.js'

/**
 * Whether the whole text is a date, an amount, a percentage or a document
 * number: data that reads as other data when a part of it is missing. A lone
 * one or two digit count is left out.
 */
export const isDataValue = (text: string): boolean => {
  if ((text.match(/\d/g)?.length ?? 0) === 0) return false
  if (DOCUMENT_NUMBER_TEXT.test(text) && /\d\D*\d\D*\d/.test(text)) return true
  const moment = text.replace(/,?\s\d{1,2}:\d{2}(?::\d{2})?$/, '')
  if (DATE_TEXT.test(moment) || isMonthDate(moment)) return true
  const amount = text
    .replace(/^\((.+)\)$/, '$1')
    .replace(/^(?:EUR|USD|GBP|CHF)\s?/, '')
    .replace(/^([€$£¥])\s?[-−]/, '$1')
  return AMOUNT_VALUE_TEXT.test(amount) && /[€$£¥%.,]|\d{3}|[A-Z]{3}/.test(text)
}
