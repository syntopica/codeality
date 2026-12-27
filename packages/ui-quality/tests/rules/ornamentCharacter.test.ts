import { describe, expect, it } from 'vitest'

import { ornamentCharacter } from '@/rules/ornamentCharacter.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('ornamentCharacter', () => {
  it.each([
    ['h1', '¶ Returns', 1],
    ['button', '✦ Generate', 1],
    ['h2', '§ 4 Liability', 0],
    ['h2', '¶', 0],
    ['p', '¶ Returns', 0],
  ])('judges a %s that says "%s"', (tag, text, reported) => {
    expect(
      subjectsOf(ornamentCharacter, [elementBox({ id: 0, tag, text })]),
    ).toHaveLength(reported)
  })
})
