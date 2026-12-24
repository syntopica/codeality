import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'

/** Whether a box is a table or grid row or sits in one, as a card or a list item does not. */
export const isInTableRow = (
  box: ElementBox,
  elements: ElementBox[],
): boolean =>
  [box, ...ancestorsOf(box, elements)].some(
    ({ tag, role }) => tag === 'tr' || role === 'row',
  )
