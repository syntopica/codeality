import type { ElementBox } from '@/model/ElementBox.js'

/**
 * The first box of a nearest-first chain whose overflow makes it a scroll
 * container, which is what a sticky box inside it sticks to. `clip` does not.
 */
export const scrollContainerOf = (
  chain: ElementBox[],
): ElementBox | undefined =>
  chain.find((box) =>
    [box.overflowX, box.overflowY].some(
      (overflow) => overflow !== 'visible' && overflow !== 'clip',
    ),
  )
