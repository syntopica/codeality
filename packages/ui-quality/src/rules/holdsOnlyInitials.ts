import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { MAX_INITIALS } from '@/rules/MAX_INITIALS.js'

/** All the text in the box, its descendants' included, is one run of one to three characters. */
export const holdsOnlyInitials = (
  box: ElementBox,
  elements: ElementBox[],
): boolean => {
  const texts = [box, ...descendantsOf(box, elements)].filter(
    (element) => element.text !== '',
  )
  return (
    texts.length === 1 &&
    Array.from(texts[0]?.text ?? '').length <= MAX_INITIALS
  )
}
