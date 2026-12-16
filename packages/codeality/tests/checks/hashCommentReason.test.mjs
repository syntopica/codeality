import { describe, expect, it } from 'vitest'

import { hashCommentReason } from '../../src/config/hashCommentReason.mjs'

const text = `# about the list
ignore = [
  "A1",
  # two related rules
  "B1",
  "B2",
  "C1",  # trailing

  "D1",
]`

describe('hashCommentReason', () => {
  it.each([
    ['the comment of a list is not its entries’ reason', 3, null],
    ['a comment above', 5, 'two related rules'],
    ['a comment above the block of entries', 6, 'two related rules'],
    ['a trailing comment first', 7, 'trailing'],
    ['a blank line ends the block', 9, null],
  ])('%s', (_name, line, reason) => {
    expect(hashCommentReason(text, line)).toBe(reason)
  })
})
