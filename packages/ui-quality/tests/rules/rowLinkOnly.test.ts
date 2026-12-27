import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { rowLinkOnly } from '@/rules/rowLinkOnly.js'
import { listOf } from '@tests/listOf.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const link =
  (overrides: Partial<ElementBox> = {}) =>
  () => ({
    tag: 'a',
    tappable: true,
    tapWidth: 40,
    text: 'View',
    ...overrides,
  })
const count = (boxes: ElementBox[]) =>
  rowLinkOnly(snapshotOf(boxes), ruleContext()).length

describe('rowLinkOnly', () => {
  it.each(['View', 'View details', 'Ver ficha', 'Abrir →'])(
    'reports four rows whose only target says "%s"',
    (text) => {
      expect(count(listOf(4, link({ text })))).toBe(1)
    },
  )
  it('accepts three rows, a named action, a stretched link and a row that is pressed', () => {
    expect(count(listOf(3, link()))).toBe(0)
    expect(count(listOf(4, link({ text: 'Download' })))).toBe(0)
    expect(count(listOf(4, link({ tapWidth: 600 })))).toBe(0)
    expect(count(listOf(4, link(), { cursor: 'pointer' }))).toBe(0)
  })
  it('accepts tall cards and rows with a second target', () => {
    const tall = listOf(4, link()).map((box) =>
      box.tag === 'li' ? { ...box, y: box.y * 5, height: 240 } : box,
    )
    expect(count(tall)).toBe(0)
    const boxes = listOf(4, link())
    const second = boxes
      .filter((box) => box.tag === 'li')
      .map((row, index) => ({
        ...row,
        id: boxes.length + index,
        parent: row.id,
        tag: 'button',
        signature: 'button',
        tappable: true,
      }))
    expect(count([...boxes, ...second])).toBe(0)
  })
})
