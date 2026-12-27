import { describe, expect, it } from 'vitest'

import { amountFormatOf } from '@/rules/amountFormatOf.js'

describe('amountFormatOf', () => {
  it.each([
    ['$1,250.00', 'currency first'],
    ['-€20', 'currency first'],
    ['980 USD', 'currency last'],
    ['1.250,00 €', 'currency last'],
    ['1,250', null],
    ['12 GB', null],
  ])('reads %s as %s', (text, format) => {
    expect(amountFormatOf(text)).toBe(format)
  })
})
