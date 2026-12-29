import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { valueTruncated } from '@/rules/valueTruncated.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const CUT: Partial<ElementBox> = {
  overflowX: 'hidden',
  textOverflow: 'ellipsis',
  clientWidth: 60,
  scrollWidth: 120,
}
const DATE = '2026-12-28'
const count = (boxes: ElementBox[]) =>
  valueTruncated(snapshotOf(boxes), ruleContext()).length
const cut = (text: string, overrides: Partial<ElementBox> = {}) =>
  count([elementBox({ id: 0, text, ...CUT, ...overrides })])

describe('valueTruncated', () => {
  it.each([
    DATE,
    '28/12/2026',
    '28 dic 2026',
    'Dec 28, 2026',
    '28/12/2026, 14:30',
    '900.000,00 €',
    '-$1,200',
    'EUR 45.10',
    '(1,234.00)',
    '21%',
    'INV-2026-000123',
    'F2026/0012',
    'FAC 2026/12',
    '#10482',
  ])('reports a cut "%s"', (text) => {
    expect(cut(text)).toBe(1)
  })
  it.each([
    'Mediterranean Logistics Holdings',
    'Invoice 2026-000123 for March',
    'ISO9',
    'Room 101',
    '12',
    '3 items',
  ])('leaves a cut "%s" alone', (text) => {
    expect(cut(text)).toBe(0)
  })
  it('leaves a whole value alone, a title or not', () => {
    expect(cut(DATE, { scrollWidth: 60 })).toBe(0)
    expect(cut(DATE, { overflowX: 'visible' })).toBe(0)
    expect(cut(DATE, { hasTitle: true })).toBe(1)
  })
  it('reads the value from a child of the box that cuts it', () => {
    expect(
      count([
        elementBox({ id: 0, ...CUT }),
        elementBox({ id: 1, parent: 0, tag: 'a', text: 'INV-2026-000123' }),
      ]),
    ).toBe(1)
  })
})
