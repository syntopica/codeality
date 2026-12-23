import type { ElementBox } from '@/model/ElementBox.js'
import type { RawFinding } from '@/model/RawFinding.js'
import { MIN_SQUEEZED_HEIGHT } from '@/rules/MIN_SQUEEZED_HEIGHT.js'
import { verticalClipperOf } from '@/rules/verticalClipperOf.js'

/**
 * Text in a clipped box too low for even one line of it, as when a flex
 * column runs out of room and shrinks the line it holds. A line clamp or a
 * folded block that shows at least one whole line is not reported. The glyphs
 * need about the font size, so a line height tighter than that is allowed.
 */
export const squeezedLineFinding = (
  element: ElementBox,
  elements: ElementBox[],
): RawFinding | null => {
  if (element.text === '' || element.lines === 0) return null
  const clipper = verticalClipperOf(element, elements)
  if (!clipper || clipper.clientHeight <= MIN_SQUEEZED_HEIGHT) return null
  const needed = Math.min(element.fontSize, element.lineHeight)
  if (clipper.clientHeight >= needed - 1) return null
  return {
    rule: 'text-clipped',
    severity: 'error',
    message: `${clipper.selector} is ${String(clipper.clientHeight)}px high and cuts the ${String(element.fontSize)}px line "${element.text}"; keep it from shrinking (flex-shrink: 0) or give it room for one line`,
    subject: element.selector,
    identity: element.selector,
  }
}
