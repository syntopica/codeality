import { describe, expect, it } from 'vitest'

import { hexToRgba } from '@/color/hexToRgba.js'
import { fieldEdgeDrift } from '@/rules/fieldEdgeDrift.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('fieldEdgeDrift', () => {
  const line = hexToRgba('#6b7280')
  const field = (id: number, x: number) =>
    elementBox({
      id,
      x,
      y: id * 60,
      width: 320,
      height: 44,
      tag: 'input',
      isTextEntry: true,
      borderWidths: [1, 1, 1, 1],
      borderColors: [line, line, line, line],
      isControl: true,
      selector: `input#f${String(id)}`,
    })
  it('reports a field a few pixels off the others', () => {
    expect(
      subjectsOf(fieldEdgeDrift, [field(0, 24), field(1, 32), field(2, 24)]),
    ).toEqual(['input#f1'])
  })
  it('accepts a rounding difference, an indent and a second column', () => {
    expect(
      subjectsOf(fieldEdgeDrift, [
        field(0, 24),
        field(1, 25),
        field(2, 48),
        field(3, 400),
      ]),
    ).toEqual([])
  })
})
