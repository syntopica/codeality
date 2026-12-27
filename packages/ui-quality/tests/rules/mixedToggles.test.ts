import { describe, expect, it } from 'vitest'

import { mixedToggles } from '@/rules/mixedToggles.js'
import { elementBox } from '@tests/elementBox.js'
import { listOf } from '@tests/listOf.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('mixedToggles', () => {
  const box = { tag: 'button', role: 'switch' }
  const check = { tag: 'input', inputType: 'checkbox' }

  it('reports rows that switch things on in different ways', () => {
    expect(
      subjectsOf(
        mixedToggles,
        listOf(3, (index) => (index === 1 ? check : box)),
      ),
    ).toHaveLength(1)
    expect(
      subjectsOf(
        mixedToggles,
        listOf(3, () => box),
      ),
    ).toEqual([])
  })
  it('accepts a selection checkbox beside the switch of each row', () => {
    const rows = listOf(3, () => box).flatMap((item) =>
      item.tag === 'li'
        ? [item, elementBox({ id: item.id + 100, parent: item.id, ...check })]
        : [item],
    )
    expect(subjectsOf(mixedToggles, rows)).toEqual([])
  })
})
