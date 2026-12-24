import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { textCramped } from '@/rules/textCramped.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

const avatar = (overrides: Partial<ElementBox> = {}) =>
  elementBox({
    id: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: [37, 99, 235, 1],
    text: 'MW',
    lines: 1,
    textLeft: 5,
    textRight: 27,
    ...overrides,
  })

describe('textCramped on avatars', () => {
  it('accepts initials centred in a circle, its own or in a span', () => {
    expect(subjectsOf(textCramped, [avatar()])).toEqual([])
    expect(
      subjectsOf(textCramped, [
        avatar({ text: '', lines: 0 }),
        avatar({
          id: 1,
          parent: 0,
          width: 22,
          borderRadius: 0,
          backgroundColor: null,
        }),
      ]),
    ).toEqual([])
  })
  it.each([
    ['a square card', { borderRadius: 4 }],
    ['a pill', { width: 60, textRight: 55 }],
    ['a word in a circle', { text: 'Beta' }],
    ['a count that touches the circle', { textLeft: 1, textRight: 31 }],
    ['initials pushed to one side', { textLeft: 1, textRight: 23 }],
  ])('still reports %s', (_name, overrides) => {
    expect(subjectsOf(textCramped, [avatar(overrides)])).toEqual(['#e0'])
  })
})
