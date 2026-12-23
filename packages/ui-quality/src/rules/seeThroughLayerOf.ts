import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { paintsOpaque } from '@/rules/paintsOpaque.js'
import { PINNED_POSITIONS } from '@/rules/PINNED_POSITIONS.js'

/**
 * The pinned layer `box` belongs to when nothing from `box` up to that layer
 * hides or blurs what is behind it; null otherwise.
 */
export const seeThroughLayerOf = (
  box: ElementBox,
  elements: ElementBox[],
): ElementBox | null => {
  for (const part of [box, ...ancestorsOf(box, elements)]) {
    if (paintsOpaque(part) || part.blursBackdrop) return null
    if (PINNED_POSITIONS.has(part.position)) return part
  }
  return null
}
