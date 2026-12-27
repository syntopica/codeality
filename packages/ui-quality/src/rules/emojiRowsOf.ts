import type { ElementBox } from '@/model/ElementBox.js'
import { EMOJI_ONLY } from '@/rules/EMOJI_ONLY.js'
import { isUserContent } from '@/rules/isUserContent.js'
import { listRowsOf } from '@/rules/listRowsOf.js'
import { rowTexts } from '@/rules/rowTexts.js'

/** The first emoji of each list whose every row starts with one where an icon goes. */
export const emojiRowsOf = (elements: ElementBox[]): ElementBox[] =>
  listRowsOf(elements).flatMap((rows) => {
    const icons = rows.flatMap((row) => {
      const [lead, ...words] = rowTexts(row, elements)
      return lead && words.length > 0 && EMOJI_ONLY.test(lead.text)
        ? [lead]
        : []
    })
    const [first] = icons
    return first &&
      icons.length === rows.length &&
      !isUserContent(first, elements)
      ? [first]
      : []
  })
