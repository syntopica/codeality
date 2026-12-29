import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** The one element of a box, itself included, that has text; none when several do. */
export const soleTextOf = (
  box: ElementBox,
  elements: ElementBox[],
): ElementBox | null => {
  const written = [box, ...descendantsOf(box, elements)].filter(
    ({ text }) => text !== '',
  )
  return written.length === 1 ? (written[0] ?? null) : null
}
