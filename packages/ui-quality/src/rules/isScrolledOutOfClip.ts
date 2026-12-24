import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { isOutsideAcross } from '@/rules/isOutsideAcross.js'

/**
 * Text wholly outside its clipper, such as the next slide of a carousel. A
 * column of a table that is itself partly in view is lost, not waiting.
 */
export const isScrolledOutOfClip = (
  element: ElementBox,
  clipper: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (!isOutsideAcross(element, clipper)) return false
  const ancestors = ancestorsOf(element, elements)
  const table = ancestors
    .slice(0, ancestors.indexOf(clipper))
    .find(({ tag }) => tag === 'table')
  return !table || isOutsideAcross(table, clipper)
}
