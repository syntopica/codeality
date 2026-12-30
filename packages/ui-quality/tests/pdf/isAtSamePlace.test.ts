import { describe, expect, it } from 'vitest'

import { isAtSamePlace } from '@/pdf/isAtSamePlace.js'

const at = (text: string) => ({
  text,
  left: 500,
  right: 540,
  baseline: 20,
  size: 8,
})

describe('isAtSamePlace', () => {
  it('takes a repeated text or a page number for running, not two amounts', () => {
    const same = [
      ['Alder Workshop', 'Alder Workshop'],
      ['Page 1', 'Page 2'],
      ['1 / 2', '2 / 2'],
      ['30/12/2026', '30/12/2026'],
    ]
    const different = [
      ['12.50', '7.00'],
      ['01/02/2026', '15/02/2026'],
    ]
    const judge = ([a = '', b = '']: string[]) => isAtSamePlace(at(a), at(b))
    expect(same.map(judge)).toEqual(same.map(() => true))
    expect(different.map(judge)).toEqual(different.map(() => false))
  })
})
