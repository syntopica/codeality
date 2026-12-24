import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { isInFlow } from '@/rules/isInFlow.js'
import { isLinkRow } from '@/rules/isLinkRow.js'
import { SCROLLABLE } from '@/rules/SCROLLABLE.js'

/**
 * A frame that scrolls sideways and holds one row of links or buttons and
 * nothing else, possibly inside wrappers. A panel whose `overflow-y` makes it
 * scroll both ways holds more than that row.
 */
export const isLinkStrip = (
  frame: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (!SCROLLABLE.has(frame.overflowX)) return false
  const itemsOf = (box: ElementBox) =>
    (childrenIndexOf(elements).get(box.id) ?? []).filter(isInFlow)
  let box = frame
  let items = itemsOf(box)
  while (items.length === 1 && items[0] && box.text === '') {
    box = items[0]
    items = itemsOf(box)
  }
  return isLinkRow(box, items, elements)
}
