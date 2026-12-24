import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/**
 * Whether what a box shows takes two lines or more: a text in it, its own or
 * one in a link or a span, that wraps, or two texts one above the other. Two
 * texts on one line can be a few px apart, as a small badge beside a name is.
 */
export const hasStackedText = (
  box: ElementBox,
  elements: ElementBox[],
): boolean => {
  const texts = [box, ...descendantsOf(box, elements)].filter(
    (element) => element.lines > 0,
  )
  if (texts.some((element) => element.lines > 1)) return true
  const centres = texts.map(
    (element) => element.firstTextLineCenterY ?? element.y + element.height / 2,
  )
  const spread = Math.max(...centres) - Math.min(...centres)
  return spread > Math.min(...texts.map((element) => element.lineHeight)) / 2
}
