import { describe, expect, it } from 'vitest'

import { hexToRgba } from '@/color/hexToRgba.js'
import type { ElementBox } from '@/model/ElementBox.js'
import { purpleGradient } from '@/rules/purpleGradient.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('purpleGradient', () => {
  const PURPLE = hexToRgba('#7c3aed')
  const BLUE = hexToRgba('#4338ca')
  const surface = {
    width: 160,
    height: 44,
    hasGradient: true,
    gradientStops: [PURPLE, BLUE],
  }
  const reported = (box: Partial<ElementBox>) =>
    subjectsOf(purpleGradient, [elementBox({ id: 0, ...surface, ...box })])
      .length

  it('reports a button, a card and a big surface', () => {
    expect(reported({ tag: 'button', text: 'Upgrade' })).toBe(1)
    expect(reported({ borderRadius: 12, padding: [24, 24, 24, 24] })).toBe(1)
    expect(reported({ width: 1440, height: 600 })).toBe(1)
  })
  it('accepts a small mark and another colour', () => {
    expect(reported({ width: 8, height: 8 })).toBe(0)
    expect(
      reported({ tag: 'button', gradientStops: [hexToRgba('#15803d')] }),
    ).toBe(0)
  })
})
