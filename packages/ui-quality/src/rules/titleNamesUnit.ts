import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { isFrame } from '@/rules/isFrame.js'
import { TITLE_TAGS } from '@/rules/TITLE_TAGS.js'
import { UNIT_TEXT } from '@/rules/UNIT_TEXT.js'

/**
 * Whether a heading or caption of the nearest frame around a list, as the
 * title in a card's header, names a unit. The rows' own texts do not count.
 */
export const titleNamesUnit = (
  list: ElementBox,
  rows: Set<ElementBox>,
  elements: ElementBox[],
): boolean => {
  const frame = ancestorsOf(list, elements).find(isFrame)
  if (!frame) return false
  return descendantsOf(frame, elements).some(
    (box) =>
      !rows.has(box) &&
      UNIT_TEXT.test(box.text) &&
      [box, ...ancestorsOf(box, elements)].some(
        ({ tag, role }) => TITLE_TAGS.has(tag) || role === 'heading',
      ),
  )
}
