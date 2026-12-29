import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { repeatedText } from '@/rules/repeatedText.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const tableWith = (
  rows: string[][],
  styles: Partial<ElementBox>[] = [],
): ElementBox[] => {
  const boxes = [elementBox({ id: 0, tag: 'tbody' })]
  for (const cells of rows) {
    const row = elementBox({ id: boxes.length, parent: 0, tag: 'tr' })
    boxes.push(row)
    cells.forEach((text, column) => {
      boxes.push(
        elementBox({
          id: boxes.length,
          parent: row.id,
          tag: 'td',
          text,
          textLength: text.length,
          ...styles[column],
        }),
      )
    })
  }
  return boxes
}
const found = (boxes: ElementBox[]): number =>
  repeatedText(snapshotOf(boxes), ruleContext()).length

describe('repeatedText in table cells', () => {
  it('accepts two columns that agree on a row', () => {
    expect(
      found(
        tableWith([
          ['Ada Byron', 'Ada Byron'],
          ['Alan Kay', 'Grace Ho'],
        ]),
      ),
    ).toBe(0)
  })
  it('accepts two plan columns sharing a few values', () => {
    const rows = ['Not included', 'Not included', 'Up to ten', 'Not included']
    expect(found(tableWith(rows.map((value) => [value, value])))).toBe(0)
  })
  it('reports one column rendered twice', () => {
    const names = ['Ada Byron', 'Alan Kay', 'Grace Ho']
    expect(found(tableWith(names.map((name) => [name, name])))).toBe(3)
  })
  it('reports a description styled as such that repeats the name', () => {
    expect(
      found(
        tableWith(
          [
            ['Support plan', 'Support plan'],
            ['Site visit', 'One morning'],
          ],
          [{}, { fontSize: 14 }],
        ),
      ),
    ).toBe(1)
  })
})
