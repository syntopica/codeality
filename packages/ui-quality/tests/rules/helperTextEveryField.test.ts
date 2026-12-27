import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { helperTextEveryField } from '@/rules/helperTextEveryField.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

/** A form of label, field and help triples, 120px apart. */
const formOf = (
  fields: number,
  help: (index: number) => Partial<ElementBox> = () => ({}),
) => [
  elementBox({ id: 0, tag: 'form', height: fields * 120 }),
  ...Array.from({ length: fields }, (_, index) => {
    const y = index * 120
    const id = index * 3 + 1
    return [
      elementBox({ id, parent: 0, tag: 'label', text: 'Name', y }),
      elementBox({
        id: id + 1,
        parent: 0,
        tag: 'input',
        isControl: true,
        y: y + 28,
        height: 40,
      }),
      elementBox({
        id: id + 2,
        parent: 0,
        tag: 'p',
        text: 'Your name.',
        y: y + 72,
        ...help(index),
      }),
    ]
  }).flat(),
]
const count = (boxes: ElementBox[], enabled = ['helper-text-every-field']) =>
  helperTextEveryField(snapshotOf(boxes), ruleContext({ enabled })).length

describe('helperTextEveryField', () => {
  it('reports help on all of three fields only when enabled', () => {
    expect(count(formOf(3))).toBe(1)
    expect(count(formOf(3), [])).toBe(0)
  })
  it('accepts two fields, one field without help, far text and announced errors', () => {
    expect(count(formOf(2))).toBe(0)
    expect(count(formOf(3, (i) => (i === 1 ? { text: '' } : {})))).toBe(0)
    expect(count(formOf(3, (i) => ({ y: i * 120 + 96 })))).toBe(0)
    expect(count(formOf(3, () => ({ role: 'alert' })))).toBe(0)
  })
})
