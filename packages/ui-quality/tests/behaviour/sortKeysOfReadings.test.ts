import { describe, expect, it } from 'vitest'

import { columnOrderOf } from '@/behaviour/columnOrderOf.js'
import { sortKeysOfReadings } from '@/capture/sortKeysOfReadings.js'

const orderOf = (...dates: string[]) =>
  columnOrderOf(
    sortKeysOfReadings(dates.map((text) => ({ text, declaration: null }))),
  )

const JAN_5 = '01/05/2026'
const FEB_2 = '02/02/2026'

describe('a column of slash dates', () => {
  it('reads month first when one value only reads that way', () => {
    expect(orderOf(JAN_5, '01/31/2026', FEB_2)).toBe('asc')
    expect(orderOf('01/31/2026', JAN_5, FEB_2)).toBe('none')
  })

  it('keeps day first when one value only reads that way', () => {
    expect(orderOf('05/01/2026', '31/01/2026', FEB_2)).toBe('asc')
  })

  it('is not judged when both readings fit and disagree', () => {
    expect(orderOf(JAN_5, '02/01/2026')).toBe('flat')
  })

  it('is judged when both readings fit and agree', () => {
    expect(orderOf('01/01/2026', '03/03/2026', FEB_2)).toBe('none')
  })
})
