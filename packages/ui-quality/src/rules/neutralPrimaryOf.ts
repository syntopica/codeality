import { contrastRatio } from '@/color/contrastRatio.js'
import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import type { Rgba } from '@/model/Rgba.js'
import { backdropOf } from '@/rules/backdropOf.js'
import { MIN_PRIMARY_CONTRAST } from '@/rules/MIN_PRIMARY_CONTRAST.js'
import { pageBackdropOf } from '@/rules/pageBackdropOf.js'

/** The primary fill of a screen drawn in black and white: the one that contrasts most with what is behind it. */
export const neutralPrimaryOf = (
  buttons: ElementBox[],
  { elements, rootBackgrounds }: PageSnapshot,
): Rgba | null => {
  const canvas = pageBackdropOf(rootBackgrounds)
  let primary: Rgba | null = null
  let strongest = MIN_PRIMARY_CONTRAST
  for (const button of buttons) {
    const fill = button.backgroundColor
    if (!fill) continue
    const contrast = contrastRatio(fill, backdropOf(button, elements, canvas))
    if (contrast < strongest) continue
    primary = fill
    strongest = contrast
  }
  return primary
}
