import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { seeThroughLayer } from '@/rules/seeThroughLayer.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const findingsWith = (
  bar: Partial<ElementBox>,
  label: Partial<ElementBox> = {},
) =>
  seeThroughLayer(
    snapshotOf([
      elementBox({ id: 0, text: 'Page text', occluder: 1 }),
      elementBox({ id: 1, position: 'fixed', selector: 'div.bar', ...bar }),
      elementBox({ id: 2, parent: 1, text: 'Bar', ...label }),
    ]),
    ruleContext(),
  )

describe('seeThroughLayer', () => {
  it('reports page text behind the text of a clear pinned bar', () => {
    expect(findingsWith({})[0]?.message).toContain('shows through div.bar')
  })
  it('accepts a blur, a box in the flow, and text clear of the bar text', () => {
    expect(findingsWith({ blursBackdrop: true })).toEqual([])
    expect(findingsWith({ position: 'static' })).toEqual([])
    expect(findingsWith({}, { x: 5000 })).toEqual([])
  })
})
