import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { isFrame } from '@/rules/isFrame.js'
import { TITLE_TAGS } from '@/rules/TITLE_TAGS.js'
import { UNIT_TEXT } from '@/rules/UNIT_TEXT.js'

/**
 * Whether the title of the card around a list names a unit: the last heading or
 * caption before the list inside the nearest frame. The main region, or a frame
 * that holds it, is the page and not a card.
 */
export const titleNamesUnit = (
  list: ElementBox,
  elements: ElementBox[],
): boolean => {
  const frame = ancestorsOf(list, elements).find(isFrame)
  if (!frame) return false
  const inside = descendantsOf(frame, elements)
  if ([frame, ...inside].some(({ isMain }) => isMain)) return false
  const title = inside.findLast(
    ({ id, tag, role }) =>
      id < list.id && (TITLE_TAGS.has(tag) || role === 'heading'),
  )
  return (
    title !== undefined &&
    [title, ...descendantsOf(title, elements)].some(({ text }) =>
      UNIT_TEXT.test(text),
    )
  )
}
