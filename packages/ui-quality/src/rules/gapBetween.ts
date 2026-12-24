import type { ElementBox } from '@/model/ElementBox.js'

/** The vertical space, in px, from the bottom of one block to the top of the one under it; negative when they overlap. */
export const gapBetween = (upper: ElementBox, lower: ElementBox): number =>
  lower.y - (upper.y + upper.height)
