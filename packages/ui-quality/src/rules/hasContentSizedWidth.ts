import type { ElementBox } from '@/model/ElementBox.js'
import { CONTENT_FIT_TOLERANCE } from '@/rules/CONTENT_FIT_TOLERANCE.js'
import { contentWidthOf } from '@/rules/contentWidthOf.js'
import { isTile } from '@/rules/isTile.js'

/**
 * Tables, buttons, tabs and tab lists may size to content rather than the
 * column, and so may any box exactly as wide as what it holds needs. A tile,
 * such as an avatar, has a size of its own.
 */
export const hasContentSizedWidth = (
  element: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (
    element.display === 'table' ||
    element.tag === 'button' ||
    element.role === 'button' ||
    element.role === 'tab' ||
    element.role === 'tablist' ||
    isTile(element)
  )
    return true
  const needed = contentWidthOf(element, elements)
  return (
    needed !== null && Math.abs(needed - element.width) <= CONTENT_FIT_TOLERANCE
  )
}
