import type { ElementBox } from '@/model/ElementBox.js'
import { CLOSE_CORNER_REACH } from '@/rules/CLOSE_CORNER_REACH.js'
import { descendantsOf } from '@/rules/descendantsOf.js'

/** A button showing only a picture in a top corner of `dialog`, where a close cross sits whatever it is called. */
export const isCornerIconButton = (
  element: ElementBox,
  dialog: ElementBox,
  elements: ElementBox[],
): boolean => {
  if (element.tag !== 'button' && element.role !== 'button') return false
  const parts = [element, ...descendantsOf(element, elements)]
  if (parts.some(({ text }) => text !== '')) return false
  if (!parts.some(({ tag }) => tag === 'svg' || tag === 'img')) return false
  const x = element.x + element.width / 2
  return (
    element.y + element.height / 2 - dialog.y <= CLOSE_CORNER_REACH &&
    Math.min(x - dialog.x, dialog.x + dialog.width - x) <= CLOSE_CORNER_REACH
  )
}
