import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'

/**
 * The glyphs of `element` end inside it and inside the link or button that
 * holds it. Text that spills out of a fixed-width card covers the next one,
 * and no scrolling helps.
 */
export const staysInLink = (
  element: ElementBox,
  elements: ElementBox[],
): boolean => {
  const chain = [element, ...ancestorsOf(element, elements)]
  const link = chain.findIndex((box) => box.tappable)
  return chain
    .slice(0, link + 1)
    .every((box) => element.textRight <= box.x + box.width + 1)
}
