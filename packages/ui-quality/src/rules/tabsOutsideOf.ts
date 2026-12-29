import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** The tabs and links of a scrolling box whose middle is past its visible width. */
export const tabsOutsideOf = (
  scroller: ElementBox,
  elements: ElementBox[],
): ElementBox[] => {
  const left = scroller.x + scroller.borderWidths[3]
  return descendantsOf(scroller, elements).filter(({ tappable, x, width }) => {
    const middle = x + width / 2
    return tappable && (middle < left || middle > left + scroller.clientWidth)
  })
}
