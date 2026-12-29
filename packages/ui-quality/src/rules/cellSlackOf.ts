import type { ElementBox } from '@/model/ElementBox.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { hasVisibleBorder } from '@/rules/hasVisibleBorder.js'
import { isPainted } from '@/rules/isPainted.js'

/**
 * The width a table cell does not use: its content box less the span of what
 * it draws. A text counts as far as its glyphs; a badge, a button or an empty
 * box counts whole.
 */
export const cellSlackOf = (
  cell: ElementBox,
  elements: ElementBox[],
): number => {
  const children = new Set(
    descendantsOf(cell, elements).map(({ parent }) => parent),
  )
  const spans = [cell, ...descendantsOf(cell, elements)].flatMap((element) => {
    const drawn =
      element !== cell &&
      (isPainted(element.backgroundColor) ||
        hasVisibleBorder(element) ||
        (element.text === '' && !children.has(element.id)))
    if (drawn) return [[element.x, element.x + element.width] as const]
    if (element.text === '') return []
    return [[element.textLeft, element.textRight] as const]
  })
  const used =
    spans.length === 0
      ? 0
      : Math.max(...spans.map(([, right]) => right)) -
        Math.min(...spans.map(([left]) => left))
  const room =
    cell.width -
    cell.padding[1] -
    cell.padding[3] -
    cell.borderWidths[1] -
    cell.borderWidths[3]
  return Math.max(0, room - used)
}
