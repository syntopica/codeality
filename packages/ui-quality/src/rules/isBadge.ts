import type { ElementBox } from '@/model/ElementBox.js'
import { BADGE_TEXT } from '@/rules/BADGE_TEXT.js'
import { hasFullBorder } from '@/rules/hasFullBorder.js'
import { isPainted } from '@/rules/isPainted.js'
import { MAX_BADGE_HEIGHT } from '@/rules/MAX_BADGE_HEIGHT.js'
import { shownTextOf } from '@/rules/shownTextOf.js'

/** A short word in a small rounded box with a fill or a border of its own, that cannot be pressed; code is not one. */
export const isBadge = (box: ElementBox, elements: ElementBox[]): boolean =>
  !box.tappable &&
  !box.isControl &&
  box.tag !== 'code' &&
  box.tag !== 'kbd' &&
  box.borderRadius > 0 &&
  box.height <= MAX_BADGE_HEIGHT &&
  (isPainted(box.backgroundColor) || hasFullBorder(box)) &&
  BADGE_TEXT.test(shownTextOf(box, elements))
