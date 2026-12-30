import type { ElementBox } from '@/model/ElementBox.js'
import type { RawFinding } from '@/model/RawFinding.js'
import { childrenIndex } from '@/rules/childrenIndex.js'
import { truncatedBesideSlackFinding } from '@/rules/truncatedBesideSlackFinding.js'
import { truncatedValueOf } from '@/rules/truncatedValueOf.js'

/**
 * Every text truncated beside room it could have taken. A cut date, amount or
 * document number is left to `value-truncated`.
 */
export const truncatedBesideSlackFindings = (
  elements: ElementBox[],
): RawFinding[] => {
  const children = childrenIndex(elements)
  return elements
    .filter((element) => truncatedValueOf(element, elements) === null)
    .map((element) => truncatedBesideSlackFinding(element, elements, children))
    .filter((finding): finding is RawFinding => finding !== null)
}
