import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { squeezedLineFinding } from '@/rules/squeezedLineFinding.js'
import { elementBox } from '@tests/elementBox.js'

const line = {
  text: 'Preview',
  lines: 1,
  fontSize: 13,
  lineHeight: 19.5,
}
const inBox = (box: Partial<ElementBox>, between: Partial<ElementBox> = {}) => {
  const text = elementBox({ id: 2, parent: 1, ...line })
  return squeezedLineFinding(text, [
    elementBox({ id: 0, overflowY: 'hidden', clientHeight: 9, ...box }),
    elementBox({ id: 1, parent: 0, ...between }),
    text,
  ])
}

describe('squeezedLineFinding', () => {
  it('reports a line in a clipped box lower than its glyphs', () => {
    expect(inBox({})?.message).toContain('9px high and cuts the 13px line')
  })
  it('accepts a whole line, a collapsed box and a scroller between', () => {
    expect(inBox({ clientHeight: 19 })).toBeNull()
    expect(inBox({ clientHeight: 1 })).toBeNull()
    expect(inBox({ overflowY: 'visible' })).toBeNull()
    expect(inBox({}, { overflowY: 'auto' })).toBeNull()
  })
})
