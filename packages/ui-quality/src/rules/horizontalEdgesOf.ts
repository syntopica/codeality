import type { ElementBox } from '@/model/ElementBox.js'
import { hasVisibleBorder } from '@/rules/hasVisibleBorder.js'
import { isPainted } from '@/rules/isPainted.js'
import { occupiesWidth } from '@/rules/occupiesWidth.js'

/**
 * The left and right edges of what a box shows: its whole width for a control
 * or media, and for a painted box when `countsPaint`, else the extent of its
 * own text; empty when it shows nothing.
 */
export const horizontalEdgesOf = (
  box: ElementBox,
  countsPaint: boolean,
): number[] => {
  const painted =
    countsPaint &&
    (isPainted(box.backgroundColor) ||
      box.hasBackgroundImage ||
      hasVisibleBorder(box))
  if (painted || occupiesWidth(box)) return [box.x, box.x + box.width]
  return box.lines > 0 ? [box.textLeft, box.textRight] : []
}
