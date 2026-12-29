import { describe, expect, it } from 'vitest'

import { repeatedRowAction } from '@/rules/repeatedRowAction.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'
import { tableOf } from '@tests/tableOf.js'
import { withRowButtons } from '@tests/withRowButtons.js'

const LABEL = 'Documentos candidatos'

describe('repeatedRowAction', () => {
  it('reports one label repeated on four rows', () => {
    const findings = repeatedRowAction(
      snapshotOf(withRowButtons(tableOf({ rows: 4 }), () => LABEL)),
      ruleContext(),
    )
    expect(findings).toHaveLength(1)
    expect(findings[0]?.message).toContain(LABEL)
  })
  it('leaves the button of stacked cards alone, and reports grid rows', () => {
    const asDivs = (role: string) =>
      withRowButtons(tableOf({ rows: 8 }), () => LABEL).map((box) => ({
        ...box,
        tag: ['table', 'tbody', 'tr', 'td'].includes(box.tag) ? 'div' : box.tag,
        role: box.tag === 'tr' ? role : '',
      }))
    const count = (role: string) =>
      repeatedRowAction(snapshotOf(asDivs(role)), ruleContext()).length
    expect(count('')).toBe(0)
    expect(count('row')).toBe(1)
  })
  it.each(['×', '⋯', '▶', '+'])(
    'leaves a button showing only %s alone, as an icon',
    (symbol) => {
      expect(
        repeatedRowAction(
          snapshotOf(withRowButtons(tableOf({ rows: 5 }), () => symbol)),
          ruleContext(),
        ),
      ).toEqual([])
    },
  )
  it('reports four rows with Edit', () => {
    expect(
      repeatedRowAction(
        snapshotOf(withRowButtons(tableOf({ rows: 4 }), () => 'Edit')),
        ruleContext(),
      ),
    ).toHaveLength(1)
  })
  it('accepts three rows, distinct labels and buttons with no text', () => {
    for (const [rows, label] of [
      [3, () => LABEL],
      [6, (i: number) => `Open ${String(i)}`],
      [6, () => ''],
    ] as const)
      expect(
        repeatedRowAction(
          snapshotOf(withRowButtons(tableOf({ rows }), label)),
          ruleContext(),
        ),
      ).toEqual([])
  })
  it('leaves the value of an editable picker in each row alone', () => {
    const boxes = withRowButtons(tableOf({ rows: 5 }), () => 'Member').map(
      (box) => (box.tag === 'button' ? { ...box, role: 'combobox' } : box),
    )
    expect(repeatedRowAction(snapshotOf(boxes), ruleContext())).toEqual([])
  })
})
