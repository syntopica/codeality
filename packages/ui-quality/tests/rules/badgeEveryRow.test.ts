import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { badgeEveryRow } from '@/rules/badgeEveryRow.js'
import { listOf } from '@tests/listOf.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const badge = (overrides: Partial<ElementBox> = {}): Partial<ElementBox> => ({
  tag: 'span',
  text: 'Active',
  borderRadius: 10,
  backgroundColor: [220, 252, 231, 1],
  ...overrides,
})
const count = (boxes: ElementBox[], enabled = ['badge-every-row']) =>
  badgeEveryRow(snapshotOf(boxes), ruleContext({ enabled })).length

describe('badgeEveryRow', () => {
  it('reports a badge on every row only when enabled', () => {
    expect(count(listOf(4, () => badge()))).toBe(1)
    expect(
      count(
        listOf(4, () => badge()),
        [],
      ),
    ).toBe(0)
  })
  it('accepts a row without one, plain text, initials, counts, code and buttons', () => {
    const plain = { borderRadius: 0, backgroundColor: null }
    expect(count(listOf(4, (i) => badge(i === 2 ? plain : {})))).toBe(0)
    for (const other of [
      { text: 'JD' },
      { text: '1204' },
      { tag: 'code' },
      { tappable: true },
    ])
      expect(count(listOf(4, () => badge(other)))).toBe(0)
  })
})
