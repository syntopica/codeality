import { buttonGap } from '@/rules/buttonGap.js'
import { elementBox } from '@tests/elementBox.js'
import { describe, expect, it } from 'vitest'

describe('buttonGap', () => {
  it.each([
    [48, 0, 8],
    [0, 47, 7],
    [-44, 0, 4],
    [0, -40, 0],
    [41, 41, Infinity],
    [39, 0, Infinity],
  ])('measures facing edges at (%d, %d) in either order', (x, y, gap) => {
    const origin = elementBox({ id: 0, x: 0, y: 0, width: 40, height: 40 })
    const neighbor = elementBox({ id: 1, x, y, width: 40, height: 40 })
    expect(buttonGap(origin, neighbor)).toBe(gap)
    expect(buttonGap(neighbor, origin)).toBe(gap)
  })
})
