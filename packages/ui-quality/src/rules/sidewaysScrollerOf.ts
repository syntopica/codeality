import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/**
 * The box of a strip that scrolls sideways: the strip, something in it, or the
 * wrapper that holds nothing but it.
 */
export const sidewaysScrollerOf = (
  strip: ElementBox,
  elements: ElementBox[],
): ElementBox | undefined => {
  const parent = strip.parent === null ? undefined : elements[strip.parent]
  const wrapper =
    parent && childrenIndexOf(elements).get(parent.id)?.length === 1
      ? [parent]
      : []
  return [strip, ...descendantsOf(strip, elements), ...wrapper].find(
    ({ overflowX, scrollWidth, clientWidth }) =>
      (overflowX === 'auto' || overflowX === 'scroll') &&
      clientWidth > 0 &&
      scrollWidth > clientWidth + 1,
  )
}
