import { describe, expect, it } from 'vitest'

import { stockPhrase } from '@/rules/stockPhrase.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('stockPhrase', () => {
  const enabled = ['stock-phrase']
  const reported = (text: string, tag = 'p') =>
    subjectsOf(stockPhrase, [elementBox({ id: 0, tag, text })], { enabled })
      .length

  it.each([
    'Seamlessly sync your files',
    'A game-changing editor',
    'Unlock the power of data',
    'Lleva tu equipo al siguiente nivel',
  ])('reports "%s"', (text) => {
    expect(reported(text)).toBe(1)
  })
  it.each(['Unlock the door', 'Two seams', 'Elevate permissions'])(
    'leaves "%s" alone',
    (text) => {
      expect(reported(text)).toBe(0)
    },
  )
  it('leaves code alone, and is off by default', () => {
    expect(reported('seamless', 'code')).toBe(0)
    expect(
      subjectsOf(stockPhrase, [elementBox({ id: 0, text: 'Seamless sync' })]),
    ).toEqual([])
  })
})
