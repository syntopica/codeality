import { describe, expect, it } from 'vitest'

import { lineLength } from '@/rules/lineLength.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

describe('lineLength', () => {
  const paragraph = (measureCh: number, overrides = {}) =>
    elementBox({
      id: 0,
      tag: 'p',
      text: 'Words',
      textLength: 300,
      lines: 3,
      measureCh,
      contentWidth: 1200,
      textLeft: 0,
      textRight: 1190,
      ...overrides,
    })
  it('reports a wrapped paragraph over 80ch', () => {
    expect(
      lineLength(snapshotOf([paragraph(120)]), ruleContext()),
    ).toHaveLength(1)
  })
  it('counts the links and emphasis that fill the lines', () => {
    const lead = elementBox({
      id: 1,
      parent: 0,
      tag: 'b',
      display: 'inline',
      lines: 1,
      textLeft: 20,
      textRight: 1190,
    })
    const own = paragraph(120, { textRight: 500 })
    expect(lineLength(snapshotOf([own, lead]), ruleContext())).toHaveLength(1)
  })
  it('accepts short lines split by <br> in a wide paragraph', () => {
    expect(
      lineLength(
        snapshotOf([paragraph(140, { textRight: 170 })]),
        ruleContext(),
      ),
    ).toEqual([])
  })
  it('accepts 80ch or fewer, other tags and text in a table', () => {
    expect(lineLength(snapshotOf([paragraph(80)]), ruleContext())).toEqual([])
    expect(
      lineLength(snapshotOf([paragraph(120, { tag: 'div' })]), ruleContext()),
    ).toEqual([])
    const cell = elementBox({ id: 0, tag: 'td' })
    expect(
      lineLength(
        snapshotOf([cell, paragraph(120, { id: 1, parent: 0 })]),
        ruleContext(),
      ),
    ).toEqual([])
  })
})
