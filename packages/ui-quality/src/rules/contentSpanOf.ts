import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { horizontalEdgesOf } from '@/rules/horizontalEdgesOf.js'

/** The width the contents of `root` take, from the leftmost to the rightmost; 0 when nothing shows. */
export const contentSpanOf = (
  root: ElementBox,
  elements: ElementBox[],
): number => {
  const edges = [
    ...horizontalEdgesOf(root, false),
    ...descendantsOf(root, elements).flatMap((box) =>
      horizontalEdgesOf(box, true),
    ),
  ]
  return edges.length === 0 ? 0 : Math.max(...edges) - Math.min(...edges)
}
