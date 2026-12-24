import type { ElementBox } from '@/model/ElementBox.js'
import { gapBetween } from '@/rules/gapBetween.js'
import type { HeadingGaps } from '@/rules/HeadingGaps.js'
import { isInFlow } from '@/rules/isInFlow.js'
import { isKicker } from '@/rules/isKicker.js'

/**
 * The space above and below a heading among its siblings, in px; null when it
 * sits first, last or beside another block. A kicker closer to the heading
 * than to what precedes it is part of the heading, so the space above is
 * measured from the kicker.
 */
export const headingGapsOf = (
  heading: ElementBox,
  siblings: ElementBox[],
): HeadingGaps | null => {
  const flow = siblings.filter(isInFlow)
  const index = flow.findIndex((sibling) => sibling.id === heading.id)
  const previous = flow[index - 1]
  const next = flow[index + 1]
  if (!previous || !next) return null
  const above = gapBetween(previous, heading)
  const below = gapBetween(heading, next)
  if (above < 0 || below < 0) return null
  if (!isKicker(previous, next)) return { above, below }
  const before = flow[index - 2]
  if (!before) return null
  return { above: Math.max(above, gapBetween(before, previous)), below }
}
