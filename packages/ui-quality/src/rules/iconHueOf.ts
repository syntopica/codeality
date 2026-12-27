import { rgbaToOklch } from '@/color/rgbaToOklch.js'
import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { isIconTile } from '@/rules/isIconTile.js'
import { isPainted } from '@/rules/isPainted.js'
import { MIN_ICON_CHROMA } from '@/rules/MIN_ICON_CHROMA.js'
import { soleIconOf } from '@/rules/soleIconOf.js'

/** The hue of a row's one icon, read from the filled tile around it or else from the icon; null when it is grey or missing. */
export const iconHueOf = (
  row: ElementBox,
  elements: ElementBox[],
): number | null => {
  const icon = soleIconOf(row, elements)
  if (!icon) return null
  const tile = descendantsOf(row, elements).find(
    (box) =>
      box.id === icon.parent &&
      isPainted(box.backgroundColor) &&
      isIconTile(box, elements),
  )
  const color = tile?.backgroundColor ?? icon.color
  if (!color) return null
  const { c, h } = rgbaToOklch(color)
  return c >= MIN_ICON_CHROMA ? h : null
}
