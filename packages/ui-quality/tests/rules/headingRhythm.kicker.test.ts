import { describe, expect, it } from 'vitest'

import type { ElementBox } from '@/model/ElementBox.js'
import { headingRhythm } from '@/rules/headingRhythm.js'
import { elementBox } from '@tests/elementBox.js'
import { subjectsOf } from '@tests/subjectsOf.js'

const main = elementBox({ id: 0, tag: 'main', isMain: true })

/** Previous content, a kicker 8px over an h2, and its text 16px below. */
const section = (
  id: number,
  top: number,
  gapAbove: number,
  kicker: Partial<ElementBox>,
): ElementBox[] => {
  const labelTop = top + 24 + gapAbove
  const block = { parent: 0, height: 24 }
  return [
    elementBox({ ...block, id, tag: 'p', y: top }),
    elementBox({
      ...block,
      id: id + 1,
      tag: 'span',
      y: labelTop,
      text: 'Pricing',
      textLength: 7,
      lines: 1,
      fontSize: 13,
      ...kicker,
    }),
    elementBox({ ...block, id: id + 2, tag: 'h2', y: labelTop + 32 }),
    elementBox({ ...block, id: id + 3, tag: 'p', y: labelTop + 72 }),
  ]
}

const reported = (gapAbove: number, kicker: Partial<ElementBox> = {}) =>
  subjectsOf(headingRhythm, [
    main,
    ...section(1, 0, gapAbove, kicker),
    ...section(5, 1000, gapAbove, kicker),
  ])

describe('headingRhythm with a line over each heading', () => {
  it('measures the space above from a kicker', () => {
    expect(reported(96)).toEqual([])
    expect(reported(96, { fontSize: 13, textTransform: 'uppercase' })).toEqual(
      [],
    )
  })
  it('reports a kicker stuck to the previous section', () => {
    expect(reported(8)).toEqual(['#e3', '#e7'])
  })
  it.each([
    ['body-sized line', { fontSize: 16 }],
    ['wrapped text', { lines: 2 }],
    ['long line', { textLength: 60 }],
    ['small button', { tag: 'button' }],
    ['small ARIA button', { role: 'button' }],
  ])('reports a heading stuck to a %s', (_label, last) => {
    expect(reported(96, last)).toEqual(['#e3', '#e7'])
  })
  it('skips a heading whose kicker opens the section', () => {
    const opened = [0, 1000].flatMap((top, index) => {
      const id = 1 + index * 4
      const [wrapper, ...rest] = section(id, top, 0, {})
      return [
        { ...(wrapper ?? main), tag: 'section' },
        ...rest.map((box) => ({ ...box, parent: id })),
      ]
    })
    expect(subjectsOf(headingRhythm, [main, ...opened])).toEqual([])
  })
})
