import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import type { ContentItem } from '@/rules/ContentItem.js'
import { contentRowsOf } from '@/rules/contentRowsOf.js'
import { hasOwnSize } from '@/rules/hasOwnSize.js'
import { isInFlow } from '@/rules/isInFlow.js'
import { isReplacedOrControl } from '@/rules/isReplacedOrControl.js'
import { ownTextItem } from '@/rules/ownTextItem.js'
import { rowContentWidth } from '@/rules/rowContentWidth.js'

/**
 * The width a box would take with every line of its content on one row:
 * its widest row plus its padding and borders. Null when that cannot be told:
 * wrapped text, and media, fields or fills that may have been stretched.
 */
export const contentWidthOf = (
  box: ElementBox,
  elements: ElementBox[],
): number | null => {
  if (hasOwnSize(box)) return box.width
  if (box.lines > 1) return null
  if (isReplacedOrControl(box) && box.tag !== 'button') return null
  const items = (childrenIndexOf(elements).get(box.id) ?? [])
    .filter(isInFlow)
    .map((child): ContentItem => ({
      left: child.x,
      right: child.x + child.width,
      top: child.y,
      bottom: child.y + child.height,
      needs: contentWidthOf(child, elements),
    }))
  if (box.lines === 1) items.push(ownTextItem(box))
  const rows = contentRowsOf(items)
    .map((row) => rowContentWidth(row, box.gap[1]))
    .filter((width) => width !== null)
  if (rows.length === 0) return null
  const [, paddingRight, , paddingLeft] = box.padding
  const [, borderRight, , borderLeft] = box.borderWidths
  return (
    Math.max(...rows) + paddingLeft + paddingRight + borderLeft + borderRight
  )
}
