import type { ElementBox } from '@/model/ElementBox.js'
import type { Rgba } from '@/model/Rgba.js'
import { isSurface } from '@/rules/isSurface.js'
import { MIN_CARD_PADDING } from '@/rules/MIN_CARD_PADDING.js'

/** A padded box that reads as a surface: rounded, shadowed or filled. Unlike a card it need not draw a full border. */
export const isCardLike = (
  box: ElementBox,
  elements: ElementBox[],
  canvas: Rgba,
): boolean =>
  box.padding.every((side) => side >= MIN_CARD_PADDING) &&
  isSurface(box, elements, canvas)
