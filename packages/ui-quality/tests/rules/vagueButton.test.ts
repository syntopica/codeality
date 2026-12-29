import { describe, expect, it } from 'vitest'

import { vagueButton } from '@/rules/vagueButton.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('vagueButton', () => {
  const dialog = elementBox({ id: 0, isDialog: true })
  const button = (id: number, text: string, parent: number | null = null) =>
    elementBox({ id, parent, tag: 'button', text, selector: text })
  const reported = (boxes: Parameters<typeof subjectsOf>[1]) =>
    subjectsOf(vagueButton, boxes, { enabled: ['vague-button'] })

  it('reports a caption that names no action', () => {
    expect(
      reported([dialog, button(1, 'Yes', 0), button(2, 'Cancel', 0)]),
    ).toEqual(['Yes'])
    expect(reported([button(1, 'Submit'), button(2, 'Send invite')])).toEqual([
      'Submit',
    ])
  })
  it('accepts the only button, and an answer to a question on the page', () => {
    expect(reported([dialog, button(1, 'OK', 0)])).toEqual([])
    expect(reported([button(1, 'Yes'), button(2, 'No')])).toEqual([])
  })
  it('counts a symbol button beside the vague one', () => {
    expect(reported([dialog, button(1, '×', 0), button(2, 'OK', 0)])).toEqual([
      'OK',
    ])
  })
  it('is off by default', () => {
    expect(
      subjectsOf(vagueButton, [button(1, 'Submit'), button(2, 'Cancel')]),
    ).toEqual([])
  })
})
