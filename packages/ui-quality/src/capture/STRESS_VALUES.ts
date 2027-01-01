import type { StressName } from '@/model/StressName.js'

/** The value each stress writes; an amount keeps the currency the row had. */
export const STRESS_VALUES: Record<StressName, string> = {
  'long name':
    'Maximiliana Alexandrina Worthington-Featherstonehaugh of the Northern Cooperative Society',
  'unbroken word': 'UnbrokenCustomerReference'.repeat(10),
  emoji: 'Zo\u00EB \u{1F680}\u{1F389} \u6F22\u5B57 \u2705',
  'empty value': '',
  'maximum amount': '9,999,999,999.99',
  'negative amount': '-9,999,999,999.99',
  'zero amount': '0.00',
}
