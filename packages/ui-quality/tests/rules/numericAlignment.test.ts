import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { numericAlignment } from '@/rules/numericAlignment.js'
import { rows } from '@tests/rows.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const amounts = ['1,250.00 €', '87.50 €', '12,004.10 €', '3.00 €']

/** The rows fixture with the second column restyled, cell by cell. */
const table = (
  cell: (text: string, index: number) => { x: number; width: number },
  style: Partial<ElementBox> = {},
): ElementBox[] =>
  rows(
    amounts.map((amount, index) => [
      { x: 0, text: `Client ${String(index)}` },
      { ...cell(amount, index), text: amount },
    ]),
  ).map((box) => (box.signature === 'span.c1' ? { ...box, ...style } : box))

const messagesOf = (elements: ElementBox[]) =>
  numericAlignment(snapshotOf(elements), ruleContext()).map(
    (finding) => finding.message,
  )

describe('numericAlignment', () => {
  it('leaves a column of version numbers alone', () => {
    const versions = ['1.0.2', '1.1.2', '10.15.7', '1.3.2']
    const boxes = table(() => ({ x: 200, width: 60 })).map((box) =>
      amounts.includes(box.text)
        ? {
            ...box,
            text: versions[amounts.indexOf(box.text)] ?? '',
            textLength: 6,
            tabularDigits: false,
          }
        : box,
    )
    expect(messagesOf(boxes)).toEqual([])
  })
  it.each([
    ['slash dates', ['1/2/2026', '12/12/2026', '02/03/2026', '3/11/2026']],
    ['ISO dates', ['2026-01-01', '2026-02-02', '2026-03-03', '2026-04-04']],
    ['dot dates', ['1.2.2026', '12.12.2026', '02.03.2026', '3.11.2026']],
    ['clock times', ['09:30', '10:45', '11:30', '12:00']],
    [
      'reference codes',
      [
        'A10600265300615322T',
        'B10600265300615322T',
        'C10600265300615322T',
        'D10600265300615322T',
      ],
    ],
  ])('accepts %s without quantity alignment requirements', (_label, values) => {
    const elements = rows(
      values.map((text) => [{ x: 0, text, width: text.length * 8 }]),
    ).map((box) => ({ ...box, textAlign: 'left', tabularDigits: false }))
    expect(messagesOf(elements)).toEqual([])
  })

  it('reports amounts hung from the left edge', () => {
    const [message] = messagesOf(
      table((amount) => ({ x: 200, width: amount.length * 8 })),
    )
    expect(message).toContain(
      'column 2 holds numbers, but its values are left-aligned',
    )
  })
  it('reports a full-width cell left-aligned by text-align, and proportional digits', () => {
    const [message] = messagesOf(
      table(() => ({ x: 200, width: 120 }), {
        textAlign: 'start',
        tabularDigits: false,
      }).map((box) => ({
        ...box,
        textLeft: 200,
        textRight: 200 + box.textLength * 8,
      })),
    )
    expect(message).toContain('left-aligned')
    expect(message).toContain('proportional')
  })
  it('accepts digits on the right edge of cells whose text-align says start', () => {
    const flexEnd = table(() => ({ x: 200, width: 120 }), {
      display: 'flex',
    }).map((box) => ({
      ...box,
      textLeft: 320 - box.textLength * 8,
      textRight: 320,
    }))
    expect(messagesOf(flexEnd)).toEqual([])
  })
  it('accepts right-aligned tabular amounts and text columns', () => {
    expect(
      messagesOf(
        table((amount) => ({
          x: 320 - amount.length * 8,
          width: amount.length * 8,
        })),
      ),
    ).toEqual([])
    expect(
      messagesOf(table(() => ({ x: 200, width: 120 }), { textAlign: 'right' })),
    ).toEqual([])
  })
})
