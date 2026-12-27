import { describe, expect, it } from 'vitest'

import { nestedModal } from '@/rules/nestedModal.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

import type { ElementBox } from '@/model/ElementBox.js'

const dialog = (id: number, overrides: Partial<ElementBox> = {}) =>
  elementBox({ id, role: 'dialog', isDialog: true, ...overrides })
const overlay = (id: number, alpha = 0.5) =>
  elementBox({
    id,
    position: 'fixed',
    width: 1440,
    height: 900,
    backgroundColor: [0, 0, 0, alpha],
  })
const count = (boxes: ElementBox[]) =>
  nestedModal(snapshotOf(boxes), ruleContext()).length

describe('nestedModal', () => {
  it('reports two declared modals, and two undeclared ones with a backdrop each', () => {
    const isModal = true
    expect(count([dialog(0, { isModal }), dialog(1, { isModal })])).toBe(1)
    expect(count([overlay(0), dialog(1), overlay(2), dialog(3)])).toBe(1)
  })
  it('reports a native dialog shown from inside another', () => {
    const native = { isModal: true, tag: 'dialog', role: '' }
    expect(
      count([dialog(0, native), dialog(1, { ...native, parent: 0 })]),
    ).toBe(1)
  })
  it('accepts a wrapper and its panel, a popover in a dialog and an alert', () => {
    const isModal = true
    expect(
      count([dialog(0, { isModal }), dialog(1, { isModal, parent: 0 })]),
    ).toBe(0)
    expect(count([overlay(0), dialog(1), dialog(2)])).toBe(0)
    expect(count([overlay(0, 1), overlay(1), dialog(2), dialog(3)])).toBe(0)
    expect(
      count([
        dialog(0, { isModal }),
        dialog(1, { isModal, role: 'alertdialog' }),
      ]),
    ).toBe(0)
  })
})
