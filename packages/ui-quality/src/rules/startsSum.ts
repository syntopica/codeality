import type { ElementBox } from '@/model/ElementBox.js'
import { amountTextOf } from '@/rules/amountTextOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { LIST_TAGS } from '@/rules/LIST_TAGS.js'
import { TITLE_TAGS } from '@/rules/TITLE_TAGS.js'
import { TOTAL_LABEL } from '@/rules/TOTAL_LABEL.js'

/**
 * Whether a total row starts a sum, as a subtotal before shipping: other
 * amounts follow it and then another total, before the next heading or list.
 */
export const startsSum = (
  row: ElementBox,
  siblings: ElementBox[],
  elements: ElementBox[],
): boolean => {
  const after = siblings.filter(({ id }) => id > row.id)
  const end = after.findIndex(
    ({ tag }) => LIST_TAGS.has(tag) || TITLE_TAGS.has(tag),
  )
  const block = end === -1 ? after : after.slice(0, end)
  const total = block.findIndex((next) =>
    [next, ...descendantsOf(next, elements)].some(({ text }) =>
      TOTAL_LABEL.test(text),
    ),
  )
  return block
    .slice(0, Math.max(total, 0))
    .some((next) => amountTextOf(next, elements) !== null)
}
