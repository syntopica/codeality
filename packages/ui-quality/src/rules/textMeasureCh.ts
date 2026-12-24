import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/**
 * The width in `ch` the lines of a wrapped text really take, links and
 * emphasis included, which a box wider than its text does not show.
 */
export const textMeasureCh = (
  element: ElementBox,
  elements: ElementBox[],
): number => {
  if (element.contentWidth <= 0) return 0
  const inline = descendantsOf(element, elements).filter(
    (box) => box.lines > 0 && box.display === 'inline',
  )
  const texts = [element, ...inline]
  const left = Math.min(...texts.map((box) => box.textLeft))
  const right = Math.max(...texts.map((box) => box.textRight))
  return ((right - left) * element.measureCh) / element.contentWidth
}
