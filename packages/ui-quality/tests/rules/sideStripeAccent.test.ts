import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { sideStripeAccent } from '@/rules/sideStripeAccent.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const messages = (
  stripe: Partial<ElementBox>,
  card: Partial<ElementBox> = {},
) =>
  sideStripeAccent(
    snapshotOf([
      elementBox({ id: 0, width: 400, height: 80, borderRadius: 8, ...card }),
      elementBox({
        id: 1,
        parent: 0,
        width: 4,
        height: 80,
        backgroundColor: [220, 38, 38, 1],
        ...stripe,
      }),
    ]),
    ruleContext(),
  ).map(({ message }) => message)

describe('sideStripeAccent drawn as an element', () => {
  it('reports an empty filled child along either side', () => {
    expect(messages({})[0]).toContain('left-edge')
    expect(messages({ x: 396 })[0]).toContain('right-edge')
  })
  it('accepts a bar inside, a short one, a wide one, a handle and the current link', () => {
    expect(messages({ x: 100 })).toEqual([])
    expect(messages({ height: 24 })).toEqual([])
    expect(messages({ width: 40 })).toEqual([])
    expect(messages({ cursor: 'col-resize' })).toEqual([])
    expect(messages({}, { tag: 'a', tappable: true })).toEqual([])
  })
})
