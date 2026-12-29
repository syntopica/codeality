import { describe, expect, it } from 'vitest'

import { AMOUNT_PATTERN } from '@/capture/AMOUNT_PATTERN.js'

describe('AMOUNT_PATTERN', () => {
  it('reads signed and priced figures', () => {
    for (const text of [
      '12',
      ' 1.234,50 € ',
      '-€ 3',
      '€ -3.00',
      '− 1 200',
      'EUR 1,000.5',
      '  42  USD  ',
    ])
      expect(text).toMatch(AMOUNT_PATTERN)
    for (const text of ['', '€', 'Alder 12', '12 rows'])
      expect(text).not.toMatch(AMOUNT_PATTERN)
  })

  it('rejects a long blank text without backtracking', () => {
    const started = performance.now()
    expect(`${' '.repeat(5000)}x`).not.toMatch(AMOUNT_PATTERN)
    expect(performance.now() - started).toBeLessThan(500)
  })
})
