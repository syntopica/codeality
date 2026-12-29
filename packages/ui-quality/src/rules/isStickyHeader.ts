import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { hasVerticalScrollingContent } from '@/rules/hasVerticalScrollingContent.js'
import { scrollContainerOf } from '@/rules/scrollContainerOf.js'

/**
 * A header cell, or anything it sits in, is `position: sticky` and tied to
 * something that scrolls down: the page, or a box that scrolls vertically.
 */
export const isStickyHeader = (
  cell: ElementBox,
  { elements, bodyTrapsSticky }: PageSnapshot,
): boolean => {
  const chain = [cell, ...ancestorsOf(cell, elements)]
  return chain.some((box, index) => {
    if (box.position !== 'sticky') return false
    const scroller = scrollContainerOf(chain.slice(index + 1))
    return scroller ? hasVerticalScrollingContent(scroller) : !bodyTrapsSticky
  })
}
