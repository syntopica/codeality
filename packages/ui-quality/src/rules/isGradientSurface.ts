import type { ElementBox } from '@/model/ElementBox.js'
import { isActionLike } from '@/rules/isActionLike.js'
import { isIconTile } from '@/rules/isIconTile.js'
import { MIN_CARD_PADDING } from '@/rules/MIN_CARD_PADDING.js'

/** A button or a padded rounded box: a surface with content, not a logo, an avatar or gradient text. */
export const isGradientSurface = (
  box: ElementBox,
  elements: ElementBox[],
): boolean =>
  !box.clipsText &&
  !isIconTile(box, elements) &&
  (isActionLike(box) ||
    (box.borderRadius > 0 &&
      box.padding.every((side) => side >= MIN_CARD_PADDING)))
