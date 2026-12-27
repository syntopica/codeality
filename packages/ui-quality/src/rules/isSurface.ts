import type { ElementBox } from '@/model/ElementBox.js'
import type { Rgba } from '@/model/Rgba.js'
import { isCardExempt } from '@/rules/isCardExempt.js'
import { standsOut } from '@/rules/standsOut.js'

/** A rounded, shadowed or filled box that is not a control, a badge or a layer. */
export const isSurface = (
  box: ElementBox,
  elements: ElementBox[],
  canvas: Rgba,
): boolean =>
  !isCardExempt(box) &&
  (box.borderRadius > 0 ||
    box.shadowBlur > 0 ||
    standsOut(box, elements, canvas))
