import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { holdsOnlyInitials } from '@/rules/holdsOnlyInitials.js'
import { MAX_ICON_TILE_SIDE } from '@/rules/MAX_ICON_TILE_SIDE.js'
import { MEDIA_TAGS } from '@/rules/MEDIA_TAGS.js'

/** A small box around one icon, one image or a pair of initials: the padding and the fill draw the symbol, not a surface. */
export const isIconTile = (
  box: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (Math.max(box.width, box.height) > MAX_ICON_TILE_SIDE) return false
  const inside = descendantsOf(box, elements)
  // A `picture` only wraps the `img` that is counted.
  const media = inside.filter(
    ({ tag }) => MEDIA_TAGS.has(tag) && tag !== 'picture',
  )
  if (media.length === 0) return holdsOnlyInitials(box, elements)
  return media.length === 1 && [box, ...inside].every(({ text }) => text === '')
}
