import { describe, expect, it } from 'vitest'

import { descendantsOf } from '@/rules/descendantsOf.js'
import { elementBox } from '@tests/elementBox.js'

describe('descendantsOf', () => {
  const elements = [null, 0, 1, 1, 0, 4].map((parent, id) =>
    elementBox({ id, parent }),
  )
  const idsUnder = (id: number) =>
    descendantsOf(elementBox({ id }), elements).map((element) => element.id)

  it('lists every level in document order, without the root', () => {
    expect(idsUnder(0)).toEqual([1, 2, 3, 4, 5])
    expect(idsUnder(1)).toEqual([2, 3])
  })

  it('is empty for a leaf', () => {
    expect(idsUnder(5)).toEqual([])
  })
})
