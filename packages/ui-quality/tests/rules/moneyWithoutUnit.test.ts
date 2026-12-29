import { describe, expect, it } from 'vitest'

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
  it.each([
    ['Fees (EUR)', []],
    ['Fees', ['ul']],
  ])('reads the unit from the card title "%s"', (title, expected) => {
    const [root, ...rest] = list('x', 100)
    const offset = rest.length + 1
    const card = elementBox({ id: offset, tag: 'div', borderRadius: 8 })
    const body = elementBox({ id: offset + 1, parent: offset, tag: 'div' })
    const head = elementBox({ id: offset + 2, parent: offset, tag: 'div' })
    const heading = elementBox({
      id: offset + 3,
      parent: offset + 2,
      tag: 'h3',
      text: title,
    })
    const boxes = [
      { ...(root ?? card), parent: body.id },
      ...rest,
      card,
      body,
      head,
      heading,
    ]
    expect(subjectsOf(moneyWithoutUnit, boxes)).toEqual(expected)
  })
  it('reports a sign on another line of the row', () => {
    const stacked = list('€', 288).map((box) =>
      box.text === '€' ? { ...box, y: box.y + 20 } : box,
    )
    expect(subjectsOf(moneyWithoutUnit, stacked)).toEqual(['ul'])
  })
})
