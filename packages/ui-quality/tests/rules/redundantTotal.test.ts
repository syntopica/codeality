import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { redundantTotal } from '@/rules/redundantTotal.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const box = (
  id: number,
  parent: number | null,
  tag: string,
  extra: Partial<ElementBox> = {},
): ElementBox => elementBox({ id, parent, tag, signature: tag, ...extra })

// 0 root > 1 body > 2 summary list > 3 row > 4 label, 5 amount (0,00 €)
const body = [
  box(0, null, 'section'),
  box(1, 0, 'div'),
  box(2, 1, 'div'),
  box(3, 2, 'div'),
  box(4, 3, 'span', { text: 'Base' }),
  box(5, 3, 'span', { text: '0,00 €' }),
]

describe('redundantTotal', () => {
  it('leaves a summary in an action footer alone', () => {
    const footer = [
      box(6, 0, 'footer'),
      box(7, 6, 'div'),
      box(8, 7, 'p'),
      box(9, 8, 'span', { text: 'Total' }),
      box(10, 8, 'span', { text: '0,00 €' }),
      box(11, 7, 'button', { text: 'Save', tappable: true }),
    ]
    expect(
      redundantTotal(snapshotOf([...body, ...footer]), ruleContext()),
    ).toEqual([])
  })
  it('keeps a subtotal that other lines follow before the total', () => {
    const summary = [
      box(6, 0, 'dl'),
      ...[
        ['Subtotal', '20,00 €'],
        ['Shipping', '5,00 €'],
        ['Total', '25,00 €'],
      ].flatMap(([name, amount], index) => [
        box(7 + index * 3, 6, 'div'),
        box(8 + index * 3, 7 + index * 3, 'dt', { text: name ?? '' }),
        box(9 + index * 3, 7 + index * 3, 'dd', { text: amount ?? '' }),
      ]),
    ]
    const item = body.map((entry) =>
      entry.id === 5 ? { ...entry, text: '20,00 €' } : entry,
    )
    expect(
      redundantTotal(snapshotOf([...item, ...summary]), ruleContext()),
    ).toEqual([])
  })
  it('flags a total that a payment or another section follows', () => {
    const line = (id: number, name: string) => [
      box(id, 0, 'div', { signature: name }),
      box(id + 1, id, 'span', { text: name }),
      box(id + 2, id, 'span', { text: '0,00 €' }),
    ]
    const count = (after: ElementBox[]) =>
      redundantTotal(
        snapshotOf([...body, ...line(6, 'Total'), ...after]),
        ruleContext(),
      ).length
    expect(count(line(9, 'Paid'))).toBe(1)
    const section = [
      box(9, 0, 'h2', { text: 'Services' }),
      box(10, 0, 'ul'),
      box(11, 10, 'li'),
      box(12, 11, 'span', { text: '0,00 €' }),
      ...line(13, 'Total'),
    ]
    expect(count(section)).toBe(2)
  })
  it('still flags a total under a one-item list', () => {
    const total = [
      box(6, 0, 'div'),
      box(7, 6, 'span', { text: 'Total' }),
      box(8, 6, 'span', { text: '0,00 €' }),
    ]
    expect(
      redundantTotal(snapshotOf([...body, ...total]), ruleContext()),
    ).toHaveLength(1)
  })
})
