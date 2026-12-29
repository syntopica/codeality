import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { clipsOverflow } from '@/rules/clipsOverflow.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { truncatedBesideSlackFinding } from '@/rules/truncatedBesideSlackFinding.js'

/**
 * The px an ellipsis hides in a table cell, at most; 0 when nothing is cut.
 * A cut `text-clipped` already reports beside a wider neighbour is left to it.
 */
export const cutWidthOf = (cell: ElementBox, elements: ElementBox[]): number =>
  Math.max(
    0,
    ...[cell, ...descendantsOf(cell, elements)]
      .filter(
        (element) =>
          element.textOverflow === 'ellipsis' &&
          clipsOverflow(element) &&
          element.scrollWidth > element.clientWidth + 1 &&
          !truncatedBesideSlackFinding(
            element,
            elements,
            childrenIndexOf(elements),
          ),
      )
      .map((element) => element.scrollWidth - element.clientWidth),
  )
