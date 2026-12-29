import type { ElementBox } from '@/model/ElementBox.js'
import type { Rgba } from '@/model/Rgba.js'

/** The colours an svg shows; null for any other element and for a gradient, which has no single colour. */
export const iconPaintsOf = (icon: ElementBox): Rgba[] | null => {
  if (icon.tag !== 'svg' || !icon.color || icon.svgColors === null) return null
  // Sprite icons have no shapes here: `color` is what currentColor draws.
  return icon.svgColors?.length ? icon.svgColors : [icon.color]
}
