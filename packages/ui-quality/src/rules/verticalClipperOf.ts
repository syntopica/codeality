import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { CLIPPING_OVERFLOWS } from '@/rules/CLIPPING_OVERFLOWS.js'
import { isInFlow } from '@/rules/isInFlow.js'

/**
 * The nearest box, `element` included, that cuts what runs past its height.
 * The search ends at a vertical scroller, where the rest stays reachable, and
 * at a box out of the flow, whose static ancestors do not clip it.
 */
export const verticalClipperOf = (
  element: ElementBox,
  elements: ElementBox[],
): ElementBox | null => {
  for (const box of [element, ...ancestorsOf(element, elements)]) {
    if (CLIPPING_OVERFLOWS.has(box.overflowY)) return box
    if (box.overflowY !== 'visible' || !isInFlow(box)) return null
  }
  return null
}
