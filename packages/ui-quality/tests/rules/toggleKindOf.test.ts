import { describe, expect, it } from 'vitest'

import { toggleKindOf } from '@/rules/toggleKindOf.js'
import { elementBox } from '@tests/elementBox.js'

describe('toggleKindOf', () => {
  it.each([
    [{ tag: 'button', role: 'switch' }, 'switch'],
    [{ tag: 'input', inputType: 'checkbox' }, 'checkbox'],
    [{ tag: 'button', text: 'Off' }, 'pair of buttons'],
    [{ tag: 'button', text: 'Offers' }, null],
    [{ tag: 'span', text: 'On' }, null],
  ])('reads %o as %s', (box, kind) => {
    expect(toggleKindOf(elementBox({ id: 0, ...box }))).toBe(kind)
  })
})
