import { describe, expect, it } from 'vitest'

import { isTimestampText } from '@/rules/isTimestampText.js'

describe('isTimestampText on dates', () => {
  it.each([
    '1.0.2',
    '1.3.2',
    '10.15.7',
    '13/13/26',
    '31.02',
    'Market 12',
    'Decision 4',
  ])('does not read the version or name %s as a date', (text) => {
    expect(isTimestampText(text)).toBe(false)
  })
  it.each([
    '07/10/2026',
    '10/31/2026',
    '2026-10-07',
    '7.10.2026',
    '07.10.26',
    '10/7/26',
    '26-10-07',
    'Oct 7',
    'October 7, 2026',
    '7 octubre 2026',
    'Sept. 3 2026',
  ])('reads %s as a date', (text) => {
    expect(isTimestampText(text)).toBe(true)
  })
})
