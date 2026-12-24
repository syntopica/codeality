import type { ElementBox } from '@/model/ElementBox.js'
import { holdsOnlyInitials } from '@/rules/holdsOnlyInitials.js'
import { MIN_INITIALS_INSET } from '@/rules/MIN_INITIALS_INSET.js'
import { textExtentOf } from '@/rules/textExtentOf.js'

/** A circle with one to three characters centred in it. Its size sets the space around them, not a padding. */
export const isInitialsAvatar = (
  box: ElementBox,
  elements: ElementBox[],
): boolean => {
  const isCircle =
    Math.abs(box.width - box.height) <= 1 &&
    box.borderRadius >= Math.floor(box.width / 2)
  if (!isCircle || !holdsOnlyInitials(box, elements)) return false
  const extent = textExtentOf(box, elements)
  if (!extent) return false
  const left = extent.left - box.x
  const right = box.x + box.width - extent.right
  return (
    Math.min(left, right) >= MIN_INITIALS_INSET && Math.abs(left - right) <= 2
  )
}
