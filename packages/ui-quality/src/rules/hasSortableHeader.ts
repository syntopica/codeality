import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** A header cell that can be pressed, the box that ticks every row aside. */
export const hasSortableHeader = (
  table: ElementBox,
  elements: ElementBox[],
): boolean =>
  descendantsOf(table, elements)
    .filter(({ tag }) => tag === 'th')
    .flatMap((header) => [header, ...descendantsOf(header, elements)])
    .some(
      ({ tappable, cursor, inputType, role }) =>
        (tappable || cursor === 'pointer') &&
        inputType !== 'checkbox' &&
        role !== 'checkbox',
    )
