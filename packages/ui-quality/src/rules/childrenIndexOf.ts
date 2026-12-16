import type { ElementBox } from '@/model/ElementBox.js'
import { CHILDREN_INDEXES } from '@/rules/CHILDREN_INDEXES.js'
import { childrenIndex } from '@/rules/childrenIndex.js'

/** The children index of one snapshot, built once: a captured snapshot never changes. */
export const childrenIndexOf = (
  elements: ElementBox[],
): Map<number, ElementBox[]> => {
  const known = CHILDREN_INDEXES.get(elements)
  if (known) return known
  const index = childrenIndex(elements)
  CHILDREN_INDEXES.set(elements, index)
  return index
}
