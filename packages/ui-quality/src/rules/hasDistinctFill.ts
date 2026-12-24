import type { ElementBox } from '@/model/ElementBox.js'
import type { Rgba } from '@/model/Rgba.js'
import { fillBehind } from '@/rules/fillBehind.js'
import { isPainted } from '@/rules/isPainted.js'
import { standsOut } from '@/rules/standsOut.js'

/** The box's fill can be told from what is behind it, by its colour, by the shadow it casts or because an image is painted there. */
export const hasDistinctFill = (
  box: ElementBox,
  elements: ElementBox[],
  canvas: Rgba,
): boolean => {
  if (!isPainted(box.backgroundColor)) return false
  const parent = box.parent === null ? undefined : elements[box.parent]
  return (
    box.shadowBlur > 0 ||
    box.hasBackgroundImage ||
    (parent !== undefined && fillBehind(parent, elements, canvas) === null) ||
    standsOut(box, elements, canvas)
  )
}
