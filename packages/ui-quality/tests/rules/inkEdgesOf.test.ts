import { inkEdgesOf } from '@/rules/inkEdgesOf.js'
import { elementBox } from '@tests/elementBox.js'
import { describe, expect, it } from 'vitest'

const main = elementBox({ id: 0, isMain: true, width: 1440, height: 900 })
const list = elementBox({ id: 1, parent: 0, x: 300, width: 600, text: 'Rows' })

describe('inkEdgesOf', () => {
  it.each([
    { x: -9999, y: 0 },
    { x: 0, y: -40 },
  ])('ignores a skip link parked at $x, $y', (place) => {
    const skip = elementBox({ id: 2, parent: 0, text: 'Skip', ...place })
    expect(inkEdgesOf(main, [main, list, skip])).toEqual({
      left: 300,
      right: 900,
    })
  })
  it('keeps ink that only bleeds past the left edge', () => {
    const image = elementBox({ id: 2, parent: 0, tag: 'img', x: -20 })
    expect(inkEdgesOf(main, [main, list, image])?.left).toBe(-20)
  })
})
