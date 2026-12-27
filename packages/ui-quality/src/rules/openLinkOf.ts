import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { OPEN_LINK_TEXT } from '@/rules/OPEN_LINK_TEXT.js'
import { shownTextOf } from '@/rules/shownTextOf.js'

/**
 * The "View" link of a row when it is the only thing in it to press and its
 * hit area, a stretched `::after` included, is under half the row's width.
 */
export const openLinkOf = (
  row: ElementBox,
  elements: ElementBox[],
): ElementBox | null => {
  if (row.tappable || row.cursor === 'pointer') return null
  const [link, ...others] = descendantsOf(row, elements).filter(
    (box) => box.tappable || box.isControl,
  )
  if (!link || others.length > 0 || link.tag !== 'a') return null
  if (link.tapWidth >= row.width / 2) return null
  return OPEN_LINK_TEXT.test(shownTextOf(link, elements)) ? link : null
}
