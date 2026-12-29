import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { moneyWithoutUnit } from '@/rules/moneyWithoutUnit.js'
import { elementBox } from '@tests/elementBox.js'
import { rows } from '@tests/rows.js'
import { subjectsOf } from '@tests/subjectsOf.js'

const FIGURES = ['4,20', '10,50', '1.505,69']

/** Rows of a name and an amount at x 300, each with a sign that ends or starts at `signX`. */
const list = (sign: string, signX: number) =>
  rows(
    FIGURES.map((figure) => [
      { x: 0, text: 'Coffee' },
      { x: signX, text: sign, width: 10 },
      { x: 300, text: figure, width: 60 },
    ]),
  ).map((box) => ({
    ...box,
    textLeft: box.x,
    textRight: box.x + box.width,
  }))

describe('moneyWithoutUnit', () => {
  it.each([
    ['a sign before the figure', '€', 288],
    ['a sign after the figure', '€', 362],
    ['a currency code', 'EUR', 364],
    ['a dollar sign with its country', 'US$', 288],
    ['a rate', '€/kg', 362],
    ['a sign after a count', '2 × €', 288],
  ])('accepts %s in another element', (_label, sign, x) => {
    expect(subjectsOf(moneyWithoutUnit, list(sign, x))).toEqual([])
  })
  it.each([
    ['no sign', 'x', 288],
    ['a sign far from the figure', '€', 100],
    ['another amount beside the figure', '12 €', 288],
    ['another amount after its sign', '€12', 288],
  ])('reports figures with %s', (_label, sign, x) => {
    expect(subjectsOf(moneyWithoutUnit, list(sign, x))).toEqual(['ul'])
  })
  /** The list after `before`, all inside `frame`, ids in document order. */
  const inFrame = (
    frame: Partial<ElementBox>,
    before: Partial<ElementBox>[],
  ) => {
    const offset = before.length + 1
    const [root, ...rest] = list('x', 100).map((box) => ({
      ...box,
      id: box.id + offset,
      parent: box.parent === null ? 0 : box.parent + offset,
    }))
    return [
      elementBox({ id: 0, tag: 'div', ...frame }),
      ...before.map((box, index) =>
        elementBox({ id: index + 1, parent: 0, ...box }),
      ),
      ...(root ? [root, ...rest] : []),
    ]
  }
  const CARD = { borderRadius: 8 }
  it.each([
    ['the card title', CARD, [{ tag: 'h3', text: 'Fees (EUR)' }], []],
    ['a card title without one', CARD, [{ tag: 'h3', text: 'Fees' }], ['ul']],
    [
      'the title of an earlier section',
      CARD,
      [
        { tag: 'h2', text: 'Save 20%' },
        { tag: 'h2', text: 'Fees' },
      ],
      ['ul'],
    ],
    [
      'the page heading',
      { tag: 'main', isMain: true },
      [{ tag: 'h1', text: 'Plans from $9' }],
      ['ul'],
    ],
  ])(
    'reads the unit from %s only when it titles the card',
    (_name, frame, before, expected) => {
      // The titles sit in their own box, as a card header does.
      const boxes = inFrame(frame, [
        { tag: 'div' },
        ...before.map((box) => ({ ...box, parent: 1 })),
        { tag: 'div' },
      ])
      const body = before.length + 2
      expect(
        subjectsOf(
          moneyWithoutUnit,
          boxes.map((box) =>
            box.tag === 'ul' ? { ...box, parent: body } : box,
          ),
        ),
      ).toEqual(expected)
    },
  )
  it('reports a sign on another line of the row', () => {
    const stacked = list('€', 288).map((box) =>
      box.text === '€' ? { ...box, y: box.y + 20 } : box,
    )
    expect(subjectsOf(moneyWithoutUnit, stacked)).toEqual(['ul'])
  })
})
