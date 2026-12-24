import type { ElementBox } from '@/model/ElementBox.js'
import { borderedSides } from '@/rules/borderedSides.js'

/**
 * Top, right, bottom and left: whether the container draws that edge. A box
 * with a visible fill draws all four; any other only those with a border, so a
 * list row with a top rule has no left edge for a field to touch.
 */
export const drawnSides = (
  container: ElementBox,
  filled: boolean,
): [boolean, boolean, boolean, boolean] =>
  filled ? [true, true, true, true] : borderedSides(container)
