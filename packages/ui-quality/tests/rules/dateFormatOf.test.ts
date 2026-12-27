import { describe, expect, it } from 'vitest'

import { dateFormatOf } from '@/rules/dateFormatOf.js'

describe('dateFormatOf', () => {
  it.each([
    ['2027-01-06', 'ISO'],
    ['5/1/2027', 'slashes'],
    ['05.01.2027', 'dots'],
    ['05-01-2027', 'dashes'],
    ['Jan 4, 2027', 'month first'],
    ['January 4', 'month first'],
    ['4 Jan 2027', 'day first'],
    ['7th of January', 'day first'],
    ['7 de enero de 2027', 'day first'],
    ['Sept 7', 'month first'],
    ['2 days ago', null],
    ['1.2.3', null],
    ['Marble 4', null],
  ])('reads %s as %s', (text, format) => {
    expect(dateFormatOf(text)).toBe(format)
  })
})
