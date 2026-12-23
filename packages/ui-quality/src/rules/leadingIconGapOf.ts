import type { ElementBox } from '@/model/ElementBox.js'
import { isLabelIconViewport } from '@/rules/isLabelIconViewport.js'
import { labelBranchOf } from '@/rules/labelBranchOf.js'
import { labelCompositionBranchesOf } from '@/rules/labelCompositionBranchesOf.js'

/**
 * The space between the icon that opens a control and its label, measured
 * between the two boxes so that a label centred in a box of its own is not
 * read as distance. A badge around the icon counts as the icon. Null without
 * that composition.
 */
export const leadingIconGapOf = (
  control: ElementBox,
  children: Map<number, ElementBox[]>,
): number | null => {
  const pair = labelCompositionBranchesOf(control, children)
  if (!pair) return null
  const icon = labelBranchOf(pair[0], children)
  const text = labelBranchOf(pair[1], children)
  if (icon?.tag !== 'svg' || !text || text.tag === 'svg') return null
  if (!isLabelIconViewport({ icon, text })) return null
  return pair[1].x - (pair[0].x + pair[0].width)
}
