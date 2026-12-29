import { deltaE } from '@/color/deltaE.js'
import { rgbaToLab } from '@/color/rgbaToLab.js'
import type { ElementBox } from '@/model/ElementBox.js'
import { isPainted } from '@/rules/isPainted.js'
import { MAX_STRIPE_CHILD_WIDTH } from '@/rules/MAX_STRIPE_CHILD_WIDTH.js'
import { STRIPE_MIN_WIDTH } from '@/rules/STRIPE_MIN_WIDTH.js'

/**
 * `left` or `right` when one inset shadow of 3 to 8px, with no blur, spread or
 * vertical offset, draws a stripe along that edge in a colour the fill does
 * not share; null otherwise. Rings and outlines have no offset, stripes on both
 * sides are a frame, and a wider offset is a fill, such as a progress bar. A
 * link or a tab marks the current one this way, as with a child stripe.
 */
export const stripeShadowSideOf = (
  box: ElementBox,
): 'left' | 'right' | null => {
  if (box.tappable) return null
  const fill = box.backgroundColor
  const stripes = box.boxShadows.filter(
    ({ inset, x, y, blur, spread, color }) =>
      inset &&
      y === 0 &&
      blur === 0 &&
      spread === 0 &&
      Math.abs(x) >= STRIPE_MIN_WIDTH &&
      Math.abs(x) <= MAX_STRIPE_CHILD_WIDTH &&
      isPainted(color) &&
      !(isPainted(fill) && deltaE(rgbaToLab(fill), rgbaToLab(color)) <= 5),
  )
  const [only] = stripes
  if (stripes.length !== 1 || !only) return null
  return only.x > 0 ? 'left' : 'right'
}
