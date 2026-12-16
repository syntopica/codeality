import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'

/** Everything inside `root`, in document order. */
export const descendantsOf = (
  root: ElementBox,
  elements: ElementBox[],
): ElementBox[] => {
  const index = childrenIndexOf(elements)
  const found: ElementBox[] = []
  const pending = [...(index.get(root.id) ?? [])].reverse()
  for (let next = pending.pop(); next; next = pending.pop()) {
    found.push(next)
    pending.push(...[...(index.get(next.id) ?? [])].reverse())
  }
  return found
}
